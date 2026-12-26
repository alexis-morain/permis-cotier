/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Quiz from './Quiz';
import type { QuestionAffichable } from '../lib/banque';
import { CLE_STOCKAGE, VERSION_STOCKAGE } from '../lib/progression';
import { modeConcentration, partager, vibrer } from '../lib/natif';
import { nomDuTheme } from '../lib/themes-client';
import { lienAppStore } from '../lib/seo';

// Les greffons de la coquille, attrapés pour qu'on voie ce que l'écran leur
// demande. Sur le site ils ne font rien : les attraper ne change aucun test.
vi.mock('../lib/natif', () => ({
  vibrer: vi.fn(async () => {}),
  proposerLaNote: vi.fn(async () => {}),
  partager: vi.fn(async () => false),
  modeConcentration: vi.fn(async () => {}),
  surRetourAuPremierPlan: vi.fn(() => () => {}),
}));

// La cible du build, basculable test par test. Elle vaut « site » partout,
// sauf dans le bloc qui décrit l'app et qui la remet en place en sortant.
const cible = vi.hoisted(() => ({ app: false }));
vi.mock('../lib/cible', () => ({
  get POUR_APP() {
    return cible.app;
  },
}));

/**
 * L'écran de jeu, vu du clavier et de l'œil. Le modèle de session est testé à
 * part, en fonctions pures ; ici on vérifie ce que le composant en fait :
 * le chrono qui ne part pas trop tôt, la correction qu'on annonce et qu'on
 * remonte, les touches, et l'arrêt qui ne rend pas un zéro imaginaire.
 */

function question(id: string, theme = 'ecluses', reponses = ['a'], notion?: string): QuestionAffichable {
  return {
    id,
    theme,
    notion,
    reponses,
    enonce: `Énoncé de ${id}`,
    explication: `Explication de ${id}`,
    difficulte: 2,
    propositions: [
      { id: 'a', texte: 'Première proposition' },
      { id: 'b', texte: 'Deuxième proposition' },
      { id: 'c', texte: 'Troisième proposition' },
      { id: 'd', texte: 'Quatrième proposition' },
    ],
    sources: [{ texte: 'RIPAM, règle 26', ref: 'decret-77-733' }],
  };
}

const trois = [question('ecluses-0001'), question('ecluses-0002'), question('ecluses-0003')];

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('écran de départ de l’examen', () => {
  it('ne lance pas le chrono avant qu’on le demande', () => {
    render(<Quiz mode="examen" questions={trois} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Quarante questions');
    expect(screen.queryByText(/secondes restantes/)).toBeNull();
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });

  it('arme le chrono au clic, et sort la consigne du jeu', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    expect(screen.getByText(/secondes restantes/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ })).toBeTruthy();
    // La consigne est dite une fois au départ, pas quarante fois de suite.
    expect(screen.queryByText(/une bonne case seule ne suffit pas/)).toBeNull();
  });

  it('ne recompte pas dans la progression les réponses déjà données', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: { 'ecluses-0001': { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01' } },
        examens: [],
        dateExamen: null,
        enCours: {
          mode: 'examen',
          theme: null,
          ids: trois.map((q) => q.id),
          index: 1,
          selections: [['a'], [], []],
          echeance: Date.now() + 12_000,
          journal: [{ id: 'ecluses-0001', juste: true, ms: 3_000 }],
          majLe: Date.now(),
        },
      }),
    );
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 2/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));

    const etat = JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? '{}');
    expect(etat.questions['ecluses-0001'].vues).toBe(1);
    expect(etat.questions['ecluses-0002'].vues).toBe(1);
  });

  it('propose de reprendre un examen laissé en plan', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        enCours: {
          mode: 'examen',
          theme: null,
          ids: trois.map((q) => q.id),
          index: 2,
          selections: [['a'], ['b'], []],
          echeance: Date.now() + 12_000,
          journal: [{ id: 'ecluses-0001', juste: true, ms: 3_000 }],
          majLe: Date.now(),
        },
      }),
    );
    render(<Quiz mode="examen" questions={trois} />);
    const reprendre = screen.getByRole('button', { name: /Reprendre à la question 3/ });
    fireEvent.click(reprendre);
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 3');
  });

  // Vu au simulateur le 22 décembre : l'écran de départ montre « Reprendre à
  // la question 9 », l'élève lit, l'échéance sauvegardée passe pendant ce
  // temps, et le bouton ouvrait la question 10 : la 9 comptée sans réponse.
  it('la question reprise garde ses vingt secondes même si on a attendu sur l’écran de départ', () => {
    vi.useFakeTimers();
    try {
      const t0 = new Date('2026-12-22T10:00:00Z').getTime();
      vi.setSystemTime(t0);
      localStorage.setItem(
        CLE_STOCKAGE,
        JSON.stringify({
          version: VERSION_STOCKAGE,
          questions: {},
          examens: [],
          dateExamen: null,
          enCours: {
            mode: 'examen',
            theme: null,
            ids: trois.map((q) => q.id),
            index: 1,
            selections: [['a'], [], []],
            echeance: t0 + 5_000,
            journal: [{ id: 'ecluses-0001', juste: true, ms: 3_000 }],
            majLe: t0,
          },
        }),
      );
      render(<Quiz mode="examen" questions={trois} />);
      vi.setSystemTime(t0 + 30_000);
      fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 2/ }));
      act(() => {
        vi.advanceTimersByTime(1_000);
      });
      expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
      expect(document.querySelector('.jeu__chrono')?.textContent).toMatch(/^19/);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('correction en entraînement', () => {
  it('annonce le verdict et le remonte dans le champ de vision', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

    const verdict = screen.getByRole('status');
    expect(verdict.textContent).toContain('Explication de ecluses-0001');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      behavior: 'smooth',
    });
  });

  it('remonte en haut de page au passage du résultat', () => {
    render(<Quiz mode="entrainement" questions={[question('ecluses-0001')]} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 700 });
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));
    // Sec : un défilement doux finissait le trajet après le saut du
    // navigateur, quand la page se raccourcit sous le score.
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });
});

describe('le défilement d’une question à l’autre', () => {
  // Le focus sur l'énoncé faisait défiler le navigateur jusqu'au titre, puis
  // la page se raccourcissait : un saut, puis une glissade.
  function poser(y: number, haut: number) {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { top: this.classList.contains('jeu') ? haut - y : 0, bottom: 0 } as DOMRect;
    });
  }

  it('remonte sec au haut du jeu, et le focus ne fait pas défiler', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    poser(800, 200);
    focus.mockClear();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(window.scrollTo).toHaveBeenCalledWith(0, 184);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('ne descend pas une page déjà en haut', () => {
    poser(0, 200);
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});

describe('le focus suit la question', () => {
  // L'épreuve est chronométrée : qui joue au clavier ou au lecteur d'écran ne
  // peut pas repartir du haut du document à chaque question. Le bouton qu'on
  // vient d'activer disparaît, et sans ce geste le focus retombe sur `body`.

  it('se pose sur l’énoncé dès que l’examen démarre', () => {
    render(<Quiz mode="examen" questions={trois} />);
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }));
  });

  it('suit le passage à la question suivante', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    const premier = screen.getByRole('heading', { level: 2 });
    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    const second = screen.getByRole('heading', { level: 2 });
    expect(second).not.toBe(premier);
    expect(document.activeElement).toBe(second);
  });

  it('dit où l’on en est, pour qui ne voit pas le compteur', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Question 1 sur 3.');
  });

  it('laisse l’entrée valider : l’énoncé n’est ni bouton ni lien', () => {
    // La garde `activable` du gestionnaire de touches s'efface devant un
    // BUTTON ou un A qui a le focus. Un titre n'en est pas un, donc Entrée
    // continue de valider au lieu de rejouer le bouton focalisé.
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(screen.getByRole('status')).toBeTruthy();
  });
});

describe('clavier', () => {
  it('coche par sa lettre et valide à l’entrée', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'b' });
    // « B » désigne la deuxième ligne de l'écran, pas la proposition d'identifiant
    // « b » : les propositions sont mélangées à l'affichage.
    const deuxieme = document.querySelectorAll('.propositions .proposition')[1]!;
    expect(deuxieme.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(screen.getByRole('status')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
  });

  it('ignore une lettre sans proposition', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'e' });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('button', { name: 'Valider' }).hasAttribute('disabled')).toBe(true);
  });

  it('valide à l’entrée même quand une proposition garde le focus', () => {
    // Chromium laisse le focus sur le bouton cliqué : sans exception, Entrée
    // décochait la réponse au lieu de valider.
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    const proposition = screen.getByRole('button', { name: /Première proposition/ });
    fireEvent.click(proposition);
    proposition.focus();
    fireEvent.keyDown(proposition, { key: 'Enter' });

    expect(screen.getByRole('status')).toBeTruthy();
    expect(proposition.getAttribute('aria-pressed')).toBe('true');
  });

  it('laisse le bouton qui a le focus faire son travail, sans doubler', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    const valider = screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ });
    valider.focus();
    fireEvent.keyDown(valider, { key: 'Enter' });
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 1');
  });
});

describe('la voie courte de l’écran de départ', () => {
  it('propose dix questions mêlées en second, sans toucher au bouton principal', () => {
    render(<Quiz mode="examen" questions={trois} />);
    const lien = screen.getByRole('link', { name: /dix questions/i });
    expect(lien.getAttribute('href')).toBe('/entrainement/melange');
    expect(lien.getAttribute('data-mesure')).toBe('depart-court');
    expect(lien.className).not.toContain('bouton--principal');
    expect(screen.getByRole('button', { name: /Commencer l’examen/ }).className).toContain('bouton--principal');
  });

  it('se tait quand un examen est à reprendre : il y a déjà deux boutons', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        enCours: {
          mode: 'examen',
          theme: null,
          ids: trois.map((q) => q.id),
          index: 1,
          selections: [['a'], [], []],
          echeance: Date.now() + 12_000,
          journal: [],
          graine: 1,
          majLe: Date.now(),
        },
      }),
    );
    render(<Quiz mode="examen" questions={trois} />);
    expect(screen.getByText(/Tu avais un examen en cours/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /dix questions/i })).toBeNull();
  });
});

