import { describe, it, expect } from 'vitest';
import {
  CLE_RAPPEL_REVISION,
  SEUIL_RAPPEL,
  ID_RAPPEL_REVISION,
  prochainRappel,
  rappelActif,
  reglerRappel,
  textesDuRappel,
} from './rappel-revision';
import type { Progression } from './quiz';

const q = (revoirLe?: string) => ({
  vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-12-01', succes: 1, ...(revoirLe ? { revoirLe } : {}),
});

/** `n` questions dues le même jour. */
function dues(jour: string, n: number, depart = 0): Progression {
  return Object.fromEntries(Array.from({ length: n }, (_, i) => [`q${depart + i}`, q(jour)]));
}

const MIDI = new Date(2026, 11, 22, 12, 0);
const SOIR = new Date(2026, 11, 22, 19, 30);

describe('le rappel des questions à revoir', () => {
  it('a un identifiant hors de la plage des rappels d’examen (1700 à 1707)', () => {
    expect(ID_RAPPEL_REVISION < 1700 || ID_RAPPEL_REVISION > 1707).toBe(true);
  });

  it('attend cinq questions dues', () => {
    expect(SEUIL_RAPPEL).toBe(5);
  });

  it('ne programme rien sous le seuil', () => {
    expect(prochainRappel(dues('2026-12-22', 4), MIDI, '2026-12-22')).toBeNull();
  });

  it('ne programme rien sans question vue, ni question sans échéance', () => {
    expect(prochainRappel({}, MIDI, '2026-12-22')).toBeNull();
    expect(prochainRappel({ a: q(), b: q(), c: q(), d: q(), e: q() }, MIDI, '2026-12-22')).toBeNull();
  });

  it('pose 18 h le jour même quand c’est dû et qu’il est midi', () => {
    const r = prochainRappel(dues('2026-12-22', 7), MIDI, '2026-12-22')!;
    expect(r.quand).toEqual(new Date(2026, 11, 22, 18, 0));
    expect(r.nombre).toBe(7);
  });

  it('compte une échéance en retard comme due maintenant', () => {
    const r = prochainRappel(dues('2026-12-10', 5), MIDI, '2026-12-22')!;
    expect(r.quand).toEqual(new Date(2026, 11, 22, 18, 0));
  });

  it('passe au lendemain 18 h quand 18 h est passée', () => {
    const r = prochainRappel(dues('2026-12-22', 6), SOIR, '2026-12-22')!;
    expect(r.quand).toEqual(new Date(2026, 11, 23, 18, 0));
  });

  it('attend le jour où le cinquième cumulé devient dû', () => {
    const progression = { ...dues('2026-12-24', 2), ...dues('2026-12-26', 2, 10), ...dues('2026-12-28', 3, 20) };
    const r = prochainRappel(progression, MIDI, '2026-12-22')!;
    // 2 + 2 = 4 le 26, 7 le 28 : c’est le 28.
    expect(r.quand).toEqual(new Date(2026, 11, 28, 18, 0));
    expect(r.nombre).toBe(7);
  });

  it('additionne le retard et l’échéance à venir', () => {
    const progression = { ...dues('2026-12-20', 3), ...dues('2026-12-24', 3, 10) };
    const r = prochainRappel(progression, MIDI, '2026-12-22')!;
    expect(r.quand).toEqual(new Date(2026, 11, 24, 18, 0));
    expect(r.nombre).toBe(6);
  });

  it('pose 18 h locale le jour du changement d’heure', () => {
    const r = prochainRappel(dues('2027-03-28', 5), MIDI, '2026-12-22')!;
    expect(r.quand).toEqual(new Date(2027, 2, 28, 18, 0));
  });

  it('borne le nombre annoncé au rythme choisi', () => {
    expect(prochainRappel(dues('2026-12-22', 30), MIDI, '2026-12-22', 10)!.nombre).toBe(10);
    expect(prochainRappel(dues('2026-12-22', 30), MIDI, '2026-12-22')!.nombre).toBe(20);
  });

  it('écrit un titre qui dit les questions, et rien sur la régularité', () => {
    expect(textesDuRappel(12).title).toBe('12 questions à revoir');
    const { title, body } = textesDuRappel(12);
    expect(body).toBe('Cinq minutes suffisent pour les repasser.');
    expect(`${title} ${body}`).not.toMatch(/jour|série|manqu|oubli|d’affilée/i);
  });
});

describe('le réglage', () => {
  function stockage() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  }

  it('est coupé par défaut', () => {
    expect(rappelActif(stockage())).toBe(false);
  });

  it('s’active et se coupe', () => {
    const s = stockage();
    reglerRappel(true, s);
    expect(rappelActif(s)).toBe(true);
    expect(s.getItem(CLE_RAPPEL_REVISION)).not.toBeNull();
    reglerRappel(false, s);
    expect(rappelActif(s)).toBe(false);
  });
});
