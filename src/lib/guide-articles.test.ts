import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ARTICLES } from './guide-articles';
import {
  GUIDE,
  GUIDE_TOUS,
  autresPages,
  guidesDeLaNotion,
  notionsDuGuide,
  notionsCitees,
  pageGuide,
  pagesPubliees,
} from './guide';
import {
  motsDeLArticle,
  problemesCollection,
  problemesCorps,
  problemesMeta,
  type ArticleGuide,
} from './guide-controles';
import { NOTIONS } from './notions';
import { dateDuBuild } from './guide-publication';

const DOSSIER = new URL('../articles-guide/', import.meta.url);
const sourceExiste = (ref: string, fichier?: string) =>
  existsSync(new URL(fichier ? `../../data/sources/${ref}/${fichier}.md` : `../../data/sources/${ref}`, import.meta.url));

function article(surcharge: Partial<ArticleGuide> = {}): ArticleGuide {
  return {
    slug: 'exemple',
    publieLe: '2027-01-04',
    verifieLe: '2026-12-22',
    titre: 'Un titre court',
    court: 'Titre court',
    question: 'Une question ?',
    reponse: 'Une réponse en une phrase.',
    sources: [{ texte: 'Décret n° 2007-1167, article 2', ref: 'decret-2007-1167', fichier: 'article-2' }],
    notions: ['titre-options'],
    questions: [1, 2, 3, 4].map((n) => ({ question: `Question ${n} ?`, reponse: `Réponse ${n}.` })),
    ...surcharge,
  };
}

describe('contrôle d’une fiche d’article', () => {
  it('ne trouve rien à dire d’un article en règle', () => {
    expect(problemesMeta(article(), sourceExiste)).toEqual([]);
  });

  it('refuse une date de publication absente ou impossible', () => {
    expect(problemesMeta(article({ publieLe: '' }), sourceExiste).join()).toMatch(/publieLe/);
    expect(problemesMeta(article({ publieLe: '2027-02-30' }), sourceExiste).join()).toMatch(/publieLe/);
  });

  it('refuse une source introuvable dans data/sources/', () => {
    const fichier = article({ sources: [{ texte: 'x', ref: 'decret-2007-1167', fichier: 'article-999' }] });
    expect(problemesMeta(fichier, sourceExiste).join()).toMatch(/article-999/);
    const dossier = article({ sources: [{ texte: 'x', ref: 'inconnue' }] });
    expect(problemesMeta(dossier, sourceExiste).join()).toMatch(/inconnue/);
  });

  it('refuse une source sans fichier ni adresse officielle', () => {
    const ecole = article({
      sources: [{ texte: 'x', ref: 'mer-gouv', url: 'https://ecole-de-voile.example/permis' }],
    });
    expect(problemesMeta(ecole, sourceExiste).join()).toMatch(/officielle/);
  });

  it('veut quatre à six questions de FAQ', () => {
    expect(problemesMeta(article({ questions: [] }), sourceExiste).join()).toMatch(/FAQ/);
    const sept = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ question: `Q${n} ?`, reponse: `R${n}.` }));
    expect(problemesMeta(article({ questions: sept }), sourceExiste).join()).toMatch(/FAQ/);
  });

  it('refuse un titre qui déborde de ce que Google affiche', () => {
    const long = article({ titre: 'Un titre beaucoup trop long pour tenir dans la largeur que Google affiche' });
    expect(problemesMeta(long, sourceExiste).join()).toMatch(/titre/);
  });
});

describe('contrôle de l’ensemble', () => {
  it('refuse deux articles de même slug, ou de même date', () => {
    const a = article({ slug: 'a' });
    const b = article({ slug: 'a', publieLe: '2027-01-11' });
    expect(problemesCollection([a, b], []).join()).toMatch(/slug.*a/);
    const c = article({ slug: 'c' });
    expect(problemesCollection([a, c], []).join()).toMatch(/date 2027-01-04/);
  });

  it('refuse un slug déjà pris par une page du guide qui n’est pas un article', () => {
    expect(problemesCollection([article({ slug: 'cotier-ou-fluvial' })], ['cotier-ou-fluvial']).join()).toMatch(
      /cotier-ou-fluvial/,
    );
  });
});