describe('avant un premier examen sans révision', () => {
  const premiereLecon = { chemin: '/cours/balisage/balisage-lateral', nom: 'Le balisage latéral' };

  it('prévient, chiffre à l’appui, et montre la première leçon', () => {
    render(<Quiz mode="examen" questions={trois} premiereLecon={premiereLecon} />);
    expect(screen.getByText(/Tu n’as encore rien révisé/)).toBeTruthy();
    expect(screen.getByText(/autour de 20 sur 40/)).toBeTruthy();
    const lien = screen.getByRole('link', { name: /Le balisage latéral/ });
    expect(lien.getAttribute('href')).toBe('/cours/balisage/balisage-lateral');
    expect(lien.getAttribute('data-mesure')).toBe('examen-premiere-lecon');
    // Il prévient, il ne retient pas : l’examen reste à un clic.
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });

  it('porte, dans la barre, un second bouton vers dix questions, mesuré', () => {
    render(<Quiz mode="examen" questions={trois} premiereLecon={premiereLecon} />);
    const barre = document.querySelector('.jeu__actions--collant')!;
    const court = barre.querySelector('a')!;
    expect(court.textContent).toBe('Dix questions d’abord');
    expect(court.getAttribute('href')).toBe('/entrainement/melange');
    expect(court.getAttribute('data-mesure')).toBe('depart-court');
    expect(court.getAttribute('data-mesure-lieu')).toBe('bouton');
    expect(court.className).not.toContain('bouton--principal');
    expect(barre.querySelector('button')!.className).toContain('bouton--principal');
    // Le lien du texte cède la place au bouton : une seule voie courte à l’écran.
    expect(screen.queryByRole('link', { name: /dix questions mêlées/i })).toBeNull();
  });

  it('ne change rien à la barre hors du cas novice', () => {
    // Sans première leçon (l’app) : le lien du texte, un seul bouton.
    render(<Quiz mode="examen" questions={trois} />);
    expect(document.querySelectorAll('.jeu__actions--collant a')).toHaveLength(0);
    expect(screen.getByRole('link', { name: /dix questions mêlées/i })).toBeTruthy();
    cleanup();
    // Qui navigue ou repasse : même barre qu’avant.
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        profil: { prenom: '', motivations: [], phrase: '', depart: 'navigue', rythme: null, rempliLe: '2026-10-01' },
      }),
    );
    render(<Quiz mode="examen" questions={trois} premiereLecon={premiereLecon} />);
    expect(document.querySelectorAll('.jeu__actions--collant a')).toHaveLength(0);
    expect(screen.getByRole('link', { name: /dix questions mêlées/i })).toBeTruthy();
  });

  it('se tait dès qu’on a révisé quelque chose', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        lecons: { 'balisage-lateral': { faiteLe: '2026-10-03', bonnes: 3, total: 3 } },
      }),
    );
    render(<Quiz mode="examen" questions={trois} premiereLecon={premiereLecon} />);
    expect(screen.queryByText(/Tu n’as encore rien révisé/)).toBeNull();
  });

  it('se tait sur un entraînement', () => {
    render(<Quiz mode="entrainement" questions={trois} premiereLecon={premiereLecon} />);
    expect(screen.queryByText(/Tu n’as encore rien révisé/)).toBeNull();
  });

  it('ne contredit pas le questionnaire, qui envoie à l’examen qui navigue ou repasse', () => {
    for (const depart of ['navigue', 'repasse']) {
      localStorage.setItem(
        CLE_STOCKAGE,
        JSON.stringify({
          version: VERSION_STOCKAGE,
          questions: {},
          examens: [],
          dateExamen: null,
          profil: { prenom: '', motivations: [], phrase: '', depart, rythme: null, rempliLe: '2026-10-01' },
        }),
      );
      render(<Quiz mode="examen" questions={trois} premiereLecon={premiereLecon} />);
      expect(screen.queryByText(/Tu n’as encore rien révisé/)).toBeNull();
      cleanup();
    }
  });
});

describe('arrêt d’un examen en cours', () => {
  it('prévient de ce qui va se passer avant d’arrêter', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));

    expect(screen.getByText(/Il te reste 2 questions/)).toBeTruthy();
    expect(screen.getByText(/portera sur la seule que tu as jouée, pas sur 3/)).toBeTruthy();
  });

  it('rend la main sans rien casser si on renonce', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuer l’examen' }));
    expect(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ })).toBeTruthy();
  });

  it('note sur les questions jouées, pas sur les quarante', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));

    expect(screen.getByText(/Examen interrompu, 1 question jouée sur 3/)).toBeTruthy();
    expect(screen.queryByText(/Recalé/)).toBeNull();
  });

  it('n’inscrit pas un examen interrompu dans les examens passés', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));

    const etat = JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? '{}');
    expect(etat.examens).toEqual([]);
    // La question jouée compte quand même dans la progression. Le tirage est
    // aléatoire : on ne peut pas nommer laquelle, seulement qu'il y en a une.
    const vues = Object.values(etat.questions) as { vues: number }[];
    expect(vues).toHaveLength(1);
    expect(vues[0]!.vues).toBe(1);
    expect(etat.enCours).toBeNull();
  });

  it('n’inscrit qu’une fois un examen repris dans deux onglets', () => {
    const jouer = () => {
      for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    };
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    // Le second onglet s'ouvre pendant l'examen : il part de la même sauvegarde.
    const pendant = localStorage.getItem(CLE_STOCKAGE)!;
    jouer();
    const examens = JSON.parse(localStorage.getItem(CLE_STOCKAGE)!).examens;
    expect(examens).toHaveLength(1);
    cleanup();

    localStorage.setItem(CLE_STOCKAGE, pendant);
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Reprendre/ }));
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ ...JSON.parse(localStorage.getItem(CLE_STOCKAGE)!), examens }));
    jouer();
    expect(JSON.parse(localStorage.getItem(CLE_STOCKAGE)!).examens).toHaveLength(1);
  });

  it('inscrit un examen mené au bout', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    const etat = JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? '{}');
    expect(etat.examens).toHaveLength(1);
    expect(etat.examens[0].total).toBe(3);
  });
});

describe('la série du jour', () => {
  /** Une progression écrite dans le stockage, telle que le navigateur la garde. */
  function progression(questions: Record<string, unknown>, rythme: number | null = null) {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions,
        examens: [],
        dateExamen: null,
        enCours: null,
        profil: { prenom: '', motivations: [], phrase: '', depart: null, rythme, rempliLe: null },
      }),
    );
  }

  /** Une question réussie et reprogrammée loin devant : elle n'est pas due. */
  const rangee = {
    vues: 2, ratees: 0, derniereReussie: true, vueLe: '2026-09-01',
    succes: 4, dernierSuccesLe: '2026-09-01', revoirLe: '2099-01-01',
  };
  /** Une question ratée : due tout de suite. */
  const ratee = {
    vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-02',
    succes: 0, revoirLe: '2026-09-02',
  };

  it('joue ce qui est dû, et laisse dehors ce qui est reprogrammé plus tard', () => {
    progression({
      'ecluses-0001': rangee,
      'ecluses-0002': ratee,
      'ecluses-0003': rangee,
    });
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(screen.getByText('Énoncé de ecluses-0002')).toBeTruthy();
    expect(document.querySelector('.jeu__compteur')?.textContent).toBe('Question 1 sur 1');
  });

  it('complète avec des questions jamais vues quand la place reste', () => {
    progression({ 'ecluses-0002': ratee });
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(document.querySelector('.jeu__compteur')?.textContent).toBe('Question 1 sur 3');
  });

  it('borne la série au rythme choisi par le candidat', () => {
    progression({}, 2);
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(document.querySelector('.jeu__compteur')?.textContent).toBe('Question 1 sur 2');
  });

  it('dit qu’elle est faite de questions neuves quand rien n’est dû', () => {
    progression({ 'ecluses-0001': rangee });
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(screen.getByText(/Rien n’est dû aujourd’hui/).textContent).toBe(
      'Rien n’est dû aujourd’hui\u00a0: voilà 2 questions jamais vues, prises dans tes notions les plus fragiles.',
    );
  });

  it('ne dit rien de plus quand des questions sont dues', () => {
    progression({ 'ecluses-0002': ratee });
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(screen.queryByText(/Rien n’est dû aujourd’hui/)).toBeNull();
  });

  it('le dit franchement quand rien n’est dû aujourd’hui', () => {
    progression({
      'ecluses-0001': rangee,
      'ecluses-0002': rangee,
      'ecluses-0003': rangee,
    });
    render(<Quiz mode="entrainement" questions={trois} revoir />);
    expect(screen.getByText(/Rien à revoir aujourd’hui/)).toBeTruthy();
  });
});

