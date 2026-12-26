import { describe, it, expect, beforeEach } from 'vitest';
import {
  VERSION_STOCKAGE,
  etatInitial,
  enregistrerEnCours,
  effacerEnCours,
  enregistrerEnCoursSerie,
  effacerEnCoursSerie,
  enregistrerReponse,
  enregistrerExamen,
  statistiques,
  charger,
  sauvegarder,
  effacer,
  terminerLecon,
  CLE_STOCKAGE,
  profilVide,
  enregistrerProfil,
  migrerQuestions,
  rienRevise,
  examenPasse,
} from './progression';
import type { Stockage } from './progression';

class MemoireLocale implements Stockage {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

let memoire: MemoireLocale;
beforeEach(() => { memoire = new MemoireLocale(); });

describe('état initial', () => {
  it('porte la version du format et rien d’autre', () => {
    const e = etatInitial();
    expect(e.version).toBe(VERSION_STOCKAGE);
    expect(e.questions).toEqual({});
    expect(e.examens).toEqual([]);
    expect(e.dateExamen).toBeNull();
    expect(e.enCours).toBeNull();
  });
});

describe('statistiques bornées à la banque publiée', () => {
  const etat = {
    ...etatInitial(),
    questions: {
      'vhf-0001': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-01', succes: 0, revoirLe: '2026-09-01' },
      'vhf-0002': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-02', succes: 0, revoirLe: '2026-09-02' },
      'vhf-0009': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-03', succes: 0, revoirLe: '2026-09-03' },
    },
  };

  it('compte tout quand on ne lui donne pas la banque', () => {
    expect(statistiques(etat, undefined, '2026-09-03').aRevoir).toBe(3);
  });

  it('ignore une question retirée de la banque, comme le fait la série', () => {
    const s = statistiques(etat, ['vhf-0001', 'vhf-0002'], '2026-09-03');
    expect(s.aRevoir).toBe(2);
    expect(s.vues).toBe(2);
  });

  it('ne compte à revoir que ce qui est dû ce jour-là', () => {
    const plusTard = {
      ...etatInitial(),
      questions: {
        'vhf-0001': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 1, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-02' },
        'vhf-0002': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 4, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-22' },
      },
    };
    expect(statistiques(plusTard, undefined, '2026-09-03').aRevoir).toBe(1);
    expect(statistiques(plusTard, undefined, '2026-09-30').aRevoir).toBe(2);
    expect(statistiques(plusTard, undefined, '2026-09-01').aRevoir).toBe(0);
  });
});

describe('session en cours', () => {
  const sauvegarde = {
    mode: 'examen' as const,
    theme: null,
    ids: ['vhf-0001', 'vhf-0002'],
    index: 1,
    selections: [['a'], []],
    echeance: 1_800_000_014_000,
    journal: [{ id: 'vhf-0001', juste: true, ms: 4200 }],
    majLe: 1_800_000_000_000,
  };

  it('garde la série interrompue, et la relit telle quelle', () => {
    const e = enregistrerEnCours(etatInitial(), sauvegarde);
    sauvegarder(e, memoire);
    expect(charger(memoire).enCours).toEqual(sauvegarde);
  });

  it('l’oublie une fois la série finie', () => {
    const e = effacerEnCours(enregistrerEnCours(etatInitial(), sauvegarde));
    expect(e.enCours).toBeNull();
  });

  it('range la série d’entraînement à part de l’examen', () => {
    // Un entraînement quitté pour aller lire une leçon ne doit pas effacer
    // l'examen laissé en plan : deux fentes, deux reprises indépendantes.
    const serie = { ...sauvegarde, mode: 'entrainement' as const, theme: '/entrainement/balisage', echeance: null };
    const e = enregistrerEnCoursSerie(enregistrerEnCours(etatInitial(), sauvegarde), serie);
    sauvegarder(e, memoire);
    const lu = charger(memoire);
    expect(lu.enCours).toEqual(sauvegarde);
    expect(lu.enCoursSerie).toEqual(serie);
    expect(effacerEnCoursSerie(lu).enCoursSerie).toBeNull();
    expect(effacerEnCoursSerie(lu).enCours).toEqual(sauvegarde);
  });

  it('ne perd pas la progression d’un état écrit avant ce champ', () => {
    memoire.setItem(
      'permis-cotier:progression',
      JSON.stringify({ version: VERSION_STOCKAGE, questions: { 'vhf-0001': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01' } }, examens: [] }),
    );
    const lu = charger(memoire);
    expect(lu.questions['vhf-0001']?.vues).toBe(1);
    expect(lu.enCours).toBeNull();
    expect(lu.enCoursSerie).toBeNull();
  });
});

describe('enregistrement d’une réponse', () => {
  it('compte une première réussite et la reprogramme à demain', () => {
    const e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    expect(e.questions['vhf-0001']).toEqual({
      vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-10',
      succes: 1, dernierSuccesLe: '2026-09-10', revoirLe: '2026-09-11',
    });
  });

  it('compte un échec et rend la question due tout de suite', () => {
    const e = enregistrerReponse(etatInitial(), 'vhf-0001', false, '2026-09-10');
    expect(e.questions['vhf-0001']!.ratees).toBe(1);
    expect(e.questions['vhf-0001']!.derniereReussie).toBe(false);
    expect(e.questions['vhf-0001']!.succes).toBe(0);
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-09-10');
  });

  it('n’avance pas d’un cran sur une réussite du même jour', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-10');
    const q = e.questions['vhf-0001']!;
    // Trois passages comptés, un seul succès : moudre une question ne l'efface pas.
    expect(q.vues).toBe(3);
    expect(q.succes).toBe(1);
    expect(q.revoirLe).toBe('2026-09-11');
  });

  it('espace de un, trois, sept puis vingt et un jours', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-09-11');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-11');
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-09-14');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-14');
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-09-21');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-21');
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-10-12');
    expect(e.questions['vhf-0001']!.succes).toBe(4);
  });

