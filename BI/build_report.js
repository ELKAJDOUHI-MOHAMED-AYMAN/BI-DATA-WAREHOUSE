// Générateur du rapport BI — Data Warehouse LEMO Nador
// Usage: node build_report.js
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  Header, Footer, AlignmentType, LevelFormat, TableOfContents, HeadingLevel,
  BorderStyle, WidthType, ShadingType, VerticalAlign, PageNumber, PageBreak,
  TabStopType, TabStopPosition
} = require('docx');

const ROOT = path.resolve(__dirname, '..');
const ML = path.join(ROOT, 'lemo_ml');

// ── Palette ──────────────────────────────────────────────────────────────
const NAVY = "1F3864", BLUE = "2E74B5", GREY = "404040";
const CODEBG = "F4F4F4", LINE = "C9C9C9";
const ROWALT = "F2F6FC", HEADTXT = "FFFFFF";
const CW = 9026; // largeur de contenu A4, marges 1"

// ── Helpers texte ────────────────────────────────────────────────────────
const T = (text, o = {}) => new TextRun({
  text, bold: o.bold || false, italics: o.italics || false,
  color: o.color, font: o.font, size: o.size, break: o.break
});

const H1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [T(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [T(text)] });
const H3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [T(text)] });

function P(content, o = {}) {
  const runs = Array.isArray(content) ? content : [T(content)];
  return new Paragraph({
    alignment: o.align || AlignmentType.JUSTIFIED,
    spacing: { after: o.after != null ? o.after : 140, line: 276 },
    children: runs
  });
}

const bulletsRef = "bul";
const numRef = "num";
function bullet(content, level = 0) {
  const runs = Array.isArray(content) ? content : [T(content)];
  return new Paragraph({ numbering: { reference: bulletsRef, level }, spacing: { after: 70, line: 264 }, children: runs });
}
function numItem(content) {
  const runs = Array.isArray(content) ? content : [T(content)];
  return new Paragraph({ numbering: { reference: numRef, level: 0 }, spacing: { after: 70, line: 264 }, children: runs });
}

// ── Code block (table 1 cellule grisée, police mono) ───────────────────────
function code(lines) {
  const b = { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" };
  const paras = lines.map(l => new Paragraph({
    spacing: { after: 0, line: 248 },
    children: [T(l.length ? l : " ", { font: "Consolas", size: 17, color: "1A1A1A" })]
  }));
  return new Table({
    width: { size: CW, type: WidthType.DXA }, columnWidths: [CW],
    rows: [new TableRow({
      children: [new TableCell({
        width: { size: CW, type: WidthType.DXA },
        shading: { fill: CODEBG, type: ShadingType.CLEAR },
        borders: { top: b, bottom: b, left: b, right: b },
        margins: { top: 120, bottom: 120, left: 170, right: 130 },
        children: paras
      })]
    })]
  });
}

// ── Callout (encadré) ───────────────────────────────────────────────────────
function callout(label, content, fill, bar) {
  const runs = [T(label + "  ", { bold: true, color: bar })].concat(
    Array.isArray(content) ? content : [T(content)]
  );
  return new Table({
    width: { size: CW, type: WidthType.DXA }, columnWidths: [CW],
    rows: [new TableRow({
      children: [new TableCell({
        width: { size: CW, type: WidthType.DXA },
        shading: { fill, type: ShadingType.CLEAR },
        borders: {
          top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
          left: { style: BorderStyle.SINGLE, size: 24, color: bar }
        },
        margins: { top: 120, bottom: 120, left: 200, right: 160 },
        children: [new Paragraph({ spacing: { after: 0, line: 270 }, children: runs })]
      })]
    })]
  });
}
const tip = (c) => callout("CONSEIL SENIOR —", c, "FFF8E1", "BF9000");
const warn = (c) => callout("POINT DE VIGILANCE —", c, "FDECEA", "C0392B");
const info = (c) => callout("À RETENIR —", c, "EAF2FB", BLUE);

// ── Tables de données ───────────────────────────────────────────────────────
const tcell = (content, w, o = {}) => {
  const runs = Array.isArray(content) ? content
    : [T(String(content), { bold: o.bold, color: o.color, font: o.font, size: o.size || 20 })];
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      left: { style: BorderStyle.SINGLE, size: 4, color: LINE },
      right: { style: BorderStyle.SINGLE, size: 4, color: LINE }
    },
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR } : undefined,
    margins: { top: 60, bottom: 60, left: 110, right: 110 },
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({ alignment: o.align || AlignmentType.LEFT, spacing: { after: 0, line: 252 }, children: runs })]
  });
};

function dataTable(headers, rows, widths) {
  const head = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => tcell(h, widths[i], { bold: true, color: HEADTXT, fill: NAVY, size: 20 }))
  });
  const body = rows.map((r, ri) => new TableRow({
    children: r.map((c, i) => {
      const o = { fill: ri % 2 ? ROWALT : undefined, size: 20 };
      return tcell(c, widths[i], o);
    })
  }));
  return new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows: [head, ...body] });
}

// ── Images ───────────────────────────────────────────────────────────────
function img(file, w, h, title) {
  return new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 80, after: 40 },
    children: [new ImageRun({
      type: "png", data: fs.readFileSync(path.join(ML, file)),
      transformation: { width: w, height: h },
      altText: { title, description: title, name: title }
    })]
  });
}
const caption = (t) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [T(t, { italics: true, size: 18, color: "666666" })] });
const placeholder = (t) => new Table({
  width: { size: CW, type: WidthType.DXA }, columnWidths: [CW],
  rows: [new TableRow({ children: [new TableCell({
    width: { size: CW, type: WidthType.DXA },
    shading: { fill: "FAFAFA", type: ShadingType.CLEAR },
    borders: { top: { style: BorderStyle.DASHED, size: 6, color: "AAAAAA" }, bottom: { style: BorderStyle.DASHED, size: 6, color: "AAAAAA" }, left: { style: BorderStyle.DASHED, size: 6, color: "AAAAAA" }, right: { style: BorderStyle.DASHED, size: 6, color: "AAAAAA" } },
    margins: { top: 300, bottom: 300, left: 160, right: 160 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [T("📷  " + t, { italics: true, color: "888888", size: 20 })] })]
  })] })]
});
const spacer = (n) => new Paragraph({ spacing: { after: n || 120 }, children: [T("")] });