describe('ce que la série raconte à la mesure', () => {
  function traceur() {
    const track = vi.fn();
    (window as unknown as { umami: { track: typeof track } }).umami = { track };
    return track;
  }

  afterEach(() => {
    delete (window as unknown as { umami?: unknown }).umami;
  });

  it('annonce le départ de l’examen, pas son affichage', () => {
    const track = traceur();
    render(<Quiz mode="examen" questions={trois} />);
    expect(track).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    expect(track).toHaveBeenCalledWith('examen-commence', { theme: undefined });
  });

  it('dit à quelle question l’examen a été quitté', () => {
    const track = traceur();
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));

    window.dispatchEvent(new Event('pagehide'));
    expect(track).toHaveBeenCalledWith('examen-abandonne', { rang: 2, total: 3, theme: undefined });

    // Un seul abandon par série, même si la page s’en va deux fois.
    window.dispatchEvent(new Event('pagehide'));
    expect(track.mock.calls.filter((c) => c[0] === 'examen-abandonne')).toHaveLength(1);
  });

  it('ne dit pas reçu un examen arrêté en route, même sans faute', () => {
    const track = traceur();
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));

    expect(track).toHaveBeenCalledWith('examen-termine', {
      bonnes: 1,
      erreurs: 0,
      total: 1,
      reussi: false,
      interrompu: true,
      absent: false,
    });
  });

  describe('la page passée en arrière-plan', () => {
    let cache = false;
    beforeEach(() => {
      cache = false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => cache });
    });
    afterEach(() => {
      delete (document as unknown as { hidden?: boolean }).hidden;
    });
    function masquer(valeur: boolean) {
      cache = valeur;
      document.dispatchEvent(new Event('visibilitychange'));
    }

    it('compte l’abandon dès que la page se cache, là où pagehide ne part pas', () => {
      const track = traceur();
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));

      masquer(true);
      expect(track).toHaveBeenCalledWith('examen-abandonne', { rang: 2, total: 3, theme: undefined });

      // La page qui se ferme ensuite ne compte pas une seconde fois.
      window.dispatchEvent(new Event('pagehide'));
      expect(track.mock.calls.filter((c) => c[0] === 'examen-abandonne')).toHaveLength(1);
    });

    it('dit le retour, pour que les abandons nets se lisent par soustraction', () => {
      const track = traceur();
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));

      masquer(true);
      masquer(false);
      expect(track).toHaveBeenCalledWith('examen-revenu', { rang: 1, total: 3, theme: undefined });

      // Revenu, il peut repartir : un nouvel abandon se compte.
      masquer(true);
      expect(track.mock.calls.filter((c) => c[0] === 'examen-abandonne')).toHaveLength(2);
    });

    it('marque absent un examen fini page cachée, que le chrono a mené seul au bout', () => {
      const track = traceur();
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));

      masquer(true);
      // Le chrono est une horloge murale : il passe les questions sans personne.
      for (let i = 0; i < trois.length; i += 1) {
        fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
      }

      expect(track).toHaveBeenCalledWith('examen-termine', expect.objectContaining({ absent: true }));
      expect(track.mock.calls.map((c) => c[0])).not.toContain('examen-revenu');
    });

    it('ne marque pas absent un examen fini après le retour', () => {
      const track = traceur();
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      masquer(true);
      masquer(false);
      for (let i = 0; i < trois.length; i += 1) {
        fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
      }
      expect(track).toHaveBeenCalledWith('examen-termine', expect.objectContaining({ absent: false }));
    });

    it('ne dit rien d’un retour qui n’a pas suivi d’abandon', () => {
      const track = traceur();
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      masquer(false);
      expect(track.mock.calls.map((c) => c[0])).not.toContain('examen-revenu');
    });
  });

  it('ne compte pas comme abandon une série allée au bout', () => {
    const track = traceur();
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < trois.length; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: /Valider/ }));
    }

    window.dispatchEvent(new Event('pagehide'));
    expect(track.mock.calls.map((c) => c[0])).not.toContain('examen-abandonne');
    expect(track).toHaveBeenCalledWith('examen-termine', {
      bonnes: 3,
      erreurs: 0,
      total: 3,
      reussi: true,
      interrompu: false,
      absent: false,
    });
  });
});

describe('le pavillon Q sur le résultat reçu', () => {
  const profilVide = () =>
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [], profil: null }),
    );

  it('se hisse quand l’examen blanc est reçu, avec la libre pratique dite', () => {
    profilVide();
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    const bloc = document.querySelector('.resultat--recu');
    expect(bloc).toBeTruthy();
    // Le score et le verdict sont dans le bloc : le mât les longe tous les deux.
    expect(bloc?.querySelector('.resultat__score')).toBeTruthy();
    expect(bloc?.querySelector('.resultat__verdict--reussi')).toBeTruthy();
    expect(screen.getByText(/Pavillon Q hissé : libre pratique\./)).toBeTruthy();
    expect(screen.getByText(/Code international des signaux/)).toBeTruthy();
  });

  it('reste à terre quand l’examen est recalé', () => {
    profilVide();
    const six = [question('a-1'), question('a-2'), question('a-3'), question('a-4'), question('a-5'), question('a-6')];
    render(<Quiz mode="examen" questions={six} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    // Six questions sans réponse : six erreurs, une de trop.
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    expect(screen.getByText(/Recalé/)).toBeTruthy();
    expect(document.querySelector('.resultat--recu')).toBeNull();
    expect(screen.queryByText(/libre pratique/)).toBeNull();
  });

  it('ne se hisse pas en entraînement, même sans faute', () => {
    profilVide();
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
      fireEvent.click(screen.getByRole('button', { name: /Question suivante|Voir le résultat/ }));
    }
    expect(document.querySelector('.resultat__score')).toBeTruthy();
    expect(document.querySelector('.resultat--recu')).toBeNull();
  });
});

describe('le rappel de la raison sur le résultat', () => {
  it('revient quand l’examen est recalé, avec l’écart au précédent', () => {
    const quatre = [question('a-1'), question('a-2'), question('a-3'), question('a-4'), question('a-5'), question('a-6')];
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [{ date: '2026-09-01', bonnes: 2, total: 6, reussi: false }],
        profil: { prenom: '', motivations: ['bateau'], phrase: '', depart: null, rythme: null, rempliLe: '2026-09-01' },
      }),
    );
    render(<Quiz mode="examen" questions={quatre} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    // Six questions sans réponse : six erreurs, recalé.
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    expect(screen.getByText(/Recalé/)).toBeTruthy();
    const rappel = document.querySelector('.resultat__rappel');
    expect(rappel?.textContent).toBe('Tu passes ce permis pour avoir ton bateau à toi, et la mer devant.');
    // Une phrase, pas un sur-titre au-dessus d'une citation.
    expect(document.querySelector('.rappel__amorce')).toBeNull();
    // La consigne mène là où les erreurs attendent.
    const consigne = screen.getByText(/Tes 6 erreurs sont dans/);
    expect(consigne.textContent).toBe(
      'Tes 6 erreurs sont dans ce que tu as raté, et elles reviennent dans ta série du jour jusqu’à ce que tu les tiennes.',
    );
    expect(screen.getByRole('link', { name: 'ce que tu as raté' }).getAttribute('href')).toBe('/profil/erreurs');
    // Deux examens peuvent dater du même jour : l'écart se dit par rapport au dernier.
    expect(screen.getByText(/Ton examen d’avant : 2 sur 6/).textContent).toContain('2 de moins que la dernière fois.');
  });

  it('ne double pas le point quand la phrase du candidat en porte un', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        enCours: null,
        enCoursSerie: null,
        lecons: {},
        activite: {},
        profil: { prenom: '', motivations: [], phrase: 'Emmener mon père pêcher.', depart: null, rythme: null, rempliLe: '2026-09-01' },
      }),
    );
    const six = ['a-1', 'a-2', 'a-3', 'a-4', 'a-5', 'a-6'].map((id) => question(id));
    render(<Quiz mode="examen" questions={six} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    // Six questions sans réponse : six erreurs, recalé, donc le rappel s'affiche.
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    expect(document.querySelector('.resultat__rappel')?.textContent).toBe('Tu passes ce permis pour Emmener mon père pêcher.');
  });

  it('se tait quand l’examen est reçu', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        profil: { prenom: '', motivations: ['bateau'], phrase: '', depart: null, rythme: null, rempliLe: '2026-09-01' },
      }),
    );
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    expect(screen.getByText(/Reçu/)).toBeTruthy();
    expect(screen.queryByText(/Tu passes ce permis pour/)).toBeNull();
  });
});

/**
 * La banque arrive maintenant par un JSON commun aux seize écrans de jeu, au
 * lieu d'être sérialisée dans chaque page. Le corps du jeu ne doit monter
 * qu'une fois qu'elle est là : son tirage, sa reprise et sa lecture de la
 * progression se font tous au montage, et un tableau qui arriverait après les
 * prendrait à froid.
 */