  it('remet le compteur à zéro à la première faute', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-11');
    expect(e.questions['vhf-0001']!.succes).toBe(2);
    e = enregistrerReponse(e, 'vhf-0001', false, '2026-09-14');
    expect(e.questions['vhf-0001']!.succes).toBe(0);
    expect(e.questions['vhf-0001']!.revoirLe).toBe('2026-09-14');
    // La dernière réussite reste au calendrier : elle date, elle ne s'invente pas.
    expect(e.questions['vhf-0001']!.dernierSuccesLe).toBe('2026-09-11');
  });

  it('cumule les passages sans effacer le compte de ratées', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0001', false, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-11');
    expect(e.questions['vhf-0001']).toEqual({
      vues: 2, ratees: 1, derniereReussie: true, vueLe: '2026-09-11',
      succes: 1, dernierSuccesLe: '2026-09-11', revoirLe: '2026-09-12',
    });
  });

  it('ne modifie pas l’état reçu', () => {
    const avant = etatInitial();
    enregistrerReponse(avant, 'vhf-0001', true, '2026-09-10');
    expect(avant.questions).toEqual({});
  });
});

describe('migration silencieuse des progressions déjà écrites', () => {
  /** Un état réaliste de l'ancienne forme : trois réussies, deux ratées. */
  const ancien = {
    version: VERSION_STOCKAGE,
    questions: {
      'vhf-0001': { vues: 3, ratees: 0, derniereReussie: true, vueLe: '2026-09-01' },
      'vhf-0002': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-05' },
      'feux-0001': { vues: 2, ratees: 1, derniereReussie: true, vueLe: '2026-09-07' },
      'feux-0002': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-08' },
      'balisage-0001': { vues: 4, ratees: 3, derniereReussie: false, vueLe: '2026-09-09' },
    },
    examens: [
      { date: '2026-09-08', bonnes: 33, total: 40, reussi: false },
      { date: '2026-09-05', bonnes: 36, total: 40, reussi: true },
    ],
    dateExamen: '2026-10-01',
    activite: { '2026-09-08': 12, '2026-09-09': 7 },
  };

  it('traduit une réussie en un succès dû le lendemain', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const q = charger(memoire).questions['vhf-0001']!;
    expect(q).toEqual({
      vues: 3, ratees: 0, derniereReussie: true, vueLe: '2026-09-01',
      succes: 1, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-02',
    });
  });

  it('traduit une ratée en une question due le jour même', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const q = charger(memoire).questions['balisage-0001']!;
    expect(q.succes).toBe(0);
    expect(q.dernierSuccesLe).toBeUndefined();
    expect(q.revoirLe).toBe('2026-09-09');
  });

  it('ne perd rien de ce qui était déjà là', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const lu = charger(memoire);
    expect(Object.keys(lu.questions)).toHaveLength(5);
    expect(lu.questions['feux-0001']!.vues).toBe(2);
    expect(lu.questions['feux-0001']!.ratees).toBe(1);
    // L'historique d'examens blancs ne bouge pas d'une virgule.
    expect(lu.examens).toEqual(ancien.examens);
    expect(lu.dateExamen).toBe('2026-10-01');
    expect(lu.activite).toEqual(ancien.activite);
  });

  it('ne remigre pas un état déjà migré', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const premier = charger(memoire);
    // Le candidat a révisé depuis : trois succès, une échéance lointaine.
    const avance = {
      ...premier,
      questions: {
        ...premier.questions,
        'vhf-0001': {
          vues: 6, ratees: 0, derniereReussie: true, vueLe: '2026-09-20',
          succes: 3, dernierSuccesLe: '2026-09-20', revoirLe: '2026-09-27',
        },
      },
    };
    sauvegarder(avance, memoire);
    const relu = charger(memoire);
    expect(relu.questions['vhf-0001']!.succes).toBe(3);
    expect(relu.questions['vhf-0001']!.revoirLe).toBe('2026-09-27');
    expect(relu.questions).toEqual(avance.questions);
  });

  it('est stable : relire deux fois donne le même état', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const un = charger(memoire);
    sauvegarder(un, memoire);
    expect(charger(memoire)).toEqual(un);
  });

  it('jette une entrée illisible plutôt que d’écrire un état bancal', () => {
    const propre = migrerQuestions({
      'vhf-0001': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01' },
      'vhf-0002': 'nawak',
      'vhf-0003': { vues: 'trois' },
    });
    expect(Object.keys(propre)).toEqual(['vhf-0001']);
  });
});

