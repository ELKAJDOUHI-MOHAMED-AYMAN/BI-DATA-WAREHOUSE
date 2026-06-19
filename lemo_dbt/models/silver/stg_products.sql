{{ config(materialized='view') }}

-- Silver : produits enrichis depuis le seed product_mapping (marque validée)
-- Le seed est la référence authoritative — pas de LIKE fragile sur les libellés

SELECT
    TRIM(p."PRODUCT_CODE")                       AS product_code,
    TRIM(p.produit)                              AS nom_produit,

    -- Marque et famille depuis le seed validé
    COALESCE(m.marque, 'Autre')                  AS marque,
    m.sous_marque,
    COALESCE(m.famille_produit, 'Autre')         AS famille_produit,

    -- Emballage / format
    COALESCE(m.type_emballage, 'Autre')          AS type_emballage,
    SPLIT_PART(p."PRODUCT_CODE", '.', 2)         AS code_conditionnement,
    m.contenance_cl,

    -- Prix catalogue (prix sentinelles neutralisés)
    CASE
        WHEN p."SALESPRICE" >= 999998 THEN NULL
        WHEN p."SALESPRICE" <= 0      THEN NULL
        ELSE CAST(p."SALESPRICE" AS DECIMAL(10,3))
    END                                          AS prix_catalogue,

    CASE
        WHEN p."SALESPRICE" >= 999998 THEN FALSE
        WHEN p."SALESPRICE" <= 0      THEN FALSE
        ELSE TRUE
    END                                          AS est_actif

FROM {{ source('bronze', 'raw_product') }} p
LEFT JOIN {{ ref('product_mapping') }} m
    ON TRIM(p."PRODUCT_CODE") = m.product_code

WHERE p."PRODUCT_CODE" IS NOT NULL
