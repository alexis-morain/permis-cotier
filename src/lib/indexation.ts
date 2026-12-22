/**
 * Les pages que Google doit garder, et seulement celles-là.
 *
 * Le site compte près de mille pages, dont la plupart se ressemblent
 * (questions, notions, leçons). Google en a exploré presque toutes et n'en a
 * indexé que deux. On concentre donc l'index sur une quinzaine de pages
 * fortes : pour Google, le reste porte `googlebot: noindex, follow`, ce qui
 * laisse les liens vivre, et sort du sitemap. Les autres moteurs gardent les
 * pages de contenu (Bing nourrit ChatGPT, première source du site) ; seules les
 * pages qui refusent l'index elles-mêmes portent `robots: noindex`.
 *
 * Cette liste est la source unique : le layout y lit le `robots`, le sitemap
 * s'y filtre, et `scripts/verifier-indexation.mjs` en contrôle le build.
 * `robots.txt` ne ferme rien de tout ça : Google doit pouvoir lire une page
 * pour y voir le `noindex`.
 */

/**
 * Les pages fixes de la liste. Les pages du guide n'y sont pas écrites : un
 * guide est indexable s'il est publié (`guide.ts`), et sa date de publication
 * le fait exister ou non. Voir `indexables()`.
 *
 * Ce module ne dépend de rien : `scripts/verifier-indexation.mjs` le lit sous
 * Node.
 */
const AVANT_LES_GUIDES: readonly string[] = ['/', '/test-permis-cotier', '/cours', '/guide'];
const APRES_LES_GUIDES: readonly string[] = ['/fiches-revision', '/app', '/a-propos'];

/** Les chemins de la liste blanche, pour ces guides publiés (leurs slugs). */
export function indexables(slugsGuide: readonly string[]): readonly string[] {
  return [...AVANT_LES_GUIDES, ...slugsGuide.map((s) => `/guide/${s}`), ...APRES_LES_GUIDES];
}

/**
 * Les pages de la liste qui ne sont pas encore construites. Le garde-fou de
 * build les tolère absentes et refuse de les voir au sitemap.
 */
export const PAS_ENCORE: readonly string[] = [];

/** Un chemin tel que le sert le site : `cheminServi()` de `seo.ts`. */
export function cheminIndexable(chemin: string, slugsGuide: readonly string[]): boolean {
  return indexables(slugsGuide).includes(chemin);
}