// ════════════════════════════════════════════════════════════════════════
//  CONTENU
// ════════════════════════════════════════════════════════════════════════
const C = [];

// ── PAGE DE GARDE ──────────────────────────────────────────────────────────
C.push(new Paragraph({ spacing: { before: 1600, after: 0 }, alignment: AlignmentType.CENTER, children: [T("PROJET DE FIN DE MODULE — BUSINESS INTELLIGENCE", { bold: true, color: BLUE, size: 24 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 700, after: 0 }, children: [T("Conception d'un Data Warehouse", { bold: true, size: 56, color: NAVY })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 0 }, children: [T("et d'une plateforme décisionnelle", { bold: true, size: 56, color: NAVY })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 360, after: 0 }, children: [T("ETL · Modélisation dimensionnelle · Power BI · Machine Learning", { size: 26, color: GREY })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 700, after: 0 }, children: [T("Cas d'étude : LEMO Nador — distribution Sidi Ali / Oulmès", { bold: true, size: 30 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 0 }, children: [T("Agence de Nador (BRANCH_CODE = 31) · Données 2024 – 2026", { size: 22, color: GREY })] }));
C.push(new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { before: 1400, after: 0 },
  border: { top: { style: BorderStyle.SINGLE, size: 6, color: BLUE, space: 6 } },
  children: [T("128 430 factures · 243 900 lignes · 2 570 clients · 629 produits · 66 vendeurs", { size: 20, color: GREY, break: 1 })]
}));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [T("Rapport généré le 10 juin 2026", { size: 20, italics: true, color: "777777" })] }));
C.push(new Paragraph({ children: [new PageBreak()] }));

// ── SOMMAIRE ────────────────────────────────────────────────────────────────
C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [T("Sommaire")] }));
C.push(new TableOfContents("Sommaire", { hyperlink: true, headingStyleRange: "1-3" }));
C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 1. INTRODUCTION ════════════════════
C.push(H1("1. Introduction et contexte"));

C.push(H2("1.1 Contexte métier"));
C.push(P("LEMO est le distributeur des marques d'eau et de boissons du groupe Les Eaux Minérales d'Oulmès (Sidi Ali, Oulmès, Bahia, Aïn Atlas, Vitalya, Glass', ainsi que des boissons gazeuses Orangina / Banga) sur la région de Nador, dans le nord-est du Maroc. L'activité relève du secteur des produits de grande consommation (FMCG) : ventes à haute fréquence, marges unitaires faibles, distribution par tournées terrain (préventeurs et livreurs) auprès d'un parc de points de vente (épiceries, supérettes, cafés-hôtels-restaurants)."));
C.push(P("Deux caractéristiques structurent l'analyse de ce métier : (1) une forte saisonnalité — la consommation d'eau explose en été et se contracte en hiver et pendant le Ramadan ; (2) une logique de tournée — chaque vendeur dessert un secteur, et la performance se mesure autant au chiffre d'affaires qu'à la couverture client et au « drop size » (panier moyen par visite)."));

C.push(H2("1.2 Objectifs du projet"));
C.push(P("Le projet consiste à transformer des extractions brutes du système de gestion (7 fichiers CSV) en un entrepôt de données fiable, puis à le valoriser par un tableau de bord décisionnel et des modèles prédictifs. Les objectifs sont :"));
C.push(bullet([T("Centraliser et fiabiliser ", { }), T("les données de vente, clients, produits et vendeurs dans un Data Warehouse PostgreSQL structuré.")]));
C.push(bullet("Modéliser le métier correctement : gestion des retours, des remises, des marques et de la récence client — sources des erreurs de KPI les plus courantes."));
C.push(bullet("Restituer la performance commerciale via un tableau de bord Power BI répondant à des questions business (Quand vend-on ? Quoi ? Qui vend ? À qui ?)."));
C.push(bullet("Anticiper : prévoir le chiffre d'affaires à 30 jours et détecter automatiquement les comportements de vente anormaux."));

C.push(H2("1.3 Périmètre et volumétrie des données"));
C.push(P("L'ensemble du projet est cadré sur l'agence de Nador (BRANCH_CODE = 31) et couvre la période du 1ᵉʳ janvier 2024 au 15 mai 2026. Volumétrie réelle mesurée par profilage :"));
C.push(dataTable(
  ["Fichier source", "Lignes", "Contenu"],
  [
    ["09_sinvoice_nador.csv", "128 430", "En-têtes de factures (date, client, vendeur, montants)"],
    ["10_lines_nador.csv", "243 900", "Lignes de facture (produit, quantité, prix, montant)"],
    ["05_clients_nador_final.csv", "2 570", "Clients avec GPS et segmentation (2 513 GPS valides)"],
    ["06_product.csv", "629", "Catalogue produits / SKU (26 prix sentinelles à neutraliser)"],
    ["02_role.csv", "91", "Rôles & tournées (66 pour Nador)"],
    ["03_person.csv", "≈ 1 388", "Personnes (commerciaux, livreurs)"],
    ["01_branch.csv", "5", "Agences / dépôts"]
  ],
  [3000, 1300, 4726]
));
C.push(spacer(60));
C.push(info("L'intégrité référentielle des sources est excellente : 0 ligne orpheline, 0 client orphelin, 0 doublon de clé facture, et l'égalité quantité × prix = montant est vérifiée partout. Le travail principal n'est donc pas de « réparer » les données, mais de modéliser correctement le métier."));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 2. ARCHITECTURE ════════════════════
C.push(H1("2. Architecture technique de la solution"));

