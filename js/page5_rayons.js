import { h, useState, C, nombre, pct, nb, coteReelle } from "./outils.js";
import { TitrePage, Carte, Barres, Legende, Cote } from "./composants.js";

export function Rayons({ D, etat, agir }) {
  const [tout, setTout] = useState(false), [toutes, setToutes] = useState(false);
  const garde = d => (!etat.categorie || d.categorie_ar === etat.categorie) && (!etat.famille || D.familleDe.get(d.categorie_ar) === etat.famille);
  const { distribution } = D, totalTitres = d3.sum(distribution, d => d.titres), multiples = D.multiples.filter(garde), max = D.multiples[0]?.n || 1;
  const vus = tout ? multiples : multiples.slice(0, 15), cumules = D.multiples.filter(d => d.auteurs.length > 1).length;
  const inc = D.series.filter(d => d.nb_manquants > 0), groupees = inc.filter(d => d.groupe).length, incVues = d3.sort(inc.filter(garde), d => d.groupe, d => -d.nb_manquants), series = toutes ? incVues : incVues.slice(0, 12);
  const choix = etat.categorie || etat.famille, vide = h("p", null, "لا شيء في هذا الاختيار.");
  const NOMS = ["نسخة واحدة", "نسختان", "3 نسخ", "4 نسخ", "5 نسخ أو أكثر"];
  return h("div", null,
    h(TitrePage, { titre: "الرفوف", question: "ما النسخ الزائدة، وما السلاسل التي تحتاج إلى إكمال؟" }),
    h("div", { className: "grille" },
      h(Carte, { titre: D.multiples.length ? `${nb(D.multiples.length, "titre")} بثلاث نسخ أو أكثر، وأكثرها «${D.multiples[0].titre}»: ${nb(max, "exemplaire")}` : "لا عنوان بثلاث نسخ أو أكثر",
        sous: choix ? `المعروض: ${nb(multiples.length, "titre")} في الاختيار الحالي` : "عدد النسخ، مع أرقام التصنيف",
        note: cumules ? `التجميع حسب العنوان والقسم. عند وجود أكثر من اسم مؤلف (${nb(cumules, "titre")})، تحققوا من أنه الكتاب نفسه قبل سحب أي نسخة.` : "التجميع حسب العنوان والقسم.",
        table: { colonnes: ["العنوان", "المؤلف", "النسخ", "أرقام التصنيف"], lignes: multiples.map(d => [d.titre, d.auteurs.join(" / ") || "—", nombre(d.n), h(Cote, null, d.cotes.map(coteReelle).join("  "))]) } },
        vus.length ? vus.map((d, i) => h("div", { className: "barre-titre", key: d.cotes[0] },
          h("div", null, d.titre, h("br"), h("small", null, d.auteurs.length > 1 ? h("span", { className: "pastille" }, nb(d.auteurs.length, "auteur")) : d.auteurs[0] || "مؤلف غير مذكور", " · ", h(Cote, null, d.cotes[0]), d.n > 1 && ` و${nombre(d.n - 1)} غيرها`)),
          h("div", { className: "piste" }, h("i", { style: { width: `${d.n / max * 78}%`, background: d === D.multiples[0] ? C.petrole : C.clair } }), nombre(d.n)))) : vide,
        multiples.length > 15 && h("button", { className: "bouton", style: { marginTop: 12 }, onClick: () => setTout(!tout) }, tout ? "عرض أقل" : `عرض الكل (${nombre(multiples.length)})`)),
      h("div", { className: "pile" },
        h(Carte, { titre: `${pct(distribution[0].titres / totalTitres)} من العناوين في نسخة واحدة فقط`, sous: "عدد العناوين حسب عدد نسخها؛ كل جزء من سلسلة محسوب وحده", note: `كل جزء من سلسلة، وكل عنوان موجود في أكثر من قسم، محسوب وحده هنا، لذلك يزيد المجموع (${nombre(totalTitres)}) على عدد العناوين المختلفة (${nombre(D.K.titres)}).`,
          table: { colonnes: ["النسخ", "العناوين"], lignes: distribution.map((d, i) => [NOMS[i], nombre(d.titres)]) } },
          h(Barres, { nom: "النسخ لكل عنوان", agir, pas: 34, lignes: distribution.map((d, i) => ({ cle: i, nom: NOMS[i], valeur: d.titres, texte: nombre(d.titres), couleur: i ? C.clair : C.petrole, bulle: { titre: nb(d.titres, "titre"), lignes: [NOMS[i], pct(d.titres / totalTitres)] } })) })),
        h(Carte, { titre: `${nb(inc.length, "serie")} تظهر ناقصة${groupees ? `، منها ${nombre(groupees)} قد تكون أجزاء مجلدة معا` : ""}`, sous: "كل مربع جزء: ممتلئ إن وُجد، ومتقطع إن نقص",
          legende: h(Legende, { items: [{ nom: "موجود", couleur: C.petrole }, { nom: "ناقص", style: { background: "#fff", border: `1.5px dashed ${C.alerte}` } }] }), note: "لا نعرف عدد أجزاء السلسلة الكاملة: نعرض النقص حتى آخر جزء موجود فقط.",
          table: { colonnes: ["السلسلة", "المؤلف", "الموجود", "الناقص"], lignes: incVues.map(d => [d.titre_oeuvre, d.auteur || "—", d.presents.join("، "), d.manquants.join("، ")]) } },
          series.length ? series.map(d => h("div", { className: "serie", key: d.titre_oeuvre }, h("div", null, d.titre_oeuvre, h("br"), h("small", null, d.auteur || "مؤلف غير مذكور", " "), d.groupe && h("span", { className: "pastille" }, "مجلد مزدوج؟"), d.sansNumero && h("span", { className: "pastille" }, "توجد نسخة بلا رقم جزء")),
            h("div", { className: "cases" }, d3.range(1, d.dernier + 1).map(n => { const la = d.presents.includes(n); return h("span", { key: n, className: "case" + (la ? "" : " vide"), title: `الجزء ${n}: ${la ? "موجود" : "ناقص"}` }, n); })))) : vide,
          incVues.length > 12 && h("button", { className: "bouton", style: { marginTop: 12 }, onClick: () => setToutes(!toutes) }, toutes ? "عرض أقل" : `عرض الكل (${nombre(incVues.length)})`)))));
}
