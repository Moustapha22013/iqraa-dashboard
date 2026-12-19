import { h, C, nombre, pct, signe, nb, part, jourMoisAn } from "./outils.js";
import { TitrePage, Cadre, Svg } from "./composants.js";
import { recommander } from "./donnees.js";
import { tendance, comparerAnnees } from "./page4_temps.js";

function Sparkline({ mois }) {
  return h(Cadre, null, l => {
    const ht = 150, pleins = mois.filter(d => !d.incomplet), der = pleins.at(-1), max = d3.greatest(pleins, d => d.prets);
    const x = d3.scalePoint(mois.map(d => d.mois), [l - 10, 10]), y = d3.scaleLinear([0, max.prets], [ht - 10, 24]);
    const trace = d3.line(d => x(d.mois), d => y(d.prets)).curve(d3.curveMonotoneX);
    const pt = (d, texte, dy = -10) => h("g", { key: d.mois }, h("circle", { cx: x(d.mois), cy: y(d.prets), r: 5, fill: C.petrole, stroke: "#fff", strokeWidth: 2 }),
      h("text", { className: "fort", x: x(d.mois), y: y(d.prets) + dy, textAnchor: "middle" }, texte));
    return h(Svg, { l, ht, nom: "الإعارات الشهرية" }, h("path", { d: trace(pleins), fill: "none", stroke: C.moyen, strokeWidth: 2, strokeLinejoin: "round" }), pt(max, nombre(max.prets)), pt(der, nombre(der.prets), 22));
  });
}

export function Synthese({ D }) {
  const { K, categories: cats, mois } = D;
  const top = cats[0], evol = K.prets_mois_2026 / K.prets_mois_2025 - 1, r = recommander(cats), premier = r.renforcer[0], a = comparerAnnees(mois);
  const etrangers = 1 - K.part_arabe;
  const tuiles = [
    { p: "fonds", nom: "نسخ في الرفوف", val: nombre(K.exemplaires), ctx: `في ${nb(K.categories, "categorie")}، ${pct(K.part_arabe)} منها بالعربية` },
    { p: "rayons", nom: "عناوين مختلفة", val: nombre(K.titres), ctx: `من أصل ${nb(K.exemplaires, "exemplaire")}؛ السلسلة تُعد عنوانا واحدا` },
    { p: "fonds", nom: "مؤلفون", val: nombre(K.auteurs), ctx: "بعد توحيد صيغ كتابة أشهر الأسماء" },
    { p: "temps", nom: "إعارات منذ يناير 2024", val: nombre(K.prets_total_mois), ctx: `${nombre(K.prets_par_livre, 2)} إعارة لكل كتاب` + (K.prets_total_categories === K.prets_total_mois ? " في المتوسط" : `، محسوبة على ${nombre(K.prets_total_categories)} إعارة معروفة القسم`) },
    { p: "temps", nom: "إعارات في الشهر سنة 2026", val: nombre(K.prets_mois_2026, 1), ecart: `${evol >= 0 ? "▲" : "▼"} ${signe(evol * 100, 1, "%")}`, ctx: `مقابل ${nombre(K.prets_mois_2025, 1)} في 2025` },
    { p: "qualite", nom: "بطاقات تحتاج مراجعة", val: nombre(K.fiches_a_verifier), ctx: `${pct(K.fiches_a_verifier / K.exemplaires)} من الفهرس`, alerte: K.fiches_a_verifier > 0 },
  ];
  return h("div", null,
    h(TitrePage, { titre: "الملخص", question: "ماذا تضم المكتبة، وكيف يستعملها القراء؟" }),
    h("div", { className: "tuiles" }, tuiles.map(t => h("a", { key: t.nom, href: "#/" + t.p, className: "tuile" + (t.alerte ? " alerte" : "") },
      h("div", { className: "nom" }, t.nom), h("div", { className: "val" }, t.val, t.ecart && h("span", { className: "ecart" }, t.ecart)), h("div", { className: "ctx" }, t.ctx)))),
    h("div", { className: "grille" },
      h("section", { className: "carte" }, h("h2", null, "ثلاث خلاصات"),
        h("ul", { className: "constats corps" },
          h("li", null, h("b", null, `قسم «${top.categorie_ar}»: ${part(top.part_fonds, "الرصيد")} و${part(top.part_prets, "الإعارات")}`), `${nb(top.livres, "livre")} أعيرت ${nb(top.prets, "pret")} منذ يناير 2024.`),
          h("li", null, h("b", null, tendance(K)), a.recul > 1 ? `لكن آخر ${nb(a.recul, "mois")} مكتملة كانت دون مستوى الأشهر نفسها من 2025.` : `كان المتوسط ${nombre(K.prets_mois_2024, 1)} في 2024.`),
          premier && h("li", null, h("b", null, `قسم «${premier.d.categorie_ar}» أولى الأقسام بالتعزيز`), `${nombre(premier.d.prets_par_livre, 2)} إعارة لكل كتاب مقابل ${nombre(K.prets_par_livre, 2)} في المتوسط، برصيد لا يتجاوز ${nb(premier.d.livres, "livre")}. `, h("a", { className: "lien", href: "#/usage" }, "كل التوصيات")))),
      h("section", { className: "carte" }, h("h2", null, "الإعارات الشهرية: أعلى شهر وآخر شهر مكتمل"),
        h("div", { className: "corps" }, h(Sparkline, { mois })),
        h("p", { className: "note" }, "من يناير 2024 (يمينا) إلى آخر شهر مكتمل (يسارا). ", h("a", { className: "lien", href: "#/temps" }, "التفاصيل شهرا بشهر"))),
      h("section", { className: "carte large" }, h("h2", null, "ما لا تقوله هذه البيانات"),
        h("ul", { className: "limites corps" },
          h("li", null, "لا تتضمن أي معلومة عن المستعيرين."),
          h("li", null, "الإعارات معروفة حسب القسم، لا حسب العنوان: لا يمكن معرفة أكثر الكتب إعارة."),
          h("li", null, `سنة 2026 غير مكتملة: تتوقف البيانات عند ${jourMoisAn(K.date_donnees)}، لذلك نقارن السنوات بالمتوسط الشهري.`),
          h("li", null, "الإعارة لا تقيس القراءة داخل المكتبة: قد يُستعمل كتاب دون أن يُعار.")),
        h("p", { className: "note" }, `المصدر: مكتبة اقرأ معي، نواكشوط. تاريخ البيانات: ${jourMoisAn(K.date_donnees)}. الرخصة: `, h("a", { className: "lien", href: "https://creativecommons.org/licenses/by/4.0/deed.ar" }, h("bdi", null, "CC BY 4.0")), "."))));
}