C.push(H2("2.1 Vue d'ensemble : l'architecture en médaillon"));
C.push(P("La solution suit l'architecture « médaillon » (Bronze → Silver → Gold), standard des Data Warehouses modernes. Chaque couche a une responsabilité unique et ne dépend que de la précédente, ce qui rend le pipeline lisible, testable et reconstructible à tout moment."));
C.push(code([
  " ┌───────────┐    ┌───────────┐    ┌───────────┐    ┌───────────┐    ┌───────────┐",
  " │  7 CSV    │ →  │  BRONZE   │ →  │  SILVER   │ →  │   GOLD    │ →  │ POWER BI  │",
  " │  sources  │    │  raw_*    │    │  stg_*    │    │ star /    │    │    &      │",
  " │           │    │ (tables)  │    │  (vues)   │    │  faits    │    │    ML     │",
  " └───────────┘    └───────────┘    └───────────┘    └───────────┘    └───────────┘",
  "   extraction      copie brute      nettoyage &      modélisation     restitution &",
  "                   fidèle           normalisation    dimensionnelle    prédiction",
  "  ─────────────   ─────────────    ─────────────    ─────────────    ─────────────",
  "   pandas          to_sql           dbt (views)      dbt (tables)     DAX / Python"
]));
C.push(P([
  T("Rôle de chaque couche : ", { bold: true }),
  T("le "), T("Bronze", { bold: true }), T(" est une copie fidèle et non transformée des CSV (traçabilité, rejouabilité) ; le "),
  T("Silver", { bold: true }), T(" nettoie, type et normalise (1 vue par source) ; le "),
  T("Gold", { bold: true }), T(" expose un schéma en étoile prêt à l'analyse (faits + dimensions). Power BI et les scripts de Machine Learning consomment exclusivement le Gold.")
]));

C.push(H2("2.2 Pile technologique"));
C.push(dataTable(
  ["Composant", "Technologie", "Rôle dans le projet"],
  [
    ["Base de données", "PostgreSQL (base lemo_dw)", "Stockage des 3 couches (schémas bronze / silver / gold)"],
    ["Ingestion", "Python + pandas + SQLAlchemy", "Chargement des CSV vers le Bronze (01_load_bronze.py)"],
    ["Transformation", "dbt (data build tool)", "Vues Silver + tables Gold, tests, lineage, documentation"],
    ["Restitution", "Microsoft Power BI", "Modèle sémantique, mesures DAX, 4 pages de dashboard"],
    ["Prévision", "Facebook Prophet", "Forecast du CA quotidien à 30 jours"],
    ["Anomalies", "scikit-learn (Isolation Forest)", "Détection de comportements de vente atypiques"]
  ],
  [2200, 2900, 3926]
));
C.push(spacer(60));
C.push(P([
  T("Pourquoi dbt ? ", { bold: true }),
  T("dbt permet d'écrire les transformations en SQL pur tout en bénéficiant du versionnage Git, des dépendances automatiques entre modèles (la fonction "),
  T("ref()", { font: "Consolas", size: 19 }),
  T(" construit le graphe d'exécution), des tests de qualité intégrés et d'une documentation générée. C'est l'outil de référence de l'« Analytics Engineering ».")
]));

C.push(H2("2.3 Stratégie de matérialisation"));
C.push(P([
  T("Le choix de matérialisation est défini dans "), T("dbt_project.yml", { font: "Consolas", size: 19 }), T(" :")
]));
C.push(code([
  "models:",
  "  lemo_dbt:",
  "    silver:",
  "      +schema: silver",
  "      +materialized: view     # vues : légères, toujours à jour, pas de stockage",
  "    gold:",
  "      +schema: gold",
  "      +materialized: table    # tables : performantes pour Power BI"
]));
C.push(P([
  T("Le Silver est matérialisé en "), T("vues", { bold: true }), T(" (logique de nettoyage, recalculée à la volée, aucun stockage redondant) ; le Gold en "),
  T("tables", { bold: true }), T(" (lecture rapide pour les requêtes analytiques et Power BI). C'est le compromis standard performance / fraîcheur.")
]));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 3. BRONZE ════════════════════
C.push(H1("3. Couche Bronze — l'ingestion des sources"));
C.push(P([
  T("La couche Bronze est alimentée par le script "), T("01_load_bronze.py", { font: "Consolas", size: 19 }),
  T(". Son unique rôle : copier les 7 CSV tels quels dans des tables "), T("bronze.raw_*", { font: "Consolas", size: 19 }),
  T(" de PostgreSQL, sans aucune transformation métier. Cette fidélité garantit qu'on peut toujours rejouer tout le pipeline depuis la source.")]));

C.push(H2("3.1 Le motif « DROP CASCADE » "));
C.push(P([
  T("Problème technique résolu : les vues Silver dépendent des tables Bronze. Un simple "),
  T("DROP TABLE", { font: "Consolas", size: 19 }), T(" (ce que fait pandas avec "), T("if_exists='replace'", { font: "Consolas", size: 19 }),
  T(") est refusé par PostgreSQL tant qu'une vue en dépend. La solution implémentée drope explicitement en cascade avant de recharger :")
]));
C.push(code([
  "def drop_cascade_and_load(df, table_name, schema='bronze'):",
  "    with engine.connect() as conn:",
  "        conn.execute(text(",
  "            f\"DROP TABLE IF EXISTS {schema}.{table_name} CASCADE\"))",
  "        conn.commit()          # supprime la table ET les vues Silver dépendantes",
  "    df.to_sql(table_name, engine, schema=schema,",
  "              if_exists='replace', index=False)   # recrée table + insère",
  "",
  "# dbt run --select silver recrée ensuite les vues Silver droppées"
]));

C.push(H2("3.2 Chargement par lots des gros fichiers"));
C.push(P([
  T("Les lignes de facture (243 900 lignes) sont chargées par "), T("chunks", { italics: true }),
  T(" de 50 000 pour ne pas saturer la mémoire : premier lot en mode "), T("replace", { font: "Consolas", size: 19 }),
  T(" (création de la table), lots suivants en "), T("append", { font: "Consolas", size: 19 }), T(".")
]));
C.push(code([
  "for i, chunk in enumerate(pd.read_csv(..., chunksize=50000)):",
  "    mode = 'replace' if i == 0 else 'append'",
  "    chunk.to_sql('raw_lines_nador', engine, schema='bronze',",
  "                  if_exists=mode, index=False)"
]));
C.push(P([T("Toutes les lectures se font en "), T("encoding='utf-8-sig'", { font: "Consolas", size: 19 }), T(" pour gérer le BOM des exports Windows, et les codes (SINVOICE_CODE, PARTNER_CODE, PRODUCT_CODE…) sont forcés en texte pour préserver les zéros de tête.")]));
C.push(warn("Le chargement actuel est en mode « full refresh » (on efface et recharge les 244 000 lignes à chaque exécution). Acceptable pour un projet d'étude, mais en production il faudrait un chargement incrémental basé sur un filtre date_vente > dernière_date_chargée (cf. section 11)."));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 4. SILVER ════════════════════
C.push(H1("4. Couche Silver — nettoyage et normalisation"));
C.push(P("Le Silver comprend 6 vues, une par source. Chacune type les colonnes, nettoie les chaînes, neutralise les valeurs aberrantes et applique les premières règles métier. Voici les transformations les plus structurantes, avec exemples."));

