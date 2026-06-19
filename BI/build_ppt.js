// Générateur du PowerPoint de soutenance — Data Warehouse & BI LEMO Nador
// Usage: node build_ppt.js
const path = require("path");
const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";          // 13.33 x 7.5 in
pres.author = "BOUAZZA Mohamed";
pres.title  = "Data Warehouse & BI — LEMO Nador";

// ── Palette ────────────────────────────────────────────────────────────────
const NAVY="14294A", NAVY2="1F3864", BLUE="2E6FB0", BLUE2="2E9BD6", ICE="DCE7F5",
      GOLD="C9A227", TEAL="0E7C7B", GREY="5B6470", MUTED="8A95A3",
      LIGHT="F5F8FC", INK="26323F", LINEC="E5EBF3", DARKLINE="223B59";
const HEAD="Trebuchet MS", BODY="Calibri", MONO="Consolas";
const W=13.33, H=7.5, TOTAL=24;
let page=0;

// ── Assets ─────────────────────────────────────────────────────────────────
const ARCH  = path.join(__dirname, "architecture_medaillon.png");
const FCA   = path.join(__dirname, "..", "lemo_ml", "forecast_ca.png");
const FCOMP = path.join(__dirname, "..", "lemo_ml", "forecast_components.png");

// ── Helpers ──────────────────────────────────────────────────────────────────
const shadow = () => ({ type:"outer", color:"9AA7B5", blur:7, offset:3, angle:135, opacity:0.22 });
const R = () => pres.shapes.RECTANGLE, RR = () => pres.shapes.ROUNDED_RECTANGLE,
      OV = () => pres.shapes.OVAL, LN = () => pres.shapes.LINE;

function footer(s, dark){
  const c = dark ? "6E89AD" : MUTED;
  s.addText("Soutenance PFA · Data Warehouse & BI — LEMO Nador (Sidi Ali)",
    { x:0.6, y:7.06, w:9.5, h:0.3, fontSize:9, color:c, fontFace:BODY, margin:0 });
  s.addText(`${page} / ${TOTAL}`,
    { x:11.7, y:7.06, w:1.03, h:0.3, fontSize:9, color:c, fontFace:BODY, align:"right", margin:0 });
}

function content(title, eyebrow){
  page++;
  const s = pres.addSlide();
  s.background = { color: LIGHT };
  s.addShape(R(), { x:0.6, y:0.5, w:0.13, h:0.52, fill:{color:GOLD} });
  s.addText(title, { x:0.86, y:0.42, w:11.8, h:0.66, fontSize:27, bold:true, color:NAVY, fontFace:HEAD, margin:0, valign:"middle" });
  if (eyebrow) s.addText(eyebrow, { x:0.86, y:1.08, w:11.8, h:0.32, fontSize:12.5, color:BLUE, fontFace:BODY, italic:true, margin:0 });
  footer(s, false);
  return s;
}

function section(num, title, sub){
  page++;
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addText(num, { x:8.3, y:0.3, w:4.7, h:7.0, fontSize:230, bold:true, color:"1C3656", fontFace:HEAD, align:"right", valign:"middle", margin:0 });
  s.addText(`PARTIE ${num}`, { x:0.95, y:2.55, w:8, h:0.4, fontSize:14, color:"7FA8D6", fontFace:BODY, charSpacing:4, margin:0 });
  s.addShape(R(), { x:0.97, y:3.12, w:0.75, h:0.12, fill:{color:GOLD} });
  s.addText(title, { x:0.92, y:3.35, w:8.4, h:1.5, fontSize:38, bold:true, color:"FFFFFF", fontFace:HEAD, margin:0, valign:"top" });
  if (sub) s.addText(sub, { x:0.97, y:4.95, w:8.2, h:0.9, fontSize:14, color:"C7D9EE", fontFace:BODY, margin:0 });
  footer(s, true);
  return s;
}