describe('la banque téléchargée', () => {
  function servir(questions: QuestionAffichable[], version = '1.10.2') {
    return vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ version, questions }),
    })) as unknown as typeof fetch;
  }

  it('tient la place avec une silhouette, puis monte le jeu', async () => {
    vi.stubGlobal('fetch', servir(trois));
    render(<Quiz mode="examen" source="/banque/1.10.2.json" />);

    // Rien de sonore ni de tournant : une question en creux, annoncée.
    expect(document.querySelector('.silhouette')).toBeTruthy();
    expect(screen.getByText('Chargement des questions.')).toBeTruthy();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy(),
    );
    expect(document.querySelector('.silhouette')).toBeNull();
  });

  describe('par thème', () => {
    const meteo = [question('meteo-0001', 'meteo'), question('meteo-0002', 'meteo')];
    const index = [
      { id: 'ecluses-0001', theme: 'ecluses' },
      { id: 'meteo-0001', theme: 'meteo' },
      { id: 'meteo-0002', theme: 'meteo' },
    ];
    /** Un serveur par adresse : une adresse absente répond 404. */
    function parAdresse(corps: Record<string, unknown>) {
      return vi.fn(async (url: string) =>
        url in corps
          ? { ok: true, status: 200, json: async () => corps[url] }
          : { ok: false, status: 404, json: async () => ({}) },
      ) as unknown as typeof fetch;
    }

    it('ne télécharge que le fichier du thème et l’index, pas la banque entière', async () => {
      const appel = parAdresse({
        '/banque/v/1.10.2/meteo.json': { version: '1.10.2', questions: meteo },
        '/banque/v/1.10.2/index.json': { version: '1.10.2', questions: index },
      });
      vi.stubGlobal('fetch', appel);
      render(
        <Quiz
          mode="entrainement"
          theme="meteo"
          source="/banque/v/1.10.2/meteo.json"
          sourceIndex="/banque/v/1.10.2/index.json"
          sourceRepli="/banque/v/1.10.2.json"
        />,
      );
      await waitFor(() => expect(screen.getByText(/Énoncé de meteo-0001/)).toBeTruthy());
      const urls = (appel as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0]);
      expect(urls.sort()).toEqual(['/banque/v/1.10.2/index.json', '/banque/v/1.10.2/meteo.json']);
    });

    it('retombe sur la banque entière quand le fichier du thème manque (hors ligne, premier lancement)', async () => {
      const entiere = [question('ecluses-0001', 'ecluses'), ...meteo];
      vi.stubGlobal('fetch', parAdresse({ '/banque/v/1.10.2.json': { version: '1.10.2', questions: entiere } }));
      render(
        <Quiz
          mode="entrainement"
          theme="meteo"
          source="/banque/v/1.10.2/meteo.json"
          sourceIndex="/banque/v/1.10.2/index.json"
          sourceRepli="/banque/v/1.10.2.json"
        />,
      );
      await waitFor(() => expect(screen.getByText(/Énoncé de meteo-0001/)).toBeTruthy());
      expect(screen.queryByText(/Énoncé de ecluses-0001/)).toBeNull();
    });

    it('joue sans l’index s’il manque : seuls les badges en pâtissent', async () => {
      vi.stubGlobal('fetch', parAdresse({ '/banque/v/1.10.2/meteo.json': { version: '1.10.2', questions: meteo } }));
      render(
        <Quiz
          mode="entrainement"
          theme="meteo"
          source="/banque/v/1.10.2/meteo.json"
          sourceIndex="/banque/v/1.10.2/index.json"
        />,
      );
      await waitFor(() => expect(screen.getByText(/Énoncé de meteo-0001/)).toBeTruthy());
    });

    it('affiche la panne si ni le thème ni le repli ne viennent', async () => {
      vi.stubGlobal('fetch', parAdresse({}));
      render(
        <Quiz mode="entrainement" theme="meteo" source="/banque/v/1.10.2/meteo.json" sourceRepli="/banque/v/1.10.2.json" />,
      );
      await waitFor(() => expect(screen.getByText(/Les questions ne sont pas arrivées/)).toBeTruthy());
    });
  });

  it('taille la part du thème dans la banque entière', async () => {
    const melange = [
      question('ecluses-0001', 'ecluses'),
      question('meteo-0001', 'meteo'),
      question('meteo-0002', 'meteo'),
    ];
    vi.stubGlobal('fetch', servir(melange));
    render(<Quiz mode="entrainement" source="/banque/1.10.2.json" theme="meteo" />);

    await waitFor(() => expect(screen.getByText(/Énoncé de meteo-0001/)).toBeTruthy());
    // La question d'un autre thème n'entre pas dans la série.
    expect(screen.queryByText(/Énoncé de ecluses-0001/)).toBeNull();
  });

  it('appelle bien l’URL qu’on lui donne, une seule fois', async () => {
    const appel = servir(trois);
    vi.stubGlobal('fetch', appel);
    render(<Quiz mode="examen" source="/banque/1.10.2.json" />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy(),
    );
    expect(appel).toHaveBeenCalledTimes(1);
    // Le second argument porte le signal d'abandon de l'échéance.
    expect(appel).toHaveBeenCalledWith('/banque/1.10.2.json', expect.anything());
  });

  it('ne va rien chercher quand les questions sont déjà là', () => {
    const appel = servir(trois);
    vi.stubGlobal('fetch', appel);
    render(<Quiz mode="examen" questions={trois} source="/banque/1.10.2.json" />);
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
    expect(appel).not.toHaveBeenCalled();
  });

  it('dit la coupure sans parler d’erreur, et réessaie', async () => {
    let tour = 0;
    const appel = vi.fn(async () => {
      tour += 1;
      if (tour === 1) throw new TypeError('réseau');
      return { ok: true, status: 200, json: async () => ({ version: '1.10.2', questions: trois }) };
    }) as unknown as typeof fetch;
    vi.stubGlobal('fetch', appel);
    render(<Quiz mode="examen" source="/banque/1.10.2.json" />);

    await waitFor(() =>
      expect(screen.getByText(/Les questions ne sont pas arrivées/)).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy(),
    );
  });

  it('renonce au bout de quinze secondes plutôt que de tourner sans fin', async () => {
    // Un réseau qui accepte la connexion et ne répond jamais — portail captif,
    // tunnel, mobile mort — ne rejette pas la promesse : sans échéance, la
    // silhouette bat indéfiniment et le candidat n'a même pas de bouton.
    vi.useFakeTimers();
    try {
      vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})) as unknown as typeof fetch);
      render(<Quiz mode="examen" source="/banque/v/1.10.2.json" />);
      expect(document.querySelector('.silhouette')).toBeTruthy();

      await act(async () => {
        vi.advanceTimersByTime(15_000);
      });
      expect(screen.getByText(/Les questions ne sont pas arrivées/)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('traite un 404 comme une coupure, pas comme une banque vide', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch,
    );
    render(<Quiz mode="examen" source="/banque/1.10.2.json" />);
    await waitFor(() =>
      expect(screen.getByText(/Les questions ne sont pas arrivées/)).toBeTruthy(),
    );
    // Surtout pas « Aucune question publiée », qui serait un mensonge.
    expect(screen.queryByText(/Aucune question publiée/)).toBeNull();
  });
});

/**
 * Le mélange des propositions.
 *
 * La banque range presque toujours la bonne réponse en premier : l'ordre du
 * fichier ne peut plus être celui de l'écran. Ce qui est vérifié ici est ce que
 * le mélange doit garantir au candidat — un ordre qui ne bouge pas sous ses
 * doigts, des lettres qui suivent l'écran, et une correction qui reste juste.
 */
const lignes = () => [...document.querySelectorAll<HTMLElement>('.propositions .proposition')];
const textes = () => lignes().map((n) => n.children[1]?.textContent ?? '');
const lettres = () => lignes().map((n) => n.querySelector('.proposition__lettre')?.textContent ?? '');

describe('mélange des propositions', () => {
  it('nomme les lignes dans l’ordre de l’écran, pas dans celui du fichier', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    expect(lettres()).toEqual(['A', 'B', 'C', 'D']);
    expect(lignes().map((n) => n.getAttribute('aria-keyshortcuts'))).toEqual(['A', 'B', 'C', 'D']);
  });

  it('ne déplace pas les propositions quand on coche et qu’on corrige', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    const depart = textes();
    fireEvent.click(lignes()[0]!);
    expect(textes()).toEqual(depart);
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(textes()).toEqual(depart);
  });

  it('change d’ordre d’une session à l’autre', () => {
    const ordres = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
      ordres.add(textes().join('|'));
      cleanup();
    }
    expect(ordres.size).toBeGreaterThan(1);
  });

  it('fait suivre le clavier la lettre affichée', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'b' });
    expect(lignes().map((n) => n.getAttribute('aria-pressed'))).toEqual([
      'false', 'true', 'false', 'false',
    ]);
  });

  it('corrige juste la bonne réponse, où qu’elle soit affichée', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(screen.getByText('Bonne réponse')).toBeTruthy();
  });

  it('garde le même ordre à la reprise d’un examen interrompu', () => {
    const enCours = {
      mode: 'examen',
      theme: null,
      ids: trois.map((q) => q.id),
      index: 0,
      selections: [[], [], []],
      echeance: Date.now() + 12_000,
      journal: [],
      graine: 4242,
      majLe: Date.now(),
    };
    const sauvegarde = JSON.stringify({
      version: VERSION_STOCKAGE,
      questions: {},
      examens: [],
      dateExamen: null,
      enCours,
    });

    const reprendre = () => {
      localStorage.setItem(CLE_STOCKAGE, sauvegarde);
      render(<Quiz mode="examen" questions={trois} />);
      fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 1/ }));
      const ordre = textes();
      cleanup();
      return ordre;
    };

    // Deux retours sur le même examen sauvegardé : les propositions ne bougent
    // pas. Sans la graine dans la sauvegarde, elles seraient redistribuées.
    expect(reprendre()).toEqual(reprendre());
  });

  it('revoit les questions dans l’ordre où elles ont été jouées', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    const joue = textes();
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Revoir les 3 questions' }));
    const premiere = document.querySelector('.revue__item');
    const revus = [...premiere!.querySelectorAll('.proposition')].map(
      (n) => n.children[1]?.textContent ?? '',
    );
    expect(revus).toEqual(joue);
  });
});

describe('entraînement sur une notion', () => {
  function servir(questions: QuestionAffichable[]) {
    return vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ version: '1.10.2', questions }),
    })) as unknown as typeof fetch;
  }

  const laterale = question('balisage-0001', 'balisage', ['a'], 'balisage-lateral');
  const cardinale = question('balisage-0002', 'balisage', ['a'], 'balisage-cardinal');

  it('ne joue que les questions de la notion, et se nomme par elle', async () => {
    vi.stubGlobal('fetch', servir([laterale, cardinale]));
    render(
      <Quiz
        mode="entrainement"
        source="/banque/1.10.2.json"
        theme="balisage"
        notion={{ code: 'balisage-lateral', nom: 'Marques latérales' }}
      />,
    );

    await waitFor(() => expect(screen.getByText(/Énoncé de balisage-0001/)).toBeTruthy());
    expect(screen.queryByText(/Énoncé de balisage-0002/)).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Entraînement, Marques latérales');
  });

  it('propose, au bout de la série de la notion, d’en jouer une autre', async () => {
    vi.stubGlobal('fetch', servir([laterale]));
    render(
      <Quiz
        mode="entrainement"
        source="/banque/1.10.2.json"
        theme="balisage"
        notion={{ code: 'balisage-lateral', nom: 'Marques latérales' }}
      />,
    );

    await waitFor(() => expect(screen.getByText(/Énoncé de balisage-0001/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));

    expect(screen.getByRole('button', { name: 'Encore 1' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Changer de thème' })).toBeTruthy();
  });
});

describe('de la question ratée à la leçon', () => {
  const laterale = question('balisage-0001', 'balisage', ['a'], 'balisage-lateral');
  const sansNotion = question('balisage-0002', 'balisage', ['a']);

  function rater() {
    fireEvent.click(screen.getByRole('button', { name: 'Deuxième proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
  }

  it('mène à la leçon sous un verdict raté, et garde le chemin du retour', () => {
    render(<Quiz mode="entrainement" questions={[laterale]} theme="balisage" />);
    rater();
    const lien = screen.getByRole('link', { name: /La leçon/ });
    expect(lien.getAttribute('href')).toBe(
      '/cours/balisage/balisage-lateral?retour=%2Fentrainement%2Fbalisage',
    );
  });

  it('ne dit rien sous une bonne réponse, ni sans notion', () => {
    render(<Quiz mode="entrainement" questions={[laterale]} theme="balisage" />);
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(screen.queryByRole('link', { name: /La leçon/ })).toBeNull();

    cleanup();
    render(<Quiz mode="entrainement" questions={[sansNotion]} theme="balisage" />);
    rater();
    expect(screen.queryByRole('link', { name: /La leçon/ })).toBeNull();
  });

  it('mène aussi à la leçon depuis la revue d’un examen, et ramène aux erreurs', () => {
    render(<Quiz mode="examen" questions={[laterale]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Deuxième proposition' }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Revoir mon erreur' }));

    expect(screen.getByRole('link', { name: /La leçon/ }).getAttribute('href')).toBe(
      '/cours/balisage/balisage-lateral?retour=%2Fprofil%2Ferreurs',
    );
  });
});

describe('la série reprise là où on l’a laissée', () => {
  const deux = [question('balisage-0001', 'balisage', ['a'], 'balisage-lateral'), question('balisage-0002', 'balisage')];

  it('propose de reprendre l’entraînement quitté pour une leçon', () => {
    render(<Quiz mode="entrainement" questions={deux} theme="balisage" />);
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');

    // On part lire la leçon : la page est quittée, l'écran remonte au retour.
    cleanup();
    render(<Quiz mode="entrainement" questions={deux} theme="balisage" />);
    fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 2/ }));
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
    // La réponse déjà donnée ne se recompte pas dans la progression.
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    const etat = JSON.parse(localStorage.getItem(CLE_STOCKAGE) ?? '{}');
    expect(etat.questions['balisage-0001'].vues).toBe(1);
  });

  it('ne mélange pas la série d’un thème avec celle d’un autre, ni avec l’examen', () => {
    render(<Quiz mode="entrainement" questions={deux} theme="balisage" />);
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));

    cleanup();
    render(<Quiz mode="entrainement" questions={deux} theme="feux-marques" />);
    expect(screen.queryByRole('button', { name: /Reprendre/ })).toBeNull();

    cleanup();
    render(<Quiz mode="examen" questions={deux} />);
    expect(screen.queryByRole('button', { name: /Reprendre/ })).toBeNull();
  });
});

