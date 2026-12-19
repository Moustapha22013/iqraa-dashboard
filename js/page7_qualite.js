import { h, useState, C, nombre, pct, nb, coteReelle } from "./outils.js";
import { TitrePage, Carte, Barres, Cote, marque } from "./composants.js";

const REGLES = { R1: "حذف «ضمان» الدخيلة على الكلمة", R2: "حذف المسافات الزائدة", R3: "حذف اسم مؤلف وهمي (نقاط أو شرطة)" };
const CHAMPS = { title: "العنوان", author: "المؤلف" };

function exporter(lignes) {
  // ="840.10" : sans cela, un tableur lirait 840.1
  const g = v => `"${String(v ?? "").replace(/"/g, '""')}"`, txt = [["رقم التصنيف", "القسم", "السبب", "المؤلف الحالي", "العنوان الحالي", "المؤلف الصحيح", "العنوان الصحيح"].map(g), ...lignes.map(d => [g(`="${coteReelle(d.id_unique)}"`), ...[d.categorie_ar, d.motif_ar, d.author, d.title, "", ""].map(g)])].map(l => l.join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + txt], { type: "text/csv;charset=utf-8" })); a.download = "بطاقات-للمراجعة.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Qualite({ D, etat, agir }) {
  const [motif, setMotif] = useState(""), [tout, setTout] = useState(false), { K, anomalies, motifs, journal } = D;
  const compte = d3.rollup(anomalies, v => v.length, d => d.categorie_ar, d => d.motif_ar), parMotif = motifs.map(m => ({ m, n: anomalies.filter(d => d.motif_ar === m).length }));
  const cats = d3.sort(compte.keys(), c => -d3.sum(compte.get(c).values())), max = d3.max(cats, c => d3.max(compte.get(c).values())) || 1;
  const teinte = d3.scaleLinear([1, max * .2, max * .5, max], ["#dfeaf0", C.clair, C.moyen, C.petrole]).clamp(true);
  const liste = anomalies.filter(d => (!motif || d.motif_ar === motif) && (!etat.categorie || d.categorie_ar === etat.categorie) && (!etat.famille || D.familleDe.get(d.categorie_ar) === etat.famille)), vus = tout ? liste : liste.slice(0, 20);
  const top3 = d3.sum(cats.slice(0, 3), c => d3.sum(compte.get(c).values())) / (anomalies.length || 1);
  const alerte = D.horsCategories !== 0 && h("div", { className: "tuile alerte" }, h("div", { className: "nom" }, "كتب في أقسام غير معروفة"), h("div", { className: "val" }, nombre(D.horsCategories)), h("div", { className: "ctx" }, "لا تظهر في صفحتي الرصيد والاستخدام: صححوا اسم القسم في الفهرس."));
  const registre = journal.length > 0 && h("section", { className: "carte large" }, h("h2", null, `صحح البرنامج تلقائيا ${nombre(journal.length)} من الخانات، وهذا سجلها`), h("p", { className: "sous" }, "تصحيحات مؤكدة فقط. ما يحتاج إلى النظر في الكتاب نفسه يبقى في القائمة أعلاه."),
        h("div", { className: "defile corps" }, h("table", { className: "fiches" }, h("thead", null, h("tr", null, ["رقم التصنيف", "الخانة", "قبل", "بعد", "السبب"].map(c => h("th", { key: c, scope: "col" }, c)))),
          h("tbody", null, journal.map((d, i) => h("tr", { key: i }, h("td", { "data-nom": "رقم التصنيف" }, h(Cote, null, d.book_id)), h("td", { "data-nom": "الخانة" }, CHAMPS[d.champ] || d.champ), h("td", { "data-nom": "قبل" }, d.avant), h("td", { "data-nom": "بعد" }, d.apres || "(فارغ)"), h("td", { "data-nom": "السبب" }, REGLES[d.regle.slice(0, 2)] || d.regle)))))));
  if (!anomalies.length) return h("div", null, h(TitrePage, { titre: "الجودة", question: "ماذا على المتطوعين أن يصححوا؟" }), h("div", { className: "grille" }, h("section", { className: "carte large" }, h("h2", null, "لا بطاقة تحتاج مراجعة اليوم")), alerte, registre));
  return h("div", null,
    h(TitrePage, { titre: "الجودة", question: "ماذا على المتطوعين أن يصححوا؟" }),
    h("div", { className: "grille" },
      h("div", { className: "pile" },
        h("div", { className: "tuile alerte" }, h("div", { className: "nom" }, "بطاقات تحتاج مراجعة"), h("div", { className: "val" }, nombre(K.fiches_a_verifier)), h("div", { className: "ctx" }, `${pct(K.fiches_a_verifier / K.exemplaires)} من ${nb(K.exemplaires, "exemplaire")} في الفهرس`)),
        alerte,
        h(Carte, { titre: `${pct(parMotif[0].n / anomalies.length)} من المشكلات من نوع واحد: ${parMotif[0].m}`, sous: "عدد البطاقات حسب السبب؛ انقر لتصفية القائمة", table: { colonnes: ["السبب", "البطاقات"], lignes: parMotif.map(d => [d.m, nombre(d.n)]) } },
          h(Barres, { nom: "الأسباب", agir, pas: 36, lignes: parMotif.map((d, i) => ({ cle: d.m, nom: d.m, valeur: d.n, texte: nombre(d.n), couleur: i ? C.clair : C.petrole, att: motif && motif !== d.m, clic: () => setMotif(motif === d.m ? "" : d.m), bulle: { titre: nb(d.n, "fiche"), lignes: [d.m] } })) }))),
      h(Carte, { titre: `${pct(top3)} من البطاقات في ثلاثة أقسام: ${cats.slice(0, 3).map(c => `«${c}»`).join(" و")}`, sous: "عدد البطاقات حسب القسم والسبب؛ الأقسام السليمة غير معروضة" },
        h("div", { className: "defile" }, h("table", { className: "chaleur" }, h("thead", null, h("tr", null, h("th", { scope: "col" }), motifs.map(m => h("th", { key: m, scope: "col" }, h("span", null, m))))),
          h("tbody", null, cats.map(c => h("tr", { key: c, className: etat.categorie && etat.categorie !== c ? "estompe" : null }, h("th", { scope: "row" }, h("button", { onClick: () => agir.categorie(c) }, c)),
            motifs.map(m => { const n = compte.get(c).get(m) || 0; return h("td", { key: m, title: `${c}، ${m}: ${n}`, style: n ? { background: teinte(n), color: n > max * .4 ? "#fff" : C.texte } : { color: "#94a3b8" } }, n ? nombre(n) : "·"); }))))))),
      h("section", { className: "carte large" },
        h("div", { className: "carte-tete" }, h("div", null, h("h2", null, `القائمة للتصحيح: ${nb(liste.length, "fiche")}`), h("p", { className: "sous" }, "قارنوا البطاقة بالكتاب على الرف، ثم صححوا الفهرس. الملف المصدر فيه خانتان فارغتان للتصحيح.")),
          h("button", { className: "bouton plein", onClick: () => exporter(liste), disabled: !liste.length }, "تصدير القائمة")),
        h("div", { className: "recherche second corps" },
          h("label", { className: "champ" }, "السبب", h("select", { value: motif, onChange: e => setMotif(e.target.value) }, h("option", { value: "" }, "كل الأسباب"), motifs.map(m => h("option", { key: m, value: m }, m)))),
          h("label", { className: "champ" }, "القسم", h("select", { value: cats.includes(etat.categorie) ? etat.categorie : "", onChange: e => agir.filtres({ categorie: e.target.value || null }) }, h("option", { value: "" }, "كل الأقسام"), cats.map(c => h("option", { key: c, value: c }, c))))),
        h("div", { className: "defile corps" }, h("table", { className: "fiches" }, h("thead", null, h("tr", null, ["رقم التصنيف", "العنوان", "المؤلف", "القسم", "السبب"].map(c => h("th", { key: c, scope: "col" }, c)))),
          h("tbody", null, vus.map(d => h("tr", { key: d.id_unique }, h("td", { "data-nom": "رقم التصنيف" }, h(Cote, null, d.id_unique)), h("td", { className: "principal" }, d.title || "—"), h("td", { "data-nom": "المؤلف" }, d.author || "—"), h("td", { className: "ligne" }, h("span", { className: "pastille" }, d.categorie_ar)), h("td", { className: "ligne" }, d.motif_ar)))))),
        liste.length > 20 && h("button", { className: "bouton", style: { marginTop: 12 }, onClick: () => setTout(!tout) }, tout ? "عرض أقل" : `عرض الكل (${nombre(liste.length)})`)),
      registre));
}
