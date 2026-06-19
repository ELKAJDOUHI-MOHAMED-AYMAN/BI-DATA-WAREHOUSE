{{ config(materialized='view') }}

-- Silver : lignes de factures enrichies via le seed product_mapping
-- Suppression du CASE WHEN fragile sur les libellés (SIDIALI, Vitalya, Glass' manquaient)
-- Suppression du mapping format_produit faux (C1 mélange 25cl et 75cl)

SELECT
    TRIM(l."SINVOICE_CODE")                       AS sinvoice_code,
    TRIM(l."PRODUCT_CODE")                        AS product_code,
    TRIM(l.produit)                               AS nom_produit,

    CAST(l."QUANTITY"  AS DECIMAL(12,3))          AS quantite,
    CAST(l."UNITPRICE" AS DECIMAL(10,3))          AS prix_unitaire,
    CAST(l.montant     AS DECIMAL(14,2))          AS montant_ligne,

    -- Attributs produit depuis le seed (stable et validé)
    COALESCE(m.marque, 'Autre')                   AS marque,
    COALESCE(m.famille_produit, 'Autre')          AS famille_produit,
    COALESCE(m.type_emballage, 'Autre')           AS type_emballage,
    m.contenance_cl,
    m.sous_marque,
    SPLIT_PART(l."PRODUCT_CODE", '.', 2)          AS code_conditionnement

FROM {{ source('bronze', 'raw_lines_nador') }} l
LEFT JOIN {{ ref('product_mapping') }} m
    ON TRIM(l."PRODUCT_CODE") = m.product_code

WHERE
    CAST(l."QUANTITY"  AS DECIMAL) > 0
    AND CAST(l."UNITPRICE" AS DECIMAL) > 0
    AND l."SINVOICE_CODE" IS NOT NULL
    AND l."PRODUCT_CODE"  IS NOT NULL
