import { h, C, nombre, pct, signe, nb, couleurFamille, largeurTexte } from "./outils.js";
import { TitrePage, Carte, Barres, Cadre, Svg, Legende, LegendeFamilles, marque, attenue, BORD_DROIT, BORD_GAUCHE } from "./composants.js";
import { recommander } from "./donnees.js";

const bulleCat = d => ({ titre: `${nombre(d.prets_par_livre, 2)} إعارة لكل كتاب`, lignes: [d.categorie_ar, `${nb(d.livres, "livre")}، ${nb(d.prets, "pret")}`, `${pct(d.part_fonds)} من الرصيد، ${pct(d.part_prets)} من الإعارات`] });

function Halteres({ cats, etat, agir }) {
  return h(Cadre, null, l => {
    const petit = l < 420, pas = petit ? 46 : 28, haut = 24, dy = petit ? 10 : 0, maxNom = petit ? -10 : Math.max(...cats.map(d => largeurTexte(d.categorie_ar))), fin = petit ? 4 : 56;
    const x = d3.scaleLinear([0, d3.max(cats, d => Math.max(d.part_fonds, d.part_prets))], [l - maxNom - 20, fin + 8]).nice(4), ht = haut + cats.length * pas + 4;
    return h(Svg, { l, ht, nom: "حصة الكتب وحصة الإعارات" },
      x.ticks(l < 500 ? 3 : 6).map(t => h("g", { key: t }, h("line", { x1: x(t), x2: x(t), y1: haut - 4, y2: ht, stroke: C.bord }), h("text", { className: "axe", x: x(t), y: 13, textAnchor: "middle" }, pct(t, 0)))),
      cats.map((d, i) => {
        const y = haut + (i + 0.5) * pas + dy, a = x(d.part_fonds), b = x(d.part_prets);
        return h("g", { key: d.categorie_ar, style: { opacity: attenue(etat, d) ? 0.28 : 1, transition: "opacity 150ms" } }, h("g", marque(agir, bulleCat(d), d.categorie_ar, () => agir.categorie(d.categorie_ar)),
          h("rect", { x: 0, y: y - pas / 2 - dy, width: l, height: pas, fill: "transparent" }),
          h("text", { className: "halo", x: l, y: petit ? y - 14 : y + 5, textAnchor: BORD_DROIT }, d.categorie_ar),
          h("line", { x1: a, x2: b, y1: y, y2: y, stroke: "#cbd5e1", strokeWidth: 3 }),
          h("circle", { cx: a, cy: y, r: 8, fill: C.clair }), h("circle", { cx: b, cy: y, r: 4.5, fill: C.petrole }),
          h("text", { className: "axe halo", x: 0, y: petit ? y - 14 : y + 5, textAnchor: BORD_GAUCHE }, signe(d.ecart_points))));
      }));
  });
}

// Place chaque étiquette là où elle ne recouvre ni un point ni une autre étiquette
function placer(points, l, ht, obstacles) {
  const pris = [...obstacles, ...points.map(p => ({ x0: p.x - 8, x1: p.x + 8, y0: p.y - 8, y1: p.y + 8 }))];
  const croise = b => pris.reduce((s, p) => s + Math.max(0, Math.min(b.x1, p.x1) - Math.max(b.x0, p.x0)) * Math.max(0, Math.min(b.y1, p.y1) - Math.max(b.y0, p.y0)), 0);
  return d3.sort(points, p => -p.y).map(p => {
    const w = largeurTexte(p.nom, 13) + 4, hh = 17; let choix = null;
    for (const r of [11, 20, 32, 46, 62]) {
      for (const [ux, uy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) {
        const cx = p.x + ux * r + (Math.abs(ux) < .1 ? 0 : Math.sign(ux) * w / 2), cy = p.y + uy * (r + 2), b = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - hh / 2, y1: cy + hh / 2 };
        if (b.x0 < 2 || b.x1 > l - 40 || b.y0 < 2 || b.y1 > ht) continue;
        const cout = croise(b) * 10 + r;
        if (!choix || cout < choix.cout) choix = { cout, b, cx, cy, r };
      }
    }
    if (!choix) return { p, cx: p.x, cy: p.y - 14, r: 0 };
    pris.push(choix.b);
    return { p, ...choix };
  });
}

