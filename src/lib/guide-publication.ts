/**
 * Quand une page du guide existe.
 *
 * Chaque page porte un `publieLe`. Une page datée d'après le jour du build
 * n'est pas construite : elle n'a ni adresse, ni ligne au hub, ni place au
 * sitemap, à `llms.txt` ou dans le maillage. Un build du lundi matin la fait
 * naître.
 *
 * Ce module ne dépend de rien d'autre que de `jour.ts`, et ses imports portent
 * leur extension : `scripts/verifier-indexation.mjs` le lit sous Node, sans
 * Vite.
 */
import { aujourdhui } from './jour.ts';

/** `AAAA-MM-JJ`, une vraie date du calendrier. */
export function dateValide(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/** Une page datée de ce jour ou d'avant existe ; une page datée d'après, non. */
export function estPublie(publieLe: string, dateBuild: string): boolean {
  return publieLe <= dateBuild;
}

/**
 * La date que le build prend pour « aujourd'hui », `AAAA-MM-JJ`.
 *
 * `DATE_PUBLICATION` la remplace : pour prévisualiser un article futur, pour
 * les tests. Sans elle, le jour courant à Paris. Une valeur illisible fait
 * échouer le build : mieux vaut un build rouge qu'un guide publié en entier ou
 * pas du tout, sans que personne l'ait voulu.
 */
export function dateDuBuild(
  env: Readonly<Record<string, string | undefined>> = process.env,
  maintenant: Date = new Date(),
): string {
  const voulue = env.DATE_PUBLICATION;
  if (voulue) {
    if (!dateValide(voulue)) throw new Error(`DATE_PUBLICATION illisible : « ${voulue} » (attendu AAAA-MM-JJ)`);
    return voulue;
  }
  return aujourdhui(maintenant);
}

/** Ce qui existe à cette date, trié par date de publication (stable). */
export function publies<T extends { readonly publieLe: string }>(
  pages: readonly T[],
  dateBuild: string,
): readonly T[] {
  return pages
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => estPublie(p.publieLe, dateBuild))
    .sort((a, b) => (a.p.publieLe < b.p.publieLe ? -1 : a.p.publieLe > b.p.publieLe ? 1 : a.i - b.i))
    .map(({ p }) => p);
}

/** Ce qui sort exactement ce jour-là : les adresses à vérifier et à signaler après le build du lundi. */
export function publiesLe<T extends { readonly publieLe: string }>(pages: readonly T[], date: string): readonly T[] {
  return pages.filter((p) => p.publieLe === date);
}
