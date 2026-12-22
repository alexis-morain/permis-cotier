/**
 * Les règles d'un article du guide, écrites comme des fonctions qui rendent la
 * liste de ce qui ne va pas. `guide-articles.test.ts` les applique à tous les
 * articles du dépôt, et les éprouve sur des articles fautifs.
 */
import { dateValide } from './guide-publication';
import { TITRE_MAX, titrePage } from './seo';
import type { ArticleGuide } from './guide-types';

export type { ArticleGuide } from './guide-types';

/** Une publication de l'administration ou du Parlement, jamais une école. */
const OFFICIEL = /^https:\/\/(?:[a-z-]+\.)*(?:gouv\.fr|senat\.fr|assemblee-nationale\.fr|meteofrance\.fr|shom\.fr|anfr\.fr)\//;

export const MOTS_MIN = 700;
export const MOTS_MAX = 1200;
export const H2_MIN = 4;
export const H2_MAX = 6;
export const FAQ_MIN = 4;
export const FAQ_MAX = 6;

/**
 * Ce qui ne va pas dans la fiche d'un article. `sourceExiste(ref, fichier)`
 * dit si `data/sources/<ref>/<fichier>.md` existe, ou le dossier `<ref>` quand
 * `fichier` manque.
 */
export function problemesMeta(
  a: ArticleGuide,
  sourceExiste: (ref: string, fichier?: string) => boolean,
): string[] {
  const p: string[] = [];
  const nom = a.slug || '(sans slug)';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug)) p.push(`${nom} : slug illisible`);
  if (!dateValide(a.publieLe)) p.push(`${nom} : publieLe « ${a.publieLe} » n’est pas une date AAAA-MM-JJ`);
  if (!dateValide(a.verifieLe)) p.push(`${nom} : verifieLe « ${a.verifieLe} » n’est pas une date AAAA-MM-JJ`);
  for (const champ of ['titre', 'court', 'question', 'reponse'] as const) {
    if (!a[champ]?.trim()) p.push(`${nom} : ${champ} vide`);
  }
  if (a.titre && titrePage(a.titre).length > TITRE_MAX) {
    p.push(`${nom} : titre trop long (${titrePage(a.titre).length} > ${TITRE_MAX}, marque comprise)`);
  }
  if (a.sources.length === 0) p.push(`${nom} : aucune source`);
  for (const s of a.sources) {
    if (s.fichier) {
      if (!sourceExiste(s.ref, s.fichier)) p.push(`${nom} : source introuvable, data/sources/${s.ref}/${s.fichier}.md`);
    } else if (s.url) {
      if (!OFFICIEL.test(s.url)) p.push(`${nom} : « ${s.texte} » n’a pas d’adresse officielle (${s.url})`);
    } else if (!sourceExiste(s.ref)) {
      p.push(`${nom} : source introuvable, data/sources/${s.ref}`);
    }
  }
  if (a.questions.length < FAQ_MIN || a.questions.length > FAQ_MAX) {
    p.push(`${nom} : FAQ de ${a.questions.length} questions, ${FAQ_MIN} à ${FAQ_MAX} attendues`);
  }
  for (const q of a.questions) {
    if (!q.question.trim() || !q.reponse.trim()) p.push(`${nom} : FAQ avec une question ou une réponse vide`);
  }
  return p;
}

/** Slugs et dates uniques, et aucun slug déjà pris par une page du guide qui n'est pas un article. */
export function problemesCollection(
  articles: readonly ArticleGuide[],
  autresSlugs: readonly string[],
): string[] {
  const p: string[] = [];
  const slugs = new Map<string, number>();
  const dates = new Map<string, string[]>();
  for (const a of articles) {
    slugs.set(a.slug, (slugs.get(a.slug) ?? 0) + 1);
    dates.set(a.publieLe, [...(dates.get(a.publieLe) ?? []), a.slug]);
    if (autresSlugs.includes(a.slug)) p.push(`slug ${a.slug} : déjà pris par une page du guide`);
  }
  for (const [slug, n] of slugs) if (n > 1) p.push(`slug ${slug} : porté par ${n} articles`);
  for (const [date, qui] of dates) {
    if (qui.length > 1) p.push(`date ${date} : partagée par ${qui.join(', ')}`);
  }
  return p;
}

/** Les mots lus par le visiteur : le corps sans en-tête ni balises, et la FAQ. */
export function motsDeLArticle(corps: string, a: Pick<ArticleGuide, 'questions'>): number {
  const texte = corps
    .replace(/^---[\s\S]*?---/, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]*>/g, ' ');
  const faq = a.questions.map((q) => `${q.question} ${q.reponse}`).join(' ');
  return `${texte} ${faq}`.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
}

/**
 * Ce qui ne va pas dans le corps. `publieLe(slug)` donne la date de
 * publication d'une page du guide, ou `undefined` si elle n'existe pas : un
 * article ne lie que vers ce qui est déjà en ligne le jour où il sort.
 */
export function problemesCorps(
  corps: string,
  a: ArticleGuide,
  publieLe: (slug: string) => string | undefined,
): string[] {
  const p: string[] = [];
  const mots = motsDeLArticle(corps, a);
  if (mots < MOTS_MIN || mots > MOTS_MAX) {
    p.push(`${a.slug} : ${mots} mots, ${MOTS_MIN} à ${MOTS_MAX} attendus (FAQ comprise)`);
  }
  const titres = (corps.match(/<h2[\s>]/g) ?? []).length;
  if (titres < H2_MIN || titres > H2_MAX) {
    p.push(`${a.slug} : ${titres} intertitres H2, ${H2_MIN} à ${H2_MAX} attendus (la FAQ a le sien, ajouté à part)`);
  }
  for (const m of corps.matchAll(/href=["']\/guide\/([a-z0-9-]+)["']/g)) {
    const cible = m[1]!;
    const date = publieLe(cible);
    if (!date) p.push(`${a.slug} : lien vers /guide/${cible}, qui n’existe pas`);
    else if (date > a.publieLe) p.push(`${a.slug} : lien vers /guide/${cible}, publié le ${date}, après l’article`);
  }
  return p;
}