function Matrice({ cats, moyenne, etat, agir }) {
  return h(Cadre, null, l => {
    const petit = l < 760, ht = petit ? 640 : 660, bas = 46, droite = 42, seuil = 100;
    const x = d3.scaleLog([d3.min(cats, d => Math.max(d.livres, 1)) * 0.82, Math.max(d3.max(cats, d => d.livres) * 1.25, 130)], [l - droite, 8]);
    const y = d3.scaleLinear([0, Math.max(d3.max(cats, d => d.prets_par_livre), moyenne) * 1.08], [ht - bas, 12]);
    const pts = cats.map((d, i) => ({ d, i: i + 1, nom: d.categorie_ar, x: x(Math.max(d.livres, 1)), y: y(d.prets_par_livre) }));
    const xs = x(seuil), ym = y(moyenne), Q = { "à renforcer": [l - droite - 8, 30, BORD_DROIT], "pilier": [16, 30, BORD_GAUCHE], "à réévaluer": [16, ym + 24, BORD_GAUCHE], "niche": [l - droite - 8, ym + 24, BORD_DROIT] };
    const NOMS = { "à renforcer": "يستحق التعزيز", "pilier": "ركيزة", "à réévaluer": "يحتاج مراجعة", "niche": "قسم صغير قليل الإعارة" };
    const obst = Object.entries(Q).map(([k, [qx, qy, a]]) => { const w = largeurTexte(NOMS[k], 15, 600); return { x0: a === BORD_DROIT ? qx - w : qx, x1: a === BORD_DROIT ? qx : qx + w, y0: qy - 16, y1: qy + 6 }; });
    obst.push({ x0: 0, x1: l, y0: ym - 2, y1: ym + 2 }, { x0: xs - 2, x1: xs + 2, y0: 0, y1: ht });
    const etiquettes = petit ? [] : placer(pts, l, ht - bas, obst);
    return h("div", null, h(Svg, { l, ht, nom: "مصفوفة القرار" },
      h("rect", { x: xs, y: 8, width: l - droite - xs, height: ym - 8, fill: "#f1f5f9" }), h("rect", { x: 8, y: ym, width: xs - 8, height: ht - bas - ym, fill: "#f8fafc" }),
      y.ticks(6).map(t => h("g", { key: t }, h("line", { x1: 8, x2: l - droite, y1: y(t), y2: y(t), stroke: C.bord }), h("text", { className: "axe", x: l - droite + 8, y: y(t) + 4, textAnchor: BORD_GAUCHE }, nombre(t, 1)))),
      [10, 20, 50, 100, 200, 500, 1000, 2000].filter(t => t >= x.domain()[0] && t <= x.domain()[1]).map(t => h("text", { key: t, className: "axe", x: x(t), y: ht - bas + 18, textAnchor: "middle" }, nombre(t))),
      h("text", { className: "axe", x: (l - droite) / 2, y: ht - 6, textAnchor: "middle" }, "عدد الكتب في القسم (مقياس لوغاريتمي) ←"),
      h("line", { x1: 8, x2: l - droite, y1: ym, y2: ym, stroke: C.second, strokeWidth: 1.5, strokeDasharray: "6 4" }), h("line", { x1: xs, x2: xs, y1: 8, y2: ht - bas, stroke: C.second, strokeWidth: 1.5, strokeDasharray: "6 4" }),
      Object.entries(Q).map(([k, [qx, qy, a]]) => h("text", { key: k, className: "fort", x: qx, y: qy, textAnchor: a, style: { fill: C.petrole, fontSize: 15 } }, petit && k === "niche" ? ["قسم صغير", "قليل الإعارة"].map((t, i) => h("tspan", { key: t, x: qx, dy: i * 19 }, t)) : NOMS[k])),
      etiquettes.map(e => h("g", { key: e.p.nom, opacity: attenue(etat, e.p.d) ? 0.2 : 1, pointerEvents: "none" },
        e.r > 24 && h("line", { x1: e.p.x, y1: e.p.y, x2: Math.max(e.b.x0, Math.min(e.p.x, e.b.x1)), y2: Math.max(e.b.y0 + 3, Math.min(e.p.y, e.b.y1 - 3)), stroke: "#94a3b8" }),
        h("text", { x: e.cx, y: e.cy + 5, textAnchor: "middle", style: { fontSize: 13 } }, e.p.nom))),
      pts.map(p => h("g", { key: p.nom, opacity: attenue(etat, p.d) ? 0.2 : 1 }, h("g", marque(agir, bulleCat(p.d), p.nom, () => agir.categorie(p.nom)),
        h("circle", { cx: p.x, cy: p.y, r: 13, fill: "transparent" }), h("circle", { cx: p.x, cy: p.y, r: petit ? 9 : 7, fill: couleurFamille(p.d.famille_ar), stroke: "#fff", strokeWidth: 2 }),
        petit && h("text", { x: p.x, y: p.y + 4, textAnchor: "middle", style: { fill: "#fff", fontSize: 10.5, fontWeight: 600 } }, p.i))))),
      petit && h("ol", { className: "cle-matrice" }, pts.map(p => h("li", { key: p.nom }, h("b", null, p.i), p.nom))));
  });
}

