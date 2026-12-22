import { describe, it, expect } from 'vitest';
import { dateDuBuild, dateValide, estPublie, publies, publiesLe } from './guide-publication';

describe('dateValide', () => {
  it('accepte une vraie date AAAA-MM-JJ', () => {
    expect(dateValide('2027-01-04')).toBe(true);
    expect(dateValide('2028-02-29')).toBe(true);
  });

  it('refuse le reste : jour inexistant, autre format, vide', () => {
    for (const d of ['2027-02-30', '2027-13-01', '04/01/2027', '2027-1-4', '', '2027-01-04T00:00']) {
      expect(dateValide(d), d).toBe(false);
    }
  });
});

describe('estPublie', () => {
  it('publie le jour dit et après, jamais avant', () => {
    expect(estPublie('2027-01-04', '2027-01-03')).toBe(false);
    expect(estPublie('2027-01-04', '2027-01-04')).toBe(true);
    expect(estPublie('2027-01-04', '2027-06-01')).toBe(true);
  });
});

describe('dateDuBuild', () => {
  it('suit DATE_PUBLICATION quand elle est posée', () => {
    expect(dateDuBuild({ DATE_PUBLICATION: '2027-01-04' })).toBe('2027-01-04');
  });

  it('refuse une DATE_PUBLICATION illisible plutôt que de publier tout ou rien', () => {
    expect(() => dateDuBuild({ DATE_PUBLICATION: 'demain' })).toThrow(/DATE_PUBLICATION/);
  });

  it('lit l’horloge à Paris sans variable : minuit passé à Paris, c’est déjà le lendemain', () => {
    // 23 h 30 UTC le 3 janvier 2027 = 00 h 30 le 4 à Paris.
    const instant = new Date('2027-01-03T23:30:00Z');
    expect(dateDuBuild({}, instant)).toBe('2027-01-04');
    expect(dateDuBuild({ DATE_PUBLICATION: '' }, instant)).toBe('2027-01-04');
  });
});

describe('publies', () => {
  const liste = [
    { slug: 'a', publieLe: '2027-01-04' },
    { slug: 'b', publieLe: '2027-01-11' },
    { slug: 'c', publieLe: '2026-10-09' },
  ];

  it('ne garde que ce qui est daté d’avant la date du build, dans l’ordre des dates', () => {
    expect(publies(liste, '2027-01-04').map((p) => p.slug)).toEqual(['c', 'a']);
    expect(publies(liste, '2026-12-22').map((p) => p.slug)).toEqual(['c']);
    expect(publies(liste, '2027-06-28').map((p) => p.slug)).toEqual(['c', 'a', 'b']);
  });

  it('garde l’ordre d’origine à date égale', () => {
    const egales = [
      { slug: 'x', publieLe: '2026-10-09' },
      { slug: 'y', publieLe: '2026-10-09' },
    ];
    expect(publies(egales, '2027-01-01').map((p) => p.slug)).toEqual(['x', 'y']);
  });
});

describe('publiesLe', () => {
  it('rend ce qui sort exactement ce jour-là : l’article du lundi, pas les précédents', () => {
    const liste = [
      { slug: 'a', publieLe: '2027-01-04' },
      { slug: 'b', publieLe: '2027-01-11' },
      { slug: 'c', publieLe: '2026-10-09' },
    ];
    expect(publiesLe(liste, '2027-01-04').map((p) => p.slug)).toEqual(['a']);
    expect(publiesLe(liste, '2027-01-05')).toEqual([]);
  });
});
