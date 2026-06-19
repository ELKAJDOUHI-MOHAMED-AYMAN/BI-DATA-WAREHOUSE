{{ config(materialized='view') }}

SELECT
    CAST("BRANCH_CODE" AS INTEGER)    AS branch_code,
    TRIM(nom_depot)                   AS nom_technique,
    TRIM(nom_reel)                    AS nom_commercial,
    TRIM(type_depot)                  AS type_depot,
    TRIM(ville)                       AS ville,
    TRIM(adresse)                     AS adresse

FROM {{ source('bronze', 'raw_branch') }}

WHERE CAST("BRANCH_CODE" AS INTEGER) = 31
