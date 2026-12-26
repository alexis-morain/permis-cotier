/**
 * La bande d'ouverture de l'accueil, choisie dans la progression. Chaque cas
 * part d'un `Etat` écrit à la main et d'un jour posé : ni horloge ni stockage.
 */
import { describe, it, expect } from 'vitest';
import { EXAMEN_REPRIS_MS, choisirBande, derniersExamens, type LeconBande, serieLaissee } from './bande';
import { SAUVEGARDE_PERIMEE_MS } from './session';
import { enregistrerExamen, enregistrerReponse, etatInitial, terminerLecon, type Etat } from './progression';
import { joursAvant as joursAvantProfil } from './profil';
import { joursAvant, jourPlus } from './jour';
import { leconsDuParcours } from './parcours';
import { planDeRevision } from './plan';
import { VEILLE_RECALE, type ActionDuJour } from './regle-du-jour';
import { THEMES } from './themes';

const JOUR = '2026-10-04';
const lecons: LeconBande[] = [
  { code: 'balisage-lateral', nom: 'Marques latérales', chemin: '/cours/balisage/balisage-lateral' },
  { code: 'balisage-cardinal', nom: 'Marques cardinales', chemin: '/cours/balisage/balisage-cardinal' },
  { code: 'barre-veille-vitesse', nom: 'Veille et vitesse', chemin: '/cours/barre-route/barre-veille-vitesse' },
];
const ids = ['vhf-0', 'vhf-1', 'vhf-2', 'vhf-3'];

const choisir = (etat: Etat, jour = JOUR) => choisirBande(etat, lecons, ids, jour, {});
const recale = (etat: Etat, date = '2026-10-03') =>
  enregistrerExamen(etat, { date, bonnes: 29, total: 40, reussi: false });
const recu = (etat: Etat, date = '2026-10-01') =>
  enregistrerExamen(etat, { date, bonnes: 37, total: 40, reussi: true });
/** Deux questions ratées hier : dues aujourd'hui. */
const deuxRatees = (etat: Etat) =>
  enregistrerReponse(enregistrerReponse(etat, 'vhf-0', false, '2026-10-03'), 'vhf-1', false, '2026-10-03');

describe('le nouveau venu', () => {
  it('garde la bande du nouveau venu sans aucune trace', () => {
    expect(choisir(etatInitial())).toEqual({ cas: 'nouveau' });
  });

  it('la garde aussi quand seul le questionnaire est rempli', () => {
    const etat = { ...etatInitial(), profil: { ...etatInitial().profil, prenom: 'Léa', rempliLe: JOUR } };
    expect(choisir(etat)).toEqual({ cas: 'nouveau' });
  });

  it('ne compte pas une question retirée de la banque comme une trace', () => {
    const etat = enregistrerReponse(etatInitial(), 'question-retiree', false, '2026-10-03');
    expect(choisir(etat)).toEqual({ cas: 'nouveau' });
  });
});

describe('après un examen blanc', () => {
  it('recalé : le score, les erreurs de l’examen et les questions dues', () => {
    expect(choisir(deuxRatees(recale(etatInitial())))).toEqual({
      cas: 'recale',
      examen: { bonnes: 29, total: 40, erreurs: 11, depuis: 1 },
      aRevoir: 2,
      prochaine: lecons[0],
      coursEntame: false,
    });
  });

  it('recalé sans rien de dû : aRevoir vaut zéro, le rendu passe à l’examen', () => {
    const bande = choisir(recale(etatInitial()));
    expect(bande).toMatchObject({ cas: 'recale', aRevoir: 0 });
  });

  it('reçu : le score et le temps écoulé', () => {
    expect(choisir(recu(etatInitial()))).toEqual({
      cas: 'recu',
      examen: { bonnes: 37, total: 40, erreurs: 3, depuis: 3 },
      aRevoir: 0,
      prochaine: lecons[0],
      coursEntame: false,
    });
  });

  it('dit si le cours est entamé, pour ne pas faire « reprendre » ce qui n’a pas commencé', () => {
    const etat = terminerLecon(recu(etatInitial(), '2026-10-03'), 'balisage-lateral', { bonnes: 3, total: 3 }, '2026-10-01');
    expect(choisir(etat)).toMatchObject({ cas: 'recu', prochaine: lecons[1], coursEntame: true });
  });

  it('lit le dernier examen terminé, pas un examen vide', () => {
    const etat = enregistrerExamen(recu(etatInitial()), { date: JOUR, bonnes: 0, total: 0, reussi: false });
    expect(choisir(etat)).toMatchObject({ cas: 'recu' });
  });

  it('le plus récent l’emporte sur un ancien', () => {
    const etat = recu(recale(etatInitial(), '2026-09-20'), '2026-10-02');
    expect(choisir(etat)).toMatchObject({ cas: 'recu', examen: { depuis: 2 } });
  });

  it('n’a plus de prochaine leçon quand le cours est fini', () => {
    let etat = recu(etatInitial(), '2026-10-03');
    for (const l of lecons) etat = terminerLecon(etat, l.code, { bonnes: 3, total: 3 }, '2026-10-01');
    expect(choisir(etat)).toMatchObject({ cas: 'recu', prochaine: null });
  });

  it('annonce la série que /revoir jouera : les dues, plafonnées au rythme', () => {
    const quatre = ['vhf-0', 'vhf-1', 'vhf-2', 'vhf-3'].reduce((e, id) => enregistrerReponse(e, id, false, '2026-10-03'), recale(etatInitial()));
    expect(choisir({ ...quatre, profil: { ...quatre.profil, rythme: 3 } })).toMatchObject({ cas: 'recale', aRevoir: 3 });
    expect(choisir(quatre)).toMatchObject({ cas: 'recale', aRevoir: 4 });
  });

  it('borne les questions dues à la banque publiée, comme /revoir', () => {
    const etat = enregistrerReponse(recale(etatInitial()), 'question-retiree', false, '2026-10-03');
    expect(choisir(etat)).toMatchObject({ cas: 'recale', aRevoir: 0 });
  });
});

