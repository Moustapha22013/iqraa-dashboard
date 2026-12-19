// Chargement des tables produites par prep.py. Les cotes restent du texte : 840.10 n'est pas 840.1.
import { normaliser } from "./outils.js";

const lire = (nom, nombres = []) => d3.csv(`data/${nom}.csv`, { cache: "no-cache" }, d => {
  for (const k of nombres) d[k] = d[k] === "" ? NaN : +d[k];
  return d;
});
const vrai = v => v === "True";

export async function charger() {
  const mesures = ["livres", "prets", "part_fonds", "part_prets", "prets_par_livre"];
  const [cles, categories, familles, langues, auteurs, mois, jours, semaine, durees, distribution, series, catalogue, anomalies, journal] = await Promise.all([
    lire("chiffres_cles"),
    lire("categories_usage", [...mesures, "ecart_points", "titres", "auteurs", "a_verifier", "prets_mois_2024", "prets_mois_2025", "prets_mois_2026"]),
    lire("familles", mesures), lire("langues", ["livres", "part"]), lire("auteurs_top", ["titres", "exemplaires"]),
    lire("prets_mois", ["prets", "moyenne_3_mois", "annee", "mois_num"]), lire("prets_jour", ["prets", "annee"]),
    lire("prets_jour_semaine", ["prets", "jours", "jours_avec_pret", "moyenne_par_jour_avec_pret", "ordre"]),
    lire("durees", ["jours", "prets"]), lire("exemplaires_distribution", ["titres"]),
    lire("series", ["nb_presents", "dernier", "nb_manquants"]), lire("catalogue", ["exemplaires_du_titre"]), lire("anomalies"), lire("journal_nettoyage"),
  ]);
  const K = Object.fromEntries(cles.map(d => [d.indicateur, isNaN(+d.valeur) ? d.valeur : +d.valeur]));
  mois.forEach(d => { d.incomplet = vrai(d.mois_incomplet); });
  for (const d of categories) if (isNaN(d.prets_par_livre)) d.prets_par_livre = 0;

  // Titres et auteurs normalisés, pour la recherche et les regroupements
  const groupes = new Map(), sansVolume = new Set();
  for (const d of catalogue) {
    d.titreN = normaliser(d.title); d.auteurN = normaliser(d.author + " " + d.auteur_reference);
    const oeuvre = normaliser(d.titre_oeuvre);
    if (!d.title) continue;
    if (!d.volume) sansVolume.add(oeuvre);
    const cle = [oeuvre, d.volume, d.categorie_ar].join("|");
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push(d);
  }
  const multiples = [...groupes.values()].filter(g => g.length >= 3).map(g => ({
    titre: g[0].titre_oeuvre + (g[0].volume ? ` (ج ${g[0].volume})` : ""), categorie_ar: g[0].categorie_ar, famille_ar: g[0].famille_ar, n: g.length,
    cotes: g.map(d => d.id_unique), auteurs: [...new Set(g.map(d => d.auteur_reference).filter(Boolean))],
  })).sort((a, b) => b.n - a.n);

  for (const d of series) {
    d.presents = d.volumes_presents.split(" ").filter(Boolean).map(Number);
    d.manquants = d.volumes_manquants.split(" ").filter(Boolean).map(Number);
    // « 1 ـ 2 », « ج 3 و 4 » : deux volumes reliés ensemble, dont prep.py ne lit que le dernier
    d.groupe = /\d\s*(?:[ـ.\-–]|و)?\s*\.?$/.test(d.titre_oeuvre);
    d.sansNumero = sansVolume.has(normaliser(d.titre_oeuvre));
  }
  const motifs = [...new Set(anomalies.map(d => d.motif_ar))].sort((a, b) => anomalies.filter(d => d.motif_ar === b).length - anomalies.filter(d => d.motif_ar === a).length);
  const familleDe = new Map(catalogue.map(d => [d.categorie_ar, d.famille_ar]));
  return { K, categories, familles, langues, auteurs, mois, jours, semaine, durees, distribution, series, catalogue, anomalies, journal, multiples, motifs, familleDe,
    horsCategories: K.exemplaires - d3.sum(categories, d => d.livres) };
}

// Trois catégories à renforcer : petit fonds et forte demande ; complété par le pilier dont la demande augmente le plus.
export function recommander(cats) {
  const hausse = d => d.prets_mois_2025 > 0 ? d.prets_mois_2026 / d.prets_mois_2025 : d.prets_mois_2026 > 0 ? Infinity : 1;
  const tri = (q, f) => cats.filter(d => d.quadrant === q).sort((a, b) => f(b) - f(a));
  const petits = tri("à renforcer", d => d.prets_par_livre).slice(0, 3).map(d => ({ d, type: "petit" }));
  const piliers = tri("pilier", hausse).slice(0, 3 - petits.length).map(d => ({ d, type: "pilier" }));
  const faibles = tri("à réévaluer", d => -d.prets_par_livre);
  return { renforcer: [...petits, ...piliers], reevaluer: faibles.filter(d => hausse(d) <= 1.5).slice(0, 3), surveiller: faibles.filter(d => hausse(d) > 1.5) };
}
