/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { QuestionAffichable } from '../lib/banque';

/**
 * Sorties et retours d'une série dans l'app (audit d'ergonomie du 22 décembre,
 * D1, D2, D11, D12, D13, D14). Le chemin d'historique lui-même est testé dans
 * `lib/historique-onglet.test.ts` ; ici, ce que l'écran de jeu en fait.
 */

vi.mock('../lib/natif', () => ({
  vibrer: vi.fn(async () => {}),
  proposerLaNote: vi.fn(async () => {}),
  partager: vi.fn(async () => false),
  modeConcentration: vi.fn(async () => {}),
  surRetourAuPremierPlan: vi.fn(() => () => {}),
}));
vi.mock('../lib/cible', () => ({ POUR_APP: true }));
const sortie = vi.hoisted(() => ({ revenirOuAller: vi.fn() }));
vi.mock('../lib/historique-onglet', () => sortie);

const { default: Quiz } = await import('./Quiz');
const { EVENEMENT_RETOUCHE } = await import('../lib/retouche');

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

beforeEach(() => {
  localStorage.clear();
  sortie.revenirOuAller.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
});
afterEach(cleanup);

const croix = () => screen.getByRole('button', { name: 'Quitter' });

describe('la croix d’une série d’entraînement', () => {
  it('est un bouton, jamais un lien vers /entrainement que la coquille prendrait pour un onglet (D1)', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    expect(document.querySelector('a.jeu__croix')).toBeNull();
    expect(croix()).toBeTruthy();
  });

  it('revient à l’écran d’origine, sans rien demander, tant qu’aucune réponse n’est donnée', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(croix());
    expect(sortie.revenirOuAller).toHaveBeenCalledWith('/entrainement');
    expect(screen.queryByText('Quitter la série ?')).toBeNull();
  });

  it('demande confirmation dès qu’une réponse est donnée (D14)', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.click(croix());
    expect(screen.getByText('Quitter la série ?')).toBeTruthy();
    expect(screen.getByText(/Ta réponse reste comptée/)).toBeTruthy();
    expect(sortie.revenirOuAller).not.toHaveBeenCalled();

    // « Continuer » referme, sans rien perdre.
    fireEvent.click(screen.getByRole('button', { name: 'Continuer la série' }));
    expect(screen.queryByText('Quitter la série ?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeTruthy();

    fireEvent.click(croix());
    fireEvent.click(screen.getByRole('button', { name: 'Quitter la série' }));
    expect(sortie.revenirOuAller).toHaveBeenCalledWith('/entrainement');
  });

  it('se referme à Échap comme la feuille de l’examen', () => {
    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Première proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.getByText('Quitter la série ?')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByText('Quitter la série ?')).toBeNull();
    expect(sortie.revenirOuAller).not.toHaveBeenCalled();
  });
});

describe('la croix d’un examen', () => {
  it('ouvre la feuille d’arrêt sans quitter', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }));
    expect(screen.getByText('Arrêter l’examen maintenant ?')).toBeTruthy();
    expect(sortie.revenirOuAller).not.toHaveBeenCalled();
  });
});

function finirUnExamen() {
  render(<Quiz mode="examen" questions={trois} />);
  fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
  for (let i = 0; i < 3; i++) {
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
  }
}

describe('après un examen', () => {
  it('« Refaire un examen » lance le suivant tout de suite (D11)', () => {
    finirUnExamen();
    fireEvent.click(screen.getByRole('button', { name: 'Refaire un examen' }));
    expect(screen.queryByRole('button', { name: /Commencer l’examen/ })).toBeNull();
    expect(screen.getByText('1 / 3')).toBeTruthy();
    expect(document.querySelector('.jeu__chrono')).toBeTruthy();
  });

  it('retoucher l’onglet sur le verdict ramène aux règles (D12)', () => {
    finirUnExamen();
    expect(document.querySelector('.resultat__score')).toBeTruthy();
    act(() => {
      window.dispatchEvent(new Event(EVENEMENT_RETOUCHE));
    });
    expect(screen.getByRole('button', { name: /Commencer l’examen/ })).toBeTruthy();
  });

  it('la retouche ne fait rien pendant l’épreuve', () => {
    render(<Quiz mode="examen" questions={trois} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));
    act(() => {
      window.dispatchEvent(new Event(EVENEMENT_RETOUCHE));
    });
    expect(screen.getByText('1 / 3')).toBeTruthy();
  });
});

describe('« Revenir à ta série » (D13)', () => {
  it('retrouve la question corrigée, avec la réponse cochée', () => {
    const premier = render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    fireEvent.click(screen.getByRole('button', { name: /Deuxième proposition/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(screen.getByText('Faux')).toBeTruthy();
    premier.unmount();

    render(<Quiz mode="entrainement" questions={trois} theme="ecluses" />);
    expect(screen.getByText(/Tu avais une série en cours/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reprendre à la question 1/ }));
    expect(screen.getByText('Faux')).toBeTruthy();
    expect(screen.getByText('Explication de ecluses-0001')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeTruthy();
  });
});
