# 🔎 Analyse critique du projet — Data Warehouse & BI/ML LEMO Nador (Sidi Ali)

> Document d'audit + feuille de route. Basé sur le **profilage réel des 7 CSV** (pas juste le guide).
> Cible : double usage → **module BI** (note académique) **et** présentation au **distributeur LEMO / Sidi Ali** pendant le stage.
> Date : 2026-06-03.

---

## 0. Ce que disent réellement les données (profilage exécuté)

J'ai chargé et profilé les fichiers. Chiffres réels :

| Table | Lignes | Faits clés mesurés |
|---|---|---|
| `09_sinvoice` (en-têtes) | **128 430** | Dates **2024-01-01 → 2026-05-15**, 0 date invalide. `BRANCH_CODE` = **031 partout** (déjà 100% Nador). 2 570 clients, 33 rôles. |
| `10_lines` (lignes) | **243 900** | 0 prix négatif, 18 quantités ≤ 0. **0 ligne orpheline** (intégrité parfaite avec les en-têtes). `qty×prix = montant` exact partout. |
| `05_clients` | **2 570** | 0 doublon `PARTNER_CODE`. 2 513/2 570 GPS valides. 4 sans NAME/GPS. **0 client de facture manquant** dans la table. |
| `06_product` | **629** | 26 prix « sentinelles » (≥ 999998) à neutraliser. |
| `02_role` | 91 | 66 rôles Nador (br.31), 12 tournées sales (`#NAME?`, `----`). |
| `03_person` | ~1388 | `FIRSTNAME = '.'` fréquent (placeholder). |
| `01_branch` | 5 | OK. |

**Bonne nouvelle de fond :** l'intégrité référentielle est excellente (0 ligne orpheline, 0 client orphelin, 0 doublon de clé facture, `qty×prix=montant` exact). C'est une base **saine** — beaucoup plus propre que la majorité des datasets de stage. Le gros du travail n'est donc PAS de « réparer » mais de **modéliser correctement le métier** (retours, consignes, marques, récence).

---

## 1. Verdict global sur le nettoyage

**Note honnête : 7/10.** Le pipeline médaillon Bronze→Silver→Gold est la bonne architecture, le typage et les filtres de base sont corrects. Mais il y a **6 défauts métier** qui, si tu ne les corriges pas, vont produire des **KPI faux** que LEMO repérera immédiatement (ils connaissent leurs chiffres par cœur). Voici les problèmes, classés par gravité, avec preuve chiffrée.

### 🔴 CRITIQUE 1 — Le mapping des marques est faux (et c'est LE cœur d'un projet « Sidi Ali »)

Le `CASE WHEN UPPER(produit) LIKE '%SIDI ALI%'` **ne capture pas** les vrais libellés du catalogue. Mesuré sur les 243 900 lignes :

- **`SIDIALI` (collé, sans espace)** → tombe dans `Autre`. Ex. : `SIDIALI PET 033 CL Sleeve Foot`, `SIDIALI PET 33CL Sleeve Naruto`.
- **`VITALYA`** (marque eau du groupe) → **totalement absente** du mapping → `Autre`.
- **`Glass'`** (canettes/boissons Sidi Ali) → **absente** → `Autre`.
- Résultat : **5,7 % du volume en `Autre`**, et une partie du vrai « Sidi Ali » comptée ailleurs. Le mix-marques de ton dashboard sera donc **structurellement faux**.

➡️ **Correction** : ne pas deviner la marque par `LIKE` sur un texte sale. Construire une **table de correspondance (seed dbt)** `PRODUCT_CODE → marque / sous-marque / format / contenance_cl`, validée une fois avec LEMO. Le code produit (`100.BT`, `50847.P3`) est stable ; le libellé ne l'est pas.

### 🔴 CRITIQUE 2 — Le mapping « format » par code de conditionnement est ambigu

Le guide mappe `SPLIT_PART(code,'.',2)` → contenance. Mais mesuré :