describe('historique des examens blancs', () => {
  it('ajoute le plus récent en tête', () => {
    let e = enregistrerExamen(etatInitial(), { date: '2026-09-10', bonnes: 30, total: 40, reussi: false });
    e = enregistrerExamen(e, { date: '2026-09-12', bonnes: 36, total: 40, reussi: true });
    expect(e.examens[0]!.date).toBe('2026-09-12');
    expect(e.examens).toHaveLength(2);
  });

  it('garde au plus cinquante examens', () => {
    let e = etatInitial();
    for (let i = 0; i < 60; i++) e = enregistrerExamen(e, { date: '2026-09-10', bonnes: i, total: 40, reussi: false });
    expect(e.examens).toHaveLength(50);
    expect(e.examens[0]!.bonnes).toBe(59);
  });
});

describe('statistiques', () => {
  it('compte les questions vues, les ratées en attente et le dernier score', () => {
    let e = etatInitial();
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0002', false, '2026-09-10');
    e = enregistrerExamen(e, { date: '2026-09-10', bonnes: 36, total: 40, reussi: true });
    // Le jour est passé explicitement : sans lui, `aRevoir` se lit à la date
    // du jour où le test tourne, et la question réussie le 10 devient due le
    // 11. Le test passait la semaine de son écriture, puis plus jamais.
    const s = statistiques(e, undefined, '2026-09-10');
    expect(s.vues).toBe(2);
    expect(s.aRevoir).toBe(1);
    expect(s.dernierScore).toEqual({ bonnes: 36, total: 40, reussi: true });
    expect(s.examensTermines).toBe(1);
  });

  it('ne rend aucun score quand rien n’a été joué', () => {
    expect(statistiques(etatInitial()).dernierScore).toBeNull();
  });
});

describe('lecture et écriture', () => {
  it('relit ce qu’il a écrit', () => {
    const e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    sauvegarder(e, memoire);
    expect(charger(memoire)).toEqual(e);
  });

  it('rend un état neuf quand le stockage est vide', () => {
    expect(charger(memoire)).toEqual(etatInitial());
  });

  it('rend un état neuf quand le contenu est illisible', () => {
    memoire.setItem('permis-cotier:progression', '{ pas du json');
    expect(charger(memoire)).toEqual(etatInitial());
  });

  it('repart de zéro si le format a changé de version', () => {
    memoire.setItem('permis-cotier:progression', JSON.stringify({ version: 0, questions: { a: 1 } }));
    expect(charger(memoire)).toEqual(etatInitial());
  });

  it('efface tout', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10'), memoire);
    effacer(memoire);
    expect(charger(memoire)).toEqual(etatInitial());
  });

  it('survit à un stockage qui refuse d’écrire', () => {
    const bloque: Stockage = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceeded'); },
      removeItem: () => {},
    };
    expect(() => sauvegarder(etatInitial(), bloque)).not.toThrow();
  });
});

