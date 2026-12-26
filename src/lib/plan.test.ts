import { describe, it, expect } from 'vitest';
import { planDeRevision, phraseDuJour, type LeconDuPlan } from './plan';
import { leconsDuParcours } from './parcours';
import { jourPlus } from './jour';
import {
  enregistrerExamen,
  enregistrerReponse,
  etatInitial,
  profilVide,
  terminerLecon,
  type Etat,
} from './progression';

const JOUR = '2026-12-25';
// Le vrai parcours : cent cinq leçons, dans l'ordre du cours.
const LECONS: LeconDuPlan[] = leconsDuParcours().map((l) => ({ code: l.notion.code, nom: l.notion.nom, chemin: l.chemin }));
const BANQUE = LECONS.flatMap((l) => {
  const theme = l.chemin.split('/')[2]!;
  return [0, 1].map((i) => ({ id: `${l.code}-${i}`, theme, notion: l.code }));
});

/** Un candidat à `jours` de l'épreuve, avec les `faites` premières leçons finies il y a un moment. */
function candidat(jours: number | null, faites = 0, faiteLe = '2026-12-01'): Etat {
  let e = etatInitial();
  for (const l of LECONS.slice(0, faites)) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, faiteLe);
  return { ...e, dateExamen: jours === null ? null : jourPlus(JOUR, jours) };
}
const examen = (e: Etat, ilYA: number) =>
  enregistrerExamen(e, { date: jourPlus(JOUR, -ilYA), bonnes: 33, total: 40, reussi: false });
const plan = (e: Etat) => planDeRevision(e, BANQUE, LECONS, JOUR);
const types = (e: Etat) => plan(e)!.aujourdhui.map((a) => a.type);
const jourDit = (e: Etat) => phraseDuJour(plan(e)!);

describe('quand il n’y a pas de plan', () => {
  it('pas de date, date illisible, jour J, date passée', () => {
    expect(plan(candidat(null))).toBeNull();
    expect(plan({ ...candidat(null), dateExamen: 'demain' })).toBeNull();
    expect(plan(candidat(0))).toBeNull();
    expect(plan(candidat(-3))).toBeNull();
  });
});

describe('le cours tient avant l’épreuve', () => {
  it('novice à 90 jours : deux leçons par jour, les sept derniers jours aux examens', () => {
    const p = plan(candidat(90))!;
    expect(p).toMatchObject({ jours: 90, leconsRestantes: 105, leconsParJour: 2, joursDExamen: 7, enRetard: false });
    expect(p.phrase).toBe(
      '2 leçons par jour pour finir le cours avant le 18 mars, puis un examen blanc par jour. D’ici là, un par semaine.',
    );
    expect(phraseDuJour(p)).toBe('Aujourd’hui : 2 leçons.');
    expect(p.aujourdhui[0]).toMatchObject({ type: 'cours', href: LECONS[0]!.chemin, texte: 'Commencer le cours' });
  });

  it('novice à 30 jours : cinq par jour, dans l’ordre du cours', () => {
    const p = plan(candidat(30))!;
    expect(p.phrase).toBe(
      '5 leçons par jour pour finir le cours avant le 17 janvier, puis un examen blanc par jour. D’ici là, un par semaine.',
    );
    expect(p.ordre).toEqual(LECONS);
  });

  it('garde la même date de fin d’un jour à l’autre quand on tient le rythme', () => {
    let e = candidat(30);
    let fait = 0;
    for (let j = 0; j < 23; j += 1) {
      const jour = jourPlus(JOUR, j);
      const p = planDeRevision(e, BANQUE, LECONS, jour)!;
      if (p.leconsRestantes === 0) break;
      expect(p.enRetard).toBe(false);
      expect(p.joursDExamen).toBe(7);
      for (const l of LECONS.slice(fait, fait + p.leconsParJour)) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, jour);
      fait += p.leconsParJour;
    }
    expect(fait).toBeGreaterThanOrEqual(105);
  });

  it('parti tard, il prend sur les jours d’examen plutôt que de dépasser dix leçons par jour', () => {
    expect(plan(candidat(14))).toMatchObject({ leconsParJour: 10, joursDExamen: 3, enRetard: false });
    expect(plan(candidat(14))!.phrase).toBe(
      '10 leçons par jour pour finir le cours avant le 5 janvier, puis un examen blanc par jour. D’ici là, un par semaine.',
    );
  });

  it('quelques leçons à sept jours : elles se finissent aujourd’hui', () => {
    expect(plan(candidat(7, 100))!.phrase).toBe('Les 5 dernières leçons aujourd’hui, puis un examen blanc par jour.');
    expect(plan(candidat(7, 104))!.phrase).toBe('La dernière leçon aujourd’hui, puis un examen blanc par jour.');
  });

  it('une leçon par jour s’écrit en toutes lettres', () => {
    expect(plan(candidat(30, 95))!.phrase).toMatch(/^Une leçon par jour pour finir le cours avant/);
  });

  it('compte les leçons déjà faites aujourd’hui', () => {
    let e = candidat(30);
    for (const l of LECONS.slice(0, 3)) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, JOUR);
    expect(jourDit(e)).toBe('Aujourd’hui : encore 2 leçons.');
    for (const l of LECONS.slice(3, 5)) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, JOUR);
    expect(plan(e)!.leconsParJour).toBe(5);
    expect(plan(e)!.aujourdhui).toEqual([]);
    expect(jourDit(e)).toBe('Aujourd’hui : c’est fait. Le reste est en plus.');
  });

  it('les questions dues viennent après les leçons', () => {
    const e = enregistrerReponse(candidat(30, 10), BANQUE[0]!.id, false, '2026-12-20');
    expect(types(e)).toEqual(['cours', 'serie']);
    expect(jourDit(e)).toBe('Aujourd’hui : 5 leçons, puis ta série du jour.');
  });
});