function MiniAnnees({ d, agir }) {
  return h(Cadre, null, l => {
    const v = [2024, 2025, 2026].map(a => ({ a, v: d["prets_mois_" + a] })), ht = 134;
    const x = d3.scalePoint([2024, 2025, 2026], [l - 24, 24]), y = d3.scaleLinear([0, d3.max(v, p => p.v) || 1], [ht - 26, 32]);
    return h(Svg, { l, ht, nom: d.categorie_ar }, h("line", { x1: 4, x2: l - 4, y1: y(0), y2: y(0), stroke: C.bord }),
      h("path", { d: d3.line(p => x(p.a), p => y(p.v))(v), fill: "none", stroke: couleurFamille(d.famille_ar), strokeWidth: 2 }),
      v.map(p => h("g", { key: p.a, ...marque(agir, { titre: `${nombre(p.v, 1)} إعارة في الشهر`, lignes: [d.categorie_ar, String(p.a)] }) }, h("circle", { cx: x(p.a), cy: y(p.v), r: 14, fill: "transparent" }),
        h("circle", { cx: x(p.a), cy: y(p.v), r: 5, fill: couleurFamille(d.famille_ar), stroke: "#fff", strokeWidth: 2 }),
        h("text", { x: x(p.a), y: y(p.v) - 10, textAnchor: "middle" }, nombre(p.v, 1)), h("text", { className: "axe", x: x(p.a), y: ht - 8, textAnchor: "middle" }, p.a))));
  });
}

