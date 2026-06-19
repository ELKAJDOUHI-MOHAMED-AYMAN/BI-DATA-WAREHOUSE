{{ config(materialized='table') }}

-- Table de faits principale : 1 ligne = 1 produit vendu sur 1 facture
-- Corrections :
--   - format_produit remplacé par type_emballage + contenance_cl (depuis le seed)
--   - montant_signe / quantite_signee : négatifs sur les retours (type=40)
--     → toujours utiliser ces colonnes dans les KPI pour éviter le double-comptage

SELECT
    ROW_NUMBER() OVER (ORDER BY i.date_vente, l.sinvoice_code) AS vente_key,

    -- FKs vers les dimensions
    i.date_vente                                  AS date_key,
    c.client_key,
    p.product_key,
    r.role_key,
    b.branch_key,

    -- Clés naturelles (débogage)
    l.sinvoice_code,
    i.partner_code,
    l.product_code,
    i.role_code,

    -- Mesures brutes (positives même pour les retours — usage interne/réconciliation)
    l.quantite,
    l.prix_unitaire,
    l.montant_ligne,

    -- Mesures signées — À UTILISER dans tous les KPI
    l.quantite    * i.signe_transaction            AS quantite_signee,
    l.montant_ligne * i.signe_transaction          AS montant_signe,

    -- Attributs produit (depuis seed validé)
    l.marque,
    l.famille_produit,
    l.type_emballage,
    l.contenance_cl,
    l.sous_marque,
    l.code_conditionnement,

    -- Remise et TVA réparties proportionnellement
    CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.remise * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END                                            AS remise_repartie,

    CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.tva * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END                                            AS tva_repartie,

    -- Montant net signé
    (l.montant_ligne - CASE
        WHEN i.montant_ht > 0
        THEN ROUND(i.remise * (l.montant_ligne / i.montant_ht), 2)
        ELSE 0
    END) * i.signe_transaction                     AS montant_net_signe,

    i.taux_remise_pct,
    i.type_facture,
    i.est_retour,
    i.signe_transaction,

    CURRENT_TIMESTAMP AS date_chargement

FROM {{ ref('stg_lines') }} l

INNER JOIN {{ ref('stg_invoices') }} i
    ON l.sinvoice_code = i.sinvoice_code

LEFT JOIN {{ ref('dim_client') }} c
    ON i.partner_code = c.partner_code

LEFT JOIN {{ ref('dim_product') }} p
    ON l.product_code = p.product_code

LEFT JOIN {{ ref('dim_role') }} r
    ON i.role_code = r.role_code

LEFT JOIN {{ ref('dim_branch') }} b
    ON i.branch_code = b.branch_key

INNER JOIN {{ ref('dim_date') }} d
    ON i.date_vente = d.date_key
