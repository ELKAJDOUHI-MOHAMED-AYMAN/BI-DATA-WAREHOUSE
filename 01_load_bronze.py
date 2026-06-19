# -*- coding: utf-8 -*-
"""
Script de chargement des CSV LEMO Nador -> PostgreSQL Bronze
Chemins adaptes : c:\\Users\\mohamed\\Documents\\Nador\\
Password PostgreSQL : postgres
Usage: python 01_load_bronze.py
"""
import pandas as pd
from sqlalchemy import create_engine, text
from datetime import datetime
import os
import sys

# Forcer UTF-8
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# =====================================================
# CONFIGURATION — MODIFIE SI BESOIN
# =====================================================
CSV_DIR = r"c:\Users\mohamed\Documents\Nador"
DB_URL  = "postgresql://postgres:postgres@localhost:5432/lemo_dw"

engine = create_engine(DB_URL)

def log(msg):
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)

# =====================================================
# FONCTION HELPER — DROP CASCADE + RELOAD
# =====================================================
def drop_cascade_and_load(df, table_name, schema='bronze'):
    """
    Pourquoi cette fonction ?
    ─────────────────────────
    pandas to_sql(if_exists='replace') génère un simple :
        DROP TABLE bronze.raw_xxx

    PostgreSQL refuse car les vues Silver dépendent des tables Bronze :
        silver.stg_branches dépend de bronze.raw_branch
        silver.stg_invoices dépend de bronze.raw_sinvoice_nador
        etc.

    Solution : on drop NOUS-MEMES avec CASCADE avant que pandas essaie.
        DROP TABLE IF EXISTS bronze.raw_xxx CASCADE
        → supprime la table ET les vues Silver qui en dépendent
        → pandas peut ensuite recréer la table proprement
        → dbt run --select silver recréera les vues Silver après

    Séquence exacte :
        1. DROP TABLE IF EXISTS bronze.raw_xxx CASCADE  ← nous (avec CASCADE)
        2. pandas CREATE TABLE bronze.raw_xxx           ← pandas (table vide)
        3. pandas INSERT INTO bronze.raw_xxx ...        ← pandas (données)
        4. dbt run --select silver                      ← recrée les vues Silver
    """
    with engine.connect() as conn:
        conn.execute(text(f"DROP TABLE IF EXISTS {schema}.{table_name} CASCADE"))
        conn.commit()
        # Après le DROP CASCADE :
        # - bronze.raw_xxx n'existe plus
        # - silver.stg_xxx (vue dépendante) n'existe plus non plus
        # pandas va maintenant recréer bronze.raw_xxx sans conflit

    df.to_sql(table_name, engine, schema=schema, if_exists='replace', index=False)
    # if_exists='replace' : pandas fait DROP TABLE IF EXISTS (no-op, déjà droppé)
    #                       puis CREATE TABLE + INSERT

# =====================================================
# CONNEXION
# =====================================================
log("Connexion a PostgreSQL...")
try:
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    log("  -> Connexion OK !")
except Exception as e:
    log(f"  -> ERREUR connexion: {e}")
    log("  -> Verifie que PostgreSQL est en marche et que le mot de passe est 'postgres'")
    sys.exit(1)

# =====================================================
# 1. BRANCH (agences)
# =====================================================
log("Chargement 01_branch.csv...")
df_branch = pd.read_csv(
    os.path.join(CSV_DIR, "01_branch.csv"),
    encoding='utf-8-sig'
)
drop_cascade_and_load(df_branch, 'raw_branch')
log(f"  -> {len(df_branch)} lignes chargees")

# =====================================================
# 2. ROLE (tournees / vendeurs)
# =====================================================
log("Chargement 02_role.csv...")
df_role = pd.read_csv(
    os.path.join(CSV_DIR, "02_role.csv"),
    encoding='utf-8-sig'
)
drop_cascade_and_load(df_role, 'raw_role')
log(f"  -> {len(df_role)} lignes chargees")