- **`C1` = 46 197 lignes (19 % des lignes !)** et contient À LA FOIS du **25cl ET du 75cl** (`OULMES 25CL` *et* `SAL VER 075`). Donc `C1='Verre 25cl'` est faux pour des dizaines de milliers de lignes.
- **`R2` = 1 585 lignes** (canettes 25cl Orangina/Glass') → **absent** du mapping → `Autre`.
- `CN` présent aussi, non mappé.

➡️ Le format/contenance doit venir de la **même table de correspondance produit** (critique 1), pas du suffixe de code. `C1` désigne un **type d'emballage (verre consigné)**, pas une contenance.

### 🟠 IMPORTANT 3 — Les retours (avoirs) gonflent le CA

`type_facture` réel : **10** (vente, 118 975), **40** (retour, 9 454), **16** (1 ligne aberrante).
Les lignes de retour ont un **montant POSITIF** (vérifié : `[244.8, 165.6, 84.0…]`) et pèsent **0,9 % de la valeur** (1,41 M sur 158,8 M).

Le flag `est_retour` existe bien, **mais** la mesure DAX `CA Total = SUM(montant_ligne)` additionne tout → le CA est **surévalué de ~0,9 %** et le volume aussi. Faible en %, mais c'est le genre d'erreur qui décrédibilise devant un contrôleur de gestion.

➡️ **Correction** : créer une mesure signée `quantite_signee = CASE WHEN est_retour THEN -quantite ELSE quantite` (idem montant) dès `fact_ventes`, et faire **tous** les KPI dessus. La ligne `type_facture=16` : à investiguer puis exclure ou classer.

### 🟠 IMPORTANT 4 — La récence / « est_actif » client est PÉRIMÉE

`stg_clients` reprend `recence_jours` et calcule `est_actif` **depuis la colonne pré-calculée du CSV**. Or cette colonne a été figée au moment de l'extraction : les clients `004/005` ont `recence_jours = 400` alors que leur dernière facture date du `2025-04-10` (≈ 419 j vs aujourd'hui). **La récence ne se met jamais à jour** quand le pipeline tourne chaque matin → ta page « clients inactifs » et ton churn seront faux dès J+1.

➡️ **Correction** : recalculer `recence_jours`, `nb_factures`, `CA_total`, `est_actif` **depuis `fact_ventes`** (la vérité), pas depuis le CSV client. Le CSV ne sert que pour identité + GPS + segment initial.

### 🟡 MOYEN 5 — En-tête ≠ somme des lignes sur 27 % des factures

Mesuré : **34 174 factures sur 128 430 (27 %)** ont `|AMOUNT_entête − Σ montant_lignes| > 1`. La répartition proportionnelle de la remise/TVA (`remise × ligne/montant_ht`) reste mathématiquement cohérente, mais tu ne pourras **pas réconcilier** en-tête et lignes → à expliquer (consignes ? arrondis ? remises pied de facture ?). À documenter, sinon LEMO posera la question.

➡️ Ajouter un **test de réconciliation** (et une colonne `ecart_entete_lignes`) pour quantifier et tracer, plutôt que de masquer.

### 🟡 MOYEN 6 — Doublons de lignes & dimension rôle qui perd des ventes

- **644 paires `(SINVOICE_CODE, PRODUCT_CODE)` en double.** Légitime (2 prix/promo) ou vrai doublon ? Décision à prendre : agréger ou garder une `line_seq`.
- `stg_roles` filtre `BRANCH_CODE = 31`, mais **1 rôle utilisé dans les ventes** n'est pas dans la liste Nador → ces ventes auront `role_key = NULL`. Le `LEFT JOIN` les garde (bien), mais la dimension est incomplète. Idem 12 tournées `#NAME?`/`----`.

---

## 2. Corrections prioritaires (ordre d'exécution)