describe('le cours', () => {
  it('pointe la première leçon pas faite, et compte les faites', () => {
    const etat = terminerLecon(etatInitial(), 'balisage-lateral', { bonnes: 2, total: 3 }, '2026-10-02');
    expect(choisir(etat)).toEqual({ cas: 'cours', faites: 1, total: 3, prochaine: lecons[1], examen: null, aRevoir: 0 });
  });

  it('prend le pas sur un examen plus ancien que la dernière leçon', () => {
    const etat = terminerLecon(recale(etatInitial(), '2026-09-28'), 'balisage-lateral', { bonnes: 3, total: 3 }, '2026-10-02');
    expect(choisir(etat)).toMatchObject({
      cas: 'cours',
      faites: 1,
      prochaine: lecons[1],
      examen: { bonnes: 29, total: 40, erreurs: 11, depuis: 6 },
    });
  });

  it('laisse l’examen passer devant une leçon faite le même jour', () => {
    const etat = terminerLecon(recale(etatInitial(), '2026-10-02'), 'balisage-lateral', { bonnes: 3, total: 3 }, '2026-10-02');
    expect(choisir(etat)).toMatchObject({ cas: 'recale' });
  });

  it('ignore une leçon sortie du parcours', () => {
    const etat = terminerLecon(etatInitial(), 'lecon-retiree', { bonnes: 3, total: 3 }, '2026-10-02');
    expect(choisir(etat)).toEqual({ cas: 'nouveau' });
  });

  it('cours fini sans examen : place à l’examen blanc', () => {
    let etat = deuxRatees(etatInitial());
    for (const l of lecons) etat = terminerLecon(etat, l.code, { bonnes: 3, total: 3 }, '2026-10-01');
    expect(choisir(etat)).toEqual({ cas: 'coursFini', total: 3, aRevoir: 2 });
  });
});

describe('l’entraînement seul', () => {
  it('compte les questions jouées, et garde la première leçon', () => {
    expect(choisir(deuxRatees(etatInitial()))).toEqual({ cas: 'entrainement', vues: 2, aRevoir: 2, premiere: lecons[0] });
  });
});

