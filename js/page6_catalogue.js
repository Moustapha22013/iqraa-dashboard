import { h, useState, useEffect, useMemo, FAMILLES, nombre, nb, normaliser, chiffresLatins, distance } from "./outils.js";
import { TitrePage, Cote } from "./composants.js";

// Recherche : cote exacte, puis mots du titre ou de l'auteur ; si rien ne sort, mots proches (une ou deux lettres de différence).
export function chercher(lignes, { titre, auteur }) {
  const brut = chiffresLatins(titre).trim(), estCote = t => /^\d+\.\d*(-b)?$/.test(t);
  const cote = brut.split(/\s+/).find(estCote), mots = normaliser(brut.split(/\s+/).filter(t => !estCote(t)).join(" ")).split(" ").filter(m => m && m !== "و"), motsA = normaliser(auteur).split(" ").filter(Boolean);
  let base = lignes;
  if (cote) { const exact = base.filter(d => d.book_id === cote || d.id_unique === cote); base = exact.length ? exact : base.filter(d => d.book_id.startsWith(cote)); }
  if (!mots.length && !motsA.length) return { lignes: base, proche: false };
  const phrase = mots.join(" ");
  const rang = d => d.titreN === phrase ? 0 : d.titreN.startsWith(phrase + " ") || (d.titreN && phrase.startsWith(d.titreN + " ")) ? 1 : (" " + d.titreN + " ").includes(" " + phrase + " ") ? 2 : d.titreN.includes(phrase) ? 3 : 4;
  const trouve = base.filter(d => mots.every(m => d.recherche.includes(m)) && motsA.every(m => d.auteurN.includes(m)));
  if (trouve.length || cote) return { lignes: phrase ? d3.sort(trouve, rang) : trouve, proche: false };
  const tol = m => m.length >= 7 ? 2 : m.length >= 4 ? 1 : 0, nu = m => m.length > 4 ? m.replace(/^(?:و?ال|و)/, "") : m;
  const ecart = (m, texte) => Math.min(...texte.split(" ").map(t => distance(nu(m), nu(t), tol(m))));
  const proches = [];
  for (const d of base) {
    let s = 0;
    for (const [liste, texte] of [[mots, d.recherche], [motsA, d.auteurN]]) for (const m of liste) { const e = texte.includes(m) ? 0 : ecart(m, texte); if (e > tol(m)) { s = Infinity; break; } s += e; }
    if (s < Infinity) proches.push([s, d]);
  }
  return { lignes: d3.sort(proches, p => p[0]).map(p => p[1]), proche: true };
}

// Tri : la cote se trie par classe puis par numéro (840.2 avant 840.10) ; les cases vides restent toujours à la fin.
const ordreAr = new Intl.Collator("ar", { numeric: true }).compare;
const COLONNES = [
  { cle: "cote", nom: "رقم التصنيف", cmp: (a, b) => a.classe - b.classe || a.numero - b.numero || d3.ascending(a.id_unique, b.id_unique) },
  { cle: "titre", nom: "العنوان", vide: d => !d.titreN, cmp: (a, b) => ordreAr(a.titreN, b.titreN) },
  { cle: "auteur", nom: "المؤلف", vide: d => !d.auteur_reference, cmp: (a, b) => ordreAr(a.auteur_reference, b.auteur_reference) },
  { cle: "categorie", nom: "القسم", cmp: (a, b) => ordreAr(a.categorie_ar, b.categorie_ar) },
  { cle: "copies", nom: "نسخ العنوان", cmp: (a, b) => a.exemplaires_du_titre - b.exemplaires_du_titre },
];
export function trier(lignes, tri) {
  const c = tri && COLONNES.find(d => d.cle === tri.cle);
  return c ? [...lignes].sort((a, b) => (c.vide ? c.vide(a) - c.vide(b) : 0) || tri.sens * c.cmp(a, b)) : lignes;
}