# =====================================================
# 3. PERSON (commerciaux)
# =====================================================
log("Chargement 03_person.csv...")
df_person = pd.read_csv(
    os.path.join(CSV_DIR, "03_person.csv"),
    encoding='utf-8-sig'
)
drop_cascade_and_load(df_person, 'raw_person')
log(f"  -> {len(df_person)} lignes chargees")

# =====================================================
# 4. CLIENTS NADOR
# =====================================================
log("Chargement 05_clients_nador_final.csv...")
df_clients = pd.read_csv(
    os.path.join(CSV_DIR, "05_clients_nador_final.csv"),
    encoding='utf-8-sig'
)
drop_cascade_and_load(df_clients, 'raw_clients_nador')
log(f"  -> {len(df_clients)} lignes chargees")

# =====================================================
# 5. PRODUCTS
# =====================================================
log("Chargement 06_product.csv...")
df_product = pd.read_csv(
    os.path.join(CSV_DIR, "06_product.csv"),
    encoding='utf-8-sig'
)
drop_cascade_and_load(df_product, 'raw_product')
log(f"  -> {len(df_product)} lignes chargees")

# =====================================================
# 6. SINVOICE NADOR (en-tetes factures) — ~128K lignes
# =====================================================
log("Chargement 09_sinvoice_nador.csv... (peut prendre 20-30 sec)")
df_sinvoice = pd.read_csv(
    os.path.join(CSV_DIR, "09_sinvoice_nador.csv"),
    encoding='utf-8-sig',
    dtype={
        'SINVOICE_CODE': str,
        'PARTNER_CODE':  str,
        'ROLE_CODE':     str,
        'BRANCH_CODE':   str,
    }
)
df_sinvoice['date_vente'] = pd.to_datetime(df_sinvoice['date_vente'], errors='coerce')
drop_cascade_and_load(df_sinvoice, 'raw_sinvoice_nador')
log(f"  -> {len(df_sinvoice):,} lignes chargees")

# =====================================================
# 7. LINES NADOR (lignes factures) — ~244K lignes
# Chargement par chunks (evite saturer la RAM)
# =====================================================
log("Chargement 10_lines_nador.csv... (peut prendre 60-90 sec)")
chunk_size = 50000
total = 0

# DROP CASCADE d'abord (même logique que les autres tables)
with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS bronze.raw_lines_nador CASCADE"))
    conn.commit()
log("  -> Table raw_lines_nador droppee (CASCADE)")

for i, chunk in enumerate(pd.read_csv(
    os.path.join(CSV_DIR, "10_lines_nador.csv"),
    encoding='utf-8-sig',
    dtype={'SINVOICE_CODE': str, 'PRODUCT_CODE': str},
    chunksize=chunk_size
)):
    # Premier chunk : 'replace' pour créer la table
    # Chunks suivants : 'append' pour ajouter les données
    mode = 'replace' if i == 0 else 'append'
    chunk.to_sql('raw_lines_nador', engine, schema='bronze',
                  if_exists=mode, index=False)
    total += len(chunk)
    log(f"  -> Chunk {i+1}: {total:,} lignes chargees...")

log(f"  -> TOTAL lines: {total:,} lignes chargees")

# =====================================================
# VERIFICATION FINALE
# =====================================================
log("")
log("=== VERIFICATION FINALE ===")
with engine.connect() as conn:
    tables = [
        'raw_branch', 'raw_role', 'raw_person',
        'raw_clients_nador', 'raw_product',
        'raw_sinvoice_nador', 'raw_lines_nador'
    ]
    for table in tables:
        count = conn.execute(
            text(f"SELECT COUNT(*) FROM bronze.{table}")
        ).scalar()
        log(f"  bronze.{table}: {count:,} lignes")

log("")
log("CHARGEMENT BRONZE TERMINE AVEC SUCCES!")
log("")
log("ETAPE SUIVANTE : cd lemo_dbt && ..\\venv\\Scripts\\dbt run")
log("  -> dbt va recreer les vues Silver (droppees par le CASCADE)")
log("  -> puis reconstruire les tables Gold")
