# 📘 Guide Complet — Intelligent Retail Analytics Platform
## LEMO Nador | Étape par Étape | Du CSV au Dashboard + ML

---

> **Projet** : Conception et Automatisation d'un Pipeline Batch ETL, Data Warehouse et BI avec Prédiction ML pour la Gestion des Stocks et des Ventes
>
> **Données** : 7 fichiers CSV dans `c:\Users\mohamed\lemo_data\Nador\`
>
> **Stack** : Python + PostgreSQL + dbt + Airflow + Power BI + Prophet/XGBoost

---

# 📋 TABLE DES MATIÈRES

1. [PHASE 0 — Setup Environnement](#phase-0)
2. [PHASE 1 — Couche Bronze (Chargement brut)](#phase-1)
3. [PHASE 2 — Couche Silver (Nettoyage dbt)](#phase-2)
4. [PHASE 3 — Couche Gold (Star Schema dbt)](#phase-3)
5. [PHASE 4 — Tests Qualité dbt](#phase-4)
6. [PHASE 5 — Dashboard Power BI](#phase-5)
7. [PHASE 6 — Modèles ML](#phase-6)
8. [PHASE 7 — Orchestration Airflow](#phase-7)
9. [PHASE 8 — Documentation & Livraison](#phase-8)

---

# <a id="phase-0"></a>📦 PHASE 0 — SETUP ENVIRONNEMENT

## 0.1 — Installer PostgreSQL

```powershell
# Télécharger depuis https://www.postgresql.org/download/windows/
# Installer PostgreSQL 16 avec pgAdmin 4
# Pendant l'installation :
#   - Port : 5432
#   - Superuser password : ton_mot_de_passe
#   - Locale : French, Morocco
```

Après installation, ouvrir **pgAdmin** ou un terminal psql :

```sql
-- Créer la base de données du projet
CREATE DATABASE lemo_dw;

-- Se connecter à lemo_dw
\c lemo_dw

-- Créer les 3 schémas Médaillon
CREATE SCHEMA bronze;   -- Données brutes (CSV tel quel)
CREATE SCHEMA silver;   -- Données nettoyées
CREATE SCHEMA gold;     -- Star Schema final (Power BI + ML)
```

## 0.2 — Installer Python et les dépendances

```powershell
# Créer un environnement virtuel
cd c:\Users\mohamed\lemo_data
python -m venv venv
.\venv\Scripts\activate

# Installer les packages
pip install pandas sqlalchemy psycopg2-binary
pip install dbt-postgres
pip install prophet scikit-learn xgboost mlxtend
pip install apache-airflow    # pour la Phase 7
pip install matplotlib seaborn
```

## 0.3 — Initialiser le projet dbt

```powershell
cd c:\Users\mohamed
dbt init lemo_dbt

# Quand dbt demande :
#   database: postgresql
#   host: localhost
#   port: 5432
#   user: postgres
#   password: ton_mot_de_passe
#   dbname: lemo_dw
#   schema: gold
```

Fichier `profiles.yml` résultant (dans `~/.dbt/profiles.yml`) :

```yaml
lemo_dbt:
  target: dev
  outputs:
    dev:
      type: postgres
      host: localhost
      port: 5432
      user: postgres
      password: ton_mot_de_passe
      dbname: lemo_dw
      schema: gold
      threads: 4
```

## 0.4 — Structure du projet

```
c:\Users\mohamed\
├── lemo_data\
│   └── Nador\
│       ├── 01_branch.csv
│       ├── 02_role.csv
│       ├── 03_person.csv
│       ├── 05_clients_nador_final.csv
│       ├── 06_product.csv
│       ├── 09_sinvoice_nador.csv         ← 128 432 lignes
│       └── 10_lines_nador.csv            ← 243 902 lignes
│
├── lemo_dbt\                             ← Projet dbt
│   ├── dbt_project.yml
│   ├── models\
│   │   ├── sources.yml                   ← Déclare les tables bronze
│   │   ├── silver\                       ← Modèles de nettoyage
│   │   └── gold\                         ← Star Schema
│   └── tests\
│
├── lemo_ml\                              ← Scripts ML
│   ├── 01_forecast_prophet.py
│   ├── 02_anomaly_detection.py
│   ├── 03_rfm_segmentation.py
│   ├── 04_churn_prediction.py
│   └── 05_market_basket.py
│
├── lemo_airflow\                         ← DAG Airflow
│   └── dags\
│       └── lemo_nador_pipeline.py
│
└── scripts\
    ├── 00_create_database.sql            ← Script SQL de création
    └── 01_load_bronze.py                 ← Script de chargement CSV
```

---

# <a id="phase-1"></a>🥉 PHASE 1 — COUCHE BRONZE (Chargement Brut)

## Ce que fait cette phase

Bronze = copie exacte des CSV dans PostgreSQL. **Aucune transformation**. On charge les données telles quelles pour avoir une copie sécurisée dans la base.

## 1.1 — Script de chargement complet

Créer le fichier `scripts/01_load_bronze.py` :

```python
"""
Script de chargement des CSV LEMO Nador → PostgreSQL Bronze
Usage: python scripts/01_load_bronze.py
"""
import pandas as pd
from sqlalchemy import create_engine, text
from datetime import datetime
import os

# =====================================================
# CONFIGURATION
# =====================================================
CSV_DIR = r"c:\Users\mohamed\lemo_data\Nador"
DB_URL  = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"

engine = create_engine(DB_URL)

def log(msg):
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}")

# =====================================================
# CHARGEMENT DES 7 FICHIERS
# =====================================================

# ----- 1. BRANCH (agences) -----
log("Chargement 01_branch.csv...")
df_branch = pd.read_csv(
    os.path.join(CSV_DIR, "01_branch.csv"),
    encoding='utf-8-sig'
)
df_branch.to_sql('raw_branch', engine, schema='bronze',
                  if_exists='replace', index=False)
log(f"  → {len(df_branch)} lignes chargées")


# ----- 2. ROLE (tournées / vendeurs) -----
log("Chargement 02_role.csv...")
df_role = pd.read_csv(
    os.path.join(CSV_DIR, "02_role.csv"),
    encoding='utf-8-sig'
)
df_role.to_sql('raw_role', engine, schema='bronze',
                if_exists='replace', index=False)
log(f"  → {len(df_role)} lignes chargées")


# ----- 3. PERSON (commerciaux) -----
log("Chargement 03_person.csv...")
df_person = pd.read_csv(
    os.path.join(CSV_DIR, "03_person.csv"),
    encoding='utf-8-sig'
)
df_person.to_sql('raw_person', engine, schema='bronze',
                  if_exists='replace', index=False)
log(f"  → {len(df_person)} lignes chargées")


# ----- 4. CLIENTS NADOR -----
log("Chargement 05_clients_nador_final.csv...")
df_clients = pd.read_csv(
    os.path.join(CSV_DIR, "05_clients_nador_final.csv"),
    encoding='utf-8-sig'
)
df_clients.to_sql('raw_clients_nador', engine, schema='bronze',
                    if_exists='replace', index=False)
log(f"  → {len(df_clients)} lignes chargées")


# ----- 5. PRODUCTS -----
log("Chargement 06_product.csv...")
df_product = pd.read_csv(
    os.path.join(CSV_DIR, "06_product.csv"),
    encoding='utf-8-sig'
)
df_product.to_sql('raw_product', engine, schema='bronze',
                   if_exists='replace', index=False)
log(f"  → {len(df_product)} lignes chargées")


# ----- 6. SINVOICE NADOR (en-têtes factures) -----
log("Chargement 09_sinvoice_nador.csv... (peut prendre 10-20 sec)")
df_sinvoice = pd.read_csv(
    os.path.join(CSV_DIR, "09_sinvoice_nador.csv"),
    encoding='utf-8-sig',
    dtype={
        'SINVOICE_CODE': str,
        'PARTNER_CODE': str,
        'ROLE_CODE': str,
        'BRANCH_CODE': str,
    }
)
# Convertir date_vente en datetime dès le chargement
df_sinvoice['date_vente'] = pd.to_datetime(
    df_sinvoice['date_vente'], errors='coerce'
)
df_sinvoice.to_sql('raw_sinvoice_nador', engine, schema='bronze',
                     if_exists='replace', index=False)