describe('le temps, au résultat de l’examen', () => {
  it('dit les questions restées sans réponse faute de temps', async () => {
    vi.useFakeTimers();
    try {
      render(<Quiz mode="examen" questions={[question('ecluses-0001')]} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      await act(async () => {
        vi.advanceTimersByTime(21_000);
      });
      expect(document.querySelector('.resultat__temps')?.textContent).toContain(
        '1 question sans réponse\u00a0: les vingt secondes sont passées avant toi.',
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('dit la question retenue au buzzer sur ce qui était coché, sans la dire sans réponse', async () => {
    vi.useFakeTimers();
    try {
      render(<Quiz mode="examen" questions={[question('ecluses-0001')]} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
      await act(async () => {
        vi.advanceTimersByTime(21_000);
      });
      expect(document.querySelector('.resultat__score')?.textContent).toBe('1 / 1');
      const temps = document.querySelector('.resultat__temps')?.textContent ?? '';
      expect(temps).toContain(
        '1 question retenue telle que tu l’avais cochée : les vingt secondes sont passées avant ton clic. ' +
          'À l’épreuve aussi, c’est ce qui est coché à ce moment-là qui compte.',
      );
      expect(temps).not.toContain('sans réponse');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ne parle pas de temps quand tout a été répondu à l’aise', () => {
    render(<Quiz mode="examen" questions={[question('ecluses-0001')]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    expect(screen.queryByText(/sans réponse/)).toBeNull();
    expect(screen.queryByText(/dernière seconde/)).toBeNull();
  });

  it('ne parle pas de temps en entraînement, où il n’y a pas de chrono', () => {
    render(<Quiz mode="entrainement" questions={[question('ecluses-0001')]} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));
    expect(screen.queryByText(/les vingt secondes sont passées/)).toBeNull();
  });
});

describe('l’examen gardé question par question', () => {
  it('inscrit les questions dans l’ordre joué, avec ce qui était coché', () => {
    render(<Quiz mode="examen" questions={[question('ecluses-0001')]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Deuxième proposition' }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    const [examen] = JSON.parse(localStorage.getItem(CLE_STOCKAGE)!).examens;
    expect(examen.detail.reponses).toEqual([['ecluses-0001', 'b']]);
    expect(typeof examen.detail.graine).toBe('number');
  });
});

describe('le geste suivant, au résultat de l’examen sur le site', () => {
  /** Trois questions : la première juste, les autres selon `reponses`. */
  function finir(reponses: (string | null)[]) {
    lancerExamen();
    for (const texte of reponses) {
      if (texte) fireEvent.click(screen.getByRole('button', { name: texte }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
  }

  it('propose d’abord de revoir les erreurs, puis de refaire un examen', () => {
    finir(['Première proposition', null, null]);
    const erreurs = screen.getByRole('button', { name: 'Revoir mes 2 erreurs' });
    expect(erreurs.className).toContain('bouton--principal');
    expect(erreurs.getAttribute('aria-expanded')).toBe('false');
    const refaire = screen.getByRole('link', { name: 'Refaire un examen' });
    expect(refaire.getAttribute('href')).toBe('/examen');
    expect(refaire.className).not.toContain('bouton--principal');
    expect(screen.queryByRole('link', { name: 'Recommencer' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Accueil' }).className).toContain('bouton--discret');

    fireEvent.click(erreurs);
    expect(document.querySelectorAll('.revue__item')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Masquer mes erreurs' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('garde la revue entière à un clic, plus discrète', () => {
    finir(['Première proposition', null, null]);
    const toutes = screen.getByRole('button', { name: 'Revoir les 3 questions' });
    expect(toutes.className).not.toContain('bouton--principal');
    fireEvent.click(toutes);
    expect(document.querySelectorAll('.revue__item')).toHaveLength(3);
    expect(toutes.getAttribute('aria-expanded')).toBe('true');
  });

  it('dit « mon erreur » quand il n’y en a qu’une', () => {
    finir(['Première proposition', 'Première proposition', null]);
    expect(screen.getByRole('button', { name: 'Revoir mon erreur' })).toBeTruthy();
  });

  it('sans erreur, met « Refaire un examen » devant et garde la revue en second', () => {
    finir(['Première proposition', 'Première proposition', 'Première proposition']);
    expect(screen.queryByRole('button', { name: /mes .*erreurs|mon erreur/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Revoir les questions' }).className).not.toContain('bouton--principal');
    expect(screen.getByRole('link', { name: 'Refaire un examen' }).className).toContain('bouton--principal');
  });

  it('mène chaque thème du résultat à son entraînement, par son nom', () => {
    finir([null, null, null]);
    const lien = screen.getByRole('link', { name: nomDuTheme('ecluses') });
    expect(lien.getAttribute('href')).toBe('/entrainement/ecluses');
    expect(lien.closest('.parTheme li')).toBeTruthy();
    // La note reste du texte : le lien porte le nom, pas le score.
    expect(lien.textContent).not.toContain('/');
  });
});

describe('la fiche de révision proposée au verdict de l’examen', () => {
  function finir(reponses: (string | null)[]) {
    lancerExamen();
    for (const texte of reponses) {
      if (texte) fireEvent.click(screen.getByRole('button', { name: texte }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
  }
  const fiche = () => document.querySelector<HTMLAnchorElement>('[data-mesure="verdict-fiches"]');

  it('propose le PDF du thème où il y a le plus d’erreurs, et le mesure', () => {
    finir(['Première proposition', null, null]);
    const lien = fiche()!;
    expect(lien).toBeTruthy();
    expect(lien.getAttribute('href')).toBe('/fiches-revision/ecluses.pdf');
    expect(lien.getAttribute('data-mesure-theme')).toBe('ecluses');
    expect(lien.getAttribute('target')).toBe('_blank');
    expect(lien.getAttribute('rel')).toBe('noopener');
    const phrase = lien.closest('.resultat__fiche')!;
    expect(phrase.textContent).toContain(nomDuTheme('ecluses'));
    expect(phrase.textContent).toContain('2 erreurs');
    expect(lien.textContent).toBe('Prendre sa fiche de révision en PDF');
  });

  it('reste hors du bloc du verdict, où se hisse le pavillon Q', () => {
    // Reçu avec deux erreurs : le pavillon est hissé, la fiche n'y touche pas.
    finir(['Première proposition', null, null]);
    expect(document.querySelector('.resultat--recu')).toBeTruthy();
    expect(fiche()!.closest('.resultat--recu')).toBeNull();
  });

  it('dit « une erreur » au singulier', () => {
    finir(['Première proposition', 'Première proposition', null]);
    expect(fiche()!.closest('.resultat__fiche')!.textContent).toContain('1 erreur');
    expect(fiche()!.closest('.resultat__fiche')!.textContent).not.toContain('1 erreurs');
  });

  it('se tait sans erreur', () => {
    finir(['Première proposition', 'Première proposition', 'Première proposition']);
    expect(fiche()).toBeNull();
  });

  it('se tait en entraînement', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
      fireEvent.click(screen.getByRole('button', { name: /Question suivante|Voir le résultat/ }));
    }
    expect(document.querySelector('.resultat__score')).toBeTruthy();
    expect(fiche()).toBeNull();
  });
});

describe('la revue dit ce que le candidat a coché', () => {
  /** La marque écrite sur la proposition qui porte ce texte, dans un article. */
  function marque(article: Element, texte: string) {
    const ligne = [...article.querySelectorAll('.proposition')].find((n) => n.children[1]?.textContent === texte);
    return ligne?.querySelector('.proposition__marque')?.textContent ?? null;
  }

  const deuxBonnes = question('ecluses-0001', 'ecluses', ['a', 'b']);
  const une = question('ecluses-0002');
  const sansReponse = question('ecluses-0003');

  function revoir(coches: string[][]) {
    render(<Quiz mode="examen" questions={[deuxBonnes, une, sansReponse]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    // L'ordre du tirage est aléatoire : on coche selon l'énoncé affiché.
    for (let i = 0; i < 3; i++) {
      const enonce = screen.getByRole('heading', { level: 2 }).textContent ?? '';
      const id = ['ecluses-0001', 'ecluses-0002', 'ecluses-0003'].find((x) => enonce.includes(x))!;
      const rang = Number(id.slice(-1)) - 1;
      for (const texte of coches[rang] ?? []) fireEvent.click(screen.getByRole('button', { name: texte }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Revoir les 3 questions' }));
    const articles = [...document.querySelectorAll('.revue__item')];
    return (id: string) => articles.find((a) => a.textContent?.includes(`Énoncé de ${id}`))!;
  }

  it('dit la case juste cochée, la bonne oubliée, et ce qu’il en manquait', () => {
    const article = revoir([['Première proposition'], ['Deuxième proposition'], []]);
    const double = article('ecluses-0001');
    expect(marque(double, 'Première proposition')).toBe('ta réponse, juste');
    expect(marque(double, 'Deuxième proposition')).toBe('bonne réponse, oubliée');
    expect(double.querySelector('.discret')?.textContent).toBe('Il fallait deux réponses, tu en as coché une.');

    const fausse = article('ecluses-0002');
    expect(marque(fausse, 'Deuxième proposition')).toBe('ta réponse');
    expect(marque(fausse, 'Première proposition')).toBe('bonne réponse, oubliée');
    expect(fausse.textContent).not.toContain('Il fallait deux réponses');

    // Rien de coché : rien d'oublié, la bonne réponse se dit simplement.
    expect(marque(article('ecluses-0003'), 'Première proposition')).toBe('bonne réponse');
  });

  it('dit la case juste d’une question réussie, et le rang sans tiret', () => {
    const article = revoir([['Première proposition', 'Deuxième proposition'], ['Première proposition'], []]);
    const reussie = article('ecluses-0002');
    expect(marque(reussie, 'Première proposition')).toBe('ta réponse, juste');
    const rang = article('ecluses-0003').querySelector('.revue__rang')?.textContent ?? '';
    expect(rang).toMatch(new RegExp(`^Question \\d sur 3, ${nomDuTheme('ecluses')}, ratée$`));
    expect(reussie.querySelector('.revue__rang')?.textContent).not.toContain('ratée');
    expect(document.querySelector('.revue')?.textContent).not.toContain('—');
  });
});

/** Un examen de trois questions, lancé depuis l'écran de départ. */
function lancerExamen() {
  render(<Quiz mode="examen" questions={trois} />);
  fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
}

describe('la ligne vers l’app, au verdict de l’examen', () => {
  const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
  const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36';
  const finir = () => {
    lancerExamen();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
  };
  const ligne = () => screen.queryByRole('link', { name: /Révise aussi hors ligne avec l’app/ });

  it('sur un iPhone, sous les boutons, vers l’App Store, mesurée', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(iPhone);
    finir();
    const lien = ligne()!;
    expect(lien.getAttribute('href')).toBe(lienAppStore('site-verdict'));
    expect(lien.getAttribute('data-mesure')).toBe('verdict-app-store');
    expect(lien.className).not.toContain('bouton');
    const actions = document.querySelector('.jeu__actions')!;
    expect(actions.contains(lien)).toBe(false);
    expect(actions.compareDocumentPosition(lien) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('sur Android, rien', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(android);
    finir();
    expect(screen.getByText(/Examen blanc terminé/)).toBeTruthy();
    expect(ligne()).toBeNull();
  });

  it('dans l’app, rien, même sur un iPhone', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(iPhone);
    cible.app = true;
    try {
      finir();
      expect(ligne()).toBeNull();
    } finally {
      cible.app = false;
    }
  });

  it('après un examen arrêté avant la première réponse, rien', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(iPhone);
    lancerExamen();
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));
    expect(ligne()).toBeNull();
  });
});

describe('le plein écran de la série, dans l’app', () => {
  beforeEach(() => vi.mocked(modeConcentration).mockClear());

  it('ne cache rien avant le départ de l’examen', () => {
    render(<Quiz mode="examen" questions={trois} />);
    expect(modeConcentration).not.toHaveBeenCalled();
  });

  it('cache la barre au départ et la rend au résultat', () => {
    lancerExamen();
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, true]]);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    expect(screen.getByText(/Examen blanc terminé/)).toBeTruthy();
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, true], [false]]);
  });

  it('rend la barre à l’arrêt', () => {
    lancerExamen();
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    // La confirmation ne sort pas du plein écran : on est encore dans l'épreuve.
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, true]]);
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, true], [false]]);
  });

  it('rend la barre quand l’écran s’en va en pleine série', () => {
    const { unmount } = render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    // L'entraînement n'a pas d'écran de départ : la série court dès l'ouverture.
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, false]]);
    unmount();
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, false], [false]]);
  });

  it('rend la barre quand on suit un lien en pleine série', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, false], [false]]);
  });

  it('cache la barre à la reprise d’un examen laissé en plan', () => {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE,
        questions: {},
        examens: [],
        dateExamen: null,
        enCours: {
          mode: 'examen',
          theme: null,
          ids: trois.map((q) => q.id),
          index: 1,
          selections: [['a'], [], []],
          echeance: Date.now() + 12_000,
          journal: [{ id: 'ecluses-0001', juste: true, ms: 3_000 }],
          majLe: Date.now(),
        },
      }),
    );
    render(<Quiz mode="examen" questions={trois} />);
    expect(modeConcentration).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 2/ }));
    expect(vi.mocked(modeConcentration).mock.calls).toEqual([[true, true]]);
  });
});

