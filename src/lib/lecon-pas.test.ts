/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('./cible', () => ({ POUR_APP: true }));

import { finNotee, noterLaFin, noterLePas, oublierLaFin, pasEnregistre } from './lecon-pas';

beforeEach(() => localStorage.clear());

describe('le pas d’une leçon', () => {
  it('rouvre au pas gardé', () => {
    noterLePas('balisage-lateral', 3, 8);
    expect(pasEnregistre('balisage-lateral', 8)).toBe(3);
    expect(pasEnregistre('autre', 8)).toBe(0);
  });

  it('n’en garde rien au début ni à la fin', () => {
    noterLePas('a', 3, 8);
    noterLePas('a', 0, 8);
    expect(pasEnregistre('a', 8)).toBe(0);
    noterLePas('a', 4, 8);
    noterLePas('a', 8, 8);
    expect(pasEnregistre('a', 8)).toBe(0);
  });

  it('refuse un pas qui ne tient plus dans la leçon', () => {
    noterLePas('a', 7, 8);
    expect(pasEnregistre('a', 5)).toBe(0);
  });

  it('supporte un stockage illisible', () => {
    localStorage.setItem('permis-cotier:lecon-pas', '{pas du json');
    expect(pasEnregistre('a', 8)).toBe(0);
    noterLePas('a', 2, 8);
    expect(pasEnregistre('a', 8)).toBe(2);
  });
});

describe('la fin vue, par entrée d’historique', () => {
  beforeEach(() => window.history.replaceState({ index: 2, scrollX: 0, scrollY: 0 }, ''));

  it('garde le score sur l’entrée, à côté des clés d’Astro', () => {
    noterLaFin('a', { bonnes: 2, total: 3 });
    expect(finNotee('a')).toEqual({ bonnes: 2, total: 3 });
    expect(window.history.state).toMatchObject({ index: 2, scrollX: 0 });
    // Astro réécrit les positions en étalant l'état : la trace reste.
    window.history.replaceState({ ...window.history.state, scrollY: 80 }, '');
    expect(finNotee('a')).toEqual({ bonnes: 2, total: 3 });
  });

  it('ne vaut que pour la leçon notée', () => {
    noterLaFin('a', { bonnes: 1, total: 1 });
    expect(finNotee('autre')).toBeNull();
  });

  it('n’existe pas sur une entrée neuve', () => {
    noterLaFin('a', { bonnes: 1, total: 1 });
    window.history.replaceState({ index: 3, scrollX: 0, scrollY: 0 }, '');
    expect(finNotee('a')).toBeNull();
  });

  it('s’efface, sans toucher aux clés d’Astro', () => {
    noterLaFin('a', { bonnes: 1, total: 1 });
    oublierLaFin();
    expect(finNotee('a')).toBeNull();
    expect(window.history.state).toEqual({ index: 2, scrollX: 0, scrollY: 0 });
  });

  it('ne touche à rien sans état posé par le routeur', () => {
    window.history.replaceState(null, '');
    noterLaFin('a', { bonnes: 1, total: 1 });
    expect(window.history.state).toBeNull();
    expect(finNotee('a')).toBeNull();
  });

  it('refuse une trace abîmée', () => {
    window.history.replaceState({ index: 2, leconFin: { code: 'a', bonnes: 'x', total: 3 } }, '');
    expect(finNotee('a')).toBeNull();
  });
});
