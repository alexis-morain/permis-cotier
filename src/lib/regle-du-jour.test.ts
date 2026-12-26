/** Le geste d'aujourd'hui hors du plan, et les jours où le plan se tait. */
import { describe, it, expect } from 'vitest';
import { horsPlan, momentDeLEpreuve } from './regle-du-jour';
import { etatInitial, profilVide, terminerLecon } from './progression';

const JOUR = '2026-12-26';
const lecons = ['a', 'b'].map((code) => ({ code, nom: code, chemin: `/cours/balisage/${code}` }));
const faite = (...codes: string[]) =>
  codes.reduce((e, c) => terminerLecon(e, c, { bonnes: 1, total: 1 }, '2026-12-20'), etatInitial());

describe('hors du plan', () => {
  it('ce qui est dû d’abord', () => {
    expect(horsPlan(etatInitial(), lecons, true).href).toBe('/revoir');
  });
  it('le novice commence le cours, qui l’a entamé le continue', () => {
    expect(horsPlan(etatInitial(), lecons, false)).toMatchObject({ href: '/cours/balisage/a', texte: 'Commencer le cours' });
    expect(horsPlan(faite('a'), lecons, false)).toMatchObject({ href: '/cours/balisage/b', texte: 'Continuer le cours' });
  });
  it('cours fini, déjà navigué ou repasse : l’examen blanc', () => {
    expect(horsPlan(faite('a', 'b'), lecons, false).type).toBe('examen');
    for (const depart of ['navigue', 'repasse']) {
      expect(horsPlan({ ...etatInitial(), profil: { ...profilVide(), depart } }, lecons, false).type).toBe('examen');
    }
  });
});

describe('le jour J et après', () => {
  it('le jour même, puis un mois', () => {
    expect(momentDeLEpreuve(JOUR, JOUR)).toBe('jourJ');
    expect(momentDeLEpreuve('2026-12-25', JOUR)).toBe('apres');
    expect(momentDeLEpreuve('2026-11-26', JOUR)).toBe('apres');
  });
  it('rien sans date, avant, ou passé un mois', () => {
    for (const d of [null, 'demain', '2026-12-27', '2026-11-25']) expect(momentDeLEpreuve(d, JOUR)).toBeNull();
  });
});