describe('le cours ne tient plus', () => {
  it('à moitié à sept jours : le dit, sans chiffre par jour, et met devant ce qui pèse', () => {
    const p = plan(candidat(7, 52))!;
    expect(p.enRetard).toBe(true);
    expect(p.phrase).toMatch(/^Le cours entier ne tient pas d’ici là\. L’essentiel d’abord : /);
    expect(p.phrase).not.toMatch(/\d/);
    // La VHF pèse plus que tout ce qui reste.
    expect(p.themes[0]).toBe('vhf');
    expect(p.ordre.find((l) => !candidat(7, 52).lecons[l.code])!.chemin).toContain('/vhf/');
    // Jamais d'examen blanc à une semaine de l'épreuve : il passe devant, une fois.
    expect(p.aujourdhui.map((a) => a.type)).toEqual(['examen', 'cours']);
    expect(p.aujourdhui[1]!.href).toContain('/cours/vhf/');
  });

  it('novice à sept jours : les trois thèmes les plus lourds, dix leçons au plus', () => {
    const p = plan(candidat(7))!;
    expect(p.themes).toEqual(['feux-marques', 'barre-route', 'balisage']);
    expect(p.phrase).toBe(
      'Le cours entier ne tient pas d’ici là. L’essentiel d’abord : feux et marques, règles de barre et de route, balisage.',
    );
    expect(phraseDuJour(p)).toBe('Aujourd’hui : 10 leçons.');
    // Ordre du cours gardé à l'intérieur d'un thème.
    expect(p.ordre.slice(0, 2).map((l) => l.code)).toEqual(
      LECONS.filter((l) => l.chemin.includes('/feux-marques/')).slice(0, 2).map((l) => l.code),
    );
  });
});

