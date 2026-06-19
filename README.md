# BI & Data Warehouse — LEMO Nador (Sidi Ali / Oulmès)

> Projet de Business Intelligence : conception d'un **Data Warehouse** et d'une **plateforme décisionnelle** (ETL · modélisation dimensionnelle · Power BI · Machine Learning) pour l'analyse des ventes du distributeur **LEMO** sur l'agence de **Nador** (BRANCH_CODE = 31), période **2024–2026**.

Université Abdelmalek Essaâdi — Faculté des Sciences et Techniques de Tanger · Département Génie Informatique · Filière TTIA1.

---

## 🎯 Objectif

Transformer des extractions brutes du système de gestion (128 430 factures · 243 900 lignes · 2 570 clients · 629 produits · 66 vendeurs) en un entrepôt de données fiable, puis le valoriser par un tableau de bord décisionnel et des modèles prédictifs.

## 🏗️ Architecture — pipeline médaillon

```
7 CSV  →  BRONZE (raw)  →  SILVER (vues)  →  GOLD (star schema)  →  Power BI & ML
 sources    copie brute      nettoyage         faits + dimensions     restitution
            (pandas)         (dbt views)        (dbt tables)           (DAX / Python)
```

- **Bronze** : copie fidèle des CSV dans PostgreSQL (traçabilité, rejouabilité).
- **Silver** : 6 vues de nettoyage / normalisation (typage, retours signés, GPS validés, prix sentinelles…).
- **Gold** : schéma en étoile — 1 table de faits `fact_ventes` + 5 dimensions (`dim_date`, `dim_client`, `dim_product`, `dim_role`, `dim_branch`).

## 🧰 Stack technique

| Composant | Technologie |
|---|---|
| Base de données | PostgreSQL (`lemo_dw`) |
| Ingestion | Python · pandas · SQLAlchemy |
| Transformation | **dbt** (vues + tables, tests, lineage) |
| Restitution | Power BI (mesures DAX) |
| Prévision | Facebook Prophet |
| Détection d'anomalies | scikit-learn (Isolation Forest) |

## 📂 Structure du dépôt

```
.
├── 01_load_bronze.py        # Ingestion CSV → Bronze (PostgreSQL)
├── _build_mapping.py        # Construction du référentiel produit
├── lemo_dbt/                # Projet dbt (Analytics Engineering)
│   ├── models/
│   │   ├── silver/          # 6 vues de staging
│   │   └── gold/            # 5 dimensions + fact_ventes + schema.yml (tests)
│   ├── seeds/               # Référentiel produit (product_mapping)
│   └── dbt_project.yml
├── lemo_ml/                 # Modèles ML
│   ├── 01_forecast_prophet.py     # Prévision du CA à 30 jours
│   └── 02_anomaly_detection.py    # Détection d'anomalies vendeurs
├── BI/                      # Livrables : rapport, présentation, schémas
└── ANALYSE_PROJET_NADOR.md  # Audit & feuille de route
```

## ▶️ Exécution du pipeline

```bash
# 1) Ingestion : CSV → Bronze
python 01_load_bronze.py

# 2) Transformation : Silver (vues) + Gold (tables)
cd lemo_dbt
dbt seed        # référentiel produit
dbt run         # construit silver puis gold
dbt test        # contrôle qualité (gate)

# 3) Machine Learning (consomme le Gold)
python lemo_ml/01_forecast_prophet.py
python lemo_ml/02_anomaly_detection.py

# 4) Power BI : actualiser le modèle
```

## ✅ Gouvernance & qualité

Tests dbt automatisés : `unique`, `not_null`, `relationships` (intégrité des FK), `accepted_values` (listes fermées).

## 📊 Résultats clés

- CA total ≈ **155,9 M DH** · croissance YoY **+15 %**
- Mix-marques : Sidi Ali **48,9 %** du CA
- Prévision **≈ 6,86 M DH** sur 30 jours (Prophet)
- **26** jours-vendeur anormaux détectés (Isolation Forest)

---

> ⚠️ Les fichiers de **données sources (CSV)** ne sont pas publiés (données privées du distributeur). Seuls le code, la modélisation et la documentation sont versionnés.

*Réalisé par : BOUAZZA Mohamed · EL KAJDOUHI Mohamed Ayman · Takie eddine El Attari · EDDIAZ Louai · CHICHAOUI Oussama — Encadré par : Pr. Mme Salma Chrit.*
