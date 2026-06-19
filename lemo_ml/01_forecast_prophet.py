# -*- coding: utf-8 -*-
"""
ML-1 : Prévision CA quotidien avec Facebook Prophet
═══════════════════════════════════════════════════════
Ce script fait :
  1. Charge le CA quotidien depuis gold.fact_ventes
  2. Entraîne le modèle Prophet sur 2024-2025-2026
  3. Prédit les 30 prochains jours
  4. Sauvegarde les prédictions dans gold.ml_forecast_ca
  5. Génère un graphique PNG

Résultat dans Power BI :
  → Page "Prévisions" : CA réel + CA prévu 30j
  → Intervalle de confiance (min/max)

Usage :
  python lemo_ml/01_forecast_prophet.py
"""
import pandas as pd
from prophet import Prophet
from sqlalchemy import create_engine, text
import matplotlib.pyplot as plt
import warnings
import sys
import os
sys.stdout.reconfigure(encoding='utf-8')
warnings.filterwarnings('ignore')

# ── CONFIGURATION ──────────────────────────────────────────────────────────────
DB_URL  = "postgresql://postgres:postgres@localhost:5432/lemo_dw"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
engine  = create_engine(DB_URL)

def log(msg): print(f"  {msg}", flush=True)

print("=" * 60)
print("  ML-1 : PRÉVISION CA — Facebook Prophet")
print("=" * 60)

# ── ÉTAPE 1 : Charger le CA quotidien ──────────────────────────────────────────
log("Chargement CA quotidien depuis gold.fact_ventes...")

df = pd.read_sql("""
    SELECT
        date_key                          AS ds,
        SUM(montant_signe)                AS y,
        COUNT(DISTINCT sinvoice_code)     AS nb_factures,
        COUNT(DISTINCT client_key)        AS nb_clients
    FROM gold.fact_ventes
    WHERE est_retour = FALSE
    GROUP BY date_key
    ORDER BY date_key
""", engine)

df['ds'] = pd.to_datetime(df['ds'])

log(f"Données : {len(df)} jours ({df['ds'].min().date()} → {df['ds'].max().date()})")
log(f"CA total : {df['y'].sum():,.0f} DH")
log(f"CA moyen/jour : {df['y'].mean():,.0f} DH")
log(f"CA max/jour   : {df['y'].max():,.0f} DH (probablement en été)")

# ── ÉTAPE 2 : Configurer Prophet ───────────────────────────────────────────────
log("\nConfiguration du modèle Prophet...")

# Événements spéciaux Maroc — Ramadan (baisse distribution eau gazéifiée)
ramadan = pd.DataFrame({
    'holiday': 'Ramadan',
    'ds': pd.to_datetime([
        # Ramadan 2024 : 11 mars → 9 avril
        '2024-03-11','2024-03-18','2024-03-25','2024-04-01',
        # Ramadan 2025 : 1 mars → 29 mars
        '2025-03-01','2025-03-08','2025-03-15','2025-03-22',
        # Ramadan 2026 : 18 fév → 19 mars (prévu)
        '2026-02-18','2026-02-25','2026-03-04','2026-03-11',
    ]),
    'lower_window': 0,
    'upper_window': 6,
})

# Fête du Trône (30 juillet) — fermeture partielle
fete_trone = pd.DataFrame({
    'holiday': 'Fete_du_Trone',
    'ds': pd.to_datetime(['2024-07-30','2025-07-30','2026-07-30']),
    'lower_window': -1,
    'upper_window': 1,
})

jours_feries = pd.concat([ramadan, fete_trone])

model = Prophet(
    seasonality_mode='multiplicative',  # Été = multiplicatif (ventes doublent)
    yearly_seasonality=True,            # Saisonnalité annuelle eau minérale
    weekly_seasonality=True,            # Lundi-Samedi = jours de livraison
    daily_seasonality=False,
    changepoint_prior_scale=0.05,       # Tendance stable (eau = marché mature)
    holidays=jours_feries
)

# ── ÉTAPE 3 : Entraîner ────────────────────────────────────────────────────────
log("Entraînement du modèle (peut prendre 30-60 secondes)...")
model.fit(df[['ds', 'y']])
log("Modèle entraîné ✅")

# ── ÉTAPE 4 : Prédire 30 jours ─────────────────────────────────────────────────
log("\nPrédiction sur 30 jours...")
future    = model.make_future_dataframe(periods=30)
forecast  = model.predict(future)