describe('date d’examen', () => {
  it('se garde et se relit', () => {
    const e = { ...etatInitial(), dateExamen: '2026-10-15' };
    sauvegarder(e, memoire);
    expect(charger(memoire).dateExamen).toBe('2026-10-15');
  });
});

describe('leçons suivies', () => {
  it('n’en a aucune au départ', () => {
    expect(etatInitial().lecons).toEqual({});
  });

  it('marque une leçon faite avec son score et sa date', () => {
    const e = terminerLecon(etatInitial(), 'balisage-lateral', { bonnes: 2, total: 3 }, '2026-09-05');
    expect(e.lecons['balisage-lateral']).toEqual({ faiteLe: '2026-09-05', bonnes: 2, total: 3 });
  });

  it('garde la dernière fois qu’on la refait', () => {
    const une = terminerLecon(etatInitial(), 'balisage-lateral', { bonnes: 1, total: 3 }, '2026-09-05');
    const deux = terminerLecon(une, 'balisage-lateral', { bonnes: 3, total: 3 }, '2026-09-06');
    expect(deux.lecons['balisage-lateral']).toEqual({ faiteLe: '2026-09-06', bonnes: 3, total: 3 });
  });

  it('accepte une leçon sans question, faite à zéro sur zéro', () => {
    const e = terminerLecon(etatInitial(), 'signaux-portuaires', { bonnes: 0, total: 0 }, '2026-09-05');
    expect(e.lecons['signaux-portuaires']!.total).toBe(0);
  });

  it('survit à l’aller-retour par le stockage', () => {
    const e = terminerLecon(etatInitial(), 'balisage-lateral', { bonnes: 2, total: 3 }, '2026-09-05');
    sauvegarder(e, memoire);
    expect(charger(memoire).lecons).toEqual(e.lecons);
  });

  it('relit un état écrit avant que les leçons existent', () => {
    memoire.setItem(
      CLE_STOCKAGE,
      JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [], dateExamen: null, enCours: null }),
    );
    expect(charger(memoire).lecons).toEqual({});
  });
});

describe('profil du candidat', () => {
  it('est vide au départ, et se relit après écriture', () => {
    const e = etatInitial();
    expect(e.profil).toEqual(profilVide());
    expect(e.activite).toEqual({});
    const rempli = enregistrerProfil(e, {
      prenom: 'Léa',
      motivations: ['famille', 'location'],
      phrase: 'Sortir en mer avec les enfants cet été.',
      depart: 'zero',
      rythme: 20,
      rempliLe: '2026-09-05',
    });
    sauvegarder(rempli, memoire);
    expect(charger(memoire).profil.prenom).toBe('Léa');
    expect(charger(memoire).profil.motivations).toEqual(['famille', 'location']);
  });

  it('ne perd pas un état écrit avant le profil', () => {
    memoire.setItem(
      'permis-cotier:progression',
      JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [] }),
    );
    const lu = charger(memoire);
    expect(lu.profil).toEqual(profilVide());
    expect(lu.activite).toEqual({});
  });

  it('ignore un profil mal formé plutôt que de planter', () => {
    memoire.setItem(
      'permis-cotier:progression',
      JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [], profil: { prenom: 3, motivations: 'x' } }),
    );
    expect(charger(memoire).profil).toEqual(profilVide());
  });
});

describe('activité par jour', () => {
  it('compte chaque réponse sur son jour', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0002', false, '2026-09-10');
    e = enregistrerReponse(e, 'vhf-0001', true, '2026-09-11');
    expect(e.activite).toEqual({ '2026-09-10': 2, '2026-09-11': 1 });
  });

  it('ne garde que les quatre cents jours les plus récents', () => {
    let e = etatInitial();
    for (let i = 0; i < 410; i++) {
      const d = new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
      e = enregistrerReponse(e, 'vhf-0001', true, d);
    }
    expect(Object.keys(e.activite)).toHaveLength(400);
    expect(e.activite['2025-01-01']).toBeUndefined();
  });
});

