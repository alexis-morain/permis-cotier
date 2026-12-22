/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { QuestionAffichable } from '../lib/banque';

/**
 * « Passer » en examen, dans l'app : tant que rien n'est coché, c'est le geste
 * permis et non le geste attendu, donc un bouton secondaire. Le jaune revient
 * avec « Valider et passer ». Sur le site, le bouton reste le principal.
 */

vi.mock('../lib/cible', () => ({ POUR_APP: true }));
vi.mock('../lib/natif', () => ({
  vibrer: vi.fn(async () => {}),
  proposerLaNote: vi.fn(async () => {}),
  partager: vi.fn(async () => false),
  programmerRappels: vi.fn(async () => {}),
  modeConcentration: vi.fn(async () => {}),
  surRetourAuPremierPlan: () => () => {},
}));

const { default: Quiz } = await import('./Quiz');

const question: QuestionAffichable = {
  id: 'ecluses-0001',
  theme: 'ecluses',
  reponses: ['a'],
  enonce: 'Énoncé',
  explication: 'Explication',
  difficulte: 2,
  propositions: [
    { id: 'a', texte: 'Première proposition' },
    { id: 'b', texte: 'Deuxième proposition' },
  ],
  sources: [{ texte: 'RIPAM, règle 26', ref: 'decret-77-733' }],
};

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
});
afterEach(() => cleanup());

describe('le bouton de l’examen, dans l’app', () => {
  it('est secondaire tant que rien n’est coché, principal une fois coché', () => {
    render(<Quiz mode="examen" questions={[question, { ...question, id: 'ecluses-0002' }]} />);
    fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));

    const passer = screen.getByRole('button', { name: 'Passer' });
    expect(passer.classList.contains('bouton--principal')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    const valider = screen.getByRole('button', { name: 'Valider et passer' });
    expect(valider.classList.contains('bouton--principal')).toBe(true);

    // Décochée, le bouton redevient « Passer », secondaire.
    fireEvent.click(screen.getByRole('button', { name: 'Première proposition' }));
    expect(screen.getByRole('button', { name: 'Passer' }).classList.contains('bouton--principal')).toBe(false);
  });
});
