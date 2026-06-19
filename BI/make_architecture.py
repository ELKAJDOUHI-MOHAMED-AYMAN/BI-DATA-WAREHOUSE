# -*- coding: utf-8 -*-
"""Génère le schéma d'architecture médaillon (PNG + SVG) — pro et haute résolution."""
import sys
sys.stdout.reconfigure(encoding="utf-8")
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Circle, FancyBboxPatch as Box

plt.rcParams["font.family"] = "DejaVu Sans"

# ── Palette (thème médaillon) ──────────────────────────────────────────────
NAVY   = "#1F3864"
GREY   = "#5B6470"
ARROW  = "#334155"
layers = [
    dict(name="7 FICHIERS CSV", sub="Sources métier",      detail="factures · clients\nproduits · vendeurs",
         fill="#64748B", edge="#3E4C5E", tool="Extraction (CSV)"),
    dict(name="BRONZE",         sub="bronze.raw_*",          detail="Copie brute fidèle\n(tables)",
         fill="#B0763C", edge="#7E5326", tool="Python · pandas"),
    dict(name="SILVER",         sub="silver.stg_*",          detail="Nettoyage &\nnormalisation (vues)",
         fill="#94A3AE", edge="#6B7884", tool="dbt — views"),
    dict(name="GOLD",           sub="schéma gold",           detail="Star schema\n(faits + dimensions)",
         fill="#C9A227", edge="#9A7B12", tool="dbt — tables + tests"),
    dict(name="POWER BI & ML",  sub="Restitution",           detail="Dashboards · prévision\ndétection d'anomalies",
         fill="#2E6FB0", edge="#1F4E7E", tool="DAX · Prophet · sklearn"),
]

fig, ax = plt.subplots(figsize=(16, 7.2), dpi=200)
ax.set_xlim(0, 100); ax.set_ylim(0, 100); ax.axis("off")

# Fond léger
ax.add_patch(Box((0.5, 0.5), 99, 99, boxstyle="round,pad=0,rounding_size=2",
                 facecolor="#FFFFFF", edgecolor="#E5E9F0", linewidth=1.5, zorder=0))

# ── Titre ──────────────────────────────────────────────────────────────────
ax.text(50, 94, "Architecture du Data Warehouse — LEMO Nador (Sidi Ali)",
        ha="center", va="center", fontsize=23, fontweight="bold", color=NAVY)
ax.text(50, 88.5, "Pipeline médaillon  :  Bronze  →  Silver  →  Gold",
        ha="center", va="center", fontsize=13.5, color=GREY)

# ── Géométrie des boxes ──────────────────────────────────────────────────────
centers = [10, 30, 50, 70, 90]
BW, x_half = 16, 8
y0, BH = 49, 27          # box bottom, height -> top = 76
ytop = y0 + BH

for i, (cx, L) in enumerate(zip(centers, layers)):
    x = cx - x_half
    # ombre portée
    ax.add_patch(FancyBboxPatch((x + 0.5, y0 - 0.7), BW, BH,
                 boxstyle="round,pad=0,rounding_size=1.6",
                 facecolor="#000000", alpha=0.10, edgecolor="none", zorder=1))
    # box
    ax.add_patch(FancyBboxPatch((x, y0), BW, BH,
                 boxstyle="round,pad=0,rounding_size=1.6",
                 facecolor=L["fill"], edgecolor=L["edge"], linewidth=2.2, zorder=2))
    # texte interne
    ax.text(cx, ytop - 5.5, L["name"], ha="center", va="center",
            fontsize=15.5, fontweight="bold", color="white", zorder=3)
    ax.text(cx, ytop - 11, L["sub"], ha="center", va="center",
            fontsize=10.5, color="#F4F7FB", fontstyle="italic", zorder=3)
    ax.text(cx, ytop - 18.5, L["detail"], ha="center", va="center",
            fontsize=10, color="white", zorder=3, linespacing=1.45)

    # pastille numéro de l'étape
    ax.add_patch(Circle((x + 2.6, ytop - 0.2), 1.9, facecolor="white",
                        edgecolor=L["edge"], linewidth=2, zorder=4))
    ax.text(x + 2.6, ytop - 0.2, str(i + 1), ha="center", va="center",
            fontsize=11, fontweight="bold", color=L["edge"], zorder=5)

    # chip outil (sous la box)
    cw = 17
    ax.add_patch(FancyBboxPatch((cx - cw/2, 40.5), cw, 5.2,
                 boxstyle="round,pad=0,rounding_size=2.4",
                 facecolor="#EEF2F7", edgecolor="#CBD5E1", linewidth=1.2, zorder=2))
    ax.text(cx, 43.1, L["tool"], ha="center", va="center",
            fontsize=9.3, color="#334155", fontweight="bold", zorder=3)

# ── Flèches entre les boxes ──────────────────────────────────────────────────
ymid = y0 + BH/2
for cx in centers[:-1]:
    x1 = cx + x_half + 0.3
    x2 = cx + 20 - x_half - 0.3
    ax.add_patch(FancyArrowPatch((x1, ymid), (x2, ymid),
                 arrowstyle="-|>", mutation_scale=26, linewidth=3,
                 color=ARROW, zorder=3))

# ── Accolade "Data Warehouse PostgreSQL (dbt)" sous Bronze→Gold ──────────────
bx_l = centers[1] - x_half        # gauche de BRONZE
bx_r = centers[3] + x_half        # droite de GOLD
yb = 35
ax.plot([bx_l, bx_r], [yb, yb], color=NAVY, linewidth=2, zorder=2)
for xv in (bx_l, bx_r):
    ax.plot([xv, xv], [yb, yb + 1.6], color=NAVY, linewidth=2, zorder=2)
ax.text((bx_l + bx_r)/2, 31.5, "Data Warehouse — PostgreSQL  (orchestré par dbt : run · test · docs)",
        ha="center", va="center", fontsize=11, color=NAVY, fontweight="bold")

# libellés ingestion / consommation
ax.text(centers[0], 33.5, "Ingestion", ha="center", va="center", fontsize=10, color=GREY, fontstyle="italic")
ax.text(centers[4], 33.5, "Consommation", ha="center", va="center", fontsize=10, color=GREY, fontstyle="italic")

# ── Bandeau de volumétrie (bas) ─────────────────────────────────────────────
ax.add_patch(FancyBboxPatch((6, 14), 88, 9, boxstyle="round,pad=0,rounding_size=1.6",
             facecolor="#F8FAFC", edgecolor="#E2E8F0", linewidth=1.3, zorder=1))
stats = [("128 430", "factures"), ("243 900", "lignes"), ("2 570", "clients"),
         ("629", "produits"), ("66", "vendeurs"), ("2024–2026", "période")]
sx = [14, 28, 42, 55, 68, 84]
for (val, lab), xv in zip(stats, sx):
    ax.text(xv, 20, val, ha="center", va="center", fontsize=13, fontweight="bold", color=NAVY, zorder=3)
    ax.text(xv, 16.3, lab, ha="center", va="center", fontsize=9.5, color=GREY, zorder=3)

# ── Pied de page ─────────────────────────────────────────────────────────────
ax.text(50, 8.5, "FMCG — distribution Sidi Ali / Oulmès · Agence de Nador (BRANCH_CODE = 31)",
        ha="center", va="center", fontsize=10, color=GREY, fontstyle="italic")

plt.tight_layout(pad=0.4)
for ext in ("png", "svg"):
    out = f"architecture_medaillon.{ext}"
    fig.savefig(out, dpi=200, bbox_inches="tight", facecolor="white")
    print("OK ->", out)