| # | Correction | Effort | Impact |
|---|---|---|---|
| 1 | **Seed `product_mapping.csv`** (code→marque/sous-marque/format/contenance) + refonte `stg_products`/`stg_lines` | Moyen | 🔴 Maximal — fiabilise tout le dashboard |
| 2 | **Mesures signées** (retours négatifs) dans `fact_ventes` + DAX | Faible | 🟠 Crédibilité CA/volume |
| 3 | **Recalcul récence/actif/CA depuis `fact_ventes`** (nouveau modèle `dim_client` enrichi par les faits) | Moyen | 🟠 Fiabilise churn & rétention |
| 4 | **Colonne + test `ecart_entete_lignes`** | Faible | 🟡 Transparence |
| 5 | **Politique doublons de lignes** (`line_seq` ou agrégation) | Faible | 🟡 Exactitude volume |
| 6 | Étendre `dim_date` Ramadan exact (dates hijri réelles 2024-26) + `est_jour_livraison` | Faible | 🟡 Qualité forecast |
| 7 | Tests dbt manquants : `relationships` (FK fact→dims), `accepted_values` (type_facture, marque), `not_null` sur mesures signées | Faible | 🟡 Robustesse soutenance |

> Les tests dbt actuels (`unique`/`not_null`) sont trop légers. Ajoute des tests **`relationships`** (chaque `client_key`/`product_key` de la fact existe dans la dim) et **`accepted_values`** : c'est exactement ce qu'un jury BI veut voir.

---

## 3. Les KPI / patterns à révéler (les plus importants pour CE métier)

Eau minérale = FMCG **fortement saisonnier + tournées terrain + consigne**. Les patterns à forte valeur, par ordre de « waouh » pour LEMO :

### A. Saisonnalité & météo (le pattern n°1 de l'eau)
- **CA / volume quotidien avec courbe été vs hiver** : tu as 2024 + 2025 complets → la **saisonnalité estivale** doit sauter aux yeux (pic juin-août). C'est LE graphe d'ouverture.
- **Effet Ramadan** : comparer le volume moyen/jour pendant vs hors Ramadan (tu as les 3 Ramadans 2024-26). Pattern net attendu : ↘ journée, ↗ soir/gros formats.
- **Heatmap jour-de-semaine × mois** : révèle les jours de tournée morts.

### B. Mix produit & format (cœur Sidi Ali)
- **Part de marché interne par marque** (Sidi Ali vs Oulmès vs Ain Atlas vs Bahia) — *une fois le mapping corrigé*.
- **Pareto SKU 80/20** : top produits qui font 80 % du CA → décisions de stock.
- **Mix format** : PET vs **verre consigné (C1, 19 % des lignes !)** — la consigne est un enjeu logistique majeur, peu de stagiaires le voient.
- **Prix moyen réalisé vs prix catalogue** (érosion par les remises) par marque/format.

### C. Performance commerciale (tournées)
- **CA par tournée/vendeur + nb clients visités + drop size (CA/visite)** : le « drop size » est LA métrique terrain FMCG.
- **Taux de remise par vendeur** : détecte les vendeurs qui « achètent » leur volume avec de la remise.
- **Couverture clients** : % de clients de la tournée réellement servis par semaine.

### D. Clients (rétention)
- **RFM** (Récence/Fréquence/Montant) — *avec récence recalculée*.
- **Cohortes d'acquisition** : clients acquis en 2024 encore actifs en 2025.
- **Crédit dépassé** (`CURRENTCREDIT > MAXIMUMCREDIT`) : table d'alerte directement actionnable pour le credit-manager.

### E. Qualité / opérations
- **Taux de retour** par produit/vendeur/mois (sur mesures signées).
- **Anomalies de tournée** (jour sans vente, remise anormale).

> Conseil soutenance : **1 page = 1 question business**. « Quand vend-on ? / Quoi ? / Qui vend ? / À qui ? / Que se passe-t-il demain ? ». Bien plus fort qu'un mur de cards.

