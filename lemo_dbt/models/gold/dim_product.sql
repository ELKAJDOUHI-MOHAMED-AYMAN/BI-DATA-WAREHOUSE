{{ config(materialized='table') }}

SELECT
    ROW_NUMBER() OVER (ORDER BY product_code)  AS product_key,
    product_code,
    nom_produit,
    marque,
    sous_marque,
    famille_produit,
    type_emballage,
    code_conditionnement,
    contenance_cl,
    prix_catalogue,
    est_actif,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_products') }}