C.push(H2("4.1 stg_invoices — la pièce maîtresse (retours signés)"));
C.push(P("C'est ici qu'est résolu le problème le plus important du projet : les lignes de retour (avoir) ont un montant POSITIF dans la source. Si on additionne tout, le CA est surévalué d'environ 0,9 %. La solution : créer dès le Silver un indicateur de signe."));
C.push(code([
  "CAST(type_facture AS SMALLINT)                         AS type_facture,",
  "",
  "CASE WHEN type_facture = 40 THEN TRUE ELSE FALSE END   AS est_retour,",
  "",
  "-- Signe : -1 pour les retours/avoirs, +1 pour les ventes",
  "CASE WHEN type_facture = 40 THEN -1 ELSE 1 END         AS signe_transaction,",
  "",
  "-- Taux de remise calculé (protégé contre la division par zéro)",
  "CASE WHEN COALESCE(\"AMOUNT\",0) > 0",
  "     THEN ROUND(\"DISCOUNT\" / \"AMOUNT\" * 100, 2) ELSE 0 END  AS taux_remise_pct"
]));
C.push(P([T("Filtres appliqués : période 2024-2026, montant ≥ 0, code facture non vide, et "),
  T("type_facture IN (10, 40)", { font: "Consolas", size: 19 }),
  T(" — ce qui exclut le type 16, une ligne unique aberrante. Le couple "),
  T("est_retour", { font: "Consolas", size: 19 }), T(" / "), T("signe_transaction", { font: "Consolas", size: 19 }),
  T(" sera propagé jusqu'à la table de faits et utilisé par toutes les mesures.")]));

C.push(H2("4.2 stg_clients — validation des coordonnées GPS"));
C.push(P("Les coordonnées GPS sont validées géographiquement : seules celles situées dans la « bounding box » du Maroc sont conservées, les autres deviennent NULL (évite les points aberrants sur la carte Power BI). La ville est mise en majuscules pour homogénéiser."));
C.push(code([
  "CASE",
  "  WHEN \"LATITUDE\"  BETWEEN 27.0 AND 36.0",
  "   AND \"LONGITUDE\" BETWEEN -13.0 AND -1.0",
  "  THEN CAST(\"LATITUDE\" AS DECIMAL(10,7)) ELSE NULL",
  "END                                          AS latitude,",
  "UPPER(TRIM(\"CITY\"))                          AS ville"
]));

C.push(H2("4.3 stg_products — neutralisation des prix sentinelles"));
C.push(P("Le catalogue contient 26 prix « sentinelles » (≥ 999 998, utilisés comme code « pas de prix »). Ils sont remplacés par NULL et le produit est marqué inactif, pour ne jamais fausser un prix moyen."));
C.push(code([
  "CASE",
  "  WHEN \"SALESPRICE\" >= 999998 THEN NULL",
  "  WHEN \"SALESPRICE\" <= 0      THEN NULL",
  "  ELSE CAST(\"SALESPRICE\" AS DECIMAL(10,3))",
  "END                                          AS prix_catalogue"
]));

C.push(H2("4.4 stg_roles — vendeurs lisibles et périmètre Nador"));
C.push(P("La vue rôles joint la table des personnes pour récupérer le nom du vendeur, nettoie les libellés de tournée parasites (#NAME?, ----), neutralise les placeholders (FIRSTNAME = '.'), regroupe les catégories techniques en libellés métier, et restreint le périmètre à l'agence 31."));
C.push(code([
  "CASE",
  "  WHEN r.\"ROLECATEGORY_CODE\" = 'CONVENTIONNEL' THEN 'Vente Directe'",
  "  WHEN r.\"ROLECATEGORY_CODE\" = 'PREVENTE'      THEN 'Prevente'",
  "  WHEN r.\"ROLECATEGORY_CODE\" = 'LIVREUR'       THEN 'Livraison'",
  "  WHEN r.\"ROLECATEGORY_CODE\" = 'CHR'           THEN 'CHR'",
  "  ELSE 'Autre'",
  "END                                          AS type_role_simplifie",
  "...",
  "WHERE CAST(r.\"BRANCH_CODE\" AS INTEGER) = 31    -- périmètre Nador"
]));

C.push(H2("4.5 stg_lines & stg_branches"));
C.push(bullet([T("stg_lines", { bold: true, font: "Consolas", size: 19 }), T(" : type les quantités/prix/montants, enrichit chaque ligne avec la marque / famille / emballage / contenance issues du référentiel produit (seed), et filtre les lignes de quantité ou prix nuls.")]));
C.push(bullet([T("stg_branches", { bold: true, font: "Consolas", size: 19 }), T(" : nettoie les libellés d'agence et restreint au dépôt 31.")]));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 5. SEED ════════════════════
C.push(H1("5. Le référentiel produit (seed dbt)"));
C.push(H2("5.1 Le problème : un mapping de marque par texte est faux"));
C.push(P([
  T("Déterminer la marque par un "), T("LIKE", { font: "Consolas", size: 19 }),
  T(" sur le libellé produit (par ex. "), T("UPPER(produit) LIKE '%SIDI ALI%'", { font: "Consolas", size: 19 }),
  T(") échoue sur les vrais libellés du catalogue : « SIDIALI » (collé) tombe dans « Autre », « VITALYA » et « Glass' » sont absents. Résultat mesuré : 5,7 % du volume mal classé et un mix-marques structurellement faux.")]));

C.push(H2("5.2 La solution : une table de correspondance versionnée"));
C.push(P([
  T("Le projet introduit un "), T("seed", { italics: true }), T(" dbt — un fichier "),
  T("product_mapping.csv", { font: "Consolas", size: 19 }),
  T(" versionné dans Git — qui associe chaque "), T("PRODUCT_CODE", { font: "Consolas", size: 19 }),
  T(" (clé stable) à sa marque, sous-marque, famille, type d'emballage et contenance. Le Silver joint ce référentiel au lieu de deviner :")]));