---

## 4. Les DAG / orchestration à faire

Le DAG Airflow du guide est correct mais **monolithique et fragile**. Améliorations :

1. **Séparer extraction et chargement** : le `01_load_bronze.py` fait `if_exists='replace'` → **tu effaces et recharges 244K lignes chaque matin**. Inacceptable en prod. Passe à un **chargement incrémental** (filtre sur `date_vente > max(date déjà chargée)`), ou au minimum un `MERGE`.
2. **Idempotence + watermark** : stocker la dernière date chargée dans une table `meta.load_log`.
3. **Découper le DAG** en groupes : `ingest → dbt_silver → dbt_gold → dbt_test → [ml_*]`. Mettre **`dbt test` en gate bloquant** : si un test échoue, le ML ne tourne pas (sinon tu entraînes sur des données fausses).
4. **Fréquences différenciées** : ETL quotidien (6h), mais **RFM/churn hebdo**, **market basket mensuel** (inutile de recalculer chaque jour). Utilise plusieurs DAG ou des branches conditionnelles.
5. **`dbt build`** au lieu de `dbt run` + `dbt test` séparés (run+test atomique par modèle).
6. **Alerting** : `on_failure_callback` → email/Slack. Pour un stage, même un simple log d'échec suffit à montrer la maturité.
7. **Data freshness** : `dbt source freshness` pour détecter si le CSV du jour n'est pas arrivé.

