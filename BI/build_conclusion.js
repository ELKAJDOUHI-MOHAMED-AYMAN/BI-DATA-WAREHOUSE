// Génère un .docx autonome : Conclusion enrichie + Bibliographie + Annexes
// Usage: node build_conclusion.js
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel,
  BorderStyle, WidthType, ShadingType, VerticalAlign, PageNumber, TabStopType, ExternalHyperlink
} = require("docx");

const NAVY="1F3864", BLUE="2E74B5", GREY="404040", ROWALT="F2F6FC", LINE="C9C9C9", HEADTXT="FFFFFF";
const CW=9026;

const T=(t,o={})=>new TextRun({text:t,bold:o.bold||false,italics:o.italics||false,color:o.color,font:o.font,size:o.size,break:o.break});
const H1=(t)=>new Paragraph({heading:HeadingLevel.HEADING_1,children:[T(t)]});
const H2=(t)=>new Paragraph({heading:HeadingLevel.HEADING_2,children:[T(t)]});
const H3=(t)=>new Paragraph({heading:HeadingLevel.HEADING_3,children:[T(t)]});

// parse **bold** et `mono`
function rich(s){
  const runs=[]; const re=/(\*\*[^*]+\*\*|`[^`]+`)/g; let last=0,m;
  while((m=re.exec(s))){
    if(m.index>last) runs.push(T(s.slice(last,m.index)));
    const tok=m[0];
    if(tok.startsWith("**")) runs.push(T(tok.slice(2,-2),{bold:true}));
    else runs.push(T(tok.slice(1,-1),{font:"Consolas",size:19}));
    last=m.index+tok.length;
  }
  if(last<s.length) runs.push(T(s.slice(last)));
  return runs;
}
function P(s,o={}){
  const runs=Array.isArray(s)?s:rich(s);
  return new Paragraph({alignment:o.align||AlignmentType.JUSTIFIED,spacing:{after:o.after!=null?o.after:140,line:276},children:runs});
}
function bullet(s){ return new Paragraph({numbering:{reference:"bul",level:0},spacing:{after:80,line:264},children:rich(s)}); }
function num(s){
  const runs = Array.isArray(s)?s:rich(s);
  return new Paragraph({numbering:{reference:"num",level:0},spacing:{after:80,line:264},children:runs});
}
const spacer=(n)=>new Paragraph({spacing:{after:n||100},children:[T("")]});

function callout(label, body){
  return new Table({width:{size:CW,type:WidthType.DXA},columnWidths:[CW],rows:[new TableRow({children:[new TableCell({
    width:{size:CW,type:WidthType.DXA},shading:{fill:"EAF2FB",type:ShadingType.CLEAR},
    borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE},left:{style:BorderStyle.SINGLE,size:24,color:BLUE}},
    margins:{top:130,bottom:130,left:200,right:160},
    children:[new Paragraph({spacing:{after:0,line:276},children:[T(label+"  ",{bold:true,color:BLUE})].concat(rich(body).map(r=>r))})]
  })]})]});
}

// table générique avec styles de colonnes
function tcell(content,w,o={}){
  const runs = Array.isArray(content)?content
    : [T(String(content),{bold:o.bold,color:o.color,font:o.font,size:o.size||20})];
  return new TableCell({
    width:{size:w,type:WidthType.DXA},
    borders:{top:{style:BorderStyle.SINGLE,size:4,color:LINE},bottom:{style:BorderStyle.SINGLE,size:4,color:LINE},left:{style:BorderStyle.SINGLE,size:4,color:LINE},right:{style:BorderStyle.SINGLE,size:4,color:LINE}},
    shading:o.fill?{fill:o.fill,type:ShadingType.CLEAR}:undefined,
    margins:{top:60,bottom:60,left:110,right:110},
    verticalAlign:VerticalAlign.CENTER,
    children:[new Paragraph({spacing:{after:0,line:252},children:runs})]
  });
}
function table(headers,rows,widths,colStyles){
  const head=new TableRow({tableHeader:true,children:headers.map((h,i)=>tcell(h,widths[i],{bold:true,color:HEADTXT,fill:NAVY,size:20}))});
  const body=rows.map((r,ri)=>new TableRow({children:r.map((c,i)=>{
    const cs=(colStyles&&colStyles[i])||{};
    const runs=[T(String(c),{bold:cs.bold,font:cs.font,size:cs.font?19:20,color:cs.color})];
    return tcell(runs,widths[i],{fill:ri%2?ROWALT:undefined});
  })}));
  return new Table({width:{size:widths.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:widths,rows:[head,...body]});
}

// ════════════════════ CONTENU ════════════════════
const C=[];

// ── 12. CONCLUSION ──
C.push(H1("12. Conclusion"));
C.push(P("Au terme de ce projet, nous avons conçu et mis en œuvre une **chaîne décisionnelle complète et industrialisable**, depuis l'ingestion de 7 fichiers sources (**128 430 factures** et **243 900 lignes de vente**) jusqu'à des modèles prédictifs, en passant par un entrepôt de données dimensionnel et un tableau de bord Power BI. La solution exploite les **données réelles d'exploitation de LEMO Nador** — environ **155,9 M DH de chiffre d'affaires**, **2 570 clients**, **629 produits** et **66 vendeurs** sur la période 2024–2026 — et en restitue des indicateurs fiables et actionnables."));
C.push(P("Au-delà de la simple restitution graphique, ce travail relève d'une véritable démarche d'**Analytics Engineering**. La valeur du projet ne réside pas dans le « glisser-déposer » de visuels, mais dans l'**ingénierie de données** qui les rend dignes de confiance : un pipeline médaillon **Bronze / Silver / Gold versionné dans Git**, des transformations écrites en **SQL et testées automatiquement** (dbt), un **schéma en étoile** rigoureux, et surtout la résolution de **problèmes métier non triviaux** que des KPI « cliqués » à la hâte auraient laissés faux : retours à montant positif neutralisés par des **mesures signées**, marque déterminée par un **référentiel stable** plutôt que par le texte, **récence client recalculée depuis les faits**, prix sentinelles neutralisés, remises réparties au prorata. Ce sont ces décisions de modélisation — invisibles à l'écran mais déterminantes — qui distinguent le travail d'un **analyste de données** de celui d'un simple utilisateur d'outil."));
C.push(P("Sur le plan décisionnel, la solution répond à des questions business concrètes et fait émerger des **insights non triviaux** pour le distributeur : Sidi Ali représente **48,9 % du CA**, la saisonnalité estivale atteint un pic d'environ **×3** par rapport à l'hiver, le segment « Standard » pèse **54,7 %** du CA, **26 jours-vendeur anormaux** sont signalés pour investigation, et le modèle prévoit **≈ 6,86 M DH** de chiffre d'affaires sur les 30 prochains jours. Le projet transforme ainsi des extractions brutes en **aide à la décision** directement utile au pilotage du stock, des tournées et de la performance commerciale."));
C.push(P("Ce projet nous a permis de développer un ensemble de **compétences clés en Business Intelligence et Data** :"));
C.push(bullet("**Modélisation dimensionnelle (Kimball)** : schéma en étoile, grain, faits et dimensions, clés de substitution ;"));
C.push(bullet("**Analytics Engineering avec dbt** : modèles, `ref()`, tests, lineage (DAG), stratégie de matérialisation, seed versionné ;"));
C.push(bullet("**ETL / ELT** : ingestion Python, nettoyage et normalisation en SQL, architecture médaillon ;"));
C.push(bullet("**Restitution décisionnelle** : modèle sémantique Power BI, mesures DAX, storytelling « 1 page = 1 question » ;"));
C.push(bullet("**Data Science appliquée** : séries temporelles (Prophet), détection d'anomalies (Isolation Forest), feature engineering et honnêteté méthodologique (ML vs règles) ;"));
C.push(bullet("**Gouvernance et rigueur** : tests de qualité, versionnage, reproductibilité de bout en bout."));
C.push(P("Plusieurs axes ouvrent la voie à une **industrialisation complète** : chargement incrémental, orchestration unifiée avec un gate de tests bloquant, segmentation RFM par K-Means, backtest du modèle Prophet (MAPE), analyse de marge et cohortes de rétention. Au-delà de la note académique, la solution est **directement transposable en environnement de production** chez le distributeur."));
C.push(spacer(80));
C.push(callout("En une phrase —", "*une base technique solide et des données étonnamment propres, exploitées par une modélisation métier soignée — fruit d'un vrai travail d'ingénierie de données — qui rend les KPI fiables et les dashboards crédibles.*"));

// ── 13. BIBLIOGRAPHIE ──
C.push(new Paragraph({children:[T("")],pageBreakBefore:true}));
C.push(H1("13. Bibliographie & Webographie"));
C.push(H3("Ouvrages & articles de référence"));
C.push(num("KIMBALL R., ROSS M. — The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling, 3ᵉ éd., Wiley, 2013."));
C.push(num("TAYLOR S. J., LETHAM B. — Forecasting at Scale (Facebook Prophet), The American Statistician, 2018."));
C.push(num("LIU F. T., TING K. M., ZHOU Z.-H. — Isolation Forest, IEEE International Conference on Data Mining (ICDM), 2008."));
C.push(H3("Documentation technique (Webographie)"));
const web=[
  ["dbt Labs — dbt Documentation","https://docs.getdbt.com"],
  ["scikit-learn — IsolationForest","https://scikit-learn.org"],
  ["Meta / Facebook — Prophet Documentation","https://facebook.github.io/prophet"],
  ["Microsoft — Power BI & DAX Reference","https://learn.microsoft.com/power-bi"],
  ["The PostgreSQL Global Development Group — PostgreSQL Documentation","https://www.postgresql.org/docs"],
  ["Databricks — Medallion Architecture","https://www.databricks.com/glossary/medallion-architecture"]
];
web.forEach(w=>{
  C.push(num([
    T(w[0]+", "),
    new ExternalHyperlink({children:[new TextRun({text:w[1],style:"Hyperlink"})],link:w[1]})
  ]));
});

// ── 14. ANNEXES ──
C.push(new Paragraph({children:[T("")],pageBreakBefore:true}));
C.push(H1("14. Annexes"));

C.push(H2("Annexe A — Glossaire des termes & acronymes"));
C.push(table(["Terme","Définition"],[
  ["FMCG","Fast-Moving Consumer Goods — produits de grande consommation à rotation rapide."],
  ["ETL / ELT","Extract-Transform-Load / Extract-Load-Transform : la transformation a lieu après chargement, dans l'entrepôt (approche dbt)."],
  ["Médaillon","Architecture en 3 couches : Bronze (brut), Silver (nettoyé), Gold (modélisé)."],
  ["Schéma en étoile","Modèle dimensionnel : 1 table de faits centrale + N dimensions descriptives."],
  ["Grain","Niveau de détail d'une table de faits (ici : 1 produit × 1 facture)."],
  ["Clé de substitution","Clé technique générée (surrogate key), indépendante des clés métier."],
  ["SKU","Stock Keeping Unit — référence produit unique."],
  ["RFM","Segmentation client par Récence, Fréquence, Montant."],
  ["Drop size","Panier moyen par visite/livraison (métrique terrain FMCG)."],
  ["Seed (dbt)","Fichier CSV versionné chargé comme table de référence."],
  ["Lineage / DAG","Graphe de dépendances entre modèles, généré par dbt."],
  ["DAX","Data Analysis Expressions — langage de mesures de Power BI."],
  ["MAPE","Mean Absolute Percentage Error — erreur de prévision en %."],
  ["Mesure signée","Mesure rendue négative sur les retours pour éviter le double-comptage."]
],[2300,6726],[{bold:true},{}]));

C.push(spacer(120));
C.push(H2("Annexe B — Dictionnaire de données : gold.fact_ventes (extrait)"));
C.push(table(["Colonne","Type","Description"],[
  ["vente_key","BIGINT","Clé de substitution (PK), générée par ROW_NUMBER()."],
  ["date_key","DATE","FK → dim_date."],
  ["client_key","INT","FK → dim_client."],
  ["product_key","INT","FK → dim_product."],
  ["role_key","INT","FK → dim_role (vendeur / tournée)."],
  ["branch_key","INT","FK → dim_branch."],
  ["montant_ligne","DECIMAL","Montant brut de la ligne (positif)."],
  ["montant_signe","DECIMAL","Montant signé (négatif si retour) — à utiliser dans les KPI."],
  ["quantite_signee","DECIMAL","Quantité signée (négative si retour)."],
  ["remise_repartie","DECIMAL","Remise de l'en-tête allouée à la ligne au prorata."],
  ["montant_net_signe","DECIMAL","Montant net (après remise) signé."],
  ["marque","VARCHAR","Marque (issue du seed product_mapping)."],
  ["est_retour","BOOLEAN","TRUE si la facture est un retour (type 40)."],
  ["signe_transaction","SMALLINT","+1 (vente) / -1 (retour)."]
],[2500,1500,5026],[{font:"Consolas",bold:true,color:NAVY},{font:"Consolas"},{}]));

C.push(spacer(120));
C.push(H2("Annexe C — Inventaire des modèles dbt"));
C.push(table(["Couche","Modèles","Matérialisation"],[
  ["Seed","product_mapping","seed (table de référence)"],
  ["Silver","stg_invoices, stg_lines, stg_clients, stg_products, stg_roles, stg_branches","view"],
  ["Gold","dim_date, dim_client, dim_product, dim_role, dim_branch, fact_ventes","table"]
],[1500,5526,2000],[{bold:true},{font:"Consolas"},{}]));
C.push(spacer(60));
C.push(callout("Total —", "**1 seed + 6 vues Silver + 6 tables Gold = 13 modèles**, couverts par les tests `unique`, `not_null`, `relationships` et `accepted_values`."));

// ════════════════════ DOCUMENT ════════════════════
const doc=new Document({
  creator:"Module BI — LEMO Nador",
  title:"Conclusion, Bibliographie & Annexes — LEMO Nador",
  styles:{
    default:{document:{run:{font:"Arial",size:22}}},
    paragraphStyles:[
      {id:"Heading1",name:"Heading 1",basedOn:"Normal",next:"Normal",quickFormat:true,
        run:{size:32,bold:true,font:"Arial",color:NAVY},
        paragraph:{spacing:{before:320,after:180},outlineLevel:0,keepNext:true,border:{bottom:{style:BorderStyle.SINGLE,size:8,color:BLUE,space:4}}}},
      {id:"Heading2",name:"Heading 2",basedOn:"Normal",next:"Normal",quickFormat:true,
        run:{size:26,bold:true,font:"Arial",color:BLUE},
        paragraph:{spacing:{before:240,after:120},outlineLevel:1,keepNext:true}},
      {id:"Heading3",name:"Heading 3",basedOn:"Normal",next:"Normal",quickFormat:true,
        run:{size:23,bold:true,font:"Arial",color:GREY},
        paragraph:{spacing:{before:160,after:80},outlineLevel:2,keepNext:true}}
    ]
  },
  numbering:{config:[
    {reference:"bul",levels:[{level:0,format:LevelFormat.BULLET,text:"•",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:540,hanging:280}}}}]},
    {reference:"num",levels:[{level:0,format:LevelFormat.DECIMAL,text:"%1.",alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:540,hanging:300}}}}]}
  ]},
  sections:[{
    properties:{page:{size:{width:11906,height:16838},margin:{top:1440,right:1440,bottom:1440,left:1440}}},
    headers:{default:new Header({children:[new Paragraph({alignment:AlignmentType.RIGHT,
      border:{bottom:{style:BorderStyle.SINGLE,size:4,color:"D0D0D0",space:2}},
      children:[T("Data Warehouse & BI — LEMO Nador (Sidi Ali)",{size:16,color:"888888"})]})]})},
    footers:{default:new Footer({children:[new Paragraph({
      tabStops:[{type:TabStopType.RIGHT,position:9026}],
      border:{top:{style:BorderStyle.SINGLE,size:4,color:"D0D0D0",space:2}},
      children:[T("Module Business Intelligence",{size:16,color:"888888"}),T("\tPage ",{size:16,color:"888888"}),
        new TextRun({children:[PageNumber.CURRENT],size:16,color:"888888"})]})]})},
    children:C
  }]
});

Packer.toBuffer(doc).then(buf=>{
  const out=path.join(__dirname,"Conclusion_Bibliographie_Annexes_LEMO.docx");
  fs.writeFileSync(out,buf);
  console.log("OK -> "+out+"  ("+(buf.length/1024).toFixed(0)+" Ko)");
});