# Séparer historique et prédictions futures
date_max_historique = df['ds'].max()
future_only         = forecast[forecast['ds'] > date_max_historique].copy()
future_only         = future_only[['ds','yhat','yhat_lower','yhat_upper']].tail(30)
future_only.columns = ['date_prevision','ca_prevu','ca_min','ca_max']
future_only['ca_prevu'] = future_only['ca_prevu'].clip(lower=0)
future_only['ca_min']   = future_only['ca_min'].clip(lower=0)

log(f"Prédictions générées : {len(future_only)} jours")
log(f"CA prévu total 30j  : {future_only['ca_prevu'].sum():,.0f} DH")
log(f"CA prévu moyen/jour : {future_only['ca_prevu'].mean():,.0f} DH")
log(f"Jour le plus fort   : {future_only.loc[future_only['ca_prevu'].idxmax(),'date_prevision'].date()}")

# ── ÉTAPE 5 : Sauvegarder dans PostgreSQL ──────────────────────────────────────
log("\nSauvegarde dans gold.ml_forecast_ca...")

# Aussi sauvegarder toutes les prédictions (historique + futur) pour le graphique
all_forecast = forecast[['ds','yhat','yhat_lower','yhat_upper']].copy()
all_forecast.columns = ['date_prevision','ca_prevu','ca_min','ca_max']
all_forecast['ca_prevu'] = all_forecast['ca_prevu'].clip(lower=0)
all_forecast['ca_min']   = all_forecast['ca_min'].clip(lower=0)
all_forecast['est_futur'] = all_forecast['date_prevision'] > date_max_historique

with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS gold.ml_forecast_ca CASCADE"))
    conn.commit()

all_forecast.to_sql('ml_forecast_ca', engine, schema='gold',
                     if_exists='replace', index=False)

log(f"Table gold.ml_forecast_ca créée : {len(all_forecast)} lignes")

# ── ÉTAPE 6 : Graphique ────────────────────────────────────────────────────────
log("\nGénération du graphique...")

fig, axes = plt.subplots(2, 1, figsize=(14, 10))
fig.suptitle('Prévision CA — LEMO Nador (Prophet)', fontsize=16, fontweight='bold')

# Graphique 1 : CA réel + prédiction
ax1 = axes[0]
# Données réelles
ax1.plot(df['ds'], df['y'], color='#2196F3', linewidth=1, label='CA réel', alpha=0.7)
# Prédiction future
ax1.plot(future_only['date_prevision'], future_only['ca_prevu'],
         color='#FF5722', linewidth=2, linestyle='--', label='CA prévu (30j)')
ax1.fill_between(future_only['date_prevision'],
                 future_only['ca_min'], future_only['ca_max'],
                 color='#FF5722', alpha=0.15, label='Intervalle confiance')
ax1.set_title('CA quotidien réel vs prévu')
ax1.set_ylabel('CA (DH)')
ax1.legend()
ax1.grid(True, alpha=0.3)

# Graphique 2 : Composantes saisonnières
comp = model.plot_components(forecast)
fig_comp = comp
fig_comp.suptitle('Composantes : Tendance + Saisonnalité', fontsize=12)

# Sauvegarder
output_path = os.path.join(OUT_DIR, 'forecast_ca.png')
fig.tight_layout()
fig.savefig(output_path, dpi=150, bbox_inches='tight')
comp_path = os.path.join(OUT_DIR, 'forecast_components.png')
fig_comp.savefig(comp_path, dpi=150, bbox_inches='tight')
plt.close('all')

log(f"Graphique sauvegardé : {output_path}")
log(f"Composantes          : {comp_path}")

print("\n" + "=" * 60)
print("  ✅ ML-1 TERMINÉ")
print(f"  CA prévu 30j : {future_only['ca_prevu'].sum():,.0f} DH")
print(f"  Table créée  : gold.ml_forecast_ca")
print(f"  Graphique    : lemo_ml/forecast_ca.png")
print("=" * 60)
print("\nProchaine étape dans Power BI :")
print("  1. Charger gold.ml_forecast_ca")
print("  2. Graphique ligne : date_prevision | ca_prevu + ca_min + ca_max")
print("  3. Filtrer est_futur=True pour ne voir que le futur")
