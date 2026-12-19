// Le composant parent tient tout l'état (page, famille, categorie, langue, saisie, survol) ; les vues le lisent.
import { h, useState, useEffect, useMemo, useRef, couleurFamille, jourMoisAn } from "./outils.js";
import { charger } from "./donnees.js";
import { Bulle } from "./composants.js";
import { Synthese } from "./page1_synthese.js";
import { Fonds } from "./page2_fonds.js";
import { Usage } from "./page3_usage.js";
import { Temps } from "./page4_temps.js";
import { Rayons } from "./page5_rayons.js";
import { Catalogue } from "./page6_catalogue.js";
import { Qualite } from "./page7_qualite.js";

const PAGES = [["synthese", "الملخص", Synthese], ["fonds", "الرصيد", Fonds], ["usage", "الاستخدام", Usage], ["temps", "الإعارات عبر الزمن", Temps], ["rayons", "الرفوف", Rayons], ["catalogue", "الفهرس", Catalogue], ["qualite", "الجودة", Qualite]];
const lirePage = () => { const p = location.hash.replace(/^#\/?/, ""); return PAGES.some(d => d[0] === p) ? p : "synthese"; };
const VIDE = { famille: null, categorie: null, langue: null, saisie: { titre: "", auteur: "" } };

// Menu : quand les onglets ne tiennent pas, une flèche de chaque côté montre qu'il en reste et les fait défiler.
function Menu({ cle }) {
  const ref = useRef(null), [reste, setReste] = useState({ avant: false, apres: false });
  useEffect(() => {
    const nav = ref.current;
    const mesurer = () => {
      const fait = Math.abs(nav.scrollLeft), avant = fait > 4, apres = nav.scrollWidth - nav.clientWidth - fait > 4; // en RTL, scrollLeft est négatif
      setReste(r => r.avant === avant && r.apres === apres ? r : { avant, apres });
    };
    const o = new ResizeObserver(mesurer);
    o.observe(nav); nav.addEventListener("scroll", mesurer, { passive: true });
    return () => { o.disconnect(); nav.removeEventListener("scroll", mesurer); };
  }, []);
  useEffect(() => { ref.current.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [cle]);
  // Les liens restent tous accessibles au clavier : les flèches ne servent qu'à la souris et au toucher
  const fleche = (cote, sens, signe) => reste[cote] && h("button", { type: "button", className: "fleche " + cote, tabIndex: -1, "aria-hidden": true, onClick: () => ref.current.scrollBy({ left: sens * ref.current.clientWidth * .6, behavior: "smooth" }) }, signe);
  return h("div", { className: "menu-cadre" }, fleche("avant", 1, "›"),
    h("nav", { className: "menu", "aria-label": "الصفحات", ref }, PAGES.map(([c, n]) => h("a", { key: c, href: "#/" + c, "aria-current": c === cle ? "page" : null }, n))),
    fleche("apres", -1, "‹"));
}

function App({ D }) {
  const [etat, setEtat] = useState({ page: lirePage(), ...VIDE, survol: null });
  const agir = useMemo(() => {
    const maj = f => setEtat(e => ({ ...e, ...(typeof f === "function" ? f(e) : f) }));
    return {
      categorie: c => maj(e => ({ categorie: e.categorie === c ? null : c, famille: null })), famille: f => maj(e => ({ famille: e.famille === f ? null : f, categorie: null })),
      filtres: maj, saisie: s => maj({ saisie: s }), effacer: () => maj(VIDE), survol: s => maj({ survol: s }),
      chercher: s => { maj({ ...VIDE, saisie: s }); location.hash = "#/catalogue"; },
    };
  }, []);
  useEffect(() => {
    const change = () => { setEtat(e => ({ ...e, page: lirePage(), survol: null })); scrollTo(0, 0); }, cacher = () => setEtat(e => e.survol ? { ...e, survol: null } : e);
    addEventListener("hashchange", change); addEventListener("scroll", cacher, { passive: true });
    return () => { removeEventListener("hashchange", change); removeEventListener("scroll", cacher); };
  }, []);
  const [cle, nom, Page] = PAGES.find(d => d[0] === etat.page);
  useEffect(() => { document.title = `${nom} · مكتبة اقرأ معي`; }, [cle]);
  const choix = etat.categorie || etat.famille, famille = etat.famille || D.familleDe.get(etat.categorie);
  return h(React.Fragment, null,
    h("header", { className: "entete" }, h("div", { className: "entete-int" }, h("a", { className: "marque", href: "#/synthese" }, h("img", { src: "img/logo.png", alt: "مكتبة اقرأ معي" })),
      h(Menu, { cle }))),
    choix && h("div", { className: "selection" }, h("div", null, h("i", { className: "puce", style: { background: couleurFamille(famille) } }), h("span", null, etat.categorie ? "القسم المختار: " : "العائلة المختارة: ", h("b", null, choix)),
      cle !== "catalogue" && h("a", { className: "bouton", href: "#/catalogue" }, "عرض كتبه في الفهرس"), h("button", { className: "bouton", onClick: () => agir.filtres({ categorie: null, famille: null }) }, "إلغاء الاختيار"))),
    h("main", null, h(Page, { D, etat, agir })),
    h("footer", null, h("div", null, `بيانات مكتبة اقرأ معي، نواكشوط، حتى ${jourMoisAn(D.K.date_donnees)}. الرخصة: `, h("bdi", null, "CC BY 4.0"), ".")),
    h(Bulle, { survol: etat.survol }));
}

const racine = document.querySelector("#app");
try {
  const [D] = await Promise.all([charger(), ...[400, 600].map(g => document.fonts.load(`${g} 14px "IBM Plex Sans Arabic"`, "أ"))]);
  ReactDOM.createRoot(racine).render(h(App, { D }));
} catch (e) {
  console.error(e);
  racine.innerHTML = '<p class="attente">تعذر تحميل البيانات. افتحوا اللوحة عبر خادم ويب (مثل Live Server)، لا بالنقر المزدوج على الملف.</p>';
}