export function Usage({ D, etat, agir }) {
  const { K } = D, cats = D.categories, moyenne = d3.sum(cats, d => d.prets) / d3.sum(cats, d => d.livres);
  const ecart = d3.sort(cats, d => -(d.part_prets - d.part_fonds)), haut = ecart[0], bas = ecart.at(-1);
  const ppl = d3.sort(cats, d => -d.prets_par_livre), sur = ppl.filter(d => d.prets_par_livre >= moyenne).length, zero = cats.filter(d => d.prets === 0);
  const huit = d3.sort(cats, d => -d.prets).slice(0, 8), hausse = d3.greatest(huit, d => d.prets_mois_2026 / (d.prets_mois_2025 || Infinity));
  const r = recommander(cats), renf = cats.filter(d => d.quadrant === "à renforcer");
  const bouton = d => h("button", { onClick: () => agir.categorie(d.categorie_ar) }, d.categorie_ar);
  return h("div", null,
    h(TitrePage, { titre: "الاستخدام", question: "أين نشتري، وماذا نطلب من المتبرعين؟" }),
    h("div", { className: "grille" },
      h("section", { className: "carte large" }, h("h2", null, "التوصيات: ما نعززه وما نراجعه"),
        h("div", { className: "reco corps" },
          h("div", null, h("h3", null, "للتعزيز، بالشراء أو التبرع"), h("ol", null, r.renforcer.map(({ d, type }) => h("li", { key: d.categorie_ar }, bouton(d), h("div", null, type === "petit"
            ? `${nombre(d.prets_par_livre, 2)} إعارة لكل كتاب مقابل ${nombre(moyenne, 2)} في المتوسط، والرصيد ${nb(d.livres, "livre")} فقط.`
            : `الطلب من ${nombre(d.prets_mois_2025, 1)} إعارة في الشهر سنة 2025 إلى ${nombre(d.prets_mois_2026, 1)} سنة 2026، و${nombre(d.prets_par_livre, 2)} إعارة لكل كتاب.`))))),
          h("div", null, h("h3", null, "للمراجعة قبل أي شراء جديد"), h("ol", null, r.reevaluer.map(d => h("li", { key: d.categorie_ar }, bouton(d), h("div", null, `${nb(d.livres, "livre")} و${nb(d.prets, "pret")} فقط منذ يناير 2024، أي ${nombre(d.prets_par_livre, 2)} لكل كتاب.`)))))),
        h("p", { className: "note" }, r.surveiller.length ? `أقسام للمتابعة: ${r.surveiller.map(d => `«${d.categorie_ar}»`).join("، ")}. استعمالها ضعيف، لكن إعاراتها ارتفعت في 2026 على أعداد صغيرة. ` : "", "قلة الإعارة لا تعني قلة الفائدة: قد تُقرأ هذه الكتب داخل المكتبة.")),
      h(Carte, { large: true, titre: renf.length ? `صغيرة الرصيد كثيرة الطلب: ${renf.map(d => `«${d.categorie_ar}»`).join(" و")}` : "لا يوجد اليوم قسم صغير يفوق الطلب عليه المتوسط",
        sous: `مصفوفة القرار: كل نقطة قسم. الخطان عند 100 كتاب وعند متوسط المكتبة (${nombre(moyenne, 2)} إعارة لكل كتاب).`, legende: h(LegendeFamilles, { etat, agir }),
        table: { colonnes: ["القسم", "الكتب", "إعارات لكل كتاب", "التصنيف"], lignes: cats.map(d => [d.categorie_ar, nombre(d.livres), nombre(d.prets_par_livre, 2), d.quadrant_ar]) } }, h(Matrice, { cats: cats.filter(d => d.livres > 0), moyenne, etat, agir })),
      h(Carte, { titre: `«${haut.categorie_ar}» تأخذ من الإعارات أكثر من حصتها (${signe(haut.ecart_points)} نقطة)، و«${bas.categorie_ar}» أقل منها (${signe(bas.ecart_points)})`, sous: "حصة كل قسم من الكتب ومن الإعارات؛ الفارق بالنقاط على اليسار",
        legende: h(Legende, { items: [{ nom: "حصة الكتب", couleur: C.clair, forme: "rond" }, { nom: "حصة الإعارات", couleur: C.petrole, forme: "rond" }] }),
        table: { colonnes: ["القسم", "حصة الكتب", "حصة الإعارات", "الفارق"], lignes: ecart.map(d => [d.categorie_ar, pct(d.part_fonds), pct(d.part_prets), signe(d.ecart_points)]) } }, h(Halteres, { cats: ecart, etat, agir })),
      h(Carte, { titre: `${nb(sur, "categorie")} من أصل ${nombre(cats.length)} فوق متوسط المكتبة، وأعلاها «${ppl[0].categorie_ar}»`, sous: "عدد الإعارات لكل كتاب في الرف منذ يناير 2024",
        note: zero.length ? `لم تُسجل أي إعارة في: ${zero.map(d => `«${d.categorie_ar}» (${nb(d.livres, "livre")})`).join("، ")}.` : null,
        table: { colonnes: ["القسم", "الكتب", "الإعارات", "إعارات لكل كتاب"], lignes: ppl.map(d => [d.categorie_ar, nombre(d.livres), nombre(d.prets), nombre(d.prets_par_livre, 2)]) } },
        h(Barres, { nom: "الإعارات لكل كتاب", agir, pas: 28, ref0: { valeur: moyenne, texte: `المتوسط ${nombre(moyenne, 2)}` }, lignes: ppl.map(d => ({ cle: d.categorie_ar, nom: d.categorie_ar, valeur: d.prets_par_livre, texte: nombre(d.prets_par_livre, 2), couleur: d.prets_par_livre >= moyenne ? C.petrole : C.clair, cat: d.categorie_ar, att: attenue(etat, d), clic: () => agir.categorie(d.categorie_ar), bulle: bulleCat(d) })) })),
      h(Carte, { large: true, titre: hausse && hausse.prets_mois_2026 > hausse.prets_mois_2025 ? `أسرع نمو في 2026: «${hausse.categorie_ar}»، من ${nombre(hausse.prets_mois_2025, 1)} إلى ${nombre(hausse.prets_mois_2026, 1)} إعارة في الشهر` : "لم يرتفع الطلب في 2026 على أي من الأقسام الثمانية الأولى",
        sous: "متوسط الإعارات في الشهر للأقسام الثمانية الأكثر إعارة", note: `لكل رسم مقياسه الخاص: تُقارن الاتجاهات لا الارتفاعات. مجموع الإعارات حسب الأقسام (${nombre(K.prets_total_categories)}) أقل من مجموعها حسب الأشهر (${nombre(K.prets_total_mois)}): لعل بعض الإعارات تخص كتبا بلا قسم معروف أو حُذفت من الفهرس.`,
        table: { colonnes: ["القسم", "2024", "2025", "2026"], lignes: huit.map(d => [d.categorie_ar, ...[2024, 2025, 2026].map(a => nombre(d["prets_mois_" + a], 1))]) } },
        h("div", { className: "multiples" }, huit.map(d => h("div", { key: d.categorie_ar, className: attenue(etat, d) ? "estompe" : null }, h("h3", null, h("i", { className: "puce", style: { background: couleurFamille(d.famille_ar) } }), d.categorie_ar), h(MiniAnnees, { d, agir })))))));
}
