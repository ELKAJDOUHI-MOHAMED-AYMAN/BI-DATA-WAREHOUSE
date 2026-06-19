# -*- coding: utf-8 -*-
import pandas as pd, sys
sys.stdout.reconfigure(encoding='utf-8')
D = r"C:\Users\mohamed\Documents\Nador"

prod = pd.read_csv(D+r"\06_product.csv", encoding='utf-8-sig', dtype={'PRODUCT_CODE':str})
ln   = pd.read_csv(D+r"\10_lines_nador.csv", encoding='utf-8-sig', dtype={'PRODUCT_CODE':str})

# Volume par produit (pour prioriser)
vol = ln.groupby('PRODUCT_CODE')['QUANTITY'].sum().rename('vol_total')

df = prod.merge(vol, on='PRODUCT_CODE', how='left')
df['vol_total'] = df['vol_total'].fillna(0)
df = df.sort_values('vol_total', ascending=False)

# Print all products sorted by volume so we can classify
for _, r in df.iterrows():
    print(f"{r['PRODUCT_CODE']:<18} | {r['produit']:<45} | vol={r['vol_total']:>10.0f} | prix={r['SALESPRICE']}")