log(f"  → {len(df_sinvoice)} lignes chargées")


# ----- 7. LINES NADOR (lignes factures) -----
log("Chargement 10_lines_nador.csv... (peut prendre 30-60 sec)")
# Charger par chunks pour éviter les problèmes mémoire
chunk_size = 50000
total = 0

# D'abord supprimer la table si elle existe
with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS bronze.raw_lines_nador"))
    conn.commit()

for i, chunk in enumerate(pd.read_csv(
    os.path.join(CSV_DIR, "10_lines_nador.csv"),
    encoding='utf-8-sig',
    dtype={'SINVOICE_CODE': str, 'PRODUCT_CODE': str},
    chunksize=chunk_size
)):
    chunk.to_sql('raw_lines_nador', engine, schema='bronze',
                  if_exists='append', index=False)
    total += len(chunk)
    log(f"  → Chunk {i+1}: {total:,} lignes chargées...")

log(f"  → TOTAL: {total:,} lignes chargées")

# =====================================================
# VÉRIFICATION
# =====================================================
log("\n=== VÉRIFICATION ===")
with engine.connect() as conn:
    tables = [
        'raw_branch', 'raw_role', 'raw_person',
        'raw_clients_nador', 'raw_product',
        'raw_sinvoice_nador', 'raw_lines_nador'
    ]
    for table in tables:
        result = conn.execute(
            text(f"SELECT COUNT(*) FROM bronze.{table}")
        )
        count = result.scalar()
        log(f"  bronze.{table}: {count:,} lignes")

log("\n✅ Chargement Bronze terminé avec succès!")
```

## 1.2 — Exécuter le chargement

```powershell
cd c:\Users\mohamed\lemo_data
.\venv\Scripts\activate
python scripts/01_load_bronze.py
```

**Résultat attendu :**
```
[17:30:01] Chargement 01_branch.csv...
[17:30:01]   → 5 lignes chargées
[17:30:01] Chargement 02_role.csv...
[17:30:01]   → 92 lignes chargées
[17:30:01] Chargement 03_person.csv...
[17:30:02]   → ~1388 lignes chargées
[17:30:02] Chargement 05_clients_nador_final.csv...
[17:30:02]   → ~2200 lignes chargées
[17:30:02] Chargement 06_product.csv...
[17:30:02]   → 630 lignes chargées
[17:30:03] Chargement 09_sinvoice_nador.csv...
[17:30:15]   → 128,432 lignes chargées
[17:30:15] Chargement 10_lines_nador.csv...
[17:31:05]   → 243,902 lignes chargées

✅ Chargement Bronze terminé avec succès!
```

## 1.3 — Vérification dans pgAdmin

Ouvrir pgAdmin → lemo_dw → Schemas → bronze → Tables. Tu dois voir :

```
bronze.raw_branch           (5 lignes)
bronze.raw_role             (92 lignes)
bronze.raw_person           (~1388 lignes)
bronze.raw_clients_nador    (~2200 lignes)
bronze.raw_product          (630 lignes)
bronze.raw_sinvoice_nador   (128,432 lignes)
bronze.raw_lines_nador      (243,902 lignes)
```

---

# <a id="phase-2"></a>🥈 PHASE 2 — COUCHE SILVER (Nettoyage avec dbt)

## Ce que fait cette phase

Silver = données **nettoyées, typées, filtrées, enrichies**. C'est ici qu'on :
- Convertit les types (string → date, float)
- Supprime les données invalides
- Remplace les NULL par des valeurs par défaut
- Enrichit (ajoute colonne `marque` depuis le nom produit)
- Filtre (garde uniquement Nador, exclut dates aberrantes)

## 2.1 — Déclarer les sources Bronze

Créer `lemo_dbt/models/sources.yml` :

```yaml
version: 2

sources:
  - name: bronze
    database: lemo_dw
    schema: bronze
    tables:
      - name: raw_sinvoice_nador
        description: "En-têtes factures Nador brutes (128K lignes)"
        columns:
          - name: SINVOICE_CODE
            description: "Identifiant unique facture (ex: 528-002591)"

      - name: raw_lines_nador
        description: "Lignes factures Nador brutes (243K lignes)"

      - name: raw_clients_nador
        description: "Clients Nador avec GPS et segmentation"

      - name: raw_product
        description: "Catalogue produits LEMO (630 SKUs)"

      - name: raw_role
        description: "Rôles/tournées/vendeurs (92 entrées)"

      - name: raw_person
        description: "Personnes (commerciaux, livreurs)"

      - name: raw_branch
        description: "Agences/dépôts (5 entrées)"
```

## 2.2 — Configurer dbt_project.yml

Modifier `lemo_dbt/dbt_project.yml` :

```yaml
name: 'lemo_dbt'
version: '1.0.0'

profile: 'lemo_dbt'

model-paths: ["models"]
test-paths: ["tests"]
seed-paths: ["seeds"]

models:
  lemo_dbt:
    silver:
      +schema: silver
      +materialized: view      # Les vues Silver ne stockent rien
    gold:
      +schema: gold
      +materialized: table     # Les tables Gold sont stockées
```

## 2.3 — Modèle Silver : Factures nettoyées

Créer `lemo_dbt/models/silver/stg_invoices.sql` :

```sql
-- models/silver/stg_invoices.sql
-- Nettoie les en-têtes de factures Nador
-- Source : bronze.raw_sinvoice_nador (128K lignes)
-- Nettoyage : dates valides, montants positifs, NULL gérés

{{ config(materialized='view') }}

SELECT
    -- === Clés ===
    TRIM("SINVOICE_CODE")                         AS sinvoice_code,

    -- === Date (convertie + filtrée) ===
    CAST(date_vente AS DATE)                       AS date_vente,

    -- === Clés étrangères ===
    CAST("PARTNER_CODE" AS VARCHAR)                AS partner_code,
    TRIM("ROLE_CODE")                              AS role_code,
    CAST("BRANCH_CODE" AS INTEGER)                 AS branch_code,

    -- === Mesures financières ===
    COALESCE(CAST("AMOUNT" AS DECIMAL(14,2)), 0)       AS montant_ht,
    COALESCE(CAST("DISCOUNT" AS DECIMAL(12,2)), 0)     AS remise,
    COALESCE(CAST("VAT1AMOUNT" AS DECIMAL(12,2)), 0)   AS tva,

    -- === Montants calculés ===
    COALESCE("AMOUNT", 0) - COALESCE("DISCOUNT", 0)    AS montant_net,
    COALESCE("AMOUNT", 0) + COALESCE("VAT1AMOUNT", 0)  AS montant_ttc,

    -- === Type de transaction ===
    CAST(type_facture AS SMALLINT)                 AS type_facture,
    CASE
        WHEN type_facture = 10 THEN FALSE
        WHEN type_facture = 40 THEN TRUE
        ELSE FALSE
    END                                            AS est_retour,

    -- === Taux de remise calculé ===
    CASE
        WHEN COALESCE("AMOUNT", 0) > 0
        THEN ROUND(COALESCE("DISCOUNT",0) / "AMOUNT" * 100, 2)
        ELSE 0
    END                                            AS taux_remise_pct

FROM {{ source('bronze', 'raw_sinvoice_nador') }}

-- === FILTRES DE NETTOYAGE ===
WHERE
    -- Dates valides uniquement (2024-2026)
    date_vente IS NOT NULL
    AND CAST(date_vente AS DATE) >= '2024-01-01'
    AND CAST(date_vente AS DATE) <= '2026-12-31'

    -- Montants valides
    AND COALESCE(CAST("AMOUNT" AS DECIMAL), 0) >= 0

    -- Code facture non vide
    AND "SINVOICE_CODE" IS NOT NULL
    AND TRIM("SINVOICE_CODE") != ''
```

## 2.4 — Modèle Silver : Lignes factures nettoyées

Créer `lemo_dbt/models/silver/stg_lines.sql` :

```sql
-- models/silver/stg_lines.sql
-- Nettoie les lignes de factures Nador
-- Source : bronze.raw_lines_nador (243K lignes)
-- Enrichissement : ajout colonne marque + conditionnement

