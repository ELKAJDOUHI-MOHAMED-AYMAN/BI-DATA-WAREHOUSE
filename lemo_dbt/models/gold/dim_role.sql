{{ config(materialized='table') }}

SELECT
    ROW_NUMBER() OVER (ORDER BY role_code) AS role_key,
    role_code,
    nom_tournee,
    type_role,
    type_role_simplifie,
    person_code,
    prenom_vendeur,
    nom_vendeur,
    telephone_vendeur,
    branch_code,
    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_roles') }}