describe('rien révisé encore', () => {
  it('vaut pour un navigateur neuf', () => {
    expect(rienRevise(etatInitial())).toBe(true);
  });

  it('tombe dès une question répondue, une leçon suivie ou un examen passé', () => {
    expect(rienRevise(enregistrerReponse(etatInitial(), 'meteo-0001', true, '2026-10-03'))).toBe(false);
    expect(rienRevise(terminerLecon(etatInitial(), 'balisage-lateral', { bonnes: 2, total: 3 }, '2026-10-03'))).toBe(false);
    expect(rienRevise(enregistrerExamen(etatInitial(), { date: '2026-10-03', bonnes: 20, total: 40, reussi: false }))).toBe(false);
  });

  it('ne tient pas compte du seul questionnaire de départ', () => {
    const profil = { ...profilVide(), motivations: ['louer'], rempliLe: '2026-10-03' };
    expect(rienRevise(enregistrerProfil(etatInitial(), profil))).toBe(true);
  });
});

describe('détail par thème d’un examen', () => {
  const resultat = {
    bonnes: 38, erreurs: 2, total: 40, reussi: true, ratees: ['vhf-1', 'feux-2'],
    parTheme: { vhf: { bonnes: 5, total: 6 }, 'feux-marques': { bonnes: 8, total: 9 } },
  };

  it('passe du résultat à l’historique avec son détail par thème', () => {
    expect(examenPasse(resultat, '2026-10-14')).toEqual({
      date: '2026-10-14', bonnes: 38, total: 40, reussi: true,
      parTheme: { vhf: { bonnes: 5, total: 6 }, 'feux-marques': { bonnes: 8, total: 9 } },
    });
  });

  it('copie le détail plutôt que de le partager avec le résultat', () => {
    const x = examenPasse(resultat, '2026-10-14');
    x.parTheme!.vhf!.bonnes = 0;
    expect(resultat.parTheme.vhf.bonnes).toBe(5);
  });

  it('se garde et se relit', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examenPasse(resultat, '2026-10-14')), memoire);
    expect(charger(memoire).examens[0]!.parTheme).toEqual(resultat.parTheme);
  });

  it('relit sans perte un examen d’avant, qui n’en a pas', () => {
    const ancien = { date: '2026-09-10', bonnes: 36, total: 40, reussi: true };
    memoire.setItem(CLE_STOCKAGE, JSON.stringify({ version: VERSION_STOCKAGE, examens: [ancien] }));
    expect(charger(memoire).examens).toEqual([ancien]);
  });
});

describe('détail question par question d’un examen', () => {
  const detail = { graine: 7, reponses: [['vhf-0001', 'a'], ['feux-0002', '']] as [string, string][] };
  const examen = (k: number) => ({ date: '2026-12-25', bonnes: k, total: 40, reussi: false, detail });

  it('se garde et se relit', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen(30)), memoire);
    expect(charger(memoire).examens[0]!.detail).toEqual(detail);
  });

  it('ne reste que sur les dix derniers : les plus anciens gardent leur note', () => {
    let e = etatInitial();
    for (let k = 0; k < 12; k++) e = enregistrerExamen(e, examen(k));
    expect(e.examens).toHaveLength(12);
    expect(e.examens.map((x) => x.detail !== undefined)).toEqual([...Array(10).fill(true), false, false]);
    expect(e.examens[10]).toEqual({ date: '2026-12-25', bonnes: 1, total: 40, reussi: false });
  });
});