/** Dans l'app, « Valider et passer » reste grisé tant que rien n'est coché. */
const repondreFaux = () => fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));

describe('l’écran de jeu dans l’app', () => {
  beforeEach(() => {
    cible.app = true;
    vi.mocked(vibrer).mockClear();
    vi.mocked(partager).mockClear();
  });
  afterEach(() => {
    cible.app = false;
  });

  it('ouvre l’examen sur un titre court, sans aide clavier', () => {
    render(<Quiz mode="examen" questions={trois} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Examen blanc');
    expect(screen.queryByText(/Au clavier/)).toBeNull();
    expect(screen.queryByText(/Retour à l’accueil/)).toBeNull();
    // Les règles de l'épreuve restent : elles servent.
    expect(screen.getByText(/erreurs admises\./)).toBeTruthy();
  });

  it('montre « 1 / 3 » sans le dire deux fois au lecteur d’écran', () => {
    lancerExamen();
    const compteur = document.querySelector('.jeu__compteur');
    expect(compteur?.textContent).toBe('1 / 3');
    expect(compteur?.getAttribute('aria-hidden')).toBe('true');
    // Le numéro reste dit une fois, en tête de l'énoncé.
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Question 1 sur 3.');
  });

  it('monte un verdict juste en panneau, « Continuer » dans le même bloc', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

    const pied = document.querySelector('.jeu__pied');
    const verdict = screen.getByRole('status');
    expect(pied?.contains(verdict)).toBe(true);
    // Le mot est écrit : la couleur seule ne dit jamais le verdict.
    expect(verdict.querySelector('.verdict__titre')?.textContent).toBe('Juste');
    expect(pied?.contains(screen.getByRole('button', { name: 'Continuer' }))).toBe(true);
    // Le panneau est déjà dans le champ : rien ne défile sous le pouce.
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it('écrit « Faux » sur un verdict raté', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(screen.getByRole('status').querySelector('.verdict__titre')?.textContent).toBe('Faux');
  });

  it('donne au résultat le geste suivant : les erreurs, puis refaire, puis partager', () => {
    lancerExamen();
    for (let i = 0; i < 3; i++) {
      repondreFaux();
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    expect(screen.getByRole('button', { name: 'Refaire un examen' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Accueil' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Partager' }));
    expect(partager).toHaveBeenCalledTimes(1);

    // Trois fausses : trois lignes « Faux » au récapitulatif, et
    // chacune s'ouvre sur sa revue.
    const lignes = document.querySelectorAll<HTMLButtonElement>('.recap__ligne');
    expect(lignes).toHaveLength(3);
    expect(document.querySelectorAll('.recap__marque--faux')).toHaveLength(3);
    fireEvent.click(lignes[0]!);
    expect(document.querySelectorAll('.revue__item')).toHaveLength(1);
    // Les onglets portent la navigation : le thème reste un nom, pas un lien.
    expect(screen.queryByRole('link', { name: nomDuTheme('ecluses') })).toBeNull();
  });

  it('fait sentir un examen reçu', async () => {
    lancerExamen();
    for (let i = 0; i < 3; i++) {
      repondreFaux();
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    // Trois erreurs, sous les cinq admises : reçu. L'haptique attend la
    // frame qui peint le verdict.
    await waitFor(() => expect(vibrer).toHaveBeenCalledWith('reussi'));
    // Pendant l'épreuve, aucun verdict question par question, pas même au son.
    expect(vibrer).not.toHaveBeenCalledWith('juste');
    expect(vibrer).not.toHaveBeenCalledWith('faux');
  });

  it('fait sentir un examen recalé', async () => {
    const six = Array.from({ length: 6 }, (_, i) => question(`ecluses-000${i + 1}`));
    render(<Quiz mode="examen" questions={six} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < 6; i++) {
      repondreFaux();
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    // Six fausses : une de trop.
    expect(screen.getByText(/Recalé/)).toBeTruthy();
    await waitFor(() => expect(vibrer).toHaveBeenCalledWith('echoue'));
  });

  it('ne fait rien sentir d’un examen interrompu', async () => {
    lancerExamen();
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter et voir le résultat' }));
    await new Promise((fini) => requestAnimationFrame(fini));
    expect(vibrer).not.toHaveBeenCalledWith('echoue');
    expect(vibrer).not.toHaveBeenCalledWith('reussi');
  });

  it('fait entendre la fin d’une série menée au bout', () => {
    render(<Quiz mode="entrainement" questions={[question('ecluses-0001')]} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(vibrer).toHaveBeenCalledWith('juste');
    expect(vibrer).not.toHaveBeenCalledWith('fin-serie');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(vibrer).toHaveBeenCalledWith('fin-serie');
  });

  it('ne propose ni partage ni revue d’erreurs au bout d’une série sans faute', () => {
    render(<Quiz mode="entrainement" questions={[question('ecluses-0001')]} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(screen.queryByRole('button', { name: 'Revoir mes erreurs' })).toBeNull();
    const refaire = screen.getByRole('button', { name: 'Encore 1' });
    expect(refaire.className).toContain('bouton--principal');
    expect(screen.queryByRole('button', { name: 'Partager' })).toBeNull();
  });
});

/**
 * Ce qui casse hors du laboratoire (lot 5 du plan impeccable).
 *
 * Un visuel absent du cache — 404 sur `/visuels/` — laissait une image cassée
 * et son `alt` nu, sans un mot ; deux onglets sur le même examen laissaient le
 * second proposer une reprise que le premier avait déjà finie.
 */
describe('hors du laboratoire', () => {
  it('remplace un visuel qui ne charge pas par sa description, et le dit', () => {
    const avecVisuel: QuestionAffichable = {
      ...question('ecluses-0001'),
      visuel: { fichier: 'ecluses/acces-vert-isole.svg', alt: 'Un feu vert isolé allumé.', credit: 'code' },
    };
    render(<Quiz mode="entrainement" questions={[avecVisuel]} />);
    const img = document.querySelector('img.jeu__visuel');
    expect(img).toBeTruthy();
    fireEvent.error(img!);
    expect(document.querySelector('img.jeu__visuel')).toBeNull();
    expect(screen.getByText('Un feu vert isolé allumé.')).toBeTruthy();
    expect(screen.getByText(/Visuel introuvable/)).toBeTruthy();
  });

  it('ne garde pas un visuel absent d’une question à l’autre', () => {
    const premiere: QuestionAffichable = {
      ...question('ecluses-0001'),
      visuel: { fichier: 'ecluses/manquant.svg', alt: 'Premier visuel.', credit: 'code' },
    };
    const seconde: QuestionAffichable = {
      ...question('ecluses-0002'),
      visuel: { fichier: 'ecluses/present.svg', alt: 'Second visuel.', credit: 'code' },
    };
    render(<Quiz mode="entrainement" questions={[premiere, seconde]} />);
    fireEvent.error(document.querySelector('img.jeu__visuel')!);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(screen.getByRole('button', { name: 'Question suivante' }));
    expect(document.querySelector('img.jeu__visuel')?.getAttribute('alt')).toBe('Second visuel.');
    expect(screen.queryByText(/Visuel introuvable/)).toBeNull();
  });

  function etatAvecEnCours(index: number) {
    return JSON.stringify({
      version: VERSION_STOCKAGE,
      questions: {},
      examens: [],
      dateExamen: null,
      enCours: {
        mode: 'examen',
        theme: null,
        ids: trois.map((q) => q.id),
        index,
        selections: [['a'], [], []],
        echeance: Date.now() + 12_000,
        journal: [{ id: 'ecluses-0001', juste: true, ms: 3_000 }],
        majLe: Date.now(),
      },
    });
  }

  function autreOnglet(nouvelEtat: string | null) {
    if (nouvelEtat === null) localStorage.removeItem(CLE_STOCKAGE);
    else localStorage.setItem(CLE_STOCKAGE, nouvelEtat);
    window.dispatchEvent(new StorageEvent('storage', { key: CLE_STOCKAGE, newValue: nouvelEtat, storageArea: localStorage }));
  }

  it('retire la reprise quand un autre onglet a fini l’examen', () => {
    localStorage.setItem(CLE_STOCKAGE, etatAvecEnCours(1));
    render(<Quiz mode="examen" questions={trois} />);
    expect(screen.getByRole('button', { name: /Reprendre à la question 2/ })).toBeTruthy();

    act(() => autreOnglet(JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [], dateExamen: null, enCours: null })));

    expect(screen.queryByRole('button', { name: /Reprendre/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });

  it('suit la question où l’autre onglet en est', () => {
    localStorage.setItem(CLE_STOCKAGE, etatAvecEnCours(1));
    render(<Quiz mode="examen" questions={trois} />);
    act(() => autreOnglet(etatAvecEnCours(2)));
    expect(screen.getByRole('button', { name: /Reprendre à la question 3/ })).toBeTruthy();
  });

  it('n’écoute plus les autres onglets une fois l’examen lancé', () => {
    // L'examen d'avant, lu au montage, est ce que le résultat compare : si
    // l'écran relisait encore le stockage après le lancement, il comparerait
    // à ce que l'autre onglet vient d'écrire.
    const avant = JSON.parse(etatAvecEnCours(1));
    avant.examens = [{ date: '2026-09-01', bonnes: 30, total: 40, reussi: false }];
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(avant));
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 2/ }));

    const ailleurs = { ...avant, enCours: null, examens: [{ date: '2026-09-02', bonnes: 10, total: 40, reussi: false }] };
    act(() => autreOnglet(JSON.stringify(ailleurs)));

    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    expect(screen.getByText(/Ton examen d’avant : 30 sur 40/)).toBeTruthy();
  });
});

/**
 * Le son des signaux (lot H). Une frise de `sons/` porte son bouton
 * « Écouter le signal » juste dessous, en entraînement comme en examen blanc ;
 * aucun autre visuel n'en a. Le bouton arrive en `import()`, d'où l'attente.
 */
describe('le son des signaux', () => {
  beforeEach(() => {
    vi.stubGlobal('AudioContext', class { resume() { return Promise.resolve(); } });
  });
  afterEach(() => vi.unstubAllGlobals());

  const coude = (id = 'signaux-0018'): QuestionAffichable => ({
    ...question(id, 'signaux'),
    visuel: { fichier: 'sons/coude.svg', alt: 'Un son prolongé au sifflet.', credit: 'code' },
  });

  it('pose le bouton sous la frise, en entraînement', async () => {
    render(<Quiz mode="entrainement" questions={[coude()]} />);
    const bouton = await screen.findByRole('button', { name: 'Écouter le signal, 5 secondes' }, { timeout: 5000 });
    expect(bouton.parentElement?.previousElementSibling?.matches('img.jeu__visuel')).toBe(true);
  });

  it('le pose aussi en examen blanc', async () => {
    render(<Quiz mode="examen" questions={[coude('signaux-0001'), coude('signaux-0002'), coude('signaux-0003')]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    expect(await screen.findByRole('button', { name: 'Écouter le signal, 5 secondes' }, { timeout: 5000 })).toBeTruthy();
  });

  it('Entrée valide même quand le bouton du signal a gardé le focus', async () => {
    // Chromium laisse le focus au bouton après un clic souris : Entrée relançait
    // ou coupait le son au lieu de valider, et l'examen perdait des secondes.
    render(<Quiz mode="entrainement" questions={[coude()]} />);
    const bouton = await screen.findByRole('button', { name: 'Écouter le signal, 5 secondes' }, { timeout: 5000 });
    bouton.focus();
    fireEvent.keyDown(bouton, { key: 'a' });
    const entree = fireEvent.keyDown(bouton, { key: 'Enter' });
    expect(entree).toBe(false);
    expect(screen.getByRole('button', { name: 'Question suivante' })).toBeTruthy();
  });

  it("n'en pose aucun sous un autre visuel", async () => {
    render(<Quiz mode="entrainement" questions={[{
      ...question('ecluses-0001'),
      visuel: { fichier: 'ecluses/acces-vert-isole.svg', alt: 'Un feu vert isolé allumé.', credit: 'code' },
    }]} />);
    await act(async () => {});
    expect(document.querySelector('.signal-ecoute-lieu')).toBeNull();
    expect(screen.queryByRole('button', { name: /Écouter le signal/ })).toBeNull();
  });
});

describe('« Passer » en examen blanc, sur le site comme dans l’app', () => {
  afterEach(() => {
    cible.app = false;
  });

  for (const app of [false, true]) {
    it(`${app ? 'dans l’app' : 'sur le site'} : rien coché, le bouton dit « Passer » et saute la question sans réponse`, () => {
      cible.app = app;
      lancerExamen();
      const passer = screen.getByRole('button', { name: 'Passer' });
      expect(passer.hasAttribute('disabled')).toBe(false);
      fireEvent.click(passer);
      expect(document.querySelector('.jeu__compteur')?.textContent).toContain('2');
      // Une case cochée, et il redevient « Valider et passer ».
      repondreFaux();
      expect(screen.getByRole('button', { name: 'Valider et passer' }).hasAttribute('disabled')).toBe(false);
      fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));
      expect(screen.getByRole('button', { name: 'Passer' })).toBeTruthy();
    });
  }

  it('compte la question passée comme celle du chrono : sans réponse, une erreur', () => {
    lancerExamen();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
    expect(document.querySelector('.resultat__score')?.textContent).toContain('0');
    expect(document.querySelector('.resultat__verdict')?.textContent).toContain('3 erreurs');
  });

  it('laisse l’entraînement grisé tant que rien n’est coché', () => {
    cible.app = true;
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    expect(screen.getByRole('button', { name: 'Valider' }).hasAttribute('disabled')).toBe(true);
  });
});

describe('le résultat d’un examen recalé, dans l’app', () => {
  beforeEach(() => {
    cible.app = true;
  });
  afterEach(() => {
    cible.app = false;
    window.history.pushState({}, '', '/');
  });

  const six = Array.from({ length: 8 }, (_, i) => question(`ecluses-000${i + 1}`));
  function jouer(fausses: number) {
    render(<Quiz mode="examen" questions={six} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    for (let i = 0; i < 8; i++) {
      if (i < fausses) repondreFaux();
      else fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
  }

  it('met « Revoir mes erreurs » en jaune vers la série de révision, et refaire en discret', () => {
    jouer(6);
    expect(screen.getByText(/Recalé/)).toBeTruthy();
    const revoir = screen.getByRole('link', { name: 'Revoir mes 6 erreurs' });
    expect(revoir.getAttribute('href')).toMatch(/^\/revoir\?examen=ecluses-/);
    expect(revoir.className).toContain('bouton--principal');
    const refaire = screen.getByRole('button', { name: 'Refaire un examen' });
    expect(refaire.className).not.toContain('bouton--principal');
    expect(refaire.className).toContain('bouton--discret');
  });

  it('ne montre d’abord que les erreurs, les questions entières à la demande', () => {
    jouer(6);
    expect(document.querySelectorAll('.recap__ligne')).toHaveLength(6);
    const toutes = screen.getByRole('button', { name: 'Voir les 8 questions' });
    expect(toutes.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toutes);
    expect(document.querySelectorAll('.recap__ligne')).toHaveLength(8);
    expect(toutes.getAttribute('aria-expanded')).toBe('true');
    // La carte des notes par thème reste.
    expect(document.querySelector('.parTheme')).toBeTruthy();
  });

  it('laisse l’examen reçu comme il était : refaire en jaune, tout le récapitulatif', () => {
    jouer(2);
    expect(screen.queryByRole('link', { name: /Revoir m/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Refaire un examen' }).className).toContain('bouton--principal');
    expect(document.querySelectorAll('.recap__ligne')).toHaveLength(8);
    expect(screen.queryByRole('button', { name: /Voir les/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Partager' })).toBeTruthy();
  });

  it('remonte les actions sous le score, avant la carte des thèmes, reçu comme recalé', () => {
    for (const fausses of [6, 2]) {
      jouer(fausses);
      const actions = document.querySelector('.resultat__actions')!;
      const carte = document.querySelector('.parTheme')!;
      const recap = document.querySelector('.recap')!;
      expect(actions.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(carte.compareDocumentPosition(recap) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      cleanup();
    }
  });

  it('garde le partage sous un examen recalé', () => {
    jouer(6);
    expect(screen.getByRole('button', { name: 'Partager' })).toBeTruthy();
  });
});

describe('/revoir?examen joue les erreurs de l’examen, et elles seules', () => {
  afterEach(() => window.history.pushState({}, '', '/'));

  const toutes = Array.from({ length: 6 }, (_, i) => question(`ecluses-000${i + 1}`));
  const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const ratee = (vueLe: string) => ({ vues: 1, ratees: 1, derniereReussie: false, vueLe, succes: 0, revoirLe: vueLe });

  function semer(etat: Record<string, unknown>, enCoursSerie: unknown = null) {
    localStorage.setItem(
      CLE_STOCKAGE,
      JSON.stringify({
        version: VERSION_STOCKAGE, questions: etat, examens: [], lecons: {}, activite: {}, dateExamen: null,
        enCours: null, enCoursSerie,
        profil: { prenom: '', motivations: [], phrase: '', depart: null, rythme: 2, rempliLe: null },
      }),
    );
  }

  it('joue les ids du lien, au-delà du rythme, sans une erreur d’entraînement du même jour', () => {
    // 0006 est une erreur d'entraînement d'aujourd'hui, 0001 un vieux retard.
    semer({ 'ecluses-0001': ratee('2026-01-01'), 'ecluses-0006': ratee(jour) });
    window.history.pushState({}, '', '/revoir?examen=ecluses-0002,ecluses-0003,ecluses-0004,ecluses-0005,inconnue-9');
    render(<Quiz mode="entrainement" questions={toutes} revoir />);
    expect(document.querySelector('.jeu__compteur')?.textContent).toBe('Question 1 sur 4');
    expect(screen.getByText('Énoncé de ecluses-0002')).toBeTruthy();
  });

  it('titre l’écran de ce qu’on joue', () => {
    semer({});
    window.history.pushState({}, '', '/revoir?examen=ecluses-0002');
    render(<Quiz mode="entrainement" questions={toutes} revoir />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tes erreurs de l’examen');
  });

  it('retombe sur la série du jour quand aucun id ne reste', () => {
    semer({ 'ecluses-0001': ratee('2026-01-01') });
    window.history.pushState({}, '', '/revoir?examen=inconnue-9');
    render(<Quiz mode="entrainement" questions={toutes} revoir />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ta série du jour');
    expect(screen.getByText('Énoncé de ecluses-0001')).toBeTruthy();
  });

  it('n’offre pas la reprise d’une série ordinaire arrêtée, et part sur les erreurs', () => {
    const arretee = {
      mode: 'entrainement', theme: '/revoir', ids: ['ecluses-0001', 'ecluses-0002', 'ecluses-0003'],
      index: 2, selections: [[], [], []], echeance: null, journal: [], majLe: Date.now(),
    };
    semer({ 'ecluses-0001': ratee('2026-01-01') }, arretee);
    window.history.pushState({}, '', '/revoir?examen=ecluses-0005,ecluses-0006');
    render(<Quiz mode="entrainement" questions={toutes} revoir />);
    expect(screen.queryByText(/Tu avais une série en cours/)).toBeNull();
    expect(screen.getByText('Énoncé de ecluses-0005')).toBeTruthy();
  });

  it('garde la reprise d’une série ordinaire sur /revoir tout court', () => {
    const arretee = {
      mode: 'entrainement', theme: '/revoir', ids: ['ecluses-0001', 'ecluses-0002', 'ecluses-0003'],
      index: 2, selections: [[], [], []], echeance: null, journal: [], majLe: Date.now(),
    };
    semer({ 'ecluses-0001': ratee('2026-01-01') }, arretee);
    render(<Quiz mode="entrainement" questions={toutes} revoir />);
    expect(screen.getByText(/Tu avais une série en cours/)).toBeTruthy();
  });

  it('le N du bouton est le nombre de questions jouées, une erreur d’entraînement du jour mêlée', () => {
    cible.app = true;
    try {
      // Une erreur d'entraînement du jour sur 0008 : elle ne doit pas gonfler la série.
      const huit = Array.from({ length: 8 }, (_, i) => question(`ecluses-000${i + 1}`));
      semer({ 'ecluses-0008': ratee(jour) });
      render(<Quiz mode="examen" questions={huit} />);
      fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
      for (let i = 0; i < 8; i++) {
        fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));
        fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
      }
      const lien = screen.getByRole('link', { name: /^Revoir mes \d+ erreurs$/ });
      const n = Number(/\d+/.exec(lien.textContent ?? '')![0]);
      const href = lien.getAttribute('href')!;
      cleanup();
      window.history.pushState({}, '', href);
      cible.app = false;
      render(<Quiz mode="entrainement" questions={huit} revoir />);
      expect(document.querySelector('.jeu__compteur')?.textContent).toBe(`Question 1 sur ${n}`);
    } finally {
      cible.app = false;
    }
  });
});

/** Une commande de la barre de menus du Mac, telle que la coquille la relaie. */
const commande = (nom: string) =>
  act(() => {
    window.dispatchEvent(new CustomEvent('app:commande', { detail: { nom } }));
  });

describe('Échap, flèches et barre de menus', () => {
  it('Échap demande l’arrêt de l’examen, et le redemander le referme', () => {
    lancerExamen();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.getByText('Arrêter l’examen maintenant ?')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByText('Arrêter l’examen maintenant ?')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toBeTruthy();
  });

  it('Échap ne fait rien sur l’écran de départ', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });

  it('Échap quitte l’entraînement par le même lien que l’écran', () => {
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(clic).toHaveBeenCalledTimes(1);
      expect((clic.mock.contexts[0] as HTMLAnchorElement).getAttribute('href')).toBe('/entrainement');
    } finally {
      clic.mockRestore();
    }
  });

  it('les flèches font circuler le focus entre les propositions', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    const l = lignes();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(l[0]);
    fireEvent.keyDown(l[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(l[1]);
    fireEvent.keyDown(l[1]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(l[0]);
    fireEvent.keyDown(l[0]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(l[3]);
    // Circuler ne coche rien.
    expect(l.some((n) => n.getAttribute('aria-pressed') === 'true')).toBe(false);
  });

  it('« Valider » du menu valide comme Entrée', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.keyDown(document.body, { key: 'a' });
    commande('valider');
    expect(screen.getByRole('status')).toBeTruthy();
    commande('valider');
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
  });

  it('« Passer » du menu saute la question d’examen sans la réponse cochée', () => {
    lancerExamen();
    fireEvent.keyDown(document.body, { key: 'a' });
    commande('passer');
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
    for (let i = 0; i < 2; i++) commande('passer');
    // Trois questions passées : aucune bonne réponse.
    expect(document.querySelector('.resultat__score')?.firstChild?.textContent).toBe('0');
  });

  it('« Passer » ne fait rien en entraînement', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    commande('passer');
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 1');
  });

  it('« Quitter l’examen » du menu demande l’arrêt', () => {
    lancerExamen();
    commande('quitter');
    expect(screen.getByText('Arrêter l’examen maintenant ?')).toBeTruthy();
  });

  it('une commande sans série en cours ne fait rien', () => {
    render(<Quiz mode="examen" questions={trois} />);
    commande('valider');
    commande('quitter');
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });
});

describe('ce que l’écran de l’examen fait de la sauvegarde', () => {
  const enCours = () => ({
    mode: 'examen', theme: null, ids: trois.map((q) => q.id), index: 1, selections: [['a'], [], []],
    echeance: Date.now() + 12_000, journal: [{ id: trois[0]!.id, juste: true, ms: 3_000 }], majLe: Date.now(),
  });

  it('afficher l’écran de départ garde l’examen à reprendre', () => {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ version: VERSION_STOCKAGE, questions: {}, examens: [], dateExamen: null, enCours: enCours() }));
    render(<Quiz mode="examen" questions={trois} />);
    screen.getByRole('button', { name: /Reprendre à la question 2/ });
    expect(JSON.parse(localStorage.getItem(CLE_STOCKAGE)!).enCours?.index).toBe(1);
  });

  it('un double toucher sur « Valider et passer » ne saute pas la question suivante', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer/ }));
    fireEvent.click(document.querySelector('.proposition')!);
    fireEvent.click(screen.getByRole('button', { name: 'Valider et passer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Passer' }), { detail: 2 });
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 2');
    // Le toucher d'après, voulu, passe.
    fireEvent.click(screen.getByRole('button', { name: 'Passer' }), { detail: 3 });
    expect(document.querySelector('.jeu__compteur')?.textContent).toContain('Question 3');
  });
});
