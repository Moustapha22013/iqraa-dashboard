// Outils communs : couleurs de la charte, nombres, accords arabes, normalisation du texte.
export const h = React.createElement;
export const { useState, useEffect, useRef, useMemo, useCallback } = React;

export const C = { petrole: "#284a5d", clair: "#bfd7e3", moyen: "#6f9bb3", nuit: "#0f2a38", pale: "#eef4f7", alerte: "#b91c1c", texte: "#020817", second: "#64748b", bord: "#e2e8f0" };
export const SEQUENCE = ["#eef4f7", "#bfd7e3", "#6f9bb3", "#284a5d", "#0f2a38"];
export const FAMILLES = {
  "أدب": "#285e8c", "علوم شرعية": "#3a9a7e", "علوم إنسانية واجتماعية": "#c27c2c",
  "تنمية بشرية": "#a63d50", "كتب بلغات أجنبية": "#8e78bf", "مراجع ومتنوعات": "#8a96a3",
};
export const couleurFamille = f => FAMILLES[f] || "#8a96a3";

// ---------- Nombres : 4 047 · 25,5 % · isolés pour ne pas être retournés dans une phrase arabe
const isole = s => "\u2066" + s + "\u2069";
function brut(n, dec = 0) {
  const [e, f] = Math.abs(n).toFixed(dec).split(".");
  const reste = f && /[1-9]/.test(f) ? "," + f : "";
  const signe = n < 0 && (/[1-9]/.test(e) || reste) ? "−" : "";
  return signe + e.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + reste;
}
export const nombre = (n, dec = 0) => isole(brut(n, dec));
export const pct = (p, dec = 1) => isole(brut(p * 100, dec) + "%");
export const signe = (n, dec = 1, suffixe = "") => isole((n > 0 ? "+" : "") + brut(n, dec) + suffixe);

// ---------- Accord du nom avec le nombre (3 كتب, 11 كتابا, 100 كتاب)
const regles = new Intl.PluralRules("ar");
const MOTS = {
  livre: ["كتاب واحد", "كتابان", "كتب", "كتابا", "كتاب"], exemplaire: ["نسخة واحدة", "نسختان", "نسخ", "نسخة", "نسخة"],
  titre: ["عنوان واحد", "عنوانان", "عناوين", "عنوانا", "عنوان"], pret: ["إعارة واحدة", "إعارتان", "إعارات", "إعارة", "إعارة"],
  categorie: ["قسم واحد", "قسمان", "أقسام", "قسما", "قسم"], fiche: ["بطاقة واحدة", "بطاقتان", "بطاقات", "بطاقة", "بطاقة"],
  serie: ["سلسلة واحدة", "سلسلتان", "سلاسل", "سلسلة", "سلسلة"], jour: ["يوم واحد", "يومان", "أيام", "يوما", "يوم"],
  resultat: ["نتيجة واحدة", "نتيجتان", "نتائج", "نتيجة", "نتيجة"], volume: ["جزء واحد", "جزءان", "أجزاء", "جزءا", "جزء"],
  mois: ["شهر واحد", "شهران", "أشهر", "شهرا", "شهر"], auteur: ["مؤلف واحد", "مؤلفان", "مؤلفين", "مؤلفا", "مؤلف"],
};
export function nb(n, mot) {
  const [un, deux, peu, beaucoup, autre] = MOTS[mot];
  if (n === 1) return un;
  if (n === 2) return deux;
  const r = n === 0 ? "other" : regles.select(n);
  return nombre(n) + " " + (r === "few" ? peu : r === "many" ? beaucoup : autre);
}
// « ربع », « نصف »… quand la part en est proche, sinon le pourcentage
const FRACTIONS = [[1 / 2, "نصف"], [1 / 3, "ثلث"], [1 / 4, "ربع"], [1 / 5, "خمس"]];
export function part(p, de) {
  const f = FRACTIONS.find(([v]) => Math.abs(p - v) <= 0.012);
  return f ? f[1] + " " + de : pct(p) + " من " + de;
}

// « 810.775-b » distingue deux fiches de même cote ; on affiche la cote réelle
export const coteReelle = s => s.replace(/-b$/, "");

// ---------- Dates
export const MOIS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const moisAn = s => MOIS[+s.slice(5, 7) - 1] + " " + s.slice(0, 4);
export const jourMoisAn = s => +s.slice(8, 10) + " " + moisAn(s);

// ---------- Recherche tolérante : même règle que normaliser() dans prep.py
export function normaliser(texte) {
  return String(texte ?? "").normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}_\s]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
// Chiffres ٠-٩ et ۰-۹ tapés sur un clavier arabe
export const chiffresLatins = s => s.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0).replace(/(\d)[٫,](?=\d)/g, "$1.");

// Distance d'édition, arrêtée dès qu'elle dépasse max
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let avant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (ligne[j] < min) min = ligne[j];
    }
    if (min > max) return max + 1;
    avant = ligne;
  }
  return avant[b.length];
}

// Largeur d'un texte, pour placer les étiquettes
const pinceau = document.createElement("canvas").getContext("2d");
export function largeurTexte(t, taille = 14, graisse = 400) {
  pinceau.font = `${graisse} ${taille}px "IBM Plex Sans Arabic", Arial, sans-serif`;
  return pinceau.measureText(String(t).replace(/[\u2066\u2069]/g, "")).width;
}
export function tronquer(t, max, taille = 14) {
  if (largeurTexte(t, taille) <= max) return t;
  let s = t;
  while (s.length > 1 && largeurTexte(s + "…", taille) > max) s = s.slice(0, -1);
  return s.trim() + "…";
}