{{ config(materialized='view') }}

SELECT
    -- === Clés ===
    TRIM("SINVOICE_CODE")              AS sinvoice_code,
    TRIM("PRODUCT_CODE")               AS product_code,

    -- === Produit ===
    TRIM(produit)                      AS nom_produit,

    -- === Mesures ===
    CAST("QUANTITY" AS DECIMAL(12,3))  AS quantite,
    CAST("UNITPRICE" AS DECIMAL(10,3)) AS prix_unitaire,
    CAST(montant AS DECIMAL(14,2))     AS montant_ligne,

    -- === ENRICHISSEMENT : Marque (déduite du nom produit) ===
    CASE
        WHEN UPPER(produit) LIKE '%SIDI ALI%'   THEN 'Sidi Ali'
        WHEN UPPER(produit) LIKE '%SAL %'        THEN 'Sidi Ali'
        WHEN UPPER(produit) LIKE 'SAL %'         THEN 'Sidi Ali'
        WHEN UPPER(produit) LIKE '%OULMES%'      THEN 'Oulmès'
        WHEN UPPER(produit) LIKE 'OUL%'          THEN 'Oulmès'
        WHEN UPPER(produit) LIKE '%BAHIA%'       THEN 'Bahia'
        WHEN UPPER(produit) LIKE '%AIN ATLAS%'   THEN 'Ain Atlas'
        WHEN UPPER(produit) LIKE 'AAT%'          THEN 'Ain Atlas'
        WHEN UPPER(produit) LIKE '%ORANGINA%'    THEN 'Orangina'
        WHEN UPPER(produit) LIKE '%BANGA%'       THEN 'Banga'
        ELSE 'Autre'
    END                                AS marque,

    -- === ENRICHISSEMENT : Conditionnement (depuis le code produit) ===
    -- ex: "43.P4" → "P4", "50847.BT" → "BT"
    SPLIT_PART("PRODUCT_CODE", '.', 2) AS code_conditionnement,

    CASE SPLIT_PART("PRODUCT_CODE", '.', 2)
        WHEN 'P4' THEN '33cl'
        WHEN 'P3' THEN '1.5L'
        WHEN 'P1' THEN '1.5L Promo'
        WHEN 'P5' THEN '50cl'
        WHEN 'P2' THEN '75cl'
        WHEN 'B2' THEN '5L'
        WHEN 'B4' THEN '2L'
        WHEN 'BT' THEN 'Bouteille'
        WHEN 'C1' THEN 'Verre 25cl'
        ELSE 'Autre'
    END                                AS format_produit

FROM {{ source('bronze', 'raw_lines_nador') }}

-- === FILTRES DE NETTOYAGE ===
WHERE
    -- Quantité positive
    CAST("QUANTITY" AS DECIMAL) > 0

    -- Prix positif
    AND CAST("UNITPRICE" AS DECIMAL) > 0

    -- Codes non vides
    AND "SINVOICE_CODE" IS NOT NULL
    AND "PRODUCT_CODE" IS NOT NULL
```

## 2.5 — Modèle Silver : Clients nettoyés

Créer `lemo_dbt/models/silver/stg_clients.sql` :

```sql
-- models/silver/stg_clients.sql
-- Nettoie les clients Nador
-- Source : bronze.raw_clients_nador

{{ config(materialized='view') }}

SELECT
    -- === Identité ===
    CAST("PARTNER_CODE" AS VARCHAR)          AS partner_code,
    TRIM("NAME")                             AS nom_client,
    UPPER(TRIM("CITY"))                      AS ville,
    TRIM("STREETNAME1")                      AS adresse,

    -- === GPS (filtré : pas de 0, pas hors Maroc) ===
    CASE
        WHEN "LATITUDE" BETWEEN 27.0 AND 36.0
         AND "LONGITUDE" BETWEEN -13.0 AND -1.0
        THEN CAST("LATITUDE" AS DECIMAL(10,7))
        ELSE NULL
    END                                      AS latitude,

    CASE
        WHEN "LATITUDE" BETWEEN 27.0 AND 36.0
         AND "LONGITUDE" BETWEEN -13.0 AND -1.0
        THEN CAST("LONGITUDE" AS DECIMAL(10,7))
        ELSE NULL
    END                                      AS longitude,

    -- === Classification ===
    TRIM("PARTNERCATEGORY_CODE")             AS categorie_client,
    COALESCE(TRIM(segment), 'Non classé')    AS segment_rfm,

    -- === Finances ===
    COALESCE("MAXIMUMCREDIT", 0)             AS credit_max,
    COALESCE("CURRENTCREDIT", 0)             AS credit_actuel,
    COALESCE("CURRENTCREDIT", 0) > COALESCE("MAXIMUMCREDIT", 0)
                                             AS credit_depasse,

    -- === Comportement historique ===
    CAST(premiere AS DATE)                   AS date_premiere_achat,
    CAST(derniere AS DATE)                   AS date_dernier_achat,
    COALESCE(nb_factures, 0)                 AS nb_factures_total,
    COALESCE("CA_total", 0)                  AS ca_total_historique,
    COALESCE(recence_jours, 9999)            AS recence_jours,

    -- === Statut actif (achat dans les 30 derniers jours) ===
    CASE
        WHEN COALESCE(recence_jours, 9999) <= 30 THEN TRUE
        ELSE FALSE
    END                                      AS est_actif

FROM {{ source('bronze', 'raw_clients_nador') }}

WHERE
    "PARTNER_CODE" IS NOT NULL
```

## 2.6 — Modèle Silver : Produits nettoyés

Créer `lemo_dbt/models/silver/stg_products.sql` :

```sql
-- models/silver/stg_products.sql
-- Nettoie le catalogue produits
-- Source : bronze.raw_product

{{ config(materialized='view') }}

SELECT
    TRIM("PRODUCT_CODE")                     AS product_code,
    TRIM(produit)                            AS nom_produit,

    -- === Marque (enrichie) ===
    CASE
        WHEN UPPER(produit) LIKE '%SIDI ALI%'   THEN 'Sidi Ali'
        WHEN UPPER(produit) LIKE '%SAL %'        THEN 'Sidi Ali'
        WHEN UPPER(produit) LIKE '%OULMES%'      THEN 'Oulmès'
        WHEN UPPER(produit) LIKE 'OUL%'          THEN 'Oulmès'
        WHEN UPPER(produit) LIKE '%BAHIA%'       THEN 'Bahia'
        WHEN UPPER(produit) LIKE '%AIN ATLAS%'   THEN 'Ain Atlas'
        WHEN UPPER(produit) LIKE 'AAT%'          THEN 'Ain Atlas'
        WHEN UPPER(produit) LIKE '%ORANGINA%'    THEN 'Orangina'
        WHEN UPPER(produit) LIKE '%BANGA%'       THEN 'Banga'
        ELSE 'Autre'
    END                                      AS marque,

    -- === Famille (enrichie) ===
    CASE
        WHEN UPPER(produit) LIKE '%VERRE%'       THEN 'Eau en Verre'
        WHEN UPPER(produit) LIKE '%CLASSIQUE%'   THEN 'Eau Gazeuse'
        WHEN UPPER(produit) LIKE '%ORANGINA%'    THEN 'Jus & Boissons'
        WHEN UPPER(produit) LIKE '%BANGA%'       THEN 'Jus & Boissons'
        WHEN UPPER(produit) LIKE '%TROPICAL%'    THEN 'Jus & Boissons'
        WHEN UPPER(produit) LIKE '%MOJITO%'      THEN 'Jus & Boissons'
        WHEN UPPER(produit) LIKE '%FRUITS%'      THEN 'Jus & Boissons'
        ELSE 'Eau Plate'
    END                                      AS famille_produit,

    -- === Conditionnement ===
    SPLIT_PART("PRODUCT_CODE", '.', 2)       AS code_conditionnement,

    -- === Prix catalogue ===
    CASE
        WHEN "SALESPRICE" >= 999998 THEN NULL     -- Prix invalide
        WHEN "SALESPRICE" <= 0      THEN NULL     -- Prix invalide
        ELSE CAST("SALESPRICE" AS DECIMAL(10,3))
    END                                      AS prix_catalogue,

    -- === Produit actif ? ===
    CASE
        WHEN "SALESPRICE" >= 999998 THEN FALSE
        WHEN "SALESPRICE" <= 0      THEN FALSE
        ELSE TRUE
    END                                      AS est_actif

