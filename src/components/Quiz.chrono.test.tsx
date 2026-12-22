/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { QuestionAffichable } from '../lib/banque';

/**
 * Le chrono quand l'app part en arrière-plan.
 *
 * Le plan du chantier iOS notait la chose ainsi : « une app suspendue fait
 * pire qu'un onglet caché, elle gèle. Il faut relancer un tic sur
 * `appStateChange`. `session.ts` est déjà écrit pour que le temps réel décide,
 * donc ça devrait tomber juste — à prouver par un test, pas à supposer. »
 *
 * C'est ce fichier. Il isole `natif.ts` pour attraper la fonction que `Quiz`
 * lui confie, avance l'horloge sans laisser passer un seul battement
 * d'intervalle — ce que fait exactement une app suspendue — puis appelle cette
 * fonction comme le ferait le retour au premier plan. Le compte doit avoir
 * couru pendant l'absence, pas reprendre où il s'était arrêté.
 *
 * Le reste, `session.test.ts` le couvre en fonctions pures ; ce qui se passe
 * vraiment sur l'appareil se vérifie au simulateur.
 */

/** Ce que `Quiz` a confié à `surRetourAuPremierPlan`. */
const retours: Array<() => void> = [];

vi.mock('../lib/natif', () => ({
  vibrer: vi.fn(async () => {}),
  proposerLaNote: vi.fn(async () => {}),
  partager: vi.fn(async () => false),
  programmerRappels: vi.fn(async () => {}),
  modeConcentration: vi.fn(async () => {}),
  surRetourAuPremierPlan: (faire: () => void) => {
    retours.push(faire);
    return () => {
      const rang = retours.indexOf(faire);
      if (rang >= 0) retours.splice(rang, 1);
    };
  },
}));

const { default: Quiz } = await import('./Quiz');

function question(id: string): QuestionAffichable {
  return {
    id,
    theme: 'ecluses',
    reponses: ['a'],
    enonce: `Énoncé de ${id}`,
    explication: `Explication de ${id}`,
    difficulte: 2,
    propositions: [
      { id: 'a', texte: 'Première proposition' },
      { id: 'b', texte: 'Deuxième proposition' },
    ],
    sources: [{ texte: 'RIPAM, règle 26', ref: 'decret-77-733' }],
  };
}

const trois = [question('ecluses-0001'), question('ecluses-0002'), question('ecluses-0003')];

const DEPART = new Date('2026-09-06T10:00:00Z').getTime();

beforeEach(() => {
  localStorage.clear();
  retours.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  vi.useFakeTimers({ shouldAdvanceTime: false });
  vi.setSystemTime(DEPART);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Lance un examen et rend le nombre de secondes affiché. */
function commencer() {
  render(<Quiz mode="examen" questions={trois} />);
  fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
}

function secondesAffichees(): number {
  const chrono = document.querySelector('.jeu__chrono');
  return Number(chrono?.textContent?.match(/(\d+)/)?.[1]);
}

describe('le retour au premier plan', () => {
  it('confie une fonction de recalage tant que l’examen court', () => {
    commencer();
    expect(retours).toHaveLength(1);
  });

  it('n’écoute rien avant que l’examen soit lancé', () => {
    render(<Quiz mode="examen" questions={trois} />);
    expect(retours).toHaveLength(0);
  });

  it('rattrape les secondes passées pendant que l’app dormait', () => {
    commencer();
    expect(secondesAffichees()).toBe(20);

    // L'app part en arrière-plan : l'horloge murale avance, l'intervalle est
    // gelé. Aucun `advanceTimersByTime`, c'est tout l'objet du test.
    vi.setSystemTime(DEPART + 7_000);
    expect(secondesAffichees()).toBe(20);

    // Elle revient. `act` parce que ce rappel vient de l'extérieur de React,
    // comme le vrai `appStateChange` de Capacitor.
    act(() => retours.forEach((recaler) => recaler()));
    expect(secondesAffichees()).toBe(13);
  });

  it('ne brûle qu’une question après une longue absence', () => {
    commencer();
    expect(screen.getByText(/Énoncé de ecluses-0001/)).toBeTruthy();

    // Dix minutes hors de l'app : trente questions se seraient écoulées si le
    // chrono comptait des battements. Il en passe une, et remet vingt secondes.
    vi.setSystemTime(DEPART + 600_000);
    act(() => retours.forEach((recaler) => recaler()));

    expect(screen.getByText(/Énoncé de ecluses-0002/)).toBeTruthy();
    expect(secondesAffichees()).toBe(20);
  });

  it('relève au retour la réponse cochée avant que l’app dorme', () => {
    commencer();
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));

    // Cochée, pas validée, et l'app part en arrière-plan au-delà des vingt
    // secondes. À l'épreuve, la case cochée au bout du temps est retenue.
    vi.setSystemTime(DEPART + 25_000);
    act(() => retours.forEach((recaler) => recaler()));
    expect(screen.getByText(/Énoncé de ecluses-0002/)).toBeTruthy();

    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    expect(document.querySelector('.resultat__score')?.textContent).toBe('3 / 3');
    const temps = document.querySelector('.resultat__temps')?.textContent ?? '';
    expect(temps).toContain('1 question retenue telle que tu l’avais cochée');
    expect(temps).not.toContain('sans réponse');
  });

  it('débranche l’écoute quand l’examen se termine', () => {
    commencer();
    expect(retours).toHaveLength(1);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    expect(screen.getByText(/Examen blanc terminé/)).toBeTruthy();
    expect(retours).toHaveLength(0);
  });
});