describe('les derniers jours', () => {
  it('cours fini à trois jours : un examen par jour, puis les erreurs', () => {
    const e = enregistrerReponse(candidat(3, 105), BANQUE[0]!.id, false, '2026-12-20');
    expect(plan(e)!.phrase).toBe('Un examen blanc par jour d’ici là, et tes erreurs entre deux.');
    expect(types(e)).toEqual(['examen', 'serie']);
    expect(types(examen(e, 0))).toEqual(['serie']);
  });

  it('à trois jours avec des leçons en plan : l’examen d’abord, l’essentiel entre deux', () => {
    expect(plan(candidat(3))!.phrase).toBe(
      'Un examen blanc par jour d’ici là. Entre deux, l’essentiel du cours : feux et marques, règles de barre et de route, balisage.',
    );
    expect(types(candidat(3))).toEqual(['examen', 'cours']);
    expect(plan(candidat(3, 101))!.phrase).toBe('Un examen blanc par jour d’ici là. Entre deux, les 4 leçons qui restent.');
    expect(plan(candidat(3, 104))!.phrase).toBe('Un examen blanc par jour d’ici là. Entre deux, la leçon qui reste.');
  });

  it('la veille : l’examen blanc, et aucune phrase, le conseil de la veille existe déjà', () => {
    const p = plan(candidat(1, 40))!;
    expect(p.phrase).toBeNull();
    expect(p.aujourdhui.map((a) => a.type)).toEqual(['examen']);
  });

  it('la veille, dernier examen recalé : les erreurs d’abord, puis un seul examen blanc', () => {
    const recale = examen(enregistrerReponse(candidat(1, 40), BANQUE[0]!.id, false, JOUR), 0);
    expect(plan(recale)!.phrase).toBe('Revois d’abord tes erreurs, puis fais un seul examen blanc, et dors.');
    expect(types(recale)).toEqual(['erreurs', 'examen']);
    expect(plan(recale)!.aujourdhui[0]).toMatchObject({ href: '/profil/erreurs', texte: 'Revoir mes erreurs' });
    // Une question ratée au balisage : c'est son mémo qu'on relit.
    expect(plan(recale)!.aRelire).toEqual({ nom: 'Balisage', href: '/cours/balisage/memo' });
    // Les erreurs revues, il ne reste que l'examen.
    const revues = examen(candidat(1, 40), 0);
    expect(plan(revues)!.phrase).toBe('Tes erreurs sont revues. Un seul examen blanc ce soir, puis dors.');
    expect(types(revues)).toEqual(['examen']);
  });

  it('la veille, dernier examen reçu : rien ne change, même avec des questions dues', () => {
    const e = enregistrerReponse(candidat(1, 40), BANQUE[0]!.id, false, JOUR);
    const recu = enregistrerExamen(examen(e, 1), { date: JOUR, bonnes: 37, total: 40, reussi: true });
    expect(plan(recu)!.phrase).toBeNull();
    expect(plan(recu)!.aRelire).toBeNull();
    expect(types(recu)).toEqual(['examen']);
  });
});

describe('le cours fini, l’épreuve loin', () => {
  it('un examen par semaine, puis un par jour', () => {
    const e = candidat(30, 105);
    expect(plan(e)!.phrase).toBe('Le cours est fini. Un examen blanc par semaine, puis un par jour à partir du 17 janvier.');
    expect(types(examen(e, 7))[0]).toBe('examen');
    expect(types(examen(e, 6))[0]).toBe('theme');
  });

  it('sans rien de dû, il envoie sur le thème le plus faible, jusqu’à l’objectif du jour', () => {
    let e = examen({ ...candidat(30, 105), profil: { ...profilVide(), rythme: 10 } }, 1);
    const vhf = BANQUE.filter((q) => q.theme === 'vhf');
    e = enregistrerReponse(e, vhf[0]!.id, true, JOUR);
    expect(plan(e)!.aujourdhui).toEqual([
      { type: 'theme', href: '/entrainement/vhf', texte: 'S’entraîner : VHF et SMDSM', dit: 'des questions de VHF et SMDSM' },
    ]);
    expect(plan({ ...e, activite: { [JOUR]: 10 } })!.aujourdhui).toEqual([]);
  });
});

describe('le premier examen blanc et le rythme des suivants', () => {
  it('attend un quart du cours chez qui part de zéro', () => {
    expect(types(candidat(60, 26))).toEqual(['cours']);
    expect(types(candidat(60, 27))).toEqual(['examen', 'cours']);
  });
  it('vient tout de suite chez qui a déjà navigué ou repasse', () => {
    for (const depart of ['navigue', 'repasse']) {
      expect(types({ ...candidat(60), profil: { ...profilVide(), depart } })).toEqual(['examen', 'cours']);
    }
  });
  it('un par semaine loin de la date, un tous les deux jours dans la dernière semaine', () => {
    expect(types(examen(candidat(30, 50), 6))).toEqual(['cours']);
    expect(types(examen(candidat(30, 50), 7))).toEqual(['examen', 'cours']);
    expect(types(examen(candidat(7, 50), 1))).toEqual(['cours']);
    expect(types(examen(candidat(7, 50), 2))).toEqual(['examen', 'cours']);
  });
});
