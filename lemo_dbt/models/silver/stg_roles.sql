{{ config(materialized='view') }}

SELECT
    r."ROLE_CODE"                             AS role_code,
    CASE
        WHEN r.tournee LIKE '#%'    THEN 'Non definie'
        WHEN r.tournee LIKE '----%' THEN TRIM(REPLACE(r.tournee, '-------', ''))
        ELSE TRIM(r.tournee)
    END                                       AS nom_tournee,
    r."ROLECATEGORY_CODE"                     AS type_role,
    CAST(r."BRANCH_CODE" AS INTEGER)          AS branch_code,
    r."PERSON_CODE"                           AS person_code,
    CASE
        WHEN p."FIRSTNAME" = '.' THEN NULL
        ELSE TRIM(p."FIRSTNAME")
    END                                       AS prenom_vendeur,
    TRIM(p.nom)                               AS nom_vendeur,
    p."CELLULARPHONE"                         AS telephone_vendeur,
    CASE
        WHEN r."ROLECATEGORY_CODE" = 'CONVENTIONNEL' THEN 'Vente Directe'
        WHEN r."ROLECATEGORY_CODE" = 'PREVENTE'       THEN 'Prevente'
        WHEN r."ROLECATEGORY_CODE" = 'LIVREUR'        THEN 'Livraison'
        WHEN r."ROLECATEGORY_CODE" = 'CHR'            THEN 'CHR'
        WHEN r."ROLECATEGORY_CODE" = 'AQUALEMO'       THEN 'Aqua'
        WHEN r."ROLECATEGORY_CODE" = 'EMO'            THEN 'Administration'
        ELSE 'Autre'
    END                                       AS type_role_simplifie

FROM {{ source('bronze', 'raw_role') }} r

LEFT JOIN {{ source('bronze', 'raw_person') }} p
    ON r."PERSON_CODE" = p."PERSON_CODE"

WHERE CAST(r."BRANCH_CODE" AS INTEGER) = 31
