{{ config(materialized='table') }}

-- Correction : recence/nb_factures/CA recalculés depuis stg_invoices (pas le CSV figé)
-- Le CSV n'est utilisé que pour l'identité + GPS + catégorie

WITH client_activity AS (
    SELECT
        partner_code,
        COUNT(DISTINCT sinvoice_code)                       AS nb_factures_reel,
        SUM(montant_ht)                                     AS ca_reel,
        MIN(date_vente)                                     AS premiere_commande,
        MAX(date_vente)                                     AS derniere_commande,
        CAST(CURRENT_DATE - MAX(date_vente) AS INTEGER)    AS recence_jours_reel
    FROM {{ ref('stg_invoices') }}
    WHERE NOT est_retour
    GROUP BY partner_code
)

SELECT
    ROW_NUMBER() OVER (ORDER BY c.partner_code)            AS client_key,
    c.partner_code,
    c.nom_client,
    c.ville,
    c.adresse,
    c.latitude,
    c.longitude,
    c.categorie_client,
    COALESCE(c.segment_rfm, 'Non classe')                  AS segment_rfm,

    -- Activité recalculée depuis les faits (mise à jour à chaque run)
    COALESCE(a.nb_factures_reel, 0)                        AS nb_factures_total,
    COALESCE(a.ca_reel, 0)                                 AS ca_total,
    a.premiere_commande                                    AS date_premiere_achat,
    a.derniere_commande                                    AS date_dernier_achat,
    COALESCE(a.recence_jours_reel, 9999)                   AS recence_jours,
    CASE
        WHEN COALESCE(a.recence_jours_reel, 9999) <= 30 THEN TRUE
        ELSE FALSE
    END                                                    AS est_actif,

    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_clients') }} c
LEFT JOIN client_activity a ON c.partner_code = a.partner_code