C.push(code([
  "FROM {{ source('bronze', 'raw_lines_nador') }} l",
  "LEFT JOIN {{ ref('product_mapping') }} m",
  "    ON TRIM(l.\"PRODUCT_CODE\") = m.product_code",
  "...",
  "COALESCE(m.marque, 'Autre')          AS marque,",
  "COALESCE(m.famille_produit, 'Autre') AS famille_produit"
]));
C.push(P("Validé sur les 629 SKU, ce référentiel ramène la part « Autre » à 0 % du volume. Le seed est lui aussi testé (clé unique, marque parmi une liste fermée)."));
C.push(info("Principe clé de modélisation : ne jamais déduire un attribut métier d'un texte sale. On s'appuie sur une clé stable (le code produit) et un référentiel validé une fois avec le métier."));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 6. GOLD ════════════════════
C.push(H1("6. Couche Gold — la modélisation dimensionnelle"));
C.push(H2("6.1 Le schéma en étoile"));
C.push(P("Le Gold expose un schéma en étoile : une table de faits centrale (les ventes) entourée de 5 dimensions descriptives. C'est le modèle de référence en BI : il est simple à comprendre, performant pour l'agrégation, et naturel pour Power BI."));
C.push(code([
  "                         ┌──────────────┐",
  "                         │   dim_date   │",
  "                         └──────┬───────┘",
  "                                │ date_key",
  "        ┌──────────────┐        │        ┌──────────────┐",
  "        │   dim_role   │────────┼────────│  dim_client  │",
  "        └──────────────┘  role_key│client_key └──────────────┘",
  "                         ┌────────┴────────┐",
  "                         │   FACT_VENTES   │   1 ligne = 1 produit",
  "                         │  (243 900 lig.) │   sur 1 facture",
  "                         └────────┬────────┘",
  "        ┌──────────────┐  product_key│branch_key ┌──────────────┐",
  "        │ dim_product  │────────┴───────────────│  dim_branch  │",
  "        └──────────────┘                         └──────────────┘"
]));
C.push(dataTable(
  ["Table de faits", "Clé étrangère", "→ Dimension", "Apporte"],
  [
    ["fact_ventes", "date_key", "dim_date", "Année, mois, saison, Ramadan, férié"],
    ["fact_ventes", "client_key", "dim_client", "Nom, ville, GPS, segment RFM, récence"],
    ["fact_ventes", "product_key", "dim_product", "Marque, famille, format, contenance"],
    ["fact_ventes", "role_key", "dim_role", "Vendeur, tournée, type de rôle"],
    ["fact_ventes", "branch_key", "dim_branch", "Agence / dépôt"]
  ],
  [1900, 1500, 1900, 3726]
));

C.push(H2("6.2 fact_ventes — grain et mesures signées"));
C.push(P([T("Le "), T("grain", { bold: true }), T(" (niveau de détail) de la table est explicite : "),
  T("une ligne = un produit vendu sur une facture", { italics: true }),
  T(". Les mesures sont déclinées en deux versions : brutes (toujours positives, pour réconciliation) et "),
  T("signées", { bold: true }), T(" (négatives sur les retours) — ces dernières sont à utiliser dans tous les KPI.")]));
C.push(code([
  "-- Mesures signées — À UTILISER dans tous les KPI",
  "l.quantite      * i.signe_transaction        AS quantite_signee,",
  "l.montant_ligne * i.signe_transaction        AS montant_signe,",
  "",
  "-- Remise répartie proportionnellement de l'en-tête vers la ligne",
  "CASE WHEN i.montant_ht > 0",
  "     THEN ROUND(i.remise * (l.montant_ligne / i.montant_ht), 2)",
  "     ELSE 0 END                              AS remise_repartie,",
  "",
  "(l.montant_ligne - remise_repartie) * i.signe_transaction AS montant_net_signe"
]));
C.push(P([T("La "), T("répartition proportionnelle", { bold: true }),
  T(" de la remise (et de la TVA) de l'en-tête vers chaque ligne — au prorata du montant de la ligne — est une technique d'allocation correcte qui permet d'analyser remise et marge au niveau le plus fin (produit), alors que la source ne les fournit qu'au niveau facture.")]));
C.push(P([T("La clé technique "), T("vente_key", { font: "Consolas", size: 19 }),
  T(" est une clé de substitution générée par "), T("ROW_NUMBER()", { font: "Consolas", size: 19 }),
  T(". Les jointures vers les dimensions sont en "), T("LEFT JOIN", { font: "Consolas", size: 19 }),
  T(" pour ne jamais perdre une vente si une clé descriptive manque.")]));

C.push(H2("6.3 dim_date — le calendrier métier"));
C.push(P([T("Générée par "), T("generate_series", { font: "Consolas", size: 19 }),
  T(" sur 2024-2026 (1 096 jours), cette dimension porte toute l'intelligence temporelle : année, trimestre, mois, semaine ISO, jour de la semaine, week-end, "),
  T("saison", { bold: true }), T(", "), T("jours fériés marocains", { bold: true }), T(" (9 dates) et surtout les périodes de "),
  T("Ramadan", { bold: true }), T(" 2024, 2025 et 2026 — indispensables pour analyser et prévoir une activité aussi saisonnière.")]));

C.push(H2("6.4 dim_client — la récence recalculée depuis les faits"));
C.push(P("Défaut classique évité : la récence et l'activité du CSV sont figées au moment de l'extraction. Ici, nb_factures, CA, première / dernière commande, récence et est_actif sont RECALCULÉS depuis les ventes à chaque exécution. Le CSV ne sert qu'à l'identité, au GPS et au segment initial."));
C.push(code([
  "WITH client_activity AS (",
  "    SELECT partner_code,",
  "        COUNT(DISTINCT sinvoice_code)                AS nb_factures_reel,",
  "        SUM(montant_ht)                              AS ca_reel,",
  "        MAX(date_vente)                              AS derniere_commande,",
  "        CAST(CURRENT_DATE - MAX(date_vente) AS INT)  AS recence_jours_reel",
  "    FROM {{ ref('stg_invoices') }}",
  "    WHERE NOT est_retour",
  "    GROUP BY partner_code",
  ")"
]));

