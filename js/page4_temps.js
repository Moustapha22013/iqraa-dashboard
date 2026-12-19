import { h, useState, C, SEQUENCE, MOIS, nombre, pct, nb, moisAn, jourMoisAn, largeurTexte } from "./outils.js";
import { TitrePage, Carte, Cadre, Svg, Legende, marque, colonne, BORD_DROIT, BORD_GAUCHE } from "./composants.js";

export function tendance(K) {
  const [a, b, c] = [K.prets_mois_2024, K.prets_mois_2025, K.prets_mois_2026], chiffres = `${nombre(c, 1)} في الشهر مقابل ${nombre(b, 1)} في 2025`;
  return c > b * 1.02 ? `الإعارات ترتفع ${b < a ? "من جديد " : ""}في 2026: ${chiffres}` : c < b * 0.98 ? `الإعارات تتراجع في 2026: ${chiffres}` : `الإعارات مستقرة في 2026: ${chiffres}`;
}
// 2026 contre 2025, mois complets seulement ; recul : derniers mois d'affilée sous 2025
export function comparerAnnees(mois) {
  const p25 = new Map(mois.filter(d => d.annee === 2025).map(d => [d.mois_num, d.prets])), m26 = mois.filter(d => d.annee === 2026 && !d.incomplet && p25.has(d.mois_num));
  let recul = 0;
  for (const d of [...m26].reverse()) { if (d.prets < p25.get(d.mois_num)) recul++; else break; }
  return { sur: m26.filter(d => d.prets > p25.get(d.mois_num)).length, total: m26.length, recul };
}
const Hachures = () => h("defs", null, h("pattern", { id: "incomplet", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, h("rect", { width: 6, height: 6, fill: "#fff" }), h("rect", { width: 3, height: 6, fill: C.alerte })));

function Mensuel({ mois, agir }) {
  return h(Cadre, null, l => {
    const petit = l < 600, ht = petit ? 280 : 340, bas = 30, droite = 34, haut = 46;
    const x = d3.scaleBand(mois.map(d => d.mois), [l - droite, 0]).paddingInner(petit ? 0.2 : 0.3), y = d3.scaleLinear([0, d3.max(mois, d => d.prets)], [ht - bas, haut]).nice();
    const pleins = mois.filter(d => !d.incomplet), max = d3.greatest(pleins, d => d.prets), min = d3.least(pleins, d => d.prets), inc = mois.find(d => d.incomplet), cx = d => x(d.mois) + x.bandwidth() / 2;
    // Une annotation se pose au-dessus de toutes les barres et de la courbe qu'elle surplombe
    const note = (d, texte, couleur = C.texte) => {
      const w = largeurTexte(texte, 14, 600), c = Math.max(w / 2, Math.min(l - droite - w / 2, cx(d)));
      const sommet = d3.min(mois.filter(m => Math.abs(cx(m) - c) < w / 2 + x.bandwidth()), m => y(Math.max(m.prets, m.moyenne_3_mois || 0))) - 10;
      return h("g", { key: texte, pointerEvents: "none" }, sommet < y(d.prets) - 14 && h("line", { x1: cx(d), x2: cx(d), y1: sommet + 5, y2: y(d.prets) - 3, stroke: C.second }), h("text", { className: "fort", x: c, y: sommet, textAnchor: "middle", style: { fill: couleur } }, texte));
    };
    return h(Svg, { l, ht, nom: "الإعارات الشهرية" }, h(Hachures),
      y.ticks(4).map(t => h("g", { key: t }, h("line", { x1: 0, x2: l - droite, y1: y(t), y2: y(t), stroke: C.bord }), h("text", { className: "axe", x: l, y: y(t) + 4, textAnchor: BORD_DROIT }, nombre(t)))),
      mois.map(d => h("g", { key: d.mois, ...marque(agir, { titre: nb(d.prets, "pret"), lignes: [moisAn(d.mois), `متوسط 3 أشهر: ${nombre(d.moyenne_3_mois, 1)}`, ...(d.incomplet ? ["شهر غير مكتمل"] : [])] }) },
        h("rect", { x: x(d.mois) - 2, y: haut, width: x.step(), height: ht - bas - haut, fill: "transparent" }),
        h("path", { d: colonne(x(d.mois), y(d.prets), x.bandwidth(), y(0) - y(d.prets)), fill: d.incomplet ? "url(#incomplet)" : d === max ? C.petrole : C.clair, stroke: d.incomplet ? C.alerte : "none" }))),
      h("path", { d: d3.line(cx, d => y(d.moyenne_3_mois)).curve(d3.curveMonotoneX)(pleins), fill: "none", stroke: C.moyen, strokeWidth: 2.5, pointerEvents: "none" }),
      mois.filter(d => d.mois_num === 1 || (!petit && d.mois_num === 7)).map(d => h("text", { key: d.mois, className: "axe", x: cx(d) + (d === mois[0] ? x.bandwidth() / 2 : 0), y: ht - 10, textAnchor: d === mois[0] ? BORD_DROIT : "middle" }, d.mois_num === 1 ? moisAn(d.mois) : d.mois_ar)),
      note(max, `${petit ? "" : "الرقم القياسي: "}${nombre(max.prets)} في ${moisAn(max.mois)}`), note(min, `${petit ? "" : "أدنى شهر: "}${nombre(min.prets)} في ${moisAn(min.mois)}`), inc && note(inc, "غير مكتمل", C.alerte));
  });
}

const TEINTES = { 2024: "#9fbccb", 2025: C.moyen, 2026: C.petrole };
function Annees({ mois, agir }) {
  return h(Cadre, null, l => {
    const ht = 300, bas = 30, droite = 34, gauche = 44, x = d3.scalePoint(d3.range(1, 13), [l - droite - 8, gauche]), y = d3.scaleLinear([0, d3.max(mois, d => d.prets)], [ht - bas, 12]).nice();
    const annees = d3.groups(mois, d => d.annee), tr = d3.line(d => x(d.mois_num), d => y(d.prets));
    const fins = annees.map(([a, v]) => ({ a, d: v.at(-1), yy: y(v.at(-1).prets) + 5 }));
    for (const g of d3.groups(fins, f => f.d.mois_num)) { const s = d3.sort(g[1], f => f.yy); for (let i = 1; i < s.length; i++) s[i].yy = Math.max(s[i].yy, s[i - 1].yy + 17); }
    return h(Svg, { l, ht, nom: "مقارنة السنوات" },
      y.ticks(4).map(t => h("g", { key: t }, h("line", { x1: gauche, x2: l - droite, y1: y(t), y2: y(t), stroke: C.bord }), h("text", { className: "axe", x: l, y: y(t) + 4, textAnchor: BORD_DROIT }, nombre(t)))),
      MOIS.map((m, i) => (l > 620 || i % 3 === 0) && h("text", { key: m, className: "axe", x: x(i + 1), y: ht - 8, textAnchor: "middle" }, m)),
      annees.map(([a, v]) => { const pl = v.filter(d => !d.incomplet), inc = v.filter(d => d.incomplet), c = TEINTES[a] || C.petrole; return h("g", { key: a },
        h("path", { d: tr(pl), fill: "none", stroke: c, strokeWidth: a === 2026 ? 3 : 2, strokeLinejoin: "round" }), inc.length > 0 && h("path", { d: tr([pl.at(-1), ...inc]), fill: "none", stroke: C.alerte, strokeWidth: 2, strokeDasharray: "4 4" }),
        v.map(d => h("circle", { key: d.mois, cx: x(d.mois_num), cy: y(d.prets), r: 4, fill: d.incomplet ? "#fff" : c, stroke: d.incomplet ? C.alerte : "#fff", strokeWidth: d.incomplet ? 2 : 1.5 }))); }),
      fins.map(f => h("text", { key: f.a, className: "fort", x: x(f.d.mois_num) - 10, y: f.yy, textAnchor: BORD_DROIT }, f.a)),
      MOIS.map((m, i) => h("rect", { key: m, x: x(i + 1) - x.step() / 2, y: 0, width: x.step(), height: ht - bas, fill: "transparent", ...marque(agir, { titre: m, lignes: annees.map(([a, v]) => { const d = v.find(k => k.mois_num === i + 1); return d && `${a}: ${nb(d.prets, "pret")}${d.incomplet ? " (غير مكتمل)" : ""}`; }).filter(Boolean) }) })));
  });
}

const SEUILS = [3, 5, 8, 12], teinte = d3.scaleThreshold(SEUILS, SEQUENCE);
const PALIERS = ["1–2", "3–4", "5–7", "8–11", "12+"];
const Calendrier = React.memo(function Calendrier({ jours, agir }) {
  const ans = d3.groups(jours, d => d.annee), [an, setAn] = useState(ans.at(-1)[0]);
  const JOURS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const pos = (d, a) => { const t = new Date(d.date + "T00:00Z"), j = (t.getUTCDay() + 1) % 7, deb = d3.utcSaturday.floor(new Date(Date.UTC(a, 0, 1))); return { j, s: d3.utcDay.count(deb, t) / 7 | 0 }; };
  const cellule = (d, x, y, w, ht) => h("g", { key: d.date, ...marque(agir, { titre: d.prets ? nb(d.prets, "pret") : "بلا إعارة", lignes: [`${d.jour_ar} ${jourMoisAn(d.date)}`] }) },
    h("rect", { x, y, width: w, height: ht, rx: 3, fill: d.prets ? teinte(d.prets) : "#fff", stroke: d.prets >= SEUILS[0] ? "none" : d.prets ? "#d7e4eb" : "#cbd5e1" }), d.prets === 0 && h("circle", { cx: x + w / 2, cy: y + ht / 2, r: 1.5, fill: "#94a3b8", pointerEvents: "none" }));
  return h(Cadre, null, l => {
    if (l >= 800) {
      const droite = 66, pas = (l - droite) / 54, hj = Math.min(pas, 20), bloc = 7 * hj + 52;
      return h(Svg, { l, ht: bloc * ans.length, nom: "تقويم الإعارات" }, ans.map(([a, v], k) => h("g", { key: a, transform: `translate(0,${k * bloc})` },
        h("text", { className: "fort", x: l, y: 16, textAnchor: BORD_DROIT }, a),
        v.filter(d => d.date.endsWith("-01")).map(d => h("text", { key: d.date, className: "axe", x: l - droite - pos(d, a).s * pas, y: 16, textAnchor: BORD_DROIT }, MOIS[+d.date.slice(5, 7) - 1])),
        JOURS.map((j, i) => i % 2 === 0 && h("text", { key: j, className: "axe", x: l, y: 26 + i * hj + hj / 2 + 4, textAnchor: BORD_DROIT }, j)),
        v.map(d => { const p = pos(d, a); return cellule(d, l - droite - (p.s + 1) * pas + 1, 24 + p.j * hj + 1, pas - 2, hj - 2); }))));
    }
    const v = ans.find(([a]) => a === an)[1], droite = 58, pas = (l - droite) / 7, hj = 16;
    return h("div", null, h("div", { className: "boutons", style: { marginBottom: 12 } }, ans.map(([a]) => h("button", { key: a, className: "bouton", "aria-pressed": a === an, onClick: () => setAn(a) }, a))),
      h(Svg, { l, ht: 26 + (d3.max(v, d => pos(d, an).s) + 1) * hj, nom: "تقويم الإعارات " + an }, JOURS.map((j, i) => h("text", { key: j, className: "axe", x: l - droite - (i + .5) * pas, y: 14, textAnchor: "middle", style: { fontSize: 12 } }, j.replace(/^ال/, ""))),
        v.filter(d => d.date.endsWith("-01")).map(d => h("text", { key: d.date, className: "axe", x: l, y: 24 + pos(d, an).s * hj + 12, textAnchor: BORD_DROIT }, MOIS[+d.date.slice(5, 7) - 1])),
        v.map(d => { const p = pos(d, an); return cellule(d, l - droite - (p.j + 1) * pas + 1, 24 + p.s * hj + 1, pas - 2, hj - 2); })));
  });
});

function Colonnes({ lignes, agir, nom }) { // rythme de la semaine : sept colonnes, du samedi (à droite) au vendredi
  return h(Cadre, null, l => {
    const ht = 320, x = d3.scaleBand(lignes.map(d => d.nom), [l, 0]).padding(0.45), y = d3.scaleLinear([0, d3.max(lignes, d => d.valeur)], [ht - 30, 26]);
    return h(Svg, { l, ht, nom }, h("line", { x1: 0, x2: l, y1: y(0), y2: y(0), stroke: "#cbd5e1" }), lignes.map(d => h("g", { key: d.nom, ...marque(agir, d.bulle) }, h("rect", { x: x(d.nom) - 8, y: 0, width: x.bandwidth() + 16, height: ht, fill: "transparent" }),
      h("path", { d: colonne(x(d.nom), y(d.valeur), x.bandwidth(), y(0) - y(d.valeur)), fill: d.couleur }), h("text", { x: x(d.nom) + x.bandwidth() / 2, y: y(d.valeur) - 8, textAnchor: "middle" }, d.texte),
      h("text", { className: "axe", x: x(d.nom) + x.bandwidth() / 2, y: ht - 8, textAnchor: "middle", style: l < 420 ? { fontSize: 12 } : null }, l < 420 ? d.nom.replace(/^ال/, "") : d.nom))));
  });
}

function Durees({ durees, mediane, agir }) {
  const total = d3.sum(durees, d => d.prets);
  return h(Cadre, null, l => {
    const ht = 320, bas = 46, droite = 34, haut = 40, maxJ = d3.max(durees, d => d.jours), n = maxJ + 4;
    const pas = (l - droite) / n, x = j => l - droite - ((j === maxJ ? maxJ + 2 : j) + 1) * pas, y = d3.scaleLinear([0, d3.max(durees, d => d.prets)], [ht - bas, haut]).nice(), gap = pas > 6 ? 2 : 1;
    const fin = durees.find(d => d.jours === maxJ), xm = x(mediane) + pas / 2, pics = [7, 14].map(j => durees.find(d => d.jours === j)).filter(Boolean);
    return h(Svg, { l, ht, nom: "مدة الإعارة" },
      y.ticks(4).map(t => h("g", { key: t }, h("line", { x1: 0, x2: l - droite, y1: y(t), y2: y(t), stroke: C.bord }), h("text", { className: "axe", x: l, y: y(t) + 4, textAnchor: BORD_DROIT }, nombre(t)))),
      durees.map(d => h("g", { key: d.jours, ...marque(agir, { titre: nb(d.prets, "pret"), lignes: [d.jours === maxJ ? `${nombre(maxJ)} يوما أو أكثر` : `المدة: ${nb(d.jours, "jour")}`, pct(d.prets / total) + " من الإعارات"] }) },
        h("rect", { x: x(d.jours), y: haut, width: pas, height: ht - bas - haut, fill: "transparent" }),
        d.prets > 0 && h("path", { d: colonne(x(d.jours), y(d.prets), d === fin ? Math.max(pas, 6) : pas - gap, y(0) - y(d.prets)), fill: d === fin ? "#8a96a3" : pics.includes(d) ? C.petrole : C.clair }))),
      pics.map(d => h("text", { key: d.jours, className: "fort", x: x(d.jours) + pas / 2, y: y(d.prets) - 8, textAnchor: "middle", pointerEvents: "none" }, l < 600 ? nombre(d.prets) : nombre(d.prets) + (d.jours === 7 ? " بعد أسبوع" : " بعد أسبوعين"))),
      h("line", { x1: xm - pas * .9, x2: xm - pas * .9, y1: haut + (ht - bas - haut) * .4, y2: y(0), stroke: C.second, strokeWidth: 1.5, strokeDasharray: "6 4" }), h("text", { className: "halo", x: xm - pas * .9 - 6, y: haut + (ht - bas - haut) * .4 + 12, textAnchor: BORD_DROIT }, `المدة الوسيطة: ${nb(mediane, "jour")}`),
      [0, 7, 14, 21, 30, 45, 60, 75].filter(j => l > 600 || [0, 14, 30, 60].includes(j)).map(j => h("text", { key: j, className: "axe", x: x(j) + pas / 2, y: ht - bas + 17, textAnchor: "middle" }, nombre(j))),
      h("text", { className: "axe", x: 0, y: ht - bas + 17, textAnchor: BORD_GAUCHE }, `${nombre(maxJ)} أو أكثر`), h("text", { className: "axe", x: (l - droite) / 2, y: ht - 6, textAnchor: "middle" }, "مدة الإعارة بالأيام ←"));
  });
}

export function Temps({ D, agir }) {
  const { K, mois, jours, semaine, durees } = D, a = comparerAnnees(mois), vides = jours.filter(d => d.prets === 0).length, maxJ = d3.greatest(jours, d => d.prets);
  const sem = d3.sort(semaine, d => d.ordre), top = d3.greatest(sem, d => d.moyenne_par_jour_avec_pret), totalDurees = d3.sum(durees, d => d.prets);
  const derMois = mois.find(d => d.incomplet), parAn = d3.groups(mois, d => d.annee);
  return h("div", null,
    h(TitrePage, { titre: "الإعارات عبر الزمن", question: "هل ترتفع الإعارات؟ متى نُعير، وكم يبقى الكتاب خارج الرف؟" }),
    h("div", { className: "grille" },
      h(Carte, { large: true, titre: tendance(K), sous: "عدد الإعارات في كل شهر، من اليمين إلى اليسار",
        legende: h(Legende, { items: [{ nom: "إعارات الشهر", couleur: C.clair }, { nom: "متوسط 3 أشهر", couleur: C.moyen, forme: "trait" }, ...(derMois ? [{ nom: "شهر غير مكتمل", style: { background: `repeating-linear-gradient(45deg, ${C.alerte} 0 2px, #fff 2px 4px)`, border: `1px solid ${C.alerte}` } }] : [])] }),
        note: derMois ? `${moisAn(derMois.mois)} يتوقف عند يوم ${+K.date_donnees.slice(8)}: انخفاضه لا يعني تراجعا.` : null,
        table: { colonnes: ["الشهر", "الإعارات", "متوسط 3 أشهر"], lignes: mois.map(d => [moisAn(d.mois) + (d.incomplet ? " (غير مكتمل)" : ""), nombre(d.prets), nombre(d.moyenne_3_mois, 1)]) } }, h(Mensuel, { mois, agir })),
      h(Carte, { large: true, titre: `في 2026، ${nb(a.sur, "mois")} من أصل ${nombre(a.total)} مكتملة فوق مستوى 2025${a.recul > 1 ? `، لكن آخر ${nb(a.recul, "mois")} دونه` : ""}`, sous: "الإعارات شهرا بشهر، خط لكل سنة",
        table: { colonnes: ["الشهر", ...parAn.map(d => String(d[0]))], lignes: MOIS.map((m, i) => [m, ...parAn.map(([, v]) => { const d = v.find(k => k.mois_num === i + 1); return d ? nombre(d.prets) + (d.incomplet ? " *" : "") : "—"; })]) } }, h(Annees, { mois, agir })),
      h(Carte, { large: true, titre: `${nb(vides, "jour")} بلا إعارة من أصل ${nombre(jours.length)}، وأنشط يوم ${jourMoisAn(maxJ.date)}: ${nb(maxJ.prets, "pret")}`, sous: "كل مربع يوم؛ كلما غمق اللون زادت الإعارات",
        legende: h(Legende, { items: [{ nom: "بلا إعارة", style: { background: "#fff", border: "1px solid #cbd5e1" } }, ...PALIERS.map((n, i) => ({ nom: "\u2066" + n + "\u2069", style: { background: SEQUENCE[i], border: i ? "none" : "1px solid #d7e4eb" } }))] }),
        table: { colonnes: ["اليوم", "التاريخ", "الإعارات"], lignes: jours.map(d => [d.jour_ar, jourMoisAn(d.date), nombre(d.prets)]) } }, h(Calendrier, { jours, agir })),
      h(Carte, { titre: `${top.jour_ar} أنشط أيام الأسبوع: ${nombre(top.moyenne_par_jour_avec_pret, 1)} إعارة في المتوسط`, sous: "متوسط الإعارات في الأيام التي سُجلت فيها إعارة واحدة على الأقل",
        table: { colonnes: ["اليوم", "المتوسط", "مجموع الإعارات", "أيام فيها إعارة"], lignes: sem.map(d => [d.jour_ar, nombre(d.moyenne_par_jour_avec_pret, 1), nombre(d.prets), nombre(d.jours_avec_pret)]) } },
        h(Colonnes, { nom: "أيام الأسبوع", agir, lignes: sem.map(d => ({ nom: d.jour_ar, valeur: d.moyenne_par_jour_avec_pret, texte: nombre(d.moyenne_par_jour_avec_pret, 1), couleur: d === top ? C.petrole : C.clair, bulle: { titre: `${nombre(d.moyenne_par_jour_avec_pret, 1)} إعارة في اليوم`, lignes: [d.jour_ar, `${nb(d.prets, "pret")} في ${nb(d.jours_avec_pret, "jour")}`] } })) })),
      h(Carte, { titre: `نصف الإعارات لا تتجاوز ${nb(K.duree_mediane_jours, "jour")}، و${pct(K.part_plus_30_jours)} منها تتجاوز 30 يوما`, sous: "عدد الإعارات حسب مدتها؛ الذروتان عند أسبوع وأسبوعين",
        note: `المدة معروفة لـ ${nb(totalDurees, "pret")} من أصل ${nombre(K.prets_total_mois)}: لعل البقية كتب لم تُرجع بعد أو لم يُسجل تاريخ رجوعها.`,
        table: { colonnes: ["المدة (يوم)", "الإعارات", "الحصة"], lignes: durees.map((d, i) => [nombre(d.jours) + (i === durees.length - 1 ? " أو أكثر" : ""), nombre(d.prets), pct(d.prets / totalDurees)]) } }, h(Durees, { durees, mediane: K.duree_mediane_jours, agir }))));
}
