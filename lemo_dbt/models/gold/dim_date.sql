{{ config(materialized='table') }}

WITH dates AS (
    SELECT generate_series(
        '2024-01-01'::date,
        '2026-12-31'::date,
        '1 day'::interval
    )::date AS date_key
)
SELECT
    date_key,
    EXTRACT(YEAR FROM date_key)::INT           AS annee,
    EXTRACT(QUARTER FROM date_key)::INT        AS trimestre,
    EXTRACT(MONTH FROM date_key)::INT          AS mois,
    TO_CHAR(date_key, 'TMMonth')               AS mois_nom,
    EXTRACT(WEEK FROM date_key)::INT           AS semaine_iso,
    EXTRACT(DAY FROM date_key)::INT            AS jour_mois,
    EXTRACT(DOW FROM date_key)::INT            AS jour_semaine_num,
    TO_CHAR(date_key, 'TMDay')                 AS jour_semaine_nom,
    EXTRACT(DOW FROM date_key) IN (0, 6)       AS est_weekend,
    (
        (EXTRACT(MONTH FROM date_key) = 1  AND EXTRACT(DAY FROM date_key) = 1)  OR
        (EXTRACT(MONTH FROM date_key) = 1  AND EXTRACT(DAY FROM date_key) = 11) OR
        (EXTRACT(MONTH FROM date_key) = 5  AND EXTRACT(DAY FROM date_key) = 1)  OR
        (EXTRACT(MONTH FROM date_key) = 7  AND EXTRACT(DAY FROM date_key) = 30) OR
        (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 14) OR
        (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 20) OR
        (EXTRACT(MONTH FROM date_key) = 8  AND EXTRACT(DAY FROM date_key) = 21) OR
        (EXTRACT(MONTH FROM date_key) = 11 AND EXTRACT(DAY FROM date_key) = 6)  OR
        (EXTRACT(MONTH FROM date_key) = 11 AND EXTRACT(DAY FROM date_key) = 18)
    )                                          AS est_ferie_maroc,
    CASE
        WHEN EXTRACT(MONTH FROM date_key) IN (6,7,8)    THEN 'Ete'
        WHEN EXTRACT(MONTH FROM date_key) IN (9,10,11)  THEN 'Automne'
        WHEN EXTRACT(MONTH FROM date_key) IN (12,1,2)   THEN 'Hiver'
        ELSE 'Printemps'
    END                                        AS saison,
    (
        (date_key BETWEEN '2024-03-11' AND '2024-04-09') OR
        (date_key BETWEEN '2025-03-01' AND '2025-03-29') OR
        (date_key BETWEEN '2026-02-18' AND '2026-03-19')
    )                                          AS est_ramadan

FROM dates