function card(s, x, y, w, h, title, lines, accent, titleColor){
  s.addShape(R(), { x, y, w, h, fill:{color:"FFFFFF"}, line:{color:LINEC, width:1}, shadow: shadow() });
  s.addShape(R(), { x, y, w:0.1, h, fill:{color: accent || BLUE} });
  s.addText(title, { x:x+0.3, y:y+0.16, w:w-0.5, h:0.42, fontSize:15, bold:true, color:titleColor || NAVY, fontFace:HEAD, margin:0, valign:"middle" });
  if (lines && lines.length){
    s.addText(lines.map(t => ({ text:t, options:{ breakLine:true, paraSpaceAfter:5 } })),
      { x:x+0.3, y:y+0.66, w:w-0.55, h:h-0.82, fontSize:11.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
  }
}

function stat(s, x, y, w, value, label, color){
  s.addText(value, { x, y, w, h:0.74, fontSize:33, bold:true, color: color || NAVY, fontFace:HEAD, align:"center", margin:0 });
  s.addText(label, { x, y:y+0.72, w, h:0.5, fontSize:11, color:GREY, fontFace:BODY, align:"center", margin:0, valign:"top" });
}

function bullets(s, x, y, w, h, items, o={}){
  s.addText(items.map(t => {
    const txt = typeof t === "string" ? t : t.text;
    const bold = typeof t === "object" && t.bold;
    return { text: txt, options:{ bullet:{ indent:14 }, breakLine:true, paraSpaceAfter: o.gap!=null?o.gap:7, bold:!!bold, color: o.color||INK } };
  }), { x, y, w, h, fontSize:o.fontSize||12.5, fontFace:BODY, margin:0, valign:"top" });
}

function codeBox(s, x, y, w, h, lines){
  s.addShape(R(), { x, y, w, h, fill:{color:"0F2138"}, line:{color:DARKLINE, width:1} });
  s.addText(lines.map(t => ({ text: t.length? t : " ", options:{ breakLine:true } })),
    { x:x+0.22, y:y+0.16, w:w-0.4, h:h-0.3, fontSize:10.5, color:"D7E3F2", fontFace:MONO, margin:0, valign:"top", lineSpacingMultiple:1.02 });
}

function drawLine(s, ax, ay, bx, by, color, width){
  const x=Math.min(ax,bx), y=Math.min(ay,by), w=Math.abs(bx-ax), h=Math.abs(by-ay);
  const same = ((bx-ax)>=0) === ((by-ay)>=0);
  s.addShape(LN(), { x, y, w, h, line:{ color, width }, flipV: !same });
}

function styledTable(s, headers, rows, o){
  const head = headers.map((hd,i) => ({ text:hd, options:{ fill:{color:o.headFill||NAVY}, color:"FFFFFF", bold:true, fontFace:HEAD, fontSize:o.headSize||11.5, align:(o.aligns&&o.aligns[i])||"left", valign:"middle" } }));
  const body = rows.map((r,ri) => r.map((c,i) => ({ text:String(c), options:{ fill:{color: ri%2? "EDF2F9":"FFFFFF"}, color:INK, fontFace:BODY, fontSize:o.bodySize||11, align:(o.aligns&&o.aligns[i])||"left", valign:"middle" } })));
  s.addTable([head, ...body], { x:o.x, y:o.y, w:o.w, colW:o.colW, rowH:o.rowH||0.4, border:{pt:0.5, color:"D8E0EA"}, margin:[3,5,3,5], autoPage:false });
}

function pill(s, x, y, w, h, text, fill, txtColor){
  s.addShape(RR(), { x, y, w, h, fill:{color:fill}, rectRadius:0.08 });
  s.addText(text, { x, y, w, h, fontSize:10.5, bold:true, color:txtColor||"FFFFFF", fontFace:BODY, align:"center", valign:"middle", margin:0 });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 1 — TITRE
// ════════════════════════════════════════════════════════════════════════
(() => {
  page++;
  const s = pres.addSlide();
  s.background = { color: NAVY };
  // bandeau université
  s.addShape(R(), { x:0, y:0, w:W, h:0.95, fill:{color:"0F2038"} });
  s.addText("UNIVERSITÉ ABDELMALEK ESSAÂDI  —  FACULTÉ DES SCIENCES ET TECHNIQUES DE TANGER",
    { x:0.6, y:0.18, w:12.1, h:0.32, fontSize:12.5, bold:true, color:"AFC6E4", fontFace:HEAD, charSpacing:1, margin:0 });
  s.addText("Département Génie Informatique  ·  Filière TTIA1",
    { x:0.6, y:0.52, w:12.1, h:0.3, fontSize:11, color:"7FA8D6", fontFace:BODY, margin:0 });
  // accents
  s.addShape(R(), { x:0.6, y:1.75, w:0.9, h:0.13, fill:{color:GOLD} });
  s.addText("PROJET DE FIN D'ANNÉE (PFA)  ·  MODULE BUSINESS INTELLIGENCE",
    { x:0.6, y:2.0, w:12, h:0.4, fontSize:14, bold:true, color:"8FB2DA", fontFace:BODY, charSpacing:2, margin:0 });
  s.addText("Conception d'un Data Warehouse\net d'une plateforme décisionnelle",
    { x:0.58, y:2.5, w:12.1, h:1.7, fontSize:42, bold:true, color:"FFFFFF", fontFace:HEAD, margin:0, lineSpacingMultiple:1.0 });
  s.addText("ETL  ·  Modélisation dimensionnelle  ·  Power BI  ·  Machine Learning",
    { x:0.6, y:4.25, w:12, h:0.5, fontSize:16, color:"CADCEF", fontFace:BODY, italic:true, margin:0 });
  // cas d'étude
  s.addShape(RR(), { x:0.6, y:5.0, w:7.5, h:0.78, fill:{color:"1C3A5E"}, rectRadius:0.08 });
  s.addText([
    { text:"Cas d'étude :  ", options:{ color:GOLD, bold:true } },
    { text:"LEMO Nador — distribution Sidi Ali / Oulmès  (Agence Nador · 2024–2026)", options:{ color:"EAF2FB" } }
  ], { x:0.85, y:5.0, w:7.1, h:0.78, fontSize:13, fontFace:BODY, valign:"middle", margin:0 });
  // auteurs / encadrement
  s.addText([
    { text:"Réalisé par :  ", options:{ color:"7FA8D6" } },
    { text:"BOUAZZA Mohamed", options:{ color:"FFFFFF", bold:true, breakLine:true } },
    { text:"Encadré par :  ", options:{ color:"7FA8D6" } },
    { text:"Pr. EZZYANI   ·   Mme Salma CHRIT", options:{ color:"FFFFFF", breakLine:true } },
    { text:"Année universitaire 2025 – 2026", options:{ color:"9FB8D6", italic:true } }
  ], { x:8.5, y:5.0, w:4.2, h:1.5, fontSize:12.5, fontFace:BODY, margin:0, lineSpacingMultiple:1.25, valign:"top" });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 2 — PLAN
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Plan de la présentation");
  const items = [
    "Contexte, données réelles & objectifs",
    "Architecture médaillon & chaîne ETL",
    "Modélisation dimensionnelle (schéma en étoile)",
    "Qualité, gouvernance & tableau de bord Power BI",
    "Machine Learning : prévision & détection d'anomalies",
    "Résultats, limites & perspectives"
  ];
  const colX=[0.95, 6.95], yStart=1.95, step=1.55;
  items.forEach((t,i) => {
    const col = i<3 ? 0 : 1, row = i%3;
    const x = colX[col], y = yStart + row*step;
    s.addShape(OV(), { x, y, w:0.62, h:0.62, fill:{color: i%2? BLUE : NAVY2}, shadow: shadow() });
    s.addText(String(i+1), { x, y, w:0.62, h:0.62, fontSize:20, bold:true, color:"FFFFFF", fontFace:HEAD, align:"center", valign:"middle", margin:0 });
    s.addText(t, { x:x+0.85, y:y-0.05, w:4.7, h:0.75, fontSize:14.5, bold:true, color:INK, fontFace:HEAD, valign:"middle", margin:0 });
  });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 3 — CONTEXTE & PROBLÉMATIQUE
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Contexte & problématique", "LEMO — distributeur des marques du groupe Les Eaux Minérales d'Oulmès à Nador");
  s.addText("LEMO distribue les eaux et boissons du groupe Oulmès (Sidi Ali, Oulmès, Bahia, Aïn Atlas, Vitalya, Glass', Orangina) sur la région de Nador. Activité FMCG : ventes à haute fréquence, marges unitaires faibles, distribution par tournées terrain.",
    { x:0.6, y:1.55, w:12.1, h:0.9, fontSize:13, color:INK, fontFace:BODY, margin:0, valign:"top" });
  const cy=2.7, ch=1.95, cw=3.85;
  card(s, 0.6, cy, cw, ch, "Forte saisonnalité", ["La consommation d'eau explose en été et se contracte en hiver et pendant le Ramadan.", "→ enjeu de prévision et de stock."], BLUE);
  card(s, 4.74, cy, cw, ch, "Logique de tournée", ["Chaque vendeur dessert un secteur.", "Performance = CA + couverture client + « drop size » (panier/visite)."], GOLD);
  card(s, 8.88, cy, cw, ch, "Consigne & retours", ["Verre consigné et avoirs (retours) à montant positif dans la source.", "→ risque de KPI faux."], TEAL);
  // problématique
  s.addShape(R(), { x:0.6, y:5.05, w:12.13, h:1.5, fill:{color:ICE}, line:{color:"Bcd0ea", width:1} });
  s.addShape(R(), { x:0.6, y:5.05, w:0.12, h:1.5, fill:{color:NAVY2} });
  s.addText("Problématique", { x:0.9, y:5.18, w:11.6, h:0.35, fontSize:13, bold:true, color:NAVY2, fontFace:HEAD, margin:0 });
  s.addText("Comment transformer des extractions brutes (7 fichiers CSV) en un entrepôt de données fiable, puis le valoriser par des tableaux de bord décisionnels et des modèles prédictifs — tout en évitant les erreurs métier (retours, marques, récence) qui faussent les indicateurs ?",
    { x:0.9, y:5.55, w:11.6, h:0.95, fontSize:12.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 4 — OBJECTIFS
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Objectifs du projet");
  const data = [
    ["1","Centraliser & fiabiliser","Réunir ventes, clients, produits et vendeurs dans un Data Warehouse PostgreSQL structuré.", BLUE],
    ["2","Modéliser le métier","Traiter correctement retours, remises, marques et récence — sources des KPI faux.", GOLD],
    ["3","Restituer la performance","Tableau de bord Power BI : 1 page = 1 question business (Quand ? Quoi ? Qui ? À qui ?).", TEAL],
    ["4","Anticiper","Prévoir le CA à 30 jours et détecter automatiquement les comportements de vente anormaux.", NAVY2]
  ];
  const cw=5.95, ch=1.95, xs=[0.6,6.78], ys=[1.65,3.78];
  data.forEach((d,i) => {
    const x=xs[i%2], y=ys[Math.floor(i/2)];
    s.addShape(R(), { x, y, w:cw, h:ch, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    s.addShape(OV(), { x:x+0.28, y:y+0.3, w:0.7, h:0.7, fill:{color:d[3]} });
    s.addText(d[0], { x:x+0.28, y:y+0.3, w:0.7, h:0.7, fontSize:22, bold:true, color:"FFFFFF", fontFace:HEAD, align:"center", valign:"middle", margin:0 });
    s.addText(d[1], { x:x+1.2, y:y+0.26, w:cw-1.4, h:0.5, fontSize:16, bold:true, color:NAVY, fontFace:HEAD, margin:0, valign:"middle" });
    s.addText(d[2], { x:x+1.2, y:y+0.82, w:cw-1.45, h:0.95, fontSize:11.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
  });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 5 — DONNÉES & VOLUMÉTRIE
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Les données — périmètre & volumétrie", "Agence de Nador (BRANCH_CODE = 31) · 1ᵉʳ janvier 2024 → 15 mai 2026 · profilage réel");
  const stats = [["128 430","factures"],["243 900","lignes de vente"],["2 570","clients"],["629","produits (SKU)"],["66","vendeurs"]];
  const sw=2.35, gap=0.12, x0=0.6;
  stats.forEach((st,i) => {
    const x = x0 + i*(sw+gap);
    s.addShape(R(), { x, y:1.65, w:sw, h:1.35, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    stat(s, x, 1.82, sw, st[0], st[1], NAVY2);
  });
  // table sources
  styledTable(s, ["Fichier source","Lignes","Contenu"], [
    ["09_sinvoice_nador","128 430","En-têtes de factures"],
    ["10_lines_nador","243 900","Lignes (produit, qté, prix)"],
    ["05_clients_nador","2 570","Clients + GPS + segment"],
    ["06_product","629","Catalogue / SKU"]
  ], { x:0.6, y:3.5, w:7.0, colW:[2.7,1.3,3.0], rowH:0.44, aligns:["left","right","left"] });
  // intégrité callout
  s.addShape(R(), { x:7.95, y:3.5, w:4.78, h:2.5, fill:{color:ICE}, line:{color:"BCD0EA",width:1} });
  s.addShape(R(), { x:7.95, y:3.5, w:0.12, h:2.5, fill:{color:TEAL} });
  s.addText("Une base saine", { x:8.25, y:3.65, w:4.3, h:0.4, fontSize:14, bold:true, color:NAVY2, fontFace:HEAD, margin:0 });
  bullets(s, 8.25, 4.12, 4.35, 1.8, [
    "0 ligne orpheline, 0 client orphelin",
    "0 doublon de clé facture",
    "quantité × prix = montant (exact partout)",
    "L'enjeu n'est pas de réparer, mais de bien modéliser le métier."
  ], { fontSize:11.5, gap:6 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 6 — SECTION 1
// ════════════════════════════════════════════════════════════════════════
section("1", "Architecture & Data Warehouse", "Du fichier CSV brut à un entrepôt fiable : le pipeline médaillon Bronze → Silver → Gold");

// ════════════════════════════════════════════════════════════════════════
// SLIDE 7 — ARCHITECTURE MÉDAILLON (image)
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("L'architecture en médaillon");
  // image 3217x1457 ratio 2.208
  const iw=12.0, ih=iw/2.208;   // ≈5.43
  s.addImage({ path:ARCH, x:(W-iw)/2, y:1.5, w:iw, h:ih });
  s.addText("Chaque couche a une responsabilité unique et ne dépend que de la précédente — pipeline lisible, testable et reconstructible à tout moment.",
    { x:0.6, y:1.5+ih+0.05, w:12.1, h:0.5, fontSize:12, italic:true, color:GREY, fontFace:BODY, align:"center", margin:0 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 8 — PILE TECHNO & POURQUOI DBT
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Pile technologique & choix de l'outil de transformation");
  styledTable(s, ["Composant","Technologie"], [
    ["Base de données","PostgreSQL — base lemo_dw"],
    ["Ingestion","Python · pandas · SQLAlchemy"],
    ["Transformation","dbt (vues + tables, tests)"],
    ["Restitution","Power BI — mesures DAX"],
    ["Prévision","Facebook Prophet"],
    ["Anomalies","scikit-learn — Isolation Forest"]
  ], { x:0.6, y:1.65, w:6.05, colW:[2.25,3.8], rowH:0.55 });
  // pourquoi dbt
  s.addShape(R(), { x:6.95, y:1.6, w:5.78, h:4.9, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
  s.addShape(R(), { x:6.95, y:1.6, w:0.1, h:4.9, fill:{color:GOLD} });
  s.addText("Pourquoi dbt plutôt que Talend ?", { x:7.25, y:1.78, w:5.3, h:0.45, fontSize:15, bold:true, color:NAVY, fontFace:HEAD, margin:0 });
  s.addText([
    { text:"dbt = approche ELT moderne", options:{ bold:true, color:BLUE, breakLine:true, paraSpaceAfter:4 } },
    { text:"On charge brut puis on transforme dans l'entrepôt, en SQL.", options:{ breakLine:true, paraSpaceAfter:8, color:INK } }
  ], { x:7.25, y:2.3, w:5.3, h:0.8, fontSize:11.5, fontFace:BODY, margin:0, valign:"top" });
  bullets(s, 7.25, 3.2, 5.35, 3.0, [
    "Code SQL versionné dans Git (revue, historique)",
    "Tests qualité intégrés (unique, relationships…)",
    "Lineage (DAG) + documentation générés via ref()",
    "Open-source et léger ; Talend Open Studio n'est plus maintenu depuis 2024",
    "dbt remplace le « T » ; l'extraction/chargement est faite par Python"
  ], { fontSize:11.5, gap:6 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 9 — BRONZE
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Couche Bronze — l'ingestion des sources", "01_load_bronze.py : copie fidèle des 7 CSV dans PostgreSQL, sans transformation");
  bullets(s, 0.6, 1.6, 5.9, 4.5, [
    { text:"Rôle : copie brute et fidèle (traçabilité, rejouabilité).", bold:true },
    "Motif « DROP CASCADE » : les vues Silver dépendent des tables Bronze → on supprime en cascade avant de recharger.",
    "Gros fichiers chargés par lots (chunks de 50 000 lignes) pour ne pas saturer la mémoire.",
    "Lecture utf-8-sig (BOM Windows) ; codes forcés en texte pour garder les zéros de tête."
  ], { fontSize:12.5, gap:10 });
  codeBox(s, 6.7, 1.6, 6.03, 4.4, [
    "def drop_cascade_and_load(df, table, schema='bronze'):",
    "    with engine.connect() as conn:",
    "        conn.execute(text(",
    "          f'DROP TABLE IF EXISTS {schema}.{table} CASCADE'))",
    "        conn.commit()",
    "    df.to_sql(table, engine, schema=schema,",
    "              if_exists='replace', index=False)",
    "",
    "# gros fichier : chargement par chunks",
    "for i, chunk in enumerate(",
    "        pd.read_csv(path, chunksize=50000)):",
    "    mode = 'replace' if i == 0 else 'append'",
    "    chunk.to_sql('raw_lines_nador', engine,",
    "                 schema='bronze', if_exists=mode)"
  ]);
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 10 — SILVER (4 cartes)
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Couche Silver — nettoyage & normalisation", "6 vues (1 par source) : typage, nettoyage, neutralisation des aberrations, 1ʳᵉˢ règles métier");
  const cw=5.95, ch=1.95, xs=[0.6,6.78], ys=[1.65,3.78];
  const cards = [
    ["stg_invoices — retours signés", ["signe_transaction = -1 sur les retours (type 40), +1 sinon.","Évite un CA surévalué de ~0,9 %."], BLUE],
    ["stg_clients — GPS validés", ["Coordonnées hors « bounding box » Maroc → NULL.","Plus de points aberrants sur la carte."], TEAL],
    ["stg_products — prix sentinelles", ["Prix ≥ 999 998 → NULL + produit inactif.","Ne fausse jamais un prix moyen."], GOLD],
    ["stg_roles & lines — lisibilité", ["Noms de vendeurs, tournées nettoyées, périmètre Nador (31).","Marque enrichie via le seed."], NAVY2]
  ];
  cards.forEach((c,i) => card(s, xs[i%2], ys[Math.floor(i/2)], cw, ch, c[0], c[1], c[2]));
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 11 — SEED / MIX-MARQUES (before/after + doughnut)
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Le référentiel produit (seed) — fiabiliser le mix-marques");
  // avant
  s.addShape(R(), { x:0.6, y:1.55, w:5.0, h:2.25, fill:{color:"FBECEC"}, line:{color:"E9C4C4",width:1} });
  s.addShape(R(), { x:0.6, y:1.55, w:0.1, h:2.25, fill:{color:"C0392B"} });
  s.addText("✕  Deviner la marque par le texte", { x:0.85, y:1.68, w:4.6, h:0.4, fontSize:13.5, bold:true, color:"A93226", fontFace:HEAD, margin:0 });
  bullets(s, 0.85, 2.12, 4.65, 1.6, [
    "« SAL 050 » (abrév. de Sidi Ali) → Autre",
    "« SIDIALI » (collé) → Autre",
    "« VITALYA », « Glass' » → absents",
    "Résultat : 5,7 % du volume mal classé"
  ], { fontSize:11, gap:4, color:"7B2C20" });
  // après
  s.addShape(R(), { x:0.6, y:3.95, w:5.0, h:2.25, fill:{color:"E9F5EE"}, line:{color:"BFE0CC",width:1} });
  s.addShape(R(), { x:0.6, y:3.95, w:0.1, h:2.25, fill:{color:"1E8449"} });
  s.addText("✓  Lire la marque par le code (seed)", { x:0.85, y:4.08, w:4.6, h:0.4, fontSize:13.5, bold:true, color:"1E7A43", fontFace:HEAD, margin:0 });
  bullets(s, 0.85, 4.52, 4.65, 1.6, [
    "product_mapping.csv : code stable → marque",
    "100.BT → Sidi Ali ; 104.P4 → Oulmès",
    "Jointure exacte sur PRODUCT_CODE",
    "Part « Autre » : 5,7 %  →  0 % du volume"
  ], { fontSize:11, gap:4, color:"1B5E37" });
  // doughnut mix réel
  s.addText("Mix-marques corrigé (% du CA)", { x:6.0, y:1.55, w:6.7, h:0.4, fontSize:13.5, bold:true, color:NAVY, fontFace:HEAD, align:"center", margin:0 });
  s.addChart(pres.charts.DOUGHNUT, [{
    name:"Marque",
    labels:["Sidi Ali","Oulmès","Aïn Atlas","Bahia","Autres"],
    values:[48.85, 16.93, 15.62, 13.11, 5.49]
  }], {
    x:6.1, y:1.9, w:6.6, h:4.3, holeSize:55,
    chartColors:["2E9BD6","1F3864","E08A2B","7E3F9E","B0B7BF"],
    showLegend:true, legendPos:"r", legendFontSize:11, legendColor:INK,
    showValue:true, dataLabelColor:"FFFFFF", dataLabelFontSize:10, dataLabelFontBold:true,
    showTitle:false
  });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 12 — GOLD : STAR SCHEMA (shapes)
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Couche Gold — le schéma en étoile", "Une table de faits centrale entourée de 5 dimensions descriptives");
  const fc = { x:5.35, y:3.55, w:2.65, h:1.1 }; const fcx=fc.x+fc.w/2, fcy=fc.y+fc.h/2;
  const dims = [
    { x:5.55, y:1.7, label:"dim_date", key:"date_key" },
    { x:1.5,  y:2.65, label:"dim_role", key:"role_key" },
    { x:9.6,  y:2.65, label:"dim_client", key:"client_key" },
    { x:1.5,  y:4.95, label:"dim_product", key:"product_key" },
    { x:9.6,  y:4.95, label:"dim_branch", key:"branch_key" }
  ];
  const dw=2.25, dh=0.9;
  // lignes d'abord (sous les boîtes)
  dims.forEach(d => drawLine(s, d.x+dw/2, d.y+dh/2, fcx, fcy, "9DB4CC", 1.5));
  // dimensions
  dims.forEach(d => {
    s.addShape(R(), { x:d.x, y:d.y, w:dw, h:dh, fill:{color:"FFFFFF"}, line:{color:BLUE,width:1.25}, shadow:shadow() });
    s.addText(d.label, { x:d.x, y:d.y+0.13, w:dw, h:0.36, fontSize:13, bold:true, color:NAVY2, fontFace:HEAD, align:"center", margin:0 });
    s.addText("🔑 " + d.key, { x:d.x, y:d.y+0.48, w:dw, h:0.3, fontSize:10, color:GREY, fontFace:MONO, align:"center", margin:0 });
  });
  // fait
  s.addShape(R(), { x:fc.x, y:fc.y, w:fc.w, h:fc.h, fill:{color:NAVY2}, line:{color:GOLD,width:2}, shadow:shadow() });
  s.addText("FACT_VENTES", { x:fc.x, y:fc.y+0.16, w:fc.w, h:0.4, fontSize:15, bold:true, color:"FFFFFF", fontFace:HEAD, align:"center", margin:0 });
  s.addText("243 900 lignes · grain : 1 produit × 1 facture", { x:fc.x-0.3, y:fc.y+0.58, w:fc.w+0.6, h:0.4, fontSize:9.5, color:"CADCEF", fontFace:BODY, align:"center", margin:0 });
  // note
  s.addText("Modèle de référence en BI : simple, performant pour l'agrégation, naturel pour Power BI.",
    { x:0.6, y:6.35, w:12.1, h:0.4, fontSize:11.5, italic:true, color:GREY, fontFace:BODY, align:"center", margin:0 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 13 — FACT_VENTES : MESURES SIGNÉES
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("fact_ventes — grain & mesures signées");
  bullets(s, 0.6, 1.6, 5.85, 3.0, [
    { text:"Grain explicite : 1 ligne = 1 produit vendu sur 1 facture.", bold:true },
    "Mesures signées (montant_signe, quantite_signee) : négatives sur les retours → KPI exacts.",
    "Remise & TVA réparties proportionnellement de l'en-tête vers la ligne (analyse au niveau produit).",
    "Clé de substitution vente_key ; jointures LEFT JOIN pour ne jamais perdre une vente."
  ], { fontSize:12.5, gap:9 });
  s.addShape(R(), { x:0.6, y:4.95, w:5.85, h:1.4, fill:{color:ICE}, line:{color:"BCD0EA",width:1} });
  s.addShape(R(), { x:0.6, y:4.95, w:0.1, h:1.4, fill:{color:TEAL} });
  s.addText("Impact", { x:0.85, y:5.05, w:5.4, h:0.35, fontSize:12.5, bold:true, color:NAVY2, fontFace:HEAD, margin:0 });
  s.addText("Sans mesures signées, le CA serait surévalué d'environ +0,9 % par les retours — une erreur qu'un contrôleur de gestion repère immédiatement.",
    { x:0.85, y:5.4, w:5.45, h:0.9, fontSize:11.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
  codeBox(s, 6.7, 1.6, 6.03, 4.75, [
    "-- Mesures signées : À UTILISER dans tous les KPI",
    "l.quantite      * i.signe_transaction  AS quantite_signee,",
    "l.montant_ligne * i.signe_transaction  AS montant_signe,",
    "",
    "-- Remise répartie en-tête -> ligne (au prorata)",
    "CASE WHEN i.montant_ht > 0",
    "  THEN ROUND(i.remise *",
    "       (l.montant_ligne / i.montant_ht), 2)",
    "  ELSE 0 END                           AS remise_repartie,",
    "",
    "(l.montant_ligne - remise_repartie)",
    "      * i.signe_transaction            AS montant_net_signe"
  ]);
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 14 — QUALITÉ & GOUVERNANCE
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Gouvernance & qualité des données", "Codifiée dans schema.yml, vérifiée automatiquement par dbt test");
  const cw=5.95, ch=1.55, xs=[0.6,6.78], ys=[1.6,3.35];
  const cards = [
    ["unique", ["Aucune valeur en double", "ex. vente_key, product_key"], BLUE],
    ["not_null", ["Aucune valeur manquante", "ex. date_key, montant_signe"], TEAL],
    ["relationships", ["Chaque FK existe dans la dimension", "fact_ventes.date_key → dim_date"], GOLD],
    ["accepted_values", ["Valeur dans une liste fermée", "marque ∈ {Sidi Ali…} · signe ∈ {1,-1}"], NAVY2]
  ];
  cards.forEach((c,i) => card(s, xs[i%2], ys[Math.floor(i/2)], cw, ch, c[0], c[1], c[2]));
  s.addShape(R(), { x:0.6, y:5.15, w:12.13, h:1.35, fill:{color:NAVY2} });
  s.addText("⚙  dbt build = run + test atomique  ·  dbt docs = graphe de lineage (DAG) généré automatiquement",
    { x:0.85, y:5.28, w:11.6, h:0.45, fontSize:13.5, bold:true, color:"FFFFFF", fontFace:HEAD, margin:0, valign:"middle" });
  s.addText("Le test qualité agit comme un « gate » : on n'alimente pas Power BI ni le ML avec des données qui échouent aux contrôles.",
    { x:0.85, y:5.78, w:11.6, h:0.6, fontSize:11.5, color:"CADCEF", fontFace:BODY, margin:0, valign:"top" });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 15 — SECTION 2
// ════════════════════════════════════════════════════════════════════════
section("2", "Restitution & décision (Power BI)", "Un modèle sémantique en étoile, des mesures DAX fiables, 4 pages = 4 questions business");

// ════════════════════════════════════════════════════════════════════════
// SLIDE 16 — DASHBOARD 4 PAGES
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Le tableau de bord Power BI — 4 pages, 4 questions");
  const cw=5.95, ch=1.95, xs=[0.6,6.78], ys=[1.6,3.72];
  const cards = [
    ["1 · Vue d'ensemble", ["« Combien, de quoi ? »", "KPI + YoY/MoM · top produits · mix-marques · saisonnalité mensuelle."], BLUE],
    ["2 · Vendeurs & tournées", ["« Qui vend ? »", "Classement des vendeurs · heatmap vendeur × jour · filtre par rôle."], GOLD],
    ["3 · Clients & RFM", ["« À qui ? »", "Segments RFM · valeur client · carte géographique des points de vente."], TEAL],
    ["4 · Prévisions & alertes", ["« Que se passe-t-il demain ? »", "CA réel vs prévu 30 j · anomalies vendeurs à investiguer."], NAVY2]
  ];
  cards.forEach((c,i) => {
    const x=xs[i%2], y=ys[Math.floor(i/2)];
    s.addShape(R(), { x, y, w:cw, h:ch, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    s.addShape(R(), { x, y, w:0.1, h:ch, fill:{color:c[2]} });
    s.addText(c[0], { x:x+0.3, y:y+0.16, w:cw-0.5, h:0.42, fontSize:15, bold:true, color:NAVY, fontFace:HEAD, margin:0 });
    s.addText(c[1][0], { x:x+0.3, y:y+0.62, w:cw-0.55, h:0.4, fontSize:12.5, bold:true, italic:true, color:c[2], fontFace:BODY, margin:0 });
    s.addText(c[1][1], { x:x+0.3, y:y+1.04, w:cw-0.55, h:0.8, fontSize:11.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
  });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 17 — RÉSULTATS CLÉS
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Résultats commerciaux clés");
  const stats = [["155,9 M","CA total (DH)"],["+15 %","croissance YoY"],["128 421","factures"],["1 214","ticket moyen (DH)"],["7 %","taux de retour"]];
  const sw=2.35, gap=0.12, x0=0.6;
  stats.forEach((st,i) => {
    const x = x0 + i*(sw+gap);
    s.addShape(R(), { x, y:1.6, w:sw, h:1.3, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    stat(s, x, 1.76, sw, st[0], st[1], i===1?TEAL:NAVY2);
  });
  // bar top vendeurs
  s.addText("Top 5 vendeurs par CA (M DH)", { x:0.6, y:3.25, w:6.0, h:0.4, fontSize:13.5, bold:true, color:NAVY, fontFace:HEAD, margin:0 });
  s.addChart(pres.charts.BAR, [{
    name:"CA (M DH)",
    labels:["RAMI M.","NAJIM A.","LEHMAMI H.","LIVREUR 06","VENTE DÉPÔT"],
    values:[16.78, 10.49, 9.93, 9.76, 9.30]
  }], {
    x:0.5, y:3.6, w:6.4, h:2.9, barDir:"col",
    chartColors:["2E6FB0"], showValue:true, dataLabelPosition:"outEnd", dataLabelColor:"1E293B", dataLabelFontSize:10,
    catAxisLabelColor:"5B6470", catAxisLabelFontSize:9, valAxisHidden:true, valGridLine:{style:"none"},
    showLegend:false, showTitle:false, barGapWidthPct:55
  });
  // insights
  s.addShape(R(), { x:7.3, y:3.25, w:5.43, h:3.25, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
  s.addShape(R(), { x:7.3, y:3.25, w:0.1, h:3.25, fill:{color:GOLD} });
  s.addText("Insights", { x:7.6, y:3.4, w:5.0, h:0.4, fontSize:15, bold:true, color:NAVY, fontFace:HEAD, margin:0 });
  bullets(s, 7.6, 3.85, 5.0, 2.55, [
    "Sidi Ali = 48,9 % du CA — cœur de l'activité.",
    "Saisonnalité estivale marquée (pic ≈ ×3 vs hiver).",
    "Segment « Standard » = 54,7 % du CA, « VIP » = 11,4 %.",
    "Taux de remise moyen 9 % — levier de marge à surveiller."
  ], { fontSize:12, gap:8 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 18 — SECTION 3
// ════════════════════════════════════════════════════════════════════════
section("3", "Machine Learning", "Anticiper le chiffre d'affaires et détecter automatiquement les comportements anormaux");

// ════════════════════════════════════════════════════════════════════════
// SLIDE 19 — PROPHET
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("ML-1 — Prévision du CA (Facebook Prophet)", "Décomposition tendance + saisonnalités + événements, projection à 30 jours");
  bullets(s, 0.6, 1.6, 5.7, 2.5, [
    { text:"Entrée : CA net quotidien (hors retours), 811 jours.", bold:true },
    "Mode multiplicatif : l'été multiplie les ventes.",
    "Saisonnalité annuelle + hebdomadaire.",
    "Événements : Ramadan 2024-26 & Fête du Trône."
  ], { fontSize:12, gap:8 });
  // stats
  const sd=[["6,86 M","CA prévu 30 j (DH)"],["228 710","CA moyen/jour (DH)"],["811","jours d'historique"]];
  sd.forEach((st,i)=>{
    const x=0.6+i*1.95;
    s.addShape(R(), { x, y:4.35, w:1.85, h:1.25, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    s.addText(st[0], { x, y:4.5, w:1.85, h:0.55, fontSize:19, bold:true, color:NAVY2, fontFace:HEAD, align:"center", margin:0 });
    s.addText(st[1], { x, y:5.06, w:1.85, h:0.45, fontSize:9.5, color:GREY, fontFace:BODY, align:"center", margin:0, valign:"top" });
  });
  // image forecast (2084x1476 ratio 1.412)
  const iw=6.2, ih=iw/1.412;
  s.addImage({ path:FCA, x:6.6, y:1.55, w:iw, h:ih });
  s.addText("CA réel (bleu) + prévision 30 j avec intervalle de confiance", { x:6.6, y:1.55+ih+0.02, w:iw, h:0.35, fontSize:10, italic:true, color:GREY, fontFace:BODY, align:"center", margin:0 });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 20 — ISOLATION FOREST
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("ML-2 — Détection d'anomalies vendeurs (Isolation Forest)", "Comparer chaque vendeur à SA propre moyenne (écarts normalisés en sigmas)");
  bullets(s, 0.6, 1.6, 6.1, 2.4, [
    { text:"5 variables : écart CA, écart remise, ratio clients, retours.", bold:true },
    "StandardScaler + IsolationForest (contamination 5 %).",
    "Détection = ML (non supervisé) ; classification & sévérité = règles métier.",
  ], { fontSize:12.5, gap:9 });
  // sévérités
  const sev=[["2","Critiques","C0392B"],["6","Élevées","E08A2B"],["18","Modérées","C9A227"]];
  sev.forEach((st,i)=>{
    const x=0.6+i*2.05;
    s.addShape(R(), { x, y:4.1, w:1.9, h:1.3, fill:{color:"FFFFFF"}, line:{color:LINEC,width:1}, shadow:shadow() });
    s.addShape(R(), { x, y:4.1, w:1.9, h:0.12, fill:{color:st[2]} });
    s.addText(st[0], { x, y:4.32, w:1.9, h:0.6, fontSize:28, bold:true, color:st[2], fontFace:HEAD, align:"center", margin:0 });
    s.addText(st[1], { x, y:4.95, w:1.9, h:0.4, fontSize:11, color:GREY, fontFace:BODY, align:"center", margin:0 });
  });
  s.addText("26 anomalies détectées sur 513 jours-vendeur (5,1 %)", { x:0.6, y:5.55, w:6.2, h:0.4, fontSize:12, italic:true, bold:true, color:NAVY2, fontFace:BODY, margin:0 });
  // table top anomaliques
  s.addText("Vendeurs les plus signalés", { x:7.1, y:1.6, w:5.6, h:0.4, fontSize:14, bold:true, color:NAVY, fontFace:HEAD, margin:0 });
  styledTable(s, ["Vendeur","Jours anormaux"], [
    ["VDMIDAR01","9"], ["VDNADOR009","8"], ["VDNADOR010","5"], ["VDMIDAR02","4"]
  ], { x:7.1, y:2.05, w:5.6, colW:[3.6,2.0], rowH:0.55, aligns:["left","center"], headFill:NAVY2 });
  s.addShape(R(), { x:7.1, y:4.85, w:5.6, h:1.5, fill:{color:ICE}, line:{color:"BCD0EA",width:1} });
  s.addShape(R(), { x:7.1, y:4.85, w:0.1, h:1.5, fill:{color:TEAL} });
  s.addText("Usage métier", { x:7.35, y:4.95, w:5.1, h:0.35, fontSize:12.5, bold:true, color:NAVY2, fontFace:HEAD, margin:0 });
  s.addText("Tableau d'alertes dans Power BI (rouge/orange/jaune) : le manager investigue en priorité les jours « Critiques » (ex. 36 retours en une journée).",
    { x:7.35, y:5.3, w:5.15, h:1.0, fontSize:11.5, color:INK, fontFace:BODY, margin:0, valign:"top" });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 21 — ML OU RÈGLES
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("ML ou règles ? Une honnêteté de méthode", "Dans un projet réel, on combine algorithmes et connaissance métier — et c'est normal");
  styledTable(s, ["Élément","Nature","Commentaire"], [
    ["Prophet (prévision)","Vrai ML","Apprend tendance + saisonnalité depuis les données"],
    ["Isolation Forest (détection)","Vrai ML","Isole les points rares, sans seuil prédéfini"],
    ["Classification d'anomalie","Règles métier","Seuils (20 %, ×5…) décidés par l'analyste"],
    ["Événements Ramadan / Fête","Décision humaine","Injectés dans Prophet par connaissance métier"]
  ], { x:0.6, y:1.7, w:12.13, colW:[3.6,2.7,5.83], rowH:0.7, bodySize:12, headSize:12.5 });
  s.addShape(R(), { x:0.6, y:5.0, w:12.13, h:1.3, fill:{color:ICE}, line:{color:"BCD0EA",width:1} });
  s.addShape(R(), { x:0.6, y:5.0, w:0.1, h:1.3, fill:{color:GOLD} });
  s.addText("La valeur de l'analyste n'est pas de faire « 100 % ML », mais de combiner correctement la détection objective (algorithmes) et la connaissance métier (seuils, événements, interprétation).",
    { x:0.9, y:5.15, w:11.6, h:1.0, fontSize:13, italic:true, color:INK, fontFace:BODY, margin:0, valign:"middle" });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 22 — LIMITES & PERSPECTIVES
// ════════════════════════════════════════════════════════════════════════
(() => {
  const s = content("Limites & perspectives d'industrialisation");
  styledTable(s, ["Axe d'amélioration","Effort","Impact"], [
    ["Chargement incrémental du Bronze (watermark)","Moyen","Performance"],
    ["Membre « Inconnu » dans les dimensions + COALESCE des FK","Faible","Fiabilité"],
    ["Segment RFM recalculé en quintiles dans dbt","Moyen","Cohérence"],
    ["Backtest de Prophet (cross-validation → MAPE)","Faible","Crédibilité ML"],
    ["Orchestration unifiée (run_all) + tables ML dans le DAG dbt","Moyen","Industrialisation"],
    ["Analyse de marge & cohortes de rétention client","Moyen","Valeur métier"]
  ], { x:0.6, y:1.7, w:12.13, colW:[7.93,2.1,2.1], rowH:0.62, bodySize:12, aligns:["left","center","center"] });
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 23 — CONCLUSION
// ════════════════════════════════════════════════════════════════════════
(() => {
  page++;
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addShape(R(), { x:0.6, y:0.7, w:0.9, h:0.13, fill:{color:GOLD} });
  s.addText("Conclusion", { x:0.58, y:0.95, w:12, h:0.8, fontSize:34, bold:true, color:"FFFFFF", fontFace:HEAD, margin:0 });
  s.addText([
    { text:"Une chaîne décisionnelle complète et cohérente", options:{ bold:true, color:"FFFFFF", breakLine:true, paraSpaceAfter:10, bullet:{indent:16} } },
    { text:"de l'ingestion brute jusqu'aux modèles prédictifs.", options:{ color:"CADCEF", breakLine:true, paraSpaceAfter:16, indentLevel:1 } },
    { text:"Points forts : médaillon Bronze/Silver/Gold, schéma en étoile, retours signés, allocation proportionnelle, référentiel produit versionné, qualité par tests dbt.", options:{ color:"E6EEF8", breakLine:true, paraSpaceAfter:14, bullet:{indent:16} } },
    { text:"Restitution orientée décision (Power BI, 1 page = 1 question) + anticipation (prévision CA, détection d'anomalies).", options:{ color:"E6EEF8", breakLine:true, paraSpaceAfter:14, bullet:{indent:16} } },
    { text:"Un chemin clair vers l'industrialisation : incrémental, RFM calculé, backtest, orchestration.", options:{ color:"E6EEF8", bullet:{indent:16} } }
  ], { x:0.7, y:2.0, w:12.0, h:3.0, fontSize:15, fontFace:BODY, margin:0, valign:"top" });
  s.addShape(R(), { x:0.7, y:5.55, w:11.9, h:1.1, fill:{color:"1C3A5E"} });
  s.addShape(R(), { x:0.7, y:5.55, w:0.12, h:1.1, fill:{color:GOLD} });
  s.addText("« Une base technique solide et des données étonnamment propres, exploitées par une modélisation métier soignée qui rend les KPI fiables et les dashboards crédibles. »",
    { x:1.0, y:5.6, w:11.4, h:1.0, fontSize:14, italic:true, color:"F1F6FC", fontFace:BODY, margin:0, valign:"middle" });
  footer(s, true);
})();

// ════════════════════════════════════════════════════════════════════════
// SLIDE 24 — MERCI
// ════════════════════════════════════════════════════════════════════════
(() => {
  page++;
  const s = pres.addSlide();
  s.background = { color: NAVY };
  s.addShape(R(), { x:0, y:0, w:W, h:0.18, fill:{color:GOLD} });
  s.addText("Merci de votre attention", { x:0.6, y:2.5, w:12.1, h:1.0, fontSize:44, bold:true, color:"FFFFFF", fontFace:HEAD, align:"center", margin:0 });
  s.addText("Questions & échanges", { x:0.6, y:3.7, w:12.1, h:0.5, fontSize:18, color:"9FB8D6", fontFace:BODY, align:"center", italic:true, margin:0 });
  s.addText("BOUAZZA Mohamed  ·  TTIA1 — FST Tanger  ·  PFA Business Intelligence  ·  LEMO Nador",
    { x:0.6, y:6.4, w:12.1, h:0.5, fontSize:12.5, color:"7FA8D6", fontFace:BODY, align:"center", margin:0 });
})();

// ── ÉCRITURE ─────────────────────────────────────────────────────────────
pres.writeFile({ fileName: path.join(__dirname, "Presentation_PFA_LEMO_Nador.pptx") })
  .then(f => console.log("OK -> " + f + "  (" + page + " slides)"));