const PAR_PAGE = 40;
export function Catalogue({ D, etat, agir }) {
  const [saisie, setSaisie] = useState(etat.saisie), [p, setP] = useState(0), [ouvert, setOuvert] = useState(false), [tri, setTri] = useState(null);
  useEffect(() => setSaisie(etat.saisie), [etat.saisie]);
  useEffect(() => { const t = setTimeout(() => (saisie.titre !== etat.saisie.titre || saisie.auteur !== etat.saisie.auteur) && agir.saisie(saisie), 250); return () => clearTimeout(t); }, [saisie]);
  useEffect(() => setP(0), [etat.saisie, etat.famille, etat.categorie, etat.langue, tri]);
  const { lignes: trouvees, proche } = useMemo(() => chercher(D.catalogue.filter(d => (!etat.famille || d.famille_ar === etat.famille) && (!etat.categorie || d.categorie_ar === etat.categorie) && (!etat.langue || d.langue === etat.langue)), etat.saisie), [D, etat.saisie, etat.famille, etat.categorie, etat.langue]);
  const lignes = useMemo(() => trier(trouvees, tri), [trouvees, tri]);
  // Un clic trie, un deuxième inverse, un troisième revient à l'ordre de départ
  const suivant = cle => setTri(tri?.cle !== cle ? { cle, sens: cle === "copies" ? -1 : 1 } : tri.sens === (cle === "copies" ? -1 : 1) ? { cle, sens: -tri.sens } : null);
  const cats = useMemo(() => d3.sort(new Set(D.catalogue.map(d => d.categorie_ar)), (a, b) => a.localeCompare(b, "ar")), [D]);
  const options = etat.famille ? cats.filter(c => D.familleDe.get(c) === etat.famille) : cats, pages = Math.ceil(lignes.length / PAR_PAGE), vus = lignes.slice(p * PAR_PAGE, (p + 1) * PAR_PAGE);
  const champ = (nom, el, repli) => h("label", { className: "champ" + (repli ? " repli" : "") }, nom, el);
  const aller = n => { setP(n); document.querySelector(".compte").scrollIntoView({ block: "center" }); };
  return h("div", null,
    h(TitrePage, { titre: "الفهرس", question: "أين هذا الكتاب؟ اكتبوا كما تشاؤون: لا تهم الهمزات ولا الحركات." }),
    h("section", { className: "carte" },
      h("form", { role: "search", className: ouvert ? "ouvert" : null, onSubmit: e => { e.preventDefault(); agir.saisie(saisie); document.activeElement.blur(); } },
        h("div", { className: "recherche" },
          champ("العنوان أو رقم التصنيف", h("input", { type: "search", value: saisie.titre, placeholder: "مثال: الأيام، أو 810.367", onChange: e => setSaisie({ ...saisie, titre: e.target.value }) })),
          champ("المؤلف", h("input", { type: "search", value: saisie.auteur, placeholder: "مثال: طه حسين", onChange: e => setSaisie({ ...saisie, auteur: e.target.value }) })),
          champ("القسم", h("select", { value: etat.categorie || "", onChange: e => agir.filtres({ categorie: e.target.value || null }) }, h("option", { value: "" }, "كل الأقسام"), options.map(c => h("option", { key: c, value: c }, c))), true),
          h("button", { className: "bouton plein", type: "submit" }, "بحث")),
        h("button", { className: "bouton deplier", type: "button", "aria-expanded": ouvert, onClick: () => setOuvert(!ouvert) }, ouvert ? "إخفاء التصفية" : "تصفية حسب القسم أو العائلة أو اللغة"),
        h("div", { className: "recherche second" },
          champ("العائلة", h("select", { value: etat.famille || "", onChange: e => agir.filtres({ famille: e.target.value || null, categorie: null }) }, h("option", { value: "" }, "كل العائلات"), Object.keys(FAMILLES).map(f => h("option", { key: f, value: f }, f))), true),
          champ("اللغة", h("select", { value: etat.langue || "", onChange: e => agir.filtres({ langue: e.target.value || null }) }, h("option", { value: "" }, "كل اللغات"), D.langues.map(d => h("option", { key: d.langue, value: d.langue }, d.langue_ar))), true),
          h("button", { className: "bouton", type: "button", onClick: () => { setSaisie({ titre: "", auteur: "" }); setTri(null); agir.effacer(); } }, "مسح الكل")))),
    h("p", { className: "compte", "aria-live": "polite" }, lignes.length ? nb(lignes.length, "resultat") + (proche ? " قريبة مما كتبتم: لا يوجد تطابق تام" : "") : "لا نتائج. جربوا كلمة واحدة من العنوان، أو احذفوا أحد الاختيارات."),
    lignes.length > 1 && h("label", { className: "champ tri" }, "الترتيب حسب", h("select", { value: tri?.cle || "", onChange: e => setTri(e.target.value ? { cle: e.target.value, sens: e.target.value === "copies" ? -1 : 1 } : null) },
      h("option", { value: "" }, etat.saisie.titre || etat.saisie.auteur ? "الأقرب إلى البحث" : "ترتيب الفهرس"), COLONNES.map(c => h("option", { key: c.cle, value: c.cle }, c.nom)))),
    lignes.length > 0 && h("div", { className: "defile" }, h("table", { className: "fiches" },
      h("thead", null, h("tr", null, COLONNES.map(c => h("th", { key: c.cle, scope: "col", "aria-sort": tri?.cle === c.cle ? (tri.sens > 0 ? "ascending" : "descending") : null },
        h("button", { type: "button", className: "entete-tri", title: "انقر للترتيب", onClick: () => suivant(c.cle) }, c.nom, h("span", { "aria-hidden": true }, tri?.cle === c.cle ? (tri.sens > 0 ? "▲" : "▼") : "↕")))))),
      h("tbody", null, vus.map(d => h("tr", { key: d.id_unique },
        h("td", { "data-nom": "رقم التصنيف" }, h(Cote, null, d.id_unique)), h("td", { className: "principal" }, d.title || "عنوان غير مذكور", d.a_verifier === "True" && h("span", null, " ", h("span", { className: "pastille alerte" }, "تحتاج مراجعة"))),
        h("td", { "data-nom": "المؤلف" }, d.auteur_reference || "غير مذكور"), h("td", { className: "ligne" }, h("span", { className: "pastille" }, d.categorie_ar)), h("td", { className: "n ligne", "data-nom": "نسخ العنوان" }, nombre(d.exemplaires_du_titre))))))),
    pages > 1 && h("div", { className: "pagination" }, h("button", { className: "bouton", disabled: p === 0, onClick: () => aller(p - 1) }, "السابق"), `${nombre(p + 1)} من ${nombre(pages)}`, h("button", { className: "bouton", disabled: p >= pages - 1, onClick: () => aller(p + 1) }, "التالي")));
}