/**
 * La confirmation d'arrêt et le chrono.
 *
 * Audit d'ergonomie du 22 décembre (D4) : la question changeait sous la
 * feuille « Arrêter l'examen maintenant ? » pendant que le candidat hésitait,
 * et la réponse cochée partait avec. Le temps, lui, continue de courir feuille
 * ouverte : la rendre en pause serait contraire au format de l'épreuve. Seul
 * `echu` est différé ; à « Continuer l'examen », une échéance passée fait
 * passer à la question suivante.
 */
describe('la confirmation d’arrêt', () => {
  it('laisse le temps courir sans changer la question sous la feuille', () => {
    commencer();
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    expect(screen.getByText('Arrêter l’examen maintenant ?')).toBeTruthy();
    expect(secondesAffichees()).toBe(17);

    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(secondesAffichees()).toBe(12);

    // L'échéance tombe feuille ouverte : la question reste, à zéro.
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByText(/Énoncé de ecluses-0001/)).toBeTruthy();
    expect(screen.queryByText(/Énoncé de ecluses-0002/)).toBeNull();
    expect(secondesAffichees()).toBe(0);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Continuer l’examen' }));
  });

  it('ne laisse pas le retour au premier plan faire passer la question feuille ouverte', () => {
    commencer();
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    vi.setSystemTime(DEPART + 600_000);
    act(() => retours.forEach((recaler) => recaler()));
    expect(screen.getByText(/Énoncé de ecluses-0001/)).toBeTruthy();
  });

  it('ne rend aucun temps : « Continuer » avant l’échéance reprend où l’horloge en est', () => {
    commencer();
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer l’examen' }));
    expect(screen.getByText(/Énoncé de ecluses-0001/)).toBeTruthy();
    expect(secondesAffichees()).toBe(7);

    act(() => {
      vi.advanceTimersByTime(7_000);
    });
    expect(screen.getByText(/Énoncé de ecluses-0002/)).toBeTruthy();
  });

  it('passe tout de suite à la question suivante à « Continuer » si l’échéance est passée', () => {
    commencer();
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByText(/Énoncé de ecluses-0001/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Continuer l’examen' }));
    expect(screen.getByText(/Énoncé de ecluses-0002/)).toBeTruthy();
    expect(secondesAffichees()).toBe(20);

    // La réponse cochée a été traitée comme à l'échéance.
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
      fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
    }
    const temps = document.querySelector('.resultat__temps')?.textContent ?? '';
    expect(temps).toContain('1 question retenue telle que tu l’avais cochée');
  });

  it('ne pose le focus sur l’énoncé qu’au changement de question, pas à chaque seconde', () => {
    commencer();
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    const continuer = screen.getByRole('button', { name: 'Continuer l’examen' });
    expect(document.activeElement).toBe(continuer);

    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(document.activeElement).toBe(continuer);
  });
});
