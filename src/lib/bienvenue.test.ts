import { describe, it, expect } from 'vitest';
import {
  CLE_BIENVENUE,
  ID_QUESTION_ESSAI,
  arrondiALaCentaine,
  bienvenueVue,
  chapitresDuParcours,
  etapesDeLaPresentation,
  marquerBienvenueVue,
  phraseQuestions,
  questionDEssai,
  suiteDeLaPresentation,
} from './bienvenue';
import type { QuestionAffichable } from './affichable';
import type { Stockage } from './stockage';
import type { LeconAccueil } from './accueil';
import { etatInitial, terminerLecon } from './progression';

function faux(): Stockage & { valeurs: Map<string, string> } {
  const valeurs = new Map<string, string>();
  return {
    valeurs,
    getItem: (c) => valeurs.get(c) ?? null,
    setItem: (c, v) => void valeurs.set(c, v),
    removeItem: (c) => void valeurs.delete(c),
  };
}

function question(id: string, extra: Partial<QuestionAffichable> = {}): QuestionAffichable {
  return {
    id,
    theme: 'barre-route',
    enonce: 'Énoncé',
    explication: 'Explication',
    difficulte: 1,
    propositions: [{ id: 'a', texte: 'A' }, { id: 'b', texte: 'B' }, { id: 'c', texte: 'C' }],
    reponses: ['a'],
    sources: [{ texte: 'RIPAM', ref: 'decret-77-733' }],
    ...extra,
  };
}

const visuel = { fichier: 'situations/x.svg', alt: 'Une vue de dessus.', credit: 'code' };

describe('la clé de la présentation', () => {
  it('reste sous le préfixe du site, comme tout ce que l’app garde', () => {
    expect(CLE_BIENVENUE).toBe('permis-cotier:bienvenue');
  });

  it('n’est pas vue tant que rien n’est écrit, et l’est ensuite', () => {
    const s = faux();
    expect(bienvenueVue(s)).toBe(false);
    marquerBienvenueVue('2026-12-05', s);
    expect(bienvenueVue(s)).toBe(true);
    expect(s.valeurs.get(CLE_BIENVENUE)).toBe('2026-12-05');
  });

  it('garde la première date quand on la revoit', () => {
    const s = faux();
    marquerBienvenueVue('2026-12-05', s);
    marquerBienvenueVue('2027-01-10', s);
    expect(s.valeurs.get(CLE_BIENVENUE)).toBe('2026-12-05');
  });

  it('tolère l’absence de stockage', () => {
    expect(bienvenueVue(null)).toBe(false);
    expect(() => marquerBienvenueVue('2026-12-05', null)).not.toThrow();
  });
});

describe('« plus de six cents questions »', () => {
  it('arrondit par en dessous à la centaine', () => {
    expect(arrondiALaCentaine(657)).toBe(600);
    expect(arrondiALaCentaine(700)).toBe(700);
    expect(arrondiALaCentaine(99)).toBe(99);
  });

  it('dit « Plus de » seulement quand le compte n’est pas rond', () => {
    expect(phraseQuestions(657)).toBe('Plus de 600 questions');
    expect(phraseQuestions(600)).toBe('600 questions');
    expect(phraseQuestions(42)).toBe('42 questions');
    expect(phraseQuestions(1)).toBe('1 question');
  });
});

describe('les chapitres du parcours', () => {
  const lecons: LeconAccueil[] = [
    { code: 'a1', nom: 'A1', chemin: '/cours/a/a1', chapitre: 'Lire le balisage' },
    { code: 'a2', nom: 'A2', chemin: '/cours/a/a2', chapitre: 'Lire le balisage' },
    { code: 'b1', nom: 'B1', chemin: '/cours/b/b1', chapitre: 'Le balisage en région B' },
    { code: 'c1', nom: 'C1', chemin: '/cours/c/c1', chapitre: 'Les feux' },
  ];

  it('les compte dans l’ordre, avec le nombre de leçons de chacun', () => {
    expect(chapitresDuParcours(lecons)).toEqual([
      { titre: 'Lire le balisage', lecons: 2 },
      { titre: 'Le balisage en région B', lecons: 1 },
      { titre: 'Les feux', lecons: 1 },
    ]);
  });

  it('rend une liste vide sans leçon', () => {
    expect(chapitresDuParcours([])).toEqual([]);
  });
});

describe('la question à essayer', () => {
  it('prend celle qu’on a choisie', () => {
    const q = question(ID_QUESTION_ESSAI, { visuel, reponses: ['a', 'b'] });
    expect(questionDEssai([question('autre-0001', { visuel }), q])?.id).toBe(ID_QUESTION_ESSAI);
  });

  it('se rabat sur une question illustrée à deux bonnes réponses', () => {
    const rabat = question('x-0002', { visuel, reponses: ['a', 'b'] });
    const liste = [question('x-0001'), question('x-0003', { visuel }), rabat];
    expect(questionDEssai(liste)?.id).toBe('x-0002');
  });

  it('puis sur une question illustrée, puis sur n’importe laquelle', () => {
    expect(questionDEssai([question('x-0001'), question('x-0002', { visuel })])?.id).toBe('x-0002');
    expect(questionDEssai([question('x-0001')])?.id).toBe('x-0001');
  });

  it('n’en invente pas : banque vide, pas de question', () => {
    expect(questionDEssai([])).toBeNull();
  });
});

describe('les étapes', () => {
  it('sont cinq avec une question à essayer', () => {
    expect(etapesDeLaPresentation(true)).toEqual(['bienvenue', 'cours', 'essai', 'examen', 'revision']);
  });

  it('sont quatre sans, la question à essayer saute', () => {
    expect(etapesDeLaPresentation(false)).toEqual(['bienvenue', 'cours', 'examen', 'revision']);
  });
});

describe('la suite après la dernière étape', () => {
  const lecons: LeconAccueil[] = [{ code: 'a1', nom: 'A1', chemin: '/cours/a/a1', chapitre: 'Lire' }];

  it('propose la première leçon quand aucune n’est faite', () => {
    expect(suiteDeLaPresentation(etatInitial(), lecons)).toEqual({
      genre: 'premiere-lecon',
      chemin: '/cours/a/a1',
    });
  });

  it('ferme sur l’accueil quand une leçon est déjà faite', () => {
    const fait = terminerLecon(etatInitial(), 'a1', { bonnes: 3, total: 3 }, '2026-12-01');
    expect(suiteDeLaPresentation(fait, lecons)).toEqual({ genre: 'accueil' });
  });

  it('ferme sur l’accueil quand le parcours est vide', () => {
    expect(suiteDeLaPresentation(etatInitial(), [])).toEqual({ genre: 'accueil' });
  });
});
