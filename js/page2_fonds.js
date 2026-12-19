import { h, C, nombre, pct, nb, part, couleurFamille } from "./outils.js";
import { TitrePage, Carte, Barres, LegendeFamilles, attenue } from "./composants.js";

export function Fonds({ D, etat, agir }) {
  const { K, familles, langues } = D, total = d3.sum(D.categories, d => d.livres);
  const cats = d3.sort(D.categories, d => -d.livres), cinq = d3.sum(cats.slice(0, 5), d => d.livres) / total;
  const auteurs = D.auteurs.slice(0, 15), f1 = familles[0], arabe = langues.find(d => d.langue === "ar"), autres = d3.sum(langues, d => d.livres) - (arabe?.livres || 0);
  return h("div", null,
    h(TitrePage, { titre: "الرصيد", question: "مم يتكون رصيد المكتبة؟" }),
    h("div", { className: "grille" },
      h(Carte, { large: true, titre: `أكبر خمسة أقسام تضم ${part(cinq, "الكتب")}، وقسم «${cats[0].categorie_ar}» وحده ${part(cats[0].livres / total, "الرصيد")}`,
        sous: `عدد الكتب في كل قسم (${nb(cats.length, "categorie")}). اللون يدل على العائلة؛ انقر على قسم لاختياره في كل الصفحات.`, legende: h(LegendeFamilles, { etat, agir }),
        table: { colonnes: ["القسم", "العائلة", "الكتب", "الحصة"], lignes: cats.map(d => [d.categorie_ar, d.famille_ar, nombre(d.livres), pct(d.livres / total)]) } },
        h(Barres, { nom: "الكتب حسب القسم", agir, pas: 28, lignes: cats.map(d => ({ cle: d.categorie_ar, nom: d.categorie_ar, valeur: d.livres, texte: nombre(d.livres), couleur: couleurFamille(d.famille_ar), cat: d.categorie_ar,
          att: attenue(etat, d), clic: () => agir.categorie(d.categorie_ar), bulle: { titre: nb(d.livres, "livre"), lignes: [d.categorie_ar, d.famille_ar, pct(d.livres / total) + " من الرصيد"] } })) })),
      h(Carte, { titre: `«${f1.famille_ar}» أكبر العائلات: ${pct(f1.part_fonds)} من الكتب و${pct(f1.part_prets)} من الإعارات`, sous: "حصة كل عائلة من الكتب",
        table: { colonnes: ["العائلة", "الكتب", "حصة الكتب", "حصة الإعارات"], lignes: familles.map(d => [d.famille_ar, nombre(d.livres), pct(d.part_fonds), pct(d.part_prets)]) } },
        h(Barres, { nom: "العائلات", agir, pas: 34, lignes: familles.map(d => ({ cle: d.famille_ar, nom: d.famille_ar, valeur: d.livres, texte: pct(d.part_fonds), couleur: couleurFamille(d.famille_ar), att: etat.famille && etat.famille !== d.famille_ar,
          clic: () => agir.famille(d.famille_ar), bulle: { titre: nb(d.livres, "livre"), lignes: [d.famille_ar, pct(d.part_prets) + " من الإعارات"] } })) })),
      h(Carte, { titre: `${pct(K.part_arabe)} من الكتب بالعربية، و${nb(autres, "livre")} بلغات أخرى`, sous: "حصة كل لغة من الكتب",
        note: "الفرنسية والإنجليزية محددتان من القسم. «أخرى» عناوين بحروف لاتينية في أقسام أخرى.",
        table: { colonnes: ["اللغة", "الكتب", "الحصة"], lignes: langues.map(d => [d.langue_ar, nombre(d.livres), pct(d.part)]) } },
        h(Barres, { nom: "اللغات", agir, pas: 34, lignes: langues.map((d, i) => ({ cle: d.langue, nom: d.langue_ar, valeur: d.livres, texte: pct(d.part), couleur: i ? C.clair : C.petrole, bulle: { titre: nb(d.livres, "livre"), lignes: [d.langue_ar] } })) })),
      h(Carte, { large: true, titre: `${auteurs[0].auteur_reference} أكثر المؤلفين حضورا: ${nb(auteurs[0].titres, "titre")}`, sous: "المؤلفون الخمسة عشر الأكثر حضورا، بعدد العناوين لا النسخ",
        note: "جُمعت صيغ الكتابة المختلفة للاسم نفسه (مثل «أغاثا كريستي» و«أجاثا كريستي»). البطاقات التي تحتاج مراجعة غير محسوبة.",
        table: { colonnes: ["المؤلف", "العناوين", "النسخ", "القسم الرئيسي"], lignes: auteurs.map(d => [d.auteur_reference, nombre(d.titres), nombre(d.exemplaires), d.categorie_principale]) } },
        h(Barres, { nom: "المؤلفون", agir, lignes: auteurs.map((d, i) => ({ cle: d.auteur_reference, nom: d.auteur_reference, valeur: d.titres, texte: nombre(d.titres), couleur: i ? C.clair : C.petrole,
          clic: () => agir.chercher({ titre: "", auteur: d.auteur_reference }), bulle: { titre: nb(d.titres, "titre"), lignes: [d.auteur_reference, nb(d.exemplaires, "exemplaire"), "انقر لعرض كتبه في الفهرس"] } })) }))));
}