describe('l’épreuve a une date', () => {
  const avecDate = (etat: Etat, date: string) => ({ ...etat, dateExamen: date });
  const gestes = (b: ReturnType<typeof choisir>) => (b.cas === 'echeance' ? b.aujourdhui.map((a) => a.type) : null);

  it('passe devant tout le reste, avec les gestes du plan', () => {
    const bande = choisir(avecDate(deuxRatees(recale(etatInitial())), '2026-10-05'));
    expect(bande).toMatchObject({
      cas: 'echeance',
      jours: 1,
      examen: { bonnes: 29, total: 40, reussi: false, erreurs: 11, depuis: 1 },
      veille: VEILLE_RECALE,
    });
    expect(gestes(bande)).toEqual(['erreurs', 'examen']);
  });

  it('loin de la date aussi, chez qui a une trace', () => {
    expect(gestes(choisir(avecDate(deuxRatees(etatInitial()), '2026-11-04')))).toEqual(['cours', 'serie']);
  });

  it('le jour J et le mois qui suit ont leur bande, même sans trace', () => {
    expect(choisir(avecDate(etatInitial(), JOUR))).toEqual({ cas: 'jourJ' });
    expect(choisir(avecDate(etatInitial(), '2026-10-03'))).toEqual({ cas: 'apres' });
    expect(choisir(avecDate(recu(etatInitial()), '2026-08-01'))).toMatchObject({ cas: 'recu' });
  });

  it('sans trace, le nouveau venu garde sa bande jusqu’à trois jours', () => {
    expect(choisir(avecDate(etatInitial(), '2026-10-08'))).toEqual({ cas: 'nouveau' });
    expect(gestes(choisir(avecDate(etatInitial(), '2026-10-07')))).toEqual(['examen', 'cours']);
  });

  it('dit la même chose que la fiche, à toute date et à tout avancement', () => {
    const vraies = leconsDuParcours().map((l) => ({ code: l.notion.code, nom: l.notion.nom, chemin: l.chemin }));
    const banque = ids.map((id) => ({ id, theme: 'vhf' }));
    const poids = Object.fromEntries(THEMES.map((t) => [t.code, t.cibleJ1]));
    for (const jours of [1, 2, 3, 5, 7, 8, 12, 20, 40]) {
      for (const faites of [0, 1, 30, 104, 105]) {
        for (const prepare of [(e: Etat) => e, deuxRatees, recale, recu, (e: Etat) => recale(deuxRatees(e), JOUR)]) {
          let e = prepare(etatInitial());
          for (const l of vraies.slice(0, faites)) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, '2026-10-01');
          e = avecDate(e, jourPlus(JOUR, jours));
          const bande = choisirBande(e, vraies, ids, JOUR, poids);
          if (bande.cas === 'nouveau') continue;
          const plan = planDeRevision(e, banque, vraies, JOUR)!;
          if (bande.cas !== 'echeance') throw new Error(bande.cas);
          // Le thème le plus faible : la fiche le nomme, la bande mène à la liste.
          const sansTheme = (l: readonly ActionDuJour[]) => l.map((a) => (a.type === 'theme' ? 'theme' : a));
          expect(sansTheme(bande.aujourdhui)).toEqual(sansTheme(plan.aujourdhui));
        }
      }
    }
  });

  it('ignore une date illisible', () => {
    expect(choisir(avecDate(etatInitial(), 'bientôt'))).toEqual({ cas: 'nouveau' });
  });
});

describe('les jours, comptés à un seul endroit', () => {
  it('jour.ts et la fiche comptent pareil', () => {
    for (const [date, jour] of [['2026-09-20', '2026-09-05'], ['2026-03-29', '2026-03-28'], ['x', JOUR]] as const) {
      expect(joursAvant(date, jour)).toBe(joursAvantProfil(date, jour));
    }
    expect(joursAvant('2026-03-30', '2026-03-28')).toBe(2);
  });
});

describe('les derniers examens blancs, pour le panneau de la bande', () => {
  const examen = (date: string, bonnes: number, total = 40) => ({ date, bonnes, total, reussi: total - bonnes <= 5 });
  const avec = (...examens: ReturnType<typeof examen>[]) =>
    examens.reduceRight((e, x) => enregistrerExamen(e, x), etatInitial());

  it('aucun sans examen terminé', () => {
    expect(derniersExamens(etatInitial())).toEqual([]);
  });

  it('un seul, tel quel', () => {
    expect(derniersExamens(avec(examen('2026-10-03', 29)))).toEqual([examen('2026-10-03', 29)]);
  });

  it('les trois plus récents sur quatre, le plus récent en premier', () => {
    const etat = avec(examen('2026-10-04', 36), examen('2026-10-03', 29), examen('2026-10-01', 33), examen('2026-09-28', 25));
    expect(derniersExamens(etat).map((x) => x.date)).toEqual(['2026-10-04', '2026-10-03', '2026-10-01']);
    expect(derniersExamens(etat, 2)).toHaveLength(2);
  });

  it('ignore un examen vide, interrompu avant toute réponse', () => {
    const etat = avec(examen('2026-10-04', 0, 0), examen('2026-10-03', 29));
    expect(derniersExamens(etat)).toEqual([examen('2026-10-03', 29)]);
  });
});