C.push(H2("6.5 dim_product, dim_role, dim_branch"));
C.push(bullet([T("dim_product", { bold: true, font: "Consolas", size: 19 }), T(" : marque/famille/format issus du seed, clé de substitution product_key, prix catalogue nettoyé.")]));
C.push(bullet([T("dim_role", { bold: true, font: "Consolas", size: 19 }), T(" : vendeur, tournée et type de rôle simplifié, clé role_key.")]));
C.push(bullet([T("dim_branch", { bold: true, font: "Consolas", size: 19 }), T(" : l'agence de Nador (branch_key = branch_code = 31).")]));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 7. QUALITÉ ════════════════════
C.push(H1("7. Gouvernance et qualité des données"));
C.push(P([T("La qualité n'est pas laissée au hasard : elle est codifiée dans "), T("schema.yml", { font: "Consolas", size: 19 }),
  T(" et vérifiée automatiquement par "), T("dbt test", { font: "Consolas", size: 19 }), T(". Quatre familles de tests sont utilisées :")]));
C.push(dataTable(
  ["Test dbt", "Vérifie que…", "Exemple dans le projet"],
  [
    ["unique", "Aucune valeur en double", "vente_key, product_key, partner_code"],
    ["not_null", "Aucune valeur manquante", "date_key, montant_signe, recence_jours"],
    ["relationships", "Chaque FK existe dans la dimension", "fact_ventes.date_key → dim_date"],
    ["accepted_values", "Valeur dans une liste fermée", "marque ∈ {Sidi Ali, Oulmès…}, signe ∈ {1, -1}"]
  ],
  [1900, 3200, 3926]
));
C.push(spacer(60));
C.push(P("Extrait du contrat de qualité de la table de faits :"));
C.push(code([
  "- name: fact_ventes",
  "  columns:",
  "    - name: vente_key",
  "      tests: [unique, not_null]",
  "    - name: date_key",
  "      tests:",
  "        - not_null",
  "        - relationships: { to: ref('dim_date'), field: date_key }",
  "    - name: signe_transaction",
  "      tests:",
  "        - accepted_values: { values: [1, -1] }"
]));
C.push(tip("Les tests relationships et accepted_values sont exactement ce qu'un jury de module BI attend : ils prouvent que l'intégrité du modèle est garantie en continu, pas seulement à la main. C'est un vrai marqueur de maturité."));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 8. POWER BI ════════════════════
C.push(H1("8. Le tableau de bord Power BI"));
C.push(H2("8.1 Modèle sémantique et mesures DAX"));
C.push(P("Power BI se connecte directement aux tables Gold de PostgreSQL et reconstruit le schéma en étoile. Toute la logique de calcul est portée par des mesures DAX centralisées (dossier _Mesures), toutes fondées sur les colonnes signées pour garantir l'exactitude du CA et des volumes."));
C.push(code([
  "CA Total        = SUM(fact_ventes[montant_signe])",
  "Volume Total    = SUM(fact_ventes[quantite_signee])",
  "Nb Factures     = DISTINCTCOUNT(fact_ventes[sinvoice_code])",
  "Nb Clients      = DISTINCTCOUNT(fact_ventes[client_key])",
  "Ticket Moyen    = DIVIDE([CA Total], [Nb Factures])",
  "Taux Remise %   = DIVIDE(SUM(fact_ventes[remise_repartie]),",
  "                         SUM(fact_ventes[montant_ligne]))",
  "Nb Retours      = CALCULATE([Nb Factures], fact_ventes[est_retour] = TRUE)",
  "",
  "-- Comparaisons temporelles (s'appuient sur dim_date)",
  "CA Annee Precedente = CALCULATE([CA Total], SAMEPERIODLASTYEAR(dim_date[date_key]))",
  "Croissance YoY %    = DIVIDE([CA Total]-[CA Annee Precedente],[CA Annee Precedente])",
  "CA Mois Precedent   = CALCULATE([CA Total], DATEADD(dim_date[date_key],-1,MONTH))",
  "Croissance MoM %    = DIVIDE([CA Total]-[CA Mois Precedent],[CA Mois Precedent])"
]));
C.push(P([T("Résultats consolidés affichés (bandeau de KPI) : "),
  T("CA Total ≈ 155,9 M DH", { bold: true }), T(", Volume 5,94 M unités, 128 421 factures, 2 569 clients, ticket moyen 1 214 DH, taux de remise 9 %, taux de retour 7 %, croissance YoY +15 %.")]));

C.push(H2("8.2 Organisation : 1 page = 1 question business"));
C.push(P("Le rapport est organisé en 4 pages, chacune répondant à une question décisionnelle précise, du général au détail."));

C.push(H3("Page 1 — Vue d'ensemble commerciale (« Combien, de quoi ? »)"));
C.push(bullet("Bandeau de 12 KPI avec croissance annuelle (YoY) et mensuelle (MoM)."));
C.push(bullet("Top produits par CA (Pareto), répartition du CA par marque (anneau), évolution mensuelle 2024-2026 (la saisonnalité estivale y est très lisible)."));
C.push(placeholder("Insérer la capture : Page 1 — Vue d'ensemble commerciale"));

C.push(H3("Page 2 — Performance des vendeurs & tournées (« Qui vend ? »)"));
C.push(bullet("Classement des vendeurs par CA et tableau croisé vendeur × jour de la semaine (heatmap d'activité)."));
C.push(bullet("Filtre par type de rôle (Vente directe, Prévente, Livreur, CHR…)."));
C.push(placeholder("Insérer la capture : Page 2 — Performance des vendeurs"));

C.push(H3("Page 3 — Segmentation & couverture client (« À qui ? »)"));
C.push(bullet("Détail des clients par valeur et segment RFM, répartition du CA par segment, et carte géographique des points de vente colorée par segment."));
C.push(placeholder("Insérer la capture : Page 3 — Clients & RFM"));

