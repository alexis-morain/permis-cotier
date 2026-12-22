import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { indexables, PAS_ENCORE, cheminIndexable } from './indexation';
import { GUIDE, GUIDE_TOUS, pagesPubliees } from './guide';

const INDEXABLES = indexables(GUIDE.map((p) => p.slug));

describe('liste des pages indexables', () => {
  it('tient les pages fixes et les guides publiés, sans doublon', () => {
    expect(new Set(INDEXABLES).size).toBe(INDEXABLES.length);
    expect(indexables([])).toHaveLength(7);
    expect(INDEXABLES).toHaveLength(7 + GUIDE.length);
  });

  it('commence chaque chemin par une barre, sans barre finale ni extension', () => {
    for (const c of INDEXABLES) {
      expect(c.startsWith('/')).toBe(true);
      expect(c === '/' || !c.endsWith('/')).toBe(true);
      expect(c.endsWith('.html')).toBe(false);
    }
  });

  it('recouvre les pages de guide du dépôt : les sept fichiers d’origine existent tous, les articles sont datés', () => {
    const fichiers = readdirSync(new URL('../pages/guide/', import.meta.url))
      .filter((f) => f.endsWith('.astro') && f !== 'index.astro' && !f.startsWith('['))
      .map((f) => f.replace(/\.astro$/, ''))
      .sort();
    const origine = GUIDE_TOUS.filter((p) => p.publieLe < '2026-12-01').map((p) => p.slug).sort();
    expect(origine).toEqual(fichiers);
  });

  it('n’indexe pas un guide qui n’est pas encore publié', () => {
    const veille = indexables(pagesPubliees('2027-01-03').map((p) => p.slug));
    expect(veille).not.toContain('/guide/permis-hauturier');
    const lundi = indexables(pagesPubliees('2027-01-04').map((p) => p.slug));
    expect(lundi).toContain('/guide/permis-hauturier');
  });

  it('accepte la liste blanche et refuse le reste', () => {
    for (const c of INDEXABLES) expect(cheminIndexable(c, GUIDE.map((p) => p.slug))).toBe(true);
    for (const c of [
      '/question/balisage-0001',
      '/notion/balisage-cardinal',
      '/theme/balisage',
      '/source/decret-2007-1167',
      '/cours/balisage',
      '/cours/balisage/balisage-cardinal',
      '/fiches-revision/balisage',
      '/themes',
      '/examen',
      '/guide/inconnu',
      '/404',
    ]) {
      expect(cheminIndexable(c, GUIDE.map((p) => p.slug))).toBe(false);
    }
  });

  it('ne tolère absentes que des pages de la liste', () => {
    for (const c of PAS_ENCORE) expect(INDEXABLES).toContain(c);
  });
});
