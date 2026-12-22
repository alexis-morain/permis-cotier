import type { ArticleGuide } from './guide-types';

/**
 * Les articles du guide, tous, publiés ou non.
 *
 * Chaque article est un fichier `src/articles-guide/<slug>.ts` qui exporte
 * `article`. Rien n'est listé ici : ajouter un article, c'est ajouter ses
 * fichiers. `guide.ts` en tire ce qui existe à la date du build.
 */
const FICHES = import.meta.glob<{ article: ArticleGuide }>('../articles-guide/*.ts', { eager: true });

export const ARTICLES: readonly ArticleGuide[] = Object.values(FICHES)
  .map((m) => m.article)
  .sort((a, b) => (a.publieLe < b.publieLe ? -1 : a.publieLe > b.publieLe ? 1 : a.slug.localeCompare(b.slug)));