C.push(H3("Page 4 — Prévisions de CA & détection d'anomalies (« Que se passe-t-il demain ? »)"));
C.push(bullet("Courbe CA réel vs prévision à 30 jours, cartes KPI (CA prévu, moyenne/jour), composantes du modèle, et tableau d'anomalies vendeurs à investiguer."));
C.push(placeholder("Insérer la capture : Page 4 — Prévisions & Anomalies (ML)"));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 9. MACHINE LEARNING ════════════════════
C.push(H1("9. Les modèles de Machine Learning"));
C.push(P("Deux modèles non supervisés exploitent le Gold, et écrivent leurs résultats dans des tables consommées par Power BI."));

C.push(H2("9.1 ML-1 — Prévision du CA (Facebook Prophet)"));
C.push(P([T("Objectif : "), T("prévoir le chiffre d'affaires des 30 prochains jours", { bold: true }),
  T(". Prophet décompose une série temporelle en tendance + saisonnalités + effets d'événements, puis projette. Données d'entrée : le CA net quotidien (hors retours) agrégé depuis la table de faits.")]));
C.push(code([
  "SELECT date_key AS ds, SUM(montant_signe) AS y",
  "FROM gold.fact_ventes",
  "WHERE est_retour = FALSE",
  "GROUP BY date_key ORDER BY date_key      -- ≈ 811 jours d'historique"
]));
C.push(P("Configuration du modèle — les choix métier sont explicites :"));
C.push(code([
  "ramadan    = holidays Ramadan 2024-2025-2026  (upper_window = 6)",
  "fete_trone = 30 juillet (Fête du Trône)",
  "",
  "model = Prophet(",
  "    seasonality_mode      = 'multiplicative',  # l'été MULTIPLIE les ventes",
  "    yearly_seasonality    = True,              # cycle annuel (été/hiver)",
  "    weekly_seasonality    = True,              # jours de livraison",
  "    changepoint_prior_scale = 0.05,            # tendance stable (marché mûr)",
  "    holidays = jours_feries )                  # Ramadan + Fête du Trône"
]));
C.push(P([T("Le mode "), T("multiplicatif", { bold: true }),
  T(" est le bon choix : en été, les ventes ne montent pas d'un montant fixe mais sont multipliées. Les résultats sont écrits dans "),
  T("gold.ml_forecast_ca", { font: "Consolas", size: 19 }), T(" (colonnes "),
  T("date_prevision, ca_prevu, ca_min, ca_max, est_futur", { font: "Consolas", size: 19 }), T(").")]));
C.push(P([T("Résultats : "), T("CA total prévu sur 30 jours ≈ 6,86 M DH", { bold: true }),
  T(", soit ≈ 228 700 DH / jour — en légère hausse, cohérent avec l'approche de l'été.")]));
C.push(img("forecast_ca.png", 560, 397, "Prévision du CA — réel vs prévu à 30 jours"));
C.push(caption("Figure 1 — CA quotidien réel (bleu) et prévision à 30 jours avec intervalle de confiance (Prophet)."));
C.push(img("forecast_components.png", 430, 577, "Composantes du modèle Prophet"));
C.push(caption("Figure 2 — Décomposition : tendance, saisonnalité annuelle (pic estival), hebdomadaire et effet Ramadan."));

C.push(H2("9.2 ML-2 — Détection d'anomalies vendeurs (Isolation Forest)"));
C.push(P([T("Objectif : "), T("repérer les jours où un vendeur se comporte anormalement", { bold: true }),
  T(". La difficulté : un gros vendeur et un petit vendeur ne sont pas comparables directement. La solution est de comparer chaque vendeur à SA PROPRE moyenne, via des écarts normalisés (en sigmas). Données : 1 ligne par vendeur × jour ouvré sur 365 jours.")]));
C.push(P("Les 5 variables analysées, puis le modèle :"));
C.push(code([
  "features = ['ecart_ca_sigma',     # écart du CA à SA moyenne (sigmas)",
  "            'ecart_remise_sigma', # écart de remise à SA moyenne",
  "            'ratio_ca_moy',       # CA du jour / CA moyen",
  "            'ratio_clients_moy',  # clients visités / habituel",
  "            'nb_retours']         # retours du jour",
  "",
  "X_scaled = StandardScaler().fit_transform(df[features])",
  "iso = IsolationForest(contamination=0.05, n_estimators=200, random_state=42)",
  "df['anomalie']       = iso.fit_predict(X_scaled)        # -1 = anomalie",
  "df['score_anomalie'] = iso.decision_function(X_scaled)  # plus négatif = pire"
]));
C.push(P([T("La "), T("détection", { bold: true }), T(" est faite par l'algorithme (apprentissage non supervisé : un point « normal » est difficile à isoler, une anomalie s'isole vite). La "),
  T("classification et la sévérité", { bold: true }), T(" sont ensuite posées par des règles métier explicites :")]));
C.push(code([
  "if ca_jour < ca_moy * 0.20 :  'CA très bas (< 20% de sa moyenne)'",
  "if remise_moy > 20         :  'Remise > 20% (seuil critique)'",
  "if nb_retours > 5          :  'Nombreux retours (... ce jour)'",
  "if ca_jour > ca_moy * 5    :  'CA anormalement élevé (> 5x moyenne)'",
  "",
  "severite = 'Critique' si |score| > 0.15, 'Élevée' si > 0.10, sinon 'Modérée'"
]));
C.push(P([T("Résultats : "), T("26 anomalies détectées sur 513 jours-vendeur", { bold: true }),
  T(" (2 critiques, 6 élevées, 18 modérées), écrites dans "),
  T("gold.ml_anomalies", { font: "Consolas", size: 19 }),
  T(" pour le tableau d'alertes Power BI.")]));

