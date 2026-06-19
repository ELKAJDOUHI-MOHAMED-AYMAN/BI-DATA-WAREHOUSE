{{ config(materialized='view') }}

-- Silver : en-têtes de factures nettoyées
-- Correction : ajout signe_transaction (-1 pour retours) pour KPI signés
-- Correction : exclusion type_facture=16 (ligne aberrante unique)

SELECT
    TRIM("SINVOICE_CODE")                         AS sinvoice_code,
    CAST(date_vente AS DATE)                      AS date_vente,
    CAST("PARTNER_CODE" AS VARCHAR)               AS partner_code,
    TRIM("ROLE_CODE")                             AS role_code,
    CAST("BRANCH_CODE" AS INTEGER)                AS branch_code,

    COALESCE(CAST("AMOUNT"      AS DECIMAL(14,2)), 0)  AS montant_ht,
    COALESCE(CAST("DISCOUNT"    AS DECIMAL(12,2)), 0)  AS remise,
    COALESCE(CAST("VAT1AMOUNT"  AS DECIMAL(12,2)), 0)  AS tva,

    COALESCE("AMOUNT", 0) - COALESCE("DISCOUNT",  0)  AS montant_net,
    COALESCE("AMOUNT", 0) + COALESCE("VAT1AMOUNT", 0) AS montant_ttc,

    CAST(type_facture AS SMALLINT)                AS type_facture,

    CASE WHEN type_facture = 40 THEN TRUE ELSE FALSE END AS est_retour,

    -- Signe : -1 pour les avoirs/retours, +1 pour les ventes normales
    -- Permet des mesures signées dans fact_ventes sans double-comptage
    CASE WHEN type_facture = 40 THEN -1 ELSE 1 END      AS signe_transaction,

    CASE
        WHEN COALESCE("AMOUNT", 0) > 0
        THEN ROUND(CAST(COALESCE("DISCOUNT", 0) / "AMOUNT" * 100 AS NUMERIC), 2)
        ELSE 0
    END                                           AS taux_remise_pct

FROM {{ source('bronze', 'raw_sinvoice_nador') }}

WHERE
    date_vente IS NOT NULL
    AND CAST(date_vente AS DATE) >= '2024-01-01'
    AND CAST(date_vente AS DATE) <= '2026-12-31'
    AND COALESCE(CAST("AMOUNT" AS DECIMAL), 0) >= 0
    AND "SINVOICE_CODE" IS NOT NULL
    AND TRIM("SINVOICE_CODE") != ''
    AND type_facture IN (10, 40)  -- exclut le type 16 (1 ligne aberrante)