> Si Airflow sous Windows est galère (c'est le cas), **assume-le** : utilise Airflow **dans WSL/Docker** ou, plus simple pour un stage, **Dagster** ou même un orchestrateur léger (`prefect`). Le jury note la *logique* d'orchestration, pas l'outil.

---

## 5. Le ML — quoi utiliser, et surtout les pièges

Les 5 modèles du guide sont pertinents. Mon avis modèle par modèle, avec les pièges **spécifiques à TES données** :

### ML-1 — Forecast CA (Prophet) ✅ garde, mais améliore
- **Bon choix** : tu as 2,4 ans d'historique quotidien → assez pour la saisonnalité annuelle.
- ⚠️ **Pièges** : (a) le CA inclut les retours non nettoyés → entraîne sur du bruit ; nettoie d'abord. (b) Prévois **par marque ou par format**, pas seulement le CA global : LEMO veut savoir *quoi* stocker. (c) Ajoute la **température** comme régresseur externe (corrélation forte eau/chaleur) — données météo Nador gratuites (Open-Meteo).
- **Alternative à mentionner** : Prophet est parfait pour la lisibilité (composantes tendance/saison/Ramadan = très visuel en soutenance). XGBoost avec features calendaires battrait Prophet en précision mais explique moins bien. **Montre les deux, garde Prophet pour le dashboard.**

### ML-2 — Détection d'anomalies (Isolation Forest) ✅
- Bon pour « vendeur X a un comportement anormal le jour J ». 
- ⚠️ `contamination=0.05` est arbitraire ; justifie-le ou utilise un seuil sur le score. Ajoute le **contexte** (anomalie vs sa propre moyenne, pas la moyenne globale — un petit vendeur n'est pas une anomalie).

### ML-3 — Segmentation RFM + K-Means ✅✅ (le plus « rentable »)
- Excellent rapport valeur/effort, très parlant pour LEMO.
- ⚠️ **Standardise ET log-transforme** le Monetary (ton `CA_total` va de −836 à 8,8 M : distribution ultra-asymétrique → K-Means sera dominé par les outliers VIP). `log1p` obligatoire.
- ⚠️ Choisis k par **silhouette/elbow**, ne fige pas k=5 « parce que 5 labels ».
- ⚠️ **Recalcule la récence** (cf. correction 4) sinon les segments sont faux.

### ML-4 — Churn (XGBoost) ⚠️ à recadrer
- Concept bon, mais en **distribution FMCG B2B**, « churn » ≠ e-commerce. Un client qui commande tous les 2 mois n'a pas churné à 30 j.
- ➡️ **Définis le churn relativement au rythme propre du client** (ex. : silence > 2× son intervalle médian d'achat). Sinon ton label est bruité et l'AUC sera trompeuse.
- Ajoute des features : tendance du CA (3 derniers mois vs 3 précédents), diversité produits, ratio remise, ancienneté. Évalue en **AUC/PR-AUC**, pas en accuracy (classes déséquilibrées).

### ML-5 — Market Basket (Apriori) ⚠️ change de granularité
- Au niveau **marque** (comme dans le guide), il n'y a que ~6 items → les règles seront triviales (« Sidi Ali → Oulmès »).
- ➡️ Fais-le au niveau **SKU ou format** pour trouver des associations actionnables (« qui prend du 5L prend aussi du verre 75cl ») → **suggestions de cross-sell par tournée**. C'est ça qui intéresse un commercial.

### 💡 Modèle bonus à très forte valeur (différenciant)
- **Réapprovisionnement / next-order prediction par client** : pour chaque client, prédire *quand* et *quelle quantité* sa prochaine commande → liste de tournée optimisée. C'est le ML que LEMO **utiliserait réellement**. Faisable avec un modèle de survie ou un simple GBM sur l'intervalle inter-commandes.

---

## 6. Feuille de route (prochaines étapes concrètes)

**Sprint 1 — Fiabiliser (avant tout dashboard)**
1. Créer `seeds/product_mapping.csv` avec LEMO (code→marque/format/contenance). *Bloquant pour tout.*
2. Refondre `stg_lines`/`stg_products` sur le seed.
3. Mesures signées (retours) dans `fact_ventes`.
4. `dim_client` recalculée depuis les faits (récence/actif/CA).
5. Ajouter tests `relationships` + `accepted_values` + réconciliation en-tête/lignes.

**Sprint 2 — Dashboard (1 page = 1 question)**
6. Page Saisonnalité (le pattern fort), Mix marque/format, Performance tournées, Clients/RFM, Opérations/alertes.
7. Mesures DAX sur colonnes signées uniquement.

**Sprint 3 — ML**
8. RFM (rapide, payant) → Prophet par marque (+ météo) → Churn recadré → Market basket SKU → (bonus) next-order.

**Sprint 4 — Industrialisation**
9. Chargement incrémental + watermark.
10. DAG découpé avec gate `dbt test`, fréquences différenciées, alerting.
11. `dbt docs` + lineage + README + rapport.

---

## 7. Deux lectures du même projet

**Pour le module BI (note) :** insiste sur l'**architecture médaillon**, le **star schema**, la **gouvernance qualité** (tests dbt riches, lineage, réconciliation), et la **chaîne complète automatisée**. Le jury valorise la rigueur méthodo > le nombre de modèles ML.

**Pour LEMO / Sidi Ali (stage) :** ils se fichent de dbt. Ils veulent : « *combien je vends, de quoi, qui performe, qui va me lâcher, quoi stocker la semaine prochaine* ». Mets en avant **saisonnalité, drop size, consigne, crédit dépassé, next-order**. Apporte **2-3 insights chiffrés non triviaux** qu'ils ne connaissaient pas (ex. « le verre consigné = 19 % de vos lignes mais X % de retours », « tel vendeur fait son volume à coups de Y % de remise »). C'est ça qui transforme un stage en embauche.

---

## 8. Résumé en une phrase

> **Architecture solide, données étonnamment propres, mais 6 erreurs métier (marques, formats, retours, récence) rendent les KPI faux tant qu'on ne les corrige pas — corrige-les D'ABORD, puis le dashboard et le ML deviennent fiables et impressionnants.**

---
*Audit basé sur le profilage réel des 7 CSV (128 430 en-têtes / 243 900 lignes). Les chiffres cités sont mesurés, pas estimés.*
