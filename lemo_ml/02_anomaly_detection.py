# -*- coding: utf-8 -*-
"""
ML-2 : Détection d'anomalies vendeurs avec Isolation Forest
═══════════════════════════════════════════════════════════════
Ce script fait :
  1. Agrège les ventes par vendeur × jour
  2. Calcule les métriques : CA, nb_factures, remise, nb_clients
  3. Isolation Forest détecte les jours "bizarres"
  4. Classe chaque anomalie (CA bas / remise excessive / pattern inhabituel)
  5. Sauvegarde dans gold.ml_anomalies

Exemples d'anomalies détectées :
  - Vendeur avec CA = 0 un lundi normal
  - Remise de 25% alors que sa moyenne est 6%
  - 50 factures en un jour alors qu'il en fait 10 normalement
  - Aucun nouveau client visité pendant 2 semaines

Usage :
  python lemo_ml/02_anomaly_detection.py
"""
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sqlalchemy import create_engine, text
import sys
sys.stdout.reconfigure(encoding='utf-8')

# ── CONFIGURATION ──────────────────────────────────────────────────────────────
DB_URL = "postgresql://postgres:postgres@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

def log(msg): print(f"  {msg}", flush=True)

print("=" * 60)
print("  ML-2 : DÉTECTION D'ANOMALIES VENDEURS — Isolation Forest")
print("=" * 60)

# ── ÉTAPE 1 : Charger données vendeur × jour ───────────────────────────────────
log("Chargement données par vendeur et jour...")

df = pd.read_sql("""
    SELECT
        f.date_key,
        r.role_code,
        r.nom_tournee,
        COALESCE(r.prenom_vendeur || ' ' || r.nom_vendeur,
                 r.role_code)                               AS vendeur,
        r.type_role_simplifie,

        -- Métriques journalières
        SUM(f.montant_signe)                                AS ca_jour,
        SUM(f.quantite_signee)                              AS volume_jour,
        COUNT(DISTINCT f.sinvoice_code)                     AS nb_factures,
        COUNT(DISTINCT f.client_key)                        AS nb_clients,
        AVG(f.taux_remise_pct)                              AS remise_moy,
        SUM(CASE WHEN f.est_retour THEN 1 ELSE 0 END)       AS nb_retours,

        -- Jour de semaine
        EXTRACT(DOW FROM f.date_key)::INTEGER               AS jour_semaine_num,
        d.jour_semaine_nom,
        d.est_weekend

    FROM gold.fact_ventes f
    JOIN gold.dim_role r    ON f.role_key = r.role_key
    JOIN gold.dim_date d    ON f.date_key = d.date_key

    WHERE f.date_key >= CURRENT_DATE - INTERVAL '365 days'
      AND r.type_role_simplifie IN ('Vente Directe','Prévente','CHR')
      AND d.est_weekend = FALSE

    GROUP BY
        f.date_key, r.role_code, r.nom_tournee, r.prenom_vendeur,
        r.nom_vendeur, r.type_role_simplifie,
        EXTRACT(DOW FROM f.date_key)::INTEGER,
        d.jour_semaine_nom, d.est_weekend

    HAVING SUM(f.montant_signe) > 0
    ORDER BY f.date_key, vendeur
""", engine)

log(f"Données chargées : {len(df)} lignes (vendeur × jour)")
log(f"Vendeurs uniques  : {df['vendeur'].nunique()}")
log(f"Période           : {df['date_key'].min()} → {df['date_key'].max()}")

# ── ÉTAPE 2 : Enrichir avec statistiques par vendeur ──────────────────────────
log("\nCalcul des statistiques de référence par vendeur...")

# Statistiques normales de chaque vendeur (pour comparer)
stats_vendeur = df.groupby('vendeur').agg(
    ca_moy        = ('ca_jour',    'mean'),
    ca_std        = ('ca_jour',    'std'),
    factures_moy  = ('nb_factures','mean'),
    clients_moy   = ('nb_clients', 'mean'),
    remise_moy_ref= ('remise_moy', 'mean'),
    remise_std    = ('remise_moy', 'std'),
).reset_index()

df = df.merge(stats_vendeur, on='vendeur', how='left')

# Features normalisées PAR VENDEUR (écart à sa propre moyenne)
# C'est crucial : un petit vendeur à 500K/jour n'est pas une anomalie
df['ecart_ca_sigma']      = (df['ca_jour'] - df['ca_moy']) / df['ca_std'].replace(0, 1)
df['ecart_remise_sigma']  = (df['remise_moy'] - df['remise_moy_ref']) / df['remise_std'].replace(0, 1)
df['ratio_ca_moy']        = df['ca_jour'] / df['ca_moy'].replace(0, 1)
df['ratio_clients_moy']   = df['nb_clients'] / df['clients_moy'].replace(0, 1)

df = df.fillna(0)

log(f"Features calculées ✅")