describe('badges rangés', () => {
  it('n’en a aucun au départ', () => {
    expect(etatInitial().badges).toEqual({});
  });

  it('se gardent et se relisent', () => {
    const e = { ...etatInitial(), badges: { vhf: { parcouru: '2026-10-12', sur: '2026-10-14' } } };
    sauvegarder(e, memoire);
    expect(charger(memoire).badges).toEqual(e.badges);
  });

  it('un état écrit avant eux se relit sans rien perdre', () => {
    const ancien = { version: VERSION_STOCKAGE, questions: {}, examens: [], lecons: { a: { faiteLe: '2026-09-01', bonnes: 1, total: 1 } } };
    memoire.setItem(CLE_STOCKAGE, JSON.stringify(ancien));
    const lu = charger(memoire);
    expect(lu.badges).toEqual({});
    expect(lu.lecons).toEqual(ancien.lecons);
  });

  it('un champ badges qui n’est pas un objet se relit vide', () => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify({ version: VERSION_STOCKAGE, badges: ['vhf'] }));
    expect(charger(memoire).badges).toEqual({});
  });

  it('partent avec l’effacement complet', () => {
    sauvegarder({ ...etatInitial(), badges: { vhf: { parcouru: '2026-10-12' } } }, memoire);
    effacer(memoire);
    expect(charger(memoire).badges).toEqual({});
  });
});

describe('un stockage lisible mais abîmé', () => {
  // Le JSON se lit, sa forme ment : l'écran levait au premier rendu et restait
  // blanc, sans autre issue que de vider le navigateur.
  const examen = { date: '2026-12-01', bonnes: 36, total: 40, reussi: true };
  const session = {
    mode: 'examen' as const, theme: null, ids: ['vhf-0001'], index: 0, selections: [['a']],
    echeance: null, journal: [], majLe: 1_800_000_000_000,
  };
  const lire = (champs: Record<string, unknown>) => {
    memoire.setItem(CLE_STOCKAGE, JSON.stringify({ version: VERSION_STOCKAGE, ...champs }));
    return charger(memoire);
  };

  it('écarte les examens illisibles et garde les autres', () => {
    const lu = lire({ examens: [null, examen, 'x', { ...examen, bonnes: 'trente' }, { ...examen, date: 'hier' }, { ...examen, reussi: 1 }] });
    expect(lu.examens).toEqual([examen]);
  });

  it.each([
    ['sans selections', { selections: undefined }],
    ['aux selections mal formées', { selections: ['a', null] }],
    ['sans journal', { journal: undefined }],
    ['au journal troué', { journal: [null] }],
    ['aux ids mal formés', { ids: [3] }],
    ['à l’index en texte', { index: '0' }],
    ['sans date', { majLe: null }],
    ['à l’échéance en texte', { echeance: 'midi' }],
  ])('oublie une série %s, dans les deux fentes, sans toucher au reste', (_, defaut) => {
    const abimee = { ...session, ...defaut };
    const lu = lire({ enCours: abimee, enCoursSerie: abimee, examens: [examen] });
    expect(lu.enCours).toBeNull();
    expect(lu.enCoursSerie).toBeNull();
    expect(lu.examens).toEqual([examen]);
  });

  it('écarte une leçon illisible, garde les autres', () => {
    const bonne = { faiteLe: '2026-12-01', bonnes: 2, total: 3 };
    expect(lire({ lecons: { a: null, b: bonne, c: { faiteLe: 3 } } }).lecons).toEqual({ b: bonne });
    expect(lire({ lecons: [bonne] }).lecons).toEqual({});
  });

  it('oublie une date d’examen qui n’en est pas une', () => {
    expect(lire({ dateExamen: { jour: 3 } }).dateExamen).toBeNull();
    expect(lire({ dateExamen: '2026-99-99' }).dateExamen).toBeNull();
    expect(lire({ dateExamen: '2027-01-15' }).dateExamen).toBe('2027-01-15');
  });
});

describe('un examen ouvert dans deux onglets', () => {
  const examen = { date: '2026-12-25', bonnes: 36, total: 40, reussi: true, graine: 42 };

  it('ne s’inscrit qu’une fois', () => {
    const e = enregistrerExamen(enregistrerExamen(etatInitial(), examen), { ...examen, bonnes: 20, reussi: false });
    expect(e.examens).toEqual([examen]);
  });

  it('deux tirages différents s’inscrivent tous les deux, même au même score', () => {
    const e = enregistrerExamen(enregistrerExamen(etatInitial(), examen), { ...examen, graine: 43 });
    expect(e.examens).toHaveLength(2);
  });

  it('les examens d’avant la graine s’ajoutent comme toujours', () => {
    const { graine: _, ...ancien } = examen;
    expect(enregistrerExamen(enregistrerExamen(etatInitial(), ancien), ancien).examens).toHaveLength(2);
  });
});