describe('un examen blanc laissé en route', () => {
  const MAINTENANT = Date.parse('2026-10-04T10:00:00Z');
  const enCours = (majLe: number, index = 2) => ({
    mode: 'examen' as const, theme: null, ids, index, selections: [], echeance: null, journal: [], majLe,
  });
  const choisirA = (etat: Etat) => choisirBande(etat, lecons, ids, JOUR, {}, MAINTENANT);

  it('passe devant tout, et dit à quelle question on reprend', () => {
    const etat = { ...recale(etatInitial()), dateExamen: JOUR, enCours: enCours(MAINTENANT - 60_000) };
    expect(choisirA(etat)).toEqual({ cas: 'enCours', question: 3, total: 4 });
  });

  it('se propose même sans autre trace', () => {
    expect(choisirA({ ...etatInitial(), enCours: enCours(MAINTENANT - 60_000, 0) })).toEqual({ cas: 'enCours', question: 1, total: 4 });
  });

  it('ne se propose plus après un jour : /examen ne le reprendrait pas', () => {
    const etat = { ...etatInitial(), enCours: enCours(MAINTENANT - 25 * 3600 * 1000) };
    expect(choisirA(etat)).toEqual({ cas: 'nouveau' });
  });

  it('ni quand une de ses questions a quitté la banque', () => {
    const etat = { ...etatInitial(), enCours: { ...enCours(MAINTENANT - 60_000), ids: ['vhf-0', 'retiree'] } };
    expect(choisirA(etat)).toEqual({ cas: 'nouveau' });
  });
});

describe('un examen laissé en route, sauvegarde abîmée', () => {
  it('garde la durée de vie que `/examen` applique', () => {
    expect(EXAMEN_REPRIS_MS).toBe(SAUVEGARDE_PERIMEE_MS);
  });

  it('un index hors de la série ne propose rien', () => {
    const etat = { ...etatInitial(), enCours: { mode: 'examen' as const, theme: null, ids, index: 9, selections: [], echeance: null, journal: [], majLe: 1000 } };
    expect(choisirBande(etat, lecons, ids, JOUR, {}, 2000)).toEqual({ cas: 'nouveau' });
  });
});

describe('une série d’entraînement quittée en route', () => {
  const MAINTENANT = Date.parse('2026-10-04T10:00:00Z');
  const serie = (autres: object = {}) => ({
    mode: 'entrainement' as const, theme: '/entrainement/vhf', ids, index: 2, selections: [], echeance: null, journal: [],
    majLe: MAINTENANT - 60_000, ...autres,
  });
  const choisirA = (etat: Etat) => choisirBande(etat, lecons, ids, JOUR, {}, MAINTENANT);
  const avec = (autres: object = {}): Etat => ({ ...etatInitial(), enCoursSerie: serie(autres) });

  it('se signale, avec l’adresse où la reprendre', () => {
    expect(choisirA(avec())).toEqual({
      cas: 'serie', question: 3, total: 4, href: '/entrainement/vhf', prochaine: lecons[0], coursEntame: false,
    });
  });

  it('laisse passer l’examen blanc en route, et le jour de l’épreuve', () => {
    const examen = { ...serie(), mode: 'examen' as const, theme: null };
    expect(choisirA({ ...avec(), enCours: examen }).cas).toBe('enCours');
    expect(choisirA({ ...avec(), dateExamen: JOUR }).cas).toBe('jourJ');
  });

  it('s’oublie après un jour', () => {
    expect(choisirA(avec({ majLe: MAINTENANT - 25 * 3600 * 1000 })).cas).toBe('nouveau');
  });

  it('à peine ouverte, ne se signale pas : l’écran de jeu ne la proposerait pas', () => {
    expect(choisirA(avec({ index: 0 })).cas).toBe('nouveau');
    expect(choisirA(avec({ index: 0, corrigee: true, selections: [['a']] })).cas).toBe('serie');
  });

  it.each([
    ['une question retirée', { ids: ['vhf-0', 'retiree'], index: 1 }],
    ['un index hors de la série', { index: 9 }],
    ['une adresse d’ailleurs', { theme: 'https://ailleurs.fr/entrainement/vhf' }],
    ['pas d’adresse', { theme: null }],
  ])('%s : rien', (_, autres) => {
    expect(choisirA(avec(autres)).cas).toBe('nouveau');
  });

  it.each(['/revoir', '/entrainement/melange', '/entrainement/notion/feux-cotier'])('reconnaît %s', (theme) => {
    expect(serieLaissee(avec({ theme }), ids, MAINTENANT)?.href).toBe(theme);
  });
});
