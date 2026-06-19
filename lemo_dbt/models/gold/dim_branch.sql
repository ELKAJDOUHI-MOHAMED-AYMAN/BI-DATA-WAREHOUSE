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