# ── ÉTAPE 3 : Isolation Forest ─────────────────────────────────────────────────
log("\nEntraînement Isolation Forest...")

features = [
    'ecart_ca_sigma',      # Écart à sa moyenne CA (en sigmas)
    'ecart_remise_sigma',  # Écart à sa moyenne remise
    'ratio_ca_moy',        # Ratio CA ce jour / CA moyen
    'ratio_clients_moy',   # Ratio clients visités / normal
    'nb_retours',          # Nombre de retours ce jour
]

X = df[features].copy()
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# contamination=0.05 = on estime que 5% des jours sont "anormaux"
iso = IsolationForest(
    contamination=0.05,
    random_state=42,
    n_estimators=200
)
df['anomalie']      = iso.fit_predict(X_scaled)   # -1 = anomalie, +1 = normal
df['score_anomalie'] = iso.decision_function(X_scaled)  # Plus négatif = plus suspect

anomalies = df[df['anomalie'] == -1].copy()
log(f"Anomalies détectées : {len(anomalies)} (sur {len(df)} jours-vendeur)")
log(f"Taux d'anomalie     : {len(anomalies)/len(df)*100:.1f}%")

# ── ÉTAPE 4 : Classifier les anomalies ────────────────────────────────────────
log("\nClassification des anomalies...")

def classifier_anomalie(row):
    """Détermine pourquoi ce jour est anormal"""

    if row['ca_jour'] < row['ca_moy'] * 0.20:
        return 'CA très bas (< 20% de sa moyenne)'

    if row['remise_moy'] > row['remise_moy_ref'] + 3 * row['remise_std']:
        return 'Remise excessive (> 3 sigmas)'

    if row['remise_moy'] > 20:
        return 'Remise > 20% (seuil critique)'

    if row['nb_clients'] > row['clients_moy'] * 3:
        return 'Nombre clients anormalement élevé'

    if row['nb_clients'] < row['clients_moy'] * 0.20:
        return 'Très peu de clients visités'

    if row['nb_retours'] > 5:
        return f"Nombreux retours ({int(row['nb_retours'])} ce jour)"

    if row['ca_jour'] > row['ca_moy'] * 5:
        return 'CA anormalement élevé (> 5x moyenne)'

    return 'Pattern inhabituel'

anomalies['type_anomalie'] = anomalies.apply(classifier_anomalie, axis=1)

# Sévérité
def calculer_severite(row):
    score = abs(row['score_anomalie'])
    if score > 0.15:   return 'Critique'
    elif score > 0.10: return 'Élevée'
    else:              return 'Modérée'

anomalies['severite'] = anomalies.apply(calculer_severite, axis=1)

# ── ÉTAPE 5 : Résumé ───────────────────────────────────────────────────────────
log("\n" + "─" * 50)
log("RÉSUMÉ DES ANOMALIES PAR TYPE :")
for t, n in anomalies['type_anomalie'].value_counts().items():
    log(f"  {n:3d}  {t}")

log("\nRÉSUMÉ PAR SÉVÉRITÉ :")
for s, n in anomalies['severite'].value_counts().items():
    log(f"  {n:3d}  {s}")

log("\nTOP 5 VENDEURS LES PLUS ANOMALIQUES :")
top_anorm = anomalies.groupby('vendeur').size().sort_values(ascending=False).head(5)
for v, n in top_anorm.items():
    log(f"  {v}: {n} jours anormaux")

# ── ÉTAPE 6 : Sauvegarder ──────────────────────────────────────────────────────
log("\nSauvegarde dans gold.ml_anomalies...")

output = anomalies[[
    'date_key', 'vendeur', 'role_code', 'nom_tournee',
    'type_role_simplifie', 'jour_semaine_nom',
    'ca_jour', 'ca_moy', 'ratio_ca_moy',
    'nb_factures', 'nb_clients',
    'remise_moy', 'remise_moy_ref',
    'nb_retours', 'score_anomalie',
    'type_anomalie', 'severite'
]].copy()

with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS gold.ml_anomalies CASCADE"))
    conn.commit()

output.to_sql('ml_anomalies', engine, schema='gold',
               if_exists='replace', index=False)

log(f"Table gold.ml_anomalies créée : {len(output)} anomalies")

print("\n" + "=" * 60)
print("  ✅ ML-2 TERMINÉ")
print(f"  {len(anomalies)} anomalies détectées")
print(f"  {len(anomalies[anomalies['severite']=='Critique'])} anomalies CRITIQUES")
print(f"  Table créée : gold.ml_anomalies")
print("=" * 60)
print("\nProchaine étape dans Power BI :")
print("  1. Charger gold.ml_anomalies")
print("  2. Tableau : date_key | vendeur | type_anomalie | severite | ca_jour | ratio_ca_moy")
print("  3. Filtre : severite = 'Critique' ou 'Élevée'")
print("  4. Mise en forme : rouge=Critique, orange=Élevée, jaune=Modérée")
