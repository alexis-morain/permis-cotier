/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('./cible', () => ({ POUR_APP: true }));

import { noterLePas, pasEnregistre } from './lecon-pas';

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