describe('contrôle du corps', () => {
  const mots = (n: number) => Array.from({ length: n }, () => 'mot').join(' ');
  const h2 = (n: number) => Array.from({ length: n }, () => '<h2>Titre</h2>').join('\n');
  const corps = (texte: string, titres = 4) => `---\n---\n${h2(titres)}\n<p>${texte}</p>`;
  const publieLe = (slug: string) => ({ 'limites-du-permis-cotier': '2026-10-09', 'futur': '2027-03-01' })[slug];

  it('compte les mots du texte, balises et en-tête exclus, FAQ comprise', () => {
    const fiche = article({ questions: [{ question: 'Une question ?', reponse: 'deux mots' }] });
    expect(motsDeLArticle(corps('un deux trois'), fiche)).toBe(4 + 3 + 2 + 2);
  });

  it('veut entre 700 et 1 200 mots', () => {
    expect(problemesCorps(corps(mots(100)), article({ questions: [] }), publieLe).join()).toMatch(/mots/);
    expect(problemesCorps(corps(mots(900)), article({ questions: [] }), publieLe)).toEqual([]);
    expect(problemesCorps(corps(mots(1500)), article({ questions: [] }), publieLe).join()).toMatch(/mots/);
  });

  it('veut de quatre à six intertitres H2', () => {
    const fiche = article({ questions: [] });
    expect(problemesCorps(corps(mots(900), 3), fiche, publieLe).join()).toMatch(/H2/);
    expect(problemesCorps(corps(mots(900), 7), fiche, publieLe).join()).toMatch(/H2/);
    expect(problemesCorps(corps(mots(900), 6), fiche, publieLe)).toEqual([]);
  });

  it('refuse un lien vers un guide qui n’existe pas, ou pas encore à la date de l’article', () => {
    const base = `${mots(900)} <a href="/guide/`;
    expect(problemesCorps(corps(`${base}limites-du-permis-cotier">ok</a>`), article({ questions: [] }), publieLe)).toEqual([]);
    expect(problemesCorps(corps(`${base}inconnu">x</a>`), article({ questions: [] }), publieLe).join()).toMatch(/inconnu/);
    expect(problemesCorps(corps(`${base}futur">x</a>`), article({ questions: [] }), publieLe).join()).toMatch(/futur/);
  });
});

describe('les articles du dépôt', () => {
  it('chaque article a son corps, dans un fichier du même nom', () => {
    for (const a of ARTICLES) {
      expect(existsSync(new URL(`${a.slug}.astro`, DOSSIER)), `${a.slug}.astro`).toBe(true);
      expect(existsSync(new URL(`${a.slug}.ts`, DOSSIER)), `${a.slug}.ts`).toBe(true);
    }
  });

  it('ne laisse aucun fichier orphelin dans src/articles-guide/', () => {
    const fichiers = readdirSync(DOSSIER).filter((f) => /\.(ts|astro)$/.test(f));
    const attendus = ARTICLES.flatMap((a) => [`${a.slug}.ts`, `${a.slug}.astro`]).sort();
    expect(fichiers.sort()).toEqual(attendus);
  });

  it('tient les contrôles de fiche', () => {
    for (const a of ARTICLES) expect(problemesMeta(a, sourceExiste), a.slug).toEqual([]);
  });

  it('tient les contrôles d’ensemble', () => {
    const autres = GUIDE_TOUS.filter((p) => !ARTICLES.some((a) => a.slug === p.slug)).map((p) => p.slug);
    expect(problemesCollection(ARTICLES, autres)).toEqual([]);
  });

  it('tient les contrôles de corps', () => {
    const date = (slug: string) => GUIDE_TOUS.find((p) => p.slug === slug)?.publieLe;
    for (const a of ARTICLES) {
      const corps = readFileSync(new URL(`${a.slug}.astro`, DOSSIER), 'utf-8');
      expect(problemesCorps(corps, a, date), a.slug).toEqual([]);
    }
  });

  it('ne cite que des notions du programme qui existent', () => {
    const connues = new Set(NOTIONS.map((n) => n.code));
    for (const code of notionsCitees()) expect(connues.has(code), code).toBe(true);
  });

  it('livre le premier article à son lundi : le 4 janvier 2027', () => {
    expect(ARTICLES.find((a) => a.slug === 'permis-hauturier')?.publieLe).toBe('2027-01-04');
  });
});

describe('ce qui existe selon la date', () => {
  const futur = { ...GUIDE_TOUS[0]!, slug: 'futur', publieLe: '2027-03-01' };
  const present = { ...GUIDE_TOUS[0]!, slug: 'present', publieLe: '2027-01-04' };

  it('ne montre pas un article futur : ni page, ni maillage, ni notion', () => {
    const veille = pagesPubliees('2027-01-03');
    expect(veille.map((p) => p.slug)).not.toContain('permis-hauturier');
    const aVenir = ARTICLES.filter((a) => a.publieLe > '2027-01-03');
    expect(veille).toHaveLength(GUIDE_TOUS.length - aVenir.length);
    expect(autresPages('x', [present]).map((p) => p.slug)).toEqual(['present']);
  });

  it('le montre le lundi', () => {
    expect(pagesPubliees('2027-01-04').map((p) => p.slug)).toContain('permis-hauturier');
  });

  it('ne cherche les guides d’une notion que parmi les pages qui existent', () => {
    const code = notionsDuGuide('permis-hauturier')[0];
    expect(code).toBeDefined();
    expect(guidesDeLaNotion(code!, pagesPubliees('2027-01-03')).map((p) => p.slug)).not.toContain('permis-hauturier');
    expect(guidesDeLaNotion(code!, pagesPubliees('2027-01-04')).map((p) => p.slug)).toContain('permis-hauturier');
    expect(futur.publieLe > present.publieLe).toBe(true);
  });

  it('GUIDE, la liste du build, ne contient rien de postérieur à la date du build', () => {
    const date = dateDuBuild();
    for (const p of GUIDE) expect(p.publieLe <= date, p.slug).toBe(true);
    expect(pageGuide('permis-hauturier') !== undefined).toBe('2027-01-04' <= date);
  });
});
