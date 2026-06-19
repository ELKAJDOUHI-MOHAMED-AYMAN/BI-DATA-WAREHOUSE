{{ config(materialized='view') }}

-- NOTE: colonnes reelles du CSV (pas de MAXIMUMCREDIT/CURRENTCREDIT)
-- Colonnes: PARTNER_CODE, nb_factures, CA_total, premiere, derniere,
--           depot, recence_jours, segment, NAME, CITY, STREETNAME1,
--           LATITUDE, LONGITUDE, PARTNERCATEGORY_CODE

SELECT
    CAST("PARTNER_CODE" AS VARCHAR)          AS partner_code,
    TRIM("NAME")                             AS nom_client,
    UPPER(TRIM("CITY"))                      AS ville,
    TRIM("STREETNAME1")                      AS adresse,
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
    TRIM("PARTNERCATEGORY_CODE")             AS categorie_client,
    COALESCE(TRIM(segment), 'Non classe')    AS segment_rfm,
    CAST(premiere AS DATE)                   AS date_premiere_achat,
    CAST(derniere AS DATE)                   AS date_dernier_achat,
    COALESCE(nb_factures, 0)                 AS nb_factures_total,
    COALESCE("CA_total", 0)                  AS ca_total_historique,
    COALESCE(recence_jours, 9999)            AS recence_jours,
    CASE
        WHEN COALESCE(recence_jours, 9999) <= 30 THEN TRUE
        ELSE FALSE
    END                                      AS est_actif

FROM {{ source('bronze', 'raw_clients_nador') }}

WHERE "PARTNER_CODE" IS NOT NULL