C.push(H2("9.3 ML ou règles ? Une honnêteté de méthode"));
C.push(P("Distinction importante à assumer en soutenance : tout n'est pas du « pur ML », et c'est normal dans un projet réel."));
C.push(dataTable(
  ["Élément", "Nature", "Commentaire"],
  [
    ["Prophet (prévision)", "Vrai ML", "Apprend tendance + saisonnalité depuis les données"],
    ["Isolation Forest (détection)", "Vrai ML", "Isole les points rares sans seuil prédéfini"],
    ["Classification d'anomalie", "Règles métier", "if/seuils (20 %, ×5…) décidés par l'analyste"],
    ["Événements Ramadan / Fête", "Décision humaine", "Injectés dans Prophet par connaissance métier"]
  ],
  [2700, 1900, 4426]
));
C.push(spacer(60));
C.push(info("La valeur d'un data analyst n'est pas de faire « 100 % ML », mais de combiner correctement les algorithmes (détection objective) et la connaissance métier (seuils, événements, interprétation)."));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 10. ORCHESTRATION ════════════════════
C.push(H1("10. Exécution du pipeline de bout en bout"));
C.push(P("La chaîne complète se rejoue en quatre étapes ordonnées :"));
C.push(code([
  "# 1) Ingestion : CSV → Bronze (PostgreSQL)",
  "python 01_load_bronze.py",
  "",
  "# 2) Transformation : Silver (vues) + Gold (tables)",
  "cd lemo_dbt",
  "..\\venv\\Scripts\\dbt seed     # charge le référentiel produit",
  "..\\venv\\Scripts\\dbt run      # construit silver puis gold",
  "..\\venv\\Scripts\\dbt test     # vérifie la qualité (gate)",
  "",
  "# 3) Machine Learning (consomme le Gold)",
  "python lemo_ml\\01_forecast_prophet.py",
  "python lemo_ml\\02_anomaly_detection.py",
  "",
  "# 4) Power BI : Actualiser pour rafraîchir le modèle"
]));
C.push(P([T("Ordre logique : "), T("Bronze → Silver → Gold → tests → ML → BI", { bold: true }),
  T(". Le "), T("dbt test", { font: "Consolas", size: 19 }),
  T(" doit idéalement bloquer la suite : on n'entraîne pas un modèle sur des données qui échouent aux tests.")]));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 11. LIMITES ════════════════════
C.push(H1("11. Limites et axes d'amélioration"));
C.push(P("Pour faire évoluer le projet vers un niveau « production », voici les améliorations prioritaires, par ordre de valeur."));
C.push(dataTable(
  ["#", "Axe d'amélioration", "Effort", "Impact"],
  [
    ["1", "Membre « Inconnu » (-1) dans les dimensions + COALESCE des FK (éviter les ventes invisibles)", "Faible", "Fiabilité"],
    ["2", "Recalculer le segment RFM en quintiles dans dbt (au lieu d'une étiquette figée du CSV)", "Moyen", "Cohérence"],
    ["3", "Chargement incrémental du Bronze (watermark sur date_vente) au lieu du full refresh", "Moyen", "Performance"],
    ["4", "Backtest de Prophet (cross-validation → MAPE) pour chiffrer la fiabilité de la prévision", "Faible", "Crédibilité"],
    ["5", "Intégrer les tables ML au DAG dbt (sources documentées + tests) et orchestrer (run_all)", "Moyen", "Industrialisation"],
    ["6", "Test de réconciliation : Σ montant fact = Σ source ; unicité du grain (sinvoice × produit)", "Faible", "Confiance"],
    ["7", "Analyse de marge (coût d'achat) en plus du CA, et cohortes de rétention client", "Moyen", "Valeur métier"]
  ],
  [500, 5326, 1400, 1800]
));

C.push(new Paragraph({ children: [new PageBreak()] }));

// ════════════════════ 12. CONCLUSION ════════════════════
C.push(H1("12. Conclusion"));
C.push(P("Ce projet met en œuvre une chaîne décisionnelle complète et cohérente : de l'ingestion brute jusqu'aux modèles prédictifs, en passant par une modélisation dimensionnelle rigoureuse et une restitution Power BI orientée décision."));
C.push(P("Les points forts méthodologiques sont l'architecture médaillon Bronze/Silver/Gold, le schéma en étoile, le traitement correct des retours par mesures signées, la répartition proportionnelle remise/TVA, le référentiel produit versionné, le recalcul des indicateurs client depuis les faits, et une gouvernance qualité par tests dbt (relationships, accepted_values)."));
C.push(P("Sur le plan analytique, le tableau de bord répond à des questions business claires (saisonnalité, performance des tournées, segmentation client) et les modèles ML apportent une dimension d'anticipation (prévision du CA, détection d'anomalies). Les axes d'amélioration identifiés — chargement incrémental, RFM calculé, backtest, orchestration unifiée — tracent un chemin net vers une solution industrialisée."));
C.push(spacer(120));
C.push(P([T("En une phrase : ", { bold: true }),
  T("une base technique solide et des données étonnamment propres, exploitées par une modélisation métier soignée qui rend les KPI fiables et les dashboards crédibles.", { italics: true })]));

// ════════════════════════════════════════════════════════════════════════
//  DOCUMENT
// ════════════════════════════════════════════════════════════════════════
const doc = new Document({
  creator: "Module BI — LEMO Nador",
  title: "Rapport BI — Data Warehouse LEMO Nador",
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial", color: NAVY },
        paragraph: { spacing: { before: 320, after: 180 }, outlineLevel: 0, keepNext: true,
          border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: BLUE, space: 4 } } }
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial", color: BLUE },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1, keepNext: true }
      },
      {
        id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 23, bold: true, font: "Arial", color: GREY },
        paragraph: { spacing: { before: 180, after: 90 }, outlineLevel: 2, keepNext: true }
      }
    ]
  },
  numbering: {
    config: [
      { reference: bulletsRef, levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1040, hanging: 280 } } } }
      ] },
      { reference: numRef, levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }
      ] }
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 }, // A4
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
      }
    },
    headers: {
      default: new Header({ children: [new Paragraph({
        alignment: AlignmentType.RIGHT,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "D0D0D0", space: 2 } },
        children: [T("Data Warehouse & BI — LEMO Nador (Sidi Ali)", { size: 16, color: "888888" })]
      })] })
    },
    footers: {
      default: new Footer({ children: [new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: 9026 }],
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: "D0D0D0", space: 2 } },
        children: [
          T("Module Business Intelligence", { size: 16, color: "888888" }),
          T("\tPage ", { size: 16, color: "888888" }),
          new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "888888" }),
          T(" / ", { size: 16, color: "888888" }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "888888" })
        ]
      })] })
    },
    children: C
  }]
});

Packer.toBuffer(doc).then(buffer => {
  const out = path.join(__dirname, "Rapport_BI_DataWarehouse_LEMO_Nador.docx");
  fs.writeFileSync(out, buffer);
  console.log("OK -> " + out + "  (" + (buffer.length / 1024).toFixed(0) + " Ko)");
});
