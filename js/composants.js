// Briques communes : carte, cadre SVG à la bonne largeur, barres horizontales, légende, tableau, bulle.
import { h, useState, useEffect, useRef, C, FAMILLES, coteReelle, largeurTexte, tronquer } from "./outils.js";

// En SVG avec direction: rtl, « start » pose le bord DROIT du texte en x, « end » son bord gauche.
export const BORD_DROIT = "start", BORD_GAUCHE = "end";

export function Cadre({ children }) {
  const ref = useRef(null);
  const [l, setL] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setL(Math.floor(e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return h("div", { className: "cadre", ref }, l > 0 && children(l));
}

export const Svg = ({ l, ht, nom, children }) => h("svg", { width: l, height: ht, viewBox: `0 0 ${l} ${ht}`, role: "group", "aria-label": nom, style: { direction: "rtl" } }, children);

export function Tableau({ colonnes, lignes, classe = "vue-table" }) {
  return h("div", { className: "defile " + classe, tabIndex: 0 }, h("table", null,
    h("thead", null, h("tr", null, colonnes.map(c => h("th", { key: c, scope: "col" }, c)))),
    h("tbody", null, lignes.map((l, i) => h("tr", { key: i }, l.map((v, j) => h("td", { key: j, className: j ? "n" : null }, v)))))));
}

// Une vue : un titre qui donne la réponse, le graphique, et le même contenu en tableau.
export function Carte({ titre, sous, note, legende, table, large, children }) {
  const [vue, setVue] = useState(false);
  return h("section", { className: "carte" + (large ? " large" : "") },
    h("div", { className: "carte-tete" },
      h("div", null, h("h2", null, titre), sous && h("p", { className: "sous" }, sous)),
      table && h("button", { className: "bouton", "aria-pressed": vue, onClick: () => setVue(!vue) }, "جدول")),
    h("div", { className: "corps" }, vue ? h(Tableau, table) : [h("div", { key: "l" }, legende), h("div", { key: "g" }, children)]),
    note && h("p", { className: "note" }, note));
}

export const Legende = ({ items }) => h("div", { className: "legende" }, items.map(d => h("span", { key: d.nom }, h("i", { className: "puce " + (d.forme || ""), style: d.style || { background: d.couleur } }), d.nom)));

export const LegendeFamilles = ({ etat, agir }) => h("div", { className: "legende", role: "group", "aria-label": "العائلات" },
  Object.entries(FAMILLES).map(([f, c]) => h("button", { key: f, "aria-pressed": etat.famille === f, onClick: () => agir.famille(f) }, h("i", { className: "puce", style: { background: c } }), f)));

// Propriétés d'une marque : bulle au survol, au toucher et au clavier ; clic éventuel
export function marque(agir, bulle, cat, clic) {
  const montrer = e => {
    const r = e.currentTarget.getBoundingClientRect();
    agir.survol({ categorie: cat, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top, ...bulle });
  };
  return {
    onPointerEnter: montrer, onPointerDown: montrer, onPointerLeave: e => e.pointerType !== "touch" && agir.survol(null),
    ...(clic ? { className: "cliquable", role: "button", tabIndex: 0, onClick: clic, onFocus: montrer, onBlur: () => agir.survol(null),
      onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); clic(); } }, "aria-label": [bulle.titre, ...bulle.lignes].join("، ") } : {}),
  };
}

// Une vue est atténuée quand une autre catégorie, ou une autre famille, est choisie ou survolée.
export function attenue(etat, d) {
  const cat = etat.survol?.categorie || etat.categorie;
  if (cat) return d.categorie_ar !== cat;
  return !!etat.famille && d.famille_ar !== etat.famille;
}

// Barre horizontale qui part de la droite ; seul le bout des données est arrondi
export const barreG = (x0, y, lg, ep) => {
  const r = Math.min(4, lg);
  return `M${x0},${y}h${-(lg - r)}q${-r},0 ${-r},${r}v${ep - 2 * r}q0,${r} ${r},${r}h${lg - r}z`;
};
export const colonne = (x, y, lg, ht) => {
  const r = Math.min(4, lg / 2, ht);
  return `M${x},${y + ht}v${-(ht - r)}q0,${-r} ${r},${-r}h${lg - 2 * r}q${r},0 ${r},${r}v${ht - r}z`;
};

// lignes : {cle, nom, valeur, texte, couleur, bulle, att, cat, clic}
export function Barres({ lignes, agir, nom, ref0, pas = 30 }) {
  return h(Cadre, null, l => {
    const maxNom = Math.min(Math.max(...lignes.map(d => largeurTexte(d.nom))), l * 0.46) + 2;
    const finValeur = Math.max(...lignes.map(d => largeurTexte(d.texte))) + 10;
    const x0 = l - maxNom - 10, haut = ref0 ? 28 : 2;
    const x = d3.scaleLinear([0, Math.max(d3.max(lignes, d => d.valeur), 1e-9)], [0, x0 - finValeur]);
    const ht = haut + lignes.length * pas + 2;
    return h(Svg, { l, ht, nom },
      lignes.map((d, i) => {
        const y = haut + i * pas;
        return h("g", { key: d.cle, style: { opacity: d.att ? 0.28 : 1, transition: "opacity 150ms" } },
          h("g", marque(agir, d.bulle, d.cat, d.clic),
            h("rect", { x: 0, y, width: l, height: pas, fill: "transparent" }),
            h("text", { x: l, y: y + pas / 2 + 5, textAnchor: BORD_DROIT }, tronquer(d.nom, maxNom)),
            d.valeur > 0 ? h("path", { d: barreG(x0, y + (pas - 18) / 2, Math.max(x(d.valeur), 2), 18), fill: d.couleur }) : null));
      }),
      h("line", { x1: x0, x2: x0, y1: haut, y2: ht, stroke: "#cbd5e1" }),
      ref0 && h("g", { pointerEvents: "none" },
        h("line", { x1: x0 - x(ref0.valeur), x2: x0 - x(ref0.valeur), y1: 22, y2: ht, stroke: C.second, strokeWidth: 1.5, strokeDasharray: "6 4" }),
        h("text", { className: "axe", x: x0 - x(ref0.valeur), y: 14, textAnchor: "middle" }, ref0.texte)),
      lignes.map((d, i) => h("text", { key: "v" + d.cle, className: "halo", pointerEvents: "none", opacity: d.att ? 0.28 : 1, x: x0 - x(d.valeur) - 6, y: haut + i * pas + pas / 2 + 5, textAnchor: BORD_DROIT }, d.texte)));
  });
}

export function Bulle({ survol }) {
  if (!survol?.titre) return null;
  const gauche = survol.x > innerWidth / 2, bas = survol.y > innerHeight - 170;
  return h("div", { className: "bulle", role: "status", style: {
    ...(gauche ? { right: innerWidth - survol.x + 14 } : { left: survol.x + 14 }), ...(bas ? { bottom: innerHeight - survol.y + 14 } : { top: survol.y + 14 }) } },
    h("b", null, survol.titre), survol.lignes.map((t, i) => h("span", { key: i }, t)));
}

export const Cote = ({ children }) => h("span", { className: "cote" }, typeof children === "string" ? coteReelle(children) : children);
export const TitrePage = ({ titre, question }) => h("header", { className: "titre-page" }, h("h1", null, titre), h("p", null, question));