FROM {{ source('bronze', 'raw_product') }}

WHERE "PRODUCT_CODE" IS NOT NULL
```

## 2.7 — Modèle Silver : Rôles / Vendeurs nettoyés

Créer `lemo_dbt/models/silver/stg_roles.sql` :

```sql
-- models/silver/stg_roles.sql
-- Nettoie les rôles (tournées + vendeurs) et joint les noms des personnes
-- Source : bronze.raw_role + bronze.raw_person

{{ config(materialized='view') }}

SELECT
    r."ROLE_CODE"                             AS role_code,

    -- === Tournée (nettoyer les #NAME? et ------) ===
    CASE
        WHEN r.tournee LIKE '#%'    THEN 'Non définie'
        WHEN r.tournee LIKE '----%' THEN REPLACE(r.tournee, '-------', '')
        ELSE TRIM(r.tournee)
    END                                       AS nom_tournee,

    -- === Catégorie de rôle ===
    r."ROLECATEGORY_CODE"                     AS type_role,

    -- === Branche ===
    CAST(r."BRANCH_CODE" AS INTEGER)          AS branch_code,

    -- === Vendeur (depuis 03_person) ===
    r."PERSON_CODE"                           AS person_code,
    CASE
        WHEN p."FIRSTNAME" = '.' THEN NULL
        ELSE TRIM(p."FIRSTNAME")
    END                                       AS prenom_vendeur,
    TRIM(p.nom)                               AS nom_vendeur,
    p."CELLULARPHONE"                         AS telephone_vendeur,

    -- === Type simplifié (pour filtres dashboard) ===
    CASE
        WHEN r."ROLECATEGORY_CODE" = 'CONVENTIONNEL' THEN 'Vente Directe'
        WHEN r."ROLECATEGORY_CODE" = 'PREVENTE'       THEN 'Prévente'
        WHEN r."ROLECATEGORY_CODE" = 'LIVREUR'        THEN 'Livraison'
        WHEN r."ROLECATEGORY_CODE" = 'CHR'            THEN 'CHR'
        WHEN r."ROLECATEGORY_CODE" = 'AQUALEMO'       THEN 'Aqua'
        WHEN r."ROLECATEGORY_CODE" = 'EMO'            THEN 'Administration'
        ELSE 'Autre'
    END                                       AS type_role_simplifie

FROM {{ source('bronze', 'raw_role') }} r

LEFT JOIN {{ source('bronze', 'raw_person') }} p
    ON r."PERSON_CODE" = p."PERSON_CODE"

-- Filtrer uniquement Nador (BRANCH_CODE = 31)
WHERE CAST(r."BRANCH_CODE" AS INTEGER) = 31
```

## 2.8 — Modèle Silver : Branches nettoyées

Créer `lemo_dbt/models/silver/stg_branches.sql` :

```sql
-- models/silver/stg_branches.sql
{{ config(materialized='view') }}

SELECT
    CAST("BRANCH_CODE" AS INTEGER)    AS branch_code,
    TRIM(nom_depot)                   AS nom_technique,
    TRIM(nom_reel)                    AS nom_commercial,
    TRIM(type_depot)                  AS type_depot,
    TRIM(ville)                       AS ville,
    TRIM(adresse)                     AS adresse

FROM {{ source('bronze', 'raw_branch') }}

WHERE CAST("BRANCH_CODE" AS INTEGER) = 31  -- Nador uniquement
```

## 2.9 — Exécuter la couche Silver

```powershell
cd c:\Users\mohamed\lemo_dbt
dbt run --models silver
```

**Résultat attendu :**
```
Running with dbt=1.8.x
Found 6 models, 0 tests, 0 sources
Concurrency: 4 threads

1 of 6 OK created view silver.stg_invoices     [CREATE VIEW in 0.12s]
2 of 6 OK created view silver.stg_lines        [CREATE VIEW in 0.08s]
3 of 6 OK created view silver.stg_clients      [CREATE VIEW in 0.06s]
4 of 6 OK created view silver.stg_products     [CREATE VIEW in 0.05s]
5 of 6 OK created view silver.stg_roles        [CREATE VIEW in 0.07s]
6 of 6 OK created view silver.stg_branches     [CREATE VIEW in 0.04s]

Finished running 6 view models in 0.42s
Completed successfully
```

---

# <a id="phase-3"></a>🥇 PHASE 3 — COUCHE GOLD (Star Schema avec dbt)

## Ce que fait cette phase

Gold = le **Star Schema final** que Power BI et les modèles ML vont utiliser. C'est la couche métier, optimisée pour l'analyse.

## 3.1 — DIM_DATE (table calendrier)

Créer `lemo_dbt/models/gold/dim_date.sql` :

```sql
-- models/gold/dim_date.sql
-- Dimension DATE : calendrier complet 2024-2026 avec spécificités Maroc

{{ config(materialized='table') }}

WITH dates AS (
    SELECT generate_series(
        '2024-01-01'::date,
        '2026-12-31'::date,
        '1 day'::interval
    )::date AS date_key
)
SELECT
    date_key,
    EXTRACT(YEAR FROM date_key)::INT           AS annee,
    EXTRACT(QUARTER FROM date_key)::INT        AS trimestre,
    EXTRACT(MONTH FROM date_key)::INT          AS mois,
    TO_CHAR(date_key, 'TMMonth')               AS mois_nom,
    EXTRACT(WEEK FROM date_key)::INT           AS semaine_iso,
    EXTRACT(DAY FROM date_key)::INT            AS jour_mois,
    EXTRACT(DOW FROM date_key)::INT            AS jour_semaine_num,
    TO_CHAR(date_key, 'TMDay')                 AS jour_semaine_nom,

    -- Weekend marocain (Samedi-Dimanche pour la distribution FMCG)
    EXTRACT(DOW FROM date_key) IN (0, 6)       AS est_weekend,

    -- Jours fériés marocains fixes
    (EXTRACT(MONTH FROM date_key) = 1  AND EXTRACT(DAY FROM date_key) = 1)  OR
    (EXTRACT(MONTH FROM date_key) = 1  AND EXTRACT(DAY FROM date_key) = 11) OR
    (EXTRACT(MONTH FROM date_key) = 5  AND EXTRACT(DAY FROM date_key) = 1)  OR
    (EXTRACT(MONTH FROM date_key) = 7  AND EXTRACT(DAY FROM date_key) = 30) OR
    (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 14) OR
    (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 20) OR
    (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 21) OR
    (EXTRACT(MONTH FROM date_key) = 11 AND EXTRACT(DAY FROM date_key) = 6)  OR
    (EXTRACT(MONTH FROM date_key) = 11 AND EXTRACT(DAY FROM date_key) = 18)
    AS est_ferie_maroc,

    -- Saison
    CASE
        WHEN EXTRACT(MONTH FROM date_key) IN (6,7,8)    THEN 'Été'
        WHEN EXTRACT(MONTH FROM date_key) IN (9,10,11)   THEN 'Automne'
        WHEN EXTRACT(MONTH FROM date_key) IN (12,1,2)    THEN 'Hiver'
        ELSE 'Printemps'
    END                                        AS saison,

    -- Période Ramadan approximative (à ajuster)
    (date_key BETWEEN '2024-03-11' AND '2024-04-09') OR
    (date_key BETWEEN '2025-03-01' AND '2025-03-29') OR
    (date_key BETWEEN '2026-02-18' AND '2026-03-19')
    AS est_ramadan

FROM dates
```

## 3.2 — DIM_CLIENT

Créer `lemo_dbt/models/gold/dim_client.sql` :

```sql
-- models/gold/dim_client.sql
{{ config(materialized='table') }}

SELECT
    ROW_NUMBER() OVER (ORDER BY partner_code) AS client_key,
    partner_code,
    nom_client,
    ville,
    adresse,
    latitude,
    longitude,
    categorie_client,
    segment_rfm,
    credit_max,
    credit_actuel,
    credit_depasse,
    date_premiere_achat,
    date_dernier_achat,
    nb_factures_total,
    ca_total_historique,
    recence_jours,
    est_actif,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_clients') }}
```

## 3.3 — DIM_PRODUCT

Créer `lemo_dbt/models/gold/dim_product.sql` :

```sql
-- models/gold/dim_product.sql
{{ config(materialized='table') }}

SELECT
    ROW_NUMBER() OVER (ORDER BY product_code) AS product_key,
    product_code,
    nom_produit,
    marque,
    famille_produit,
    code_conditionnement,
    prix_catalogue,
    est_actif,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_products') }}
```

## 3.4 — DIM_ROLE

Créer `lemo_dbt/models/gold/dim_role.sql` :

```sql
-- models/gold/dim_role.sql
{{ config(materialized='table') }}

SELECT
    ROW_NUMBER() OVER (ORDER BY role_code) AS role_key,
    role_code,
    nom_tournee,
    type_role,
    type_role_simplifie,
    person_code,
    prenom_vendeur,
    nom_vendeur,
    telephone_vendeur,
    branch_code,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_roles') }}
```

## 3.5 — DIM_BRANCH

Créer `lemo_dbt/models/gold/dim_branch.sql` :

```sql
-- models/gold/dim_branch.sql
{{ config(materialized='table') }}

SELECT
    branch_code AS branch_key,
    branch_code,
    nom_technique,
    nom_commercial,
    type_depot,
    ville,
    adresse,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_branches') }}
```

## 3.6 — FACT_VENTES ⭐ (la table principale)

Créer `lemo_dbt/models/gold/fact_ventes.sql` :

```sql
-- models/gold/fact_ventes.sql
-- Table de faits principale : 1 ligne = 1 produit vendu sur 1 facture
-- Jointure entre sinvoice (en-tête) et lines (détail produit)

{{ config(materialized='table') }}

SELECT
    -- === Clé surrogate ===
    ROW_NUMBER() OVER (ORDER BY i.date_vente, l.sinvoice_code) AS vente_key,

    -- === FKs vers les dimensions ===
    i.date_vente                            AS date_key,
    c.client_key,
    p.product_key,
    r.role_key,
    b.branch_key,

    -- === Clés naturelles (pour débogage) ===
    l.sinvoice_code,
    i.partner_code,
    l.product_code,
    i.role_code,

    -- === Mesures produit (depuis les lignes) ===
    l.quantite,
    l.prix_unitaire,
    l.montant_ligne,
    l.marque,
    l.format_produit,

    -- === Mesures financières (réparties depuis l'en-tête) ===
    CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.remise * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END                                     AS remise_repartie,

    CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.tva * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END                                     AS tva_repartie,

    -- === Montants nets ===
    l.montant_ligne - CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.remise * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END                                     AS montant_net,

    -- === Taux de remise de la facture ===
    i.taux_remise_pct,

    -- === Type transaction ===
    i.type_facture,
    i.est_retour,

    -- === Metadata ===
    CURRENT_TIMESTAMP                       AS date_chargement

FROM {{ ref('stg_lines') }} l

-- Jointure avec en-têtes factures
INNER JOIN {{ ref('stg_invoices') }} i
    ON l.sinvoice_code = i.sinvoice_code

-- Jointure avec dimensions (LEFT JOIN pour garder les orphelins)
LEFT JOIN {{ ref('dim_client') }} c
    ON i.partner_code = c.partner_code

LEFT JOIN {{ ref('dim_product') }} p
    ON l.product_code = p.product_code

LEFT JOIN {{ ref('dim_role') }} r
    ON i.role_code = r.role_code

LEFT JOIN {{ ref('dim_branch') }} b
    ON i.branch_code = b.branch_key
```

## 3.7 — Exécuter la couche Gold

```powershell
cd c:\Users\mohamed\lemo_dbt

# D'abord Silver (si pas déjà fait)
dbt run --models silver

# Puis Gold
dbt run --models gold
```

**Résultat attendu :**
```
1 of 6 OK created table gold.dim_date      [SELECT 1096 in 0.3s]
2 of 6 OK created table gold.dim_branch    [SELECT 1 in 0.1s]
3 of 6 OK created table gold.dim_client    [SELECT ~2200 in 0.4s]
4 of 6 OK created table gold.dim_product   [SELECT ~630 in 0.2s]
5 of 6 OK created table gold.dim_role      [SELECT ~50 in 0.1s]
6 of 6 OK created table gold.fact_ventes   [SELECT ~243000 in 8.5s]
```

---

# <a id="phase-4"></a>✅ PHASE 4 — TESTS QUALITÉ dbt

## Ce que fait cette phase

dbt teste automatiquement que les données sont **valides, complètes, cohérentes**. Si un test échoue, tu sais qu'il y a un problème de données à corriger.

## 4.1 — Fichier de tests

Créer `lemo_dbt/models/gold/schema.yml` :

```yaml
version: 2

models:
  - name: fact_ventes
    description: "Table de faits principale — 1 ligne = 1 produit sur 1 facture"
    columns:
      - name: date_key
        tests:
          - not_null
      - name: sinvoice_code
        tests:
          - not_null
      - name: quantite
        tests:
          - not_null
      - name: montant_ligne
        tests:
          - not_null

  - name: dim_client
    description: "Dimension clients Nador avec GPS et segmentation RFM"
    columns:
      - name: client_key
        tests:
          - unique
          - not_null
      - name: partner_code
        tests:
          - unique
          - not_null

  - name: dim_product
    description: "Dimension produits avec marque et famille enrichies"
    columns:
      - name: product_key
        tests:
          - unique
          - not_null
      - name: product_code
        tests:
          - unique
          - not_null

  - name: dim_role
    description: "Dimension vendeurs/tournées Nador"
    columns:
      - name: role_key
        tests:
          - unique
          - not_null

  - name: dim_date
    description: "Calendrier 2024-2026 avec jours fériés Maroc et Ramadan"
    columns:
      - name: date_key
        tests:
          - unique
          - not_null
```

## 4.2 — Exécuter les tests

```powershell
dbt test
```

**Résultat attendu :**
```
Running 12 tests...

PASS unique_dim_client_client_key
PASS not_null_dim_client_client_key
PASS unique_dim_client_partner_code
...
PASS not_null_fact_ventes_date_key
PASS not_null_fact_ventes_quantite

Finished running 12 tests in 2.5s
Completed with 0 failures
```

---

# <a id="phase-5"></a>📊 PHASE 5 — DASHBOARD POWER BI

## 5.1 — Connexion Power BI → PostgreSQL

```
1. Ouvrir Power BI Desktop
2. Obtenir des données → Base de données PostgreSQL
3. Serveur : localhost
4. Base de données : lemo_dw
5. Mode : DirectQuery (recommandé) ou Import
6. Sélectionner les tables :
   ✅ gold.fact_ventes
   ✅ gold.dim_date
   ✅ gold.dim_client
   ✅ gold.dim_product
   ✅ gold.dim_role
   ✅ gold.dim_branch
7. Valider les relations (Power BI les détecte automatiquement)
```

## 5.2 — Relations à configurer dans Power BI

```
dim_date.date_key       ←→ fact_ventes.date_key        (1:N)
dim_client.client_key   ←→ fact_ventes.client_key      (1:N)
dim_product.product_key ←→ fact_ventes.product_key     (1:N)
dim_role.role_key       ←→ fact_ventes.role_key         (1:N)
dim_branch.branch_key   ←→ fact_ventes.branch_key      (1:N)
```

## 5.3 — Mesures DAX à créer

```dax
// === KPIs Principaux ===
CA Total = SUM(fact_ventes[montant_ligne])

CA Net = SUM(fact_ventes[montant_net])

Nb Factures = DISTINCTCOUNT(fact_ventes[sinvoice_code])

Nb Clients Actifs = DISTINCTCOUNT(fact_ventes[client_key])

Ticket Moyen = DIVIDE([CA Total], [Nb Factures], 0)

Volume Total = SUM(fact_ventes[quantite])

Taux Remise = DIVIDE(SUM(fact_ventes[remise_repartie]), [CA Total], 0)

// === Comparaison N-1 ===
CA N-1 = CALCULATE([CA Total], SAMEPERIODLASTYEAR(dim_date[date_key]))

Croissance YoY = DIVIDE([CA Total] - [CA N-1], [CA N-1], 0)

// === Retours ===
Nb Retours = CALCULATE(
    DISTINCTCOUNT(fact_ventes[sinvoice_code]),
    fact_ventes[est_retour] = TRUE
)

Taux Retour = DIVIDE([Nb Retours], [Nb Factures], 0)
```

## 5.4 — Structure des 6 pages du dashboard

### Page 1 — Vue Exécutive
- **Cards** : CA Total, CA Net, Croissance YoY%, Ticket Moyen, Nb Factures
- **Line Chart** : CA mensuel 2024 vs 2025 vs 2026
- **Donut** : Mix marques (Sidi Ali, Oulmès, Bahia, Ain Atlas)
- **Filtre** : Année, Mois, Marque

### Page 2 — Performance Commerciale
- **Table** : ROLE_CODE | Vendeur | CA | Clients | Remise% | Retours
- **Bar Chart** : CA par vendeur (classé décroissant)
- **Heatmap** : CA par jour de semaine × vendeur
- **Filtre** : Type de rôle (Conventionnel, CHR, Prévente)

### Page 3 — Analyse Clients
- **Pie Chart** : Segmentation RFM (VIP, Fidèle, À risque, Perdu)
- **Carte GPS** : Clients Nador (couleur = segment, taille = CA)
- **Table** : Top 20 clients par CA
- **Cards** : Clients actifs, Nouveaux, Perdus, Taux rétention

### Page 4 — Analyse Produits
- **Pareto** : Top 20 produits (CA cumulé 80/20)
- **Treemap** : CA par marque → famille → produit
- **Line Chart** : Évolution CA par marque (saisonnalité visible)
- **Table** : SKU | Volume | CA | Part% | Tendance

### Page 5 — Prédictions ML
- **Line Chart** : Forecast Prophet 30 jours (avec intervalle confiance)
- **Table rouge** : Clients churn > 60% probabilité
- **Table** : Stock optimal par SKU (J+7, J+14)
- **Cards** : CA prévu demain, CA prévu semaine

### Page 6 — Alertes Opérationnelles
- **Table** : Anomalies détectées (vendeur, type, sévérité)
- **Table** : Crédits clients dépassés
- **Table** : Clients inactifs > 30 jours
- **KPI** : Taux retour ce mois vs moyenne

---

# <a id="phase-6"></a>🤖 PHASE 6 — MODÈLES ML

## 6.1 — ML-1 : Forecasting CA (Prophet)

Créer `lemo_ml/01_forecast_prophet.py` :

```python
"""
ML-1 : Prévision du CA quotidien avec Facebook Prophet
Input  : gold.fact_ventes (agrégé par jour)
Output : gold.ml_forecast_ca (prédictions 30 jours)
"""
import pandas as pd
from prophet import Prophet
from sqlalchemy import create_engine
import warnings
warnings.filterwarnings('ignore')

DB_URL = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

# 1. Charger les données agrégées par jour
print("Chargement des données...")
df = pd.read_sql("""
    SELECT
        date_key AS ds,
        SUM(montant_ligne) AS y
    FROM gold.fact_ventes
    WHERE est_retour = FALSE
    GROUP BY date_key
    ORDER BY date_key
""", engine)

print(f"Données : {len(df)} jours ({df['ds'].min()} → {df['ds'].max()})")

# 2. Configurer Prophet pour FMCG eau minérale Maroc
model = Prophet(
    seasonality_mode='multiplicative',   # Été = multiplicatif pour eau
    yearly_seasonality=True,             # Saisonnalité annuelle
    weekly_seasonality=True,             # Lundi-Samedi = jours de livraison
    daily_seasonality=False,             # Pas de granularité horaire
    changepoint_prior_scale=0.05         # Stabilité des tendances
)

# Ajouter Ramadan comme événement spécial
ramadan = pd.DataFrame({
    'holiday': 'ramadan',
    'ds': pd.to_datetime([
        '2024-03-11', '2024-03-18', '2024-03-25', '2024-04-01',
        '2025-03-01', '2025-03-08', '2025-03-15', '2025-03-22',
        '2026-02-18', '2026-02-25', '2026-03-04', '2026-03-11'
    ]),
    'lower_window': 0,
    'upper_window': 6,
})
model = Prophet(
    seasonality_mode='multiplicative',
    yearly_seasonality=True,
    weekly_seasonality=True,
    holidays=ramadan
)

# 3. Entraîner le modèle
print("Entraînement Prophet...")
model.fit(df)

# 4. Prédire 30 jours
future = model.make_future_dataframe(periods=30)
forecast = model.predict(future)

# 5. Sauvegarder les prédictions dans PostgreSQL
forecast_output = forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail(30)
forecast_output.columns = ['date_prevision', 'ca_prevu', 'ca_min', 'ca_max']
forecast_output.to_sql('ml_forecast_ca', engine,
                        schema='gold', if_exists='replace', index=False)
print(f"✅ Forecast sauvegardé : {len(forecast_output)} jours")

# 6. Sauvegarder le graphique
fig = model.plot(forecast)
fig.savefig('lemo_ml/forecast_ca.png', dpi=150, bbox_inches='tight')
print("📊 Graphique sauvegardé : lemo_ml/forecast_ca.png")

# 7. Afficher les composantes saisonnières
fig2 = model.plot_components(forecast)
fig2.savefig('lemo_ml/forecast_components.png', dpi=150, bbox_inches='tight')
print("📊 Composantes sauvegardées : lemo_ml/forecast_components.png")
```

## 6.2 — ML-2 : Détection d'Anomalies (Isolation Forest)

Créer `lemo_ml/02_anomaly_detection.py` :

```python
"""
ML-2 : Détection d'anomalies dans les ventes quotidiennes par vendeur
Input  : gold.fact_ventes (agrégé par jour × vendeur)
Output : gold.ml_anomalies
"""
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sqlalchemy import create_engine

DB_URL = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

# 1. Charger données par vendeur × jour (90 derniers jours)
df = pd.read_sql("""
    SELECT
        f.date_key,
        r.role_code,
        r.nom_tournee,
        COALESCE(r.prenom_vendeur || ' ' || r.nom_vendeur, r.role_code) AS vendeur,
        SUM(f.montant_ligne) AS ca_jour,
        SUM(f.quantite) AS volume_jour,
        COUNT(DISTINCT f.sinvoice_code) AS nb_factures,
        COUNT(DISTINCT f.client_key) AS nb_clients,
        AVG(f.taux_remise_pct) AS remise_moy
    FROM gold.fact_ventes f
    JOIN gold.dim_role r ON f.role_key = r.role_key
    WHERE f.est_retour = FALSE
      AND f.date_key >= CURRENT_DATE - INTERVAL '90 days'
      AND r.type_role IN ('CONVENTIONNEL', 'CHR')
    GROUP BY f.date_key, r.role_code, r.nom_tournee,
             r.prenom_vendeur, r.nom_vendeur
""", engine)

print(f"Données : {len(df)} lignes vendeur×jour")

# 2. Features pour Isolation Forest
features = ['ca_jour', 'volume_jour', 'nb_factures', 'nb_clients', 'remise_moy']
X = df[features].fillna(0)
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# 3. Modèle (5% de contamination = 5% des jours sont anormaux)
iso = IsolationForest(contamination=0.05, random_state=42, n_estimators=200)
df['anomalie'] = iso.fit_predict(X_scaled)
df['score_anomalie'] = iso.decision_function(X_scaled)

# anomalie = -1 → anormal, +1 → normal
anomalies = df[df['anomalie'] == -1].copy()
anomalies['type_anomalie'] = anomalies.apply(lambda row:
    'CA anormalement bas' if row['ca_jour'] < df['ca_jour'].quantile(0.1)
    else 'CA anormalement haut' if row['ca_jour'] > df['ca_jour'].quantile(0.95)
    else 'Remise excessive' if row['remise_moy'] > 20
    else 'Pattern inhabituel',
    axis=1
)

# 4. Sauvegarder
anomalies.to_sql('ml_anomalies', engine,
                   schema='gold', if_exists='replace', index=False)
print(f"✅ {len(anomalies)} anomalies détectées et sauvegardées")
```

## 6.3 — ML-3 : Segmentation RFM (K-Means)

Créer `lemo_ml/03_rfm_segmentation.py` :

```python
"""
ML-3 : Segmentation clients par RFM + K-Means
Input  : gold.fact_ventes + gold.dim_client
Output : Mise à jour gold.dim_client.segment_rfm
"""
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sqlalchemy import create_engine

DB_URL = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

# 1. Calculer RFM depuis les ventes
df_rfm = pd.read_sql("""
    SELECT
        c.client_key,
        c.partner_code,
        c.nom_client,

        -- Recency : jours depuis dernier achat
        CURRENT_DATE - MAX(f.date_key) AS recence,

        -- Frequency : nombre de factures / mois
        COUNT(DISTINCT f.sinvoice_code)::FLOAT /
            GREATEST(1, EXTRACT(MONTH FROM AGE(MAX(f.date_key), MIN(f.date_key))))
            AS frequence_mensuelle,

        -- Monetary : CA total
        SUM(f.montant_ligne) AS monetaire,

        -- Bonus : nombre de produits distincts
        COUNT(DISTINCT f.product_key) AS nb_produits_distincts

    FROM gold.dim_client c
    JOIN gold.fact_ventes f ON c.client_key = f.client_key
    WHERE f.est_retour = FALSE
      AND f.date_key >= CURRENT_DATE - INTERVAL '12 months'
    GROUP BY c.client_key, c.partner_code, c.nom_client
    HAVING COUNT(DISTINCT f.sinvoice_code) >= 2  -- au moins 2 factures
""", engine)

print(f"Clients avec données RFM : {len(df_rfm)}")

# 2. Normaliser
features = ['recence', 'frequence_mensuelle', 'monetaire', 'nb_produits_distincts']
X = df_rfm[features].fillna(0)
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# 3. K-Means (5 clusters)
kmeans = KMeans(n_clusters=5, random_state=42, n_init=10)
df_rfm['cluster'] = kmeans.fit_predict(X_scaled)

# 4. Nommer les clusters en fonction des centroïdes
cluster_summary = df_rfm.groupby('cluster').agg({
    'recence': 'mean',
    'frequence_mensuelle': 'mean',
    'monetaire': 'mean'
}).sort_values('monetaire', ascending=False)

# Le cluster avec le plus de CA = VIP, etc.
cluster_names = {}
ordered = cluster_summary.index.tolist()
labels = ['VIP', 'Fidèle', 'Régulier', 'À risque', 'Perdu']
for i, cluster_id in enumerate(ordered):
    cluster_names[cluster_id] = labels[i]

df_rfm['segment_ml'] = df_rfm['cluster'].map(cluster_names)

# 5. Sauvegarder
df_rfm[['client_key', 'partner_code', 'nom_client', 'recence',
         'frequence_mensuelle', 'monetaire', 'nb_produits_distincts',
         'cluster', 'segment_ml']].to_sql(
    'ml_rfm_segments', engine, schema='gold',
    if_exists='replace', index=False
)

print(f"✅ Segments sauvegardés :")
print(df_rfm['segment_ml'].value_counts())
```

## 6.4 — ML-4 : Prédiction Churn (XGBoost)

Créer `lemo_ml/04_churn_prediction.py` :

```python
"""
ML-4 : Prédiction du churn client avec XGBoost
Input  : gold.fact_ventes (comportement 90j et 30j)
Output : gold.ml_churn_predictions
"""
import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from sqlalchemy import create_engine

DB_URL = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

# 1. Construire le dataset d'entraînement
# Fenêtre d'observation : 90 jours avant la date de référence
# Fenêtre de prédiction : 30 jours après
# Churn = aucun achat dans les 30 jours suivants

df = pd.read_sql("""
    WITH base AS (
        SELECT
            c.client_key,
            c.partner_code,

            -- Features 90 derniers jours
            COUNT(DISTINCT CASE WHEN f.date_key >= CURRENT_DATE - 120
                                 AND f.date_key <  CURRENT_DATE - 30
                            THEN f.sinvoice_code END) AS nb_factures_90j,

            COALESCE(SUM(CASE WHEN f.date_key >= CURRENT_DATE - 120
                              AND f.date_key <  CURRENT_DATE - 30
                         THEN f.montant_ligne END), 0) AS ca_90j,

            COALESCE(AVG(CASE WHEN f.date_key >= CURRENT_DATE - 120
                              AND f.date_key <  CURRENT_DATE - 30
                         THEN f.taux_remise_pct END), 0) AS remise_moy_90j,

            COUNT(DISTINCT CASE WHEN f.date_key >= CURRENT_DATE - 120
                                 AND f.date_key <  CURRENT_DATE - 30
                            THEN f.product_key END) AS nb_produits_90j,

            -- Label : a-t-il acheté dans les 30 derniers jours ?
            COUNT(DISTINCT CASE WHEN f.date_key >= CURRENT_DATE - 30
                            THEN f.sinvoice_code END) AS factures_30j

        FROM gold.dim_client c
        LEFT JOIN gold.fact_ventes f ON c.client_key = f.client_key
            AND f.est_retour = FALSE
        GROUP BY c.client_key, c.partner_code
        HAVING COUNT(DISTINCT CASE WHEN f.date_key >= CURRENT_DATE - 120
                                    AND f.date_key < CURRENT_DATE - 30
                               THEN f.sinvoice_code END) >= 2
    )
    SELECT *,
        CASE WHEN factures_30j = 0 THEN 1 ELSE 0 END AS churn
    FROM base
""", engine)

print(f"Dataset : {len(df)} clients, Churn rate : {df['churn'].mean():.1%}")

# 2. Features et label
features = ['nb_factures_90j', 'ca_90j', 'remise_moy_90j', 'nb_produits_90j']
X = df[features]
y = df['churn']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 3. Modèle XGBoost
model = xgb.XGBClassifier(
    n_estimators=100,
    max_depth=5,
    learning_rate=0.1,
    scale_pos_weight=len(y[y==0]) / max(1, len(y[y==1])),  # Gère le déséquilibre
    random_state=42
)
model.fit(X_train, y_train)

# 4. Évaluation
y_pred = model.predict(X_test)
print("\n=== Rapport de Classification ===")
print(classification_report(y_test, y_pred, target_names=['Actif', 'Churned']))

# 5. Prédire pour tous les clients
df['proba_churn'] = model.predict_proba(X[features])[:, 1]
df['risque_churn'] = pd.cut(df['proba_churn'],
    bins=[0, 0.3, 0.6, 1.0],
    labels=['Faible', 'Moyen', 'Élevé']
)

# 6. Sauvegarder
output = df[['client_key', 'partner_code', 'nb_factures_90j', 'ca_90j',
             'proba_churn', 'risque_churn', 'churn']]
output.to_sql('ml_churn_predictions', engine,
               schema='gold', if_exists='replace', index=False)

print(f"\n✅ Prédictions sauvegardées")
print(f"   🔴 Risque élevé : {len(df[df['risque_churn']=='Élevé'])} clients")
print(f"   🟡 Risque moyen : {len(df[df['risque_churn']=='Moyen'])} clients")
print(f"   🟢 Risque faible : {len(df[df['risque_churn']=='Faible'])} clients")
```

## 6.5 — ML-5 : Market Basket Analysis (Apriori)

Créer `lemo_ml/05_market_basket.py` :

```python
"""
ML-5 : Analyse du panier d'achat (quels produits sont achetés ensemble ?)
Input  : gold.fact_ventes
Output : gold.ml_product_rules
"""
import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
from sqlalchemy import create_engine

DB_URL = "postgresql://postgres:ton_mot_de_passe@localhost:5432/lemo_dw"
engine = create_engine(DB_URL)

# 1. Matrice facture × marque (simplification par marque, pas SKU)
df = pd.read_sql("""
    SELECT sinvoice_code, marque, SUM(quantite) AS qty
    FROM gold.fact_ventes
    WHERE est_retour = FALSE AND marque != 'Autre'
    GROUP BY sinvoice_code, marque
""", engine)

basket = df.pivot_table(index='sinvoice_code', columns='marque',
                         values='qty', aggfunc='sum', fill_value=0)
basket = basket.map(lambda x: 1 if x > 0 else 0)

print(f"Matrice : {basket.shape[0]} factures × {basket.shape[1]} marques")

# 2. Itemsets fréquents
frequent = apriori(basket, min_support=0.05, use_colnames=True)

# 3. Règles d'association
rules = association_rules(frequent, metric='lift', min_threshold=1.1)
rules = rules.sort_values('lift', ascending=False)

print(f"\n=== Top Règles d'Association ===")
for _, r in rules.head(10).iterrows():
    ant = ', '.join(list(r['antecedents']))
    con = ', '.join(list(r['consequents']))
    print(f"  SI {ant} → ALORS {con}  (confiance={r['confidence']:.0%}, lift={r['lift']:.2f})")

# 4. Sauvegarder
rules_output = rules.copy()
rules_output['antecedents'] = rules_output['antecedents'].apply(lambda x: ', '.join(list(x)))
rules_output['consequents'] = rules_output['consequents'].apply(lambda x: ', '.join(list(x)))
rules_output.to_sql('ml_product_rules', engine,
                      schema='gold', if_exists='replace', index=False)

print(f"\n✅ {len(rules)} règles sauvegardées")
```

---

# <a id="phase-7"></a>🔄 PHASE 7 — ORCHESTRATION AIRFLOW

## Ce que fait cette phase

Airflow automatise TOUT le pipeline pour qu'il s'exécute **chaque matin à 6h00 sans intervention humaine**.

## 7.1 — Installer et configurer Airflow

```powershell
# Dans WSL (Windows Subsystem for Linux) — recommandé pour Airflow
pip install apache-airflow==2.8.0

# Initialiser la base Airflow
airflow db init

# Créer un utilisateur admin
airflow users create \
    --username admin \
    --password admin \
    --firstname Mohamed \
    --lastname Lemo \
    --role Admin \
    --email mohamed@lemo.ma
```

## 7.2 — Le DAG complet

Créer `lemo_airflow/dags/lemo_nador_pipeline.py` :

```python
"""
DAG Airflow — Pipeline ETL quotidien LEMO Nador
Exécution : Chaque jour à 06h00 (Lundi-Samedi)
"""
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
from airflow.utils.dates import days_ago
from datetime import timedelta

default_args = {
    'owner': 'mohamed',
    'retries': 2,
    'retry_delay': timedelta(minutes=5),
}

with DAG(
    dag_id='lemo_nador_daily',
    default_args=default_args,
    description='Pipeline ETL complet LEMO Nador',
    schedule_interval='0 6 * * 1-6',  # 6h00 Lundi-Samedi
    start_date=days_ago(1),
    catchup=False,
    tags=['lemo', 'nador', 'production']
) as dag:

    # Étape 1 — Charger CSV → Bronze
    t1 = BashOperator(
        task_id='load_csv_to_bronze',
        bash_command='cd /home/mohamed/lemo_data && python scripts/01_load_bronze.py'
    )

    # Étape 2 — dbt Silver (nettoyage)
    t2 = BashOperator(
        task_id='dbt_silver',
        bash_command='cd /home/mohamed/lemo_dbt && dbt run --models silver'
    )

    # Étape 3 — dbt Gold (star schema)
    t3 = BashOperator(
        task_id='dbt_gold',
        bash_command='cd /home/mohamed/lemo_dbt && dbt run --models gold'
    )

    # Étape 4 — Tests qualité
    t4 = BashOperator(
        task_id='dbt_test',
        bash_command='cd /home/mohamed/lemo_dbt && dbt test'
    )

    # Étape 5 — ML Forecast
    t5 = BashOperator(
        task_id='ml_prophet',
        bash_command='python /home/mohamed/lemo_ml/01_forecast_prophet.py'
    )

    # Étape 6 — ML Anomalies
    t6 = BashOperator(
        task_id='ml_anomalies',
        bash_command='python /home/mohamed/lemo_ml/02_anomaly_detection.py'
    )

    # Étape 7 — ML Segmentation (hebdomadaire seulement)
    t7 = BashOperator(
        task_id='ml_rfm',
        bash_command='python /home/mohamed/lemo_ml/03_rfm_segmentation.py'
    )

    # DÉPENDANCES (ordre d'exécution)
    t1 >> t2 >> t3 >> t4 >> [t5, t6, t7]
```

## 7.3 — Lancer Airflow

```powershell
# Terminal 1 : Lancer le scheduler
airflow scheduler

# Terminal 2 : Lancer le webserver
airflow webserver --port 8080

# Ouvrir http://localhost:8080 dans le navigateur
# Login : admin / admin
# Activer le DAG "lemo_nador_daily"
```

---

# <a id="phase-8"></a>📝 PHASE 8 — DOCUMENTATION & LIVRAISON

## 8.1 — Générer la documentation dbt

```powershell
cd c:\Users\mohamed\lemo_dbt

# Générer le site de documentation
dbt docs generate

# Ouvrir dans le navigateur
dbt docs serve
```

Cela ouvre un site web local avec :
- Schéma de toutes les tables et colonnes
- Lineage visuel (quel CSV → quelle table Gold)
- Résultats des tests

## 8.2 — Structure finale du projet

```
intelligent-retail-analytics-lemo/
│
├── README.md                        ← Description projet + screenshots
│
├── scripts/
│   ├── 00_create_database.sql       ← Création DB + schemas
│   └── 01_load_bronze.py            ← Chargement CSV → PostgreSQL
│
├── lemo_dbt/                        ← Projet dbt complet
│   ├── dbt_project.yml
│   ├── models/
│   │   ├── sources.yml
│   │   ├── silver/
│   │   │   ├── stg_invoices.sql
│   │   │   ├── stg_lines.sql
│   │   │   ├── stg_clients.sql
│   │   │   ├── stg_products.sql
│   │   │   ├── stg_roles.sql
│   │   │   └── stg_branches.sql
│   │   └── gold/
│   │       ├── schema.yml           ← Tests qualité
│   │       ├── dim_date.sql
│   │       ├── dim_client.sql
│   │       ├── dim_product.sql
│   │       ├── dim_role.sql
│   │       ├── dim_branch.sql
│   │       └── fact_ventes.sql      ← ⭐ Table centrale
│   └── target/                      ← Compilé par dbt
│
├── lemo_ml/
│   ├── 01_forecast_prophet.py       ← ML-1 : Prévision CA
│   ├── 02_anomaly_detection.py      ← ML-2 : Anomalies
│   ├── 03_rfm_segmentation.py       ← ML-3 : Segments clients
│   ├── 04_churn_prediction.py       ← ML-4 : Churn
│   ├── 05_market_basket.py          ← ML-5 : Panier d'achat
│   ├── forecast_ca.png              ← Graphique forecast
│   └── forecast_components.png
│
├── lemo_airflow/
│   └── dags/
│       └── lemo_nador_pipeline.py   ← DAG orchestration
│
├── powerbi/
│   └── lemo_dashboard.pbix          ← Dashboard Power BI
│
├── docs/
│   ├── architecture.md              ← Schéma d'architecture
│   ├── data_dictionary.md           ← Dictionnaire de données
│   └── rapport_stage.docx           ← Rapport de stage
│
└── data/                            ← Les 7 CSV source (Nador/)
```

## 8.3 — Checklist finale avant soutenance

```
✅ Base PostgreSQL lemo_dw opérationnelle
✅ 3 schemas créés (bronze / silver / gold)
✅ 7 tables Bronze chargées
✅ 6 vues Silver (nettoyées)
✅ 6 tables Gold (Star Schema)
✅ Tests dbt passent tous (0 erreurs)
✅ Dashboard Power BI 6 pages connecté
✅ ML-1 Prophet : forecast 30 jours sauvegardé
✅ ML-2 Isolation Forest : anomalies détectées
✅ ML-3 K-Means : segments RFM calculés
✅ ML-4 XGBoost : probabilité churn par client
✅ ML-5 Apriori : règles d'association produits
✅ DAG Airflow fonctionnel (6h00 chaque matin)
✅ Documentation dbt générée
✅ README professionnel avec screenshots
✅ Rapport de stage finalisé
```
