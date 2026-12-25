/** @vitest-environment jsdom */
import { it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { QuestionAffichable } from '../lib/banque';
import { charger, enregistrerReponse, sauvegarder } from '../lib/progression';
import { EVENEMENT_RETOUCHE } from '../lib/retouche';

/**
 * La règle du tirage est testée dans `lib/quiz.test.ts`. Ici, une seule chose :
 * les trois endroits qui tirent un examen lui donnent la progression du moment.
 */

vi.mock('../lib/natif', () => ({
  vibrer: vi.fn(async () => {}),
  proposerLaNote: vi.fn(async () => {}),
  partager: vi.fn(async () => false),
  modeConcentration: vi.fn(async () => {}),
  surRetourAuPremierPlan: vi.fn(() => () => {}),
}));
vi.mock('../lib/cible', () => ({ POUR_APP: true }));

const { default: Quiz } = await import('./Quiz');

// Un seul thème, quatre examens pile.
const banque: QuestionAffichable[] = Array.from({ length: 160 }, (_, i) => ({
  id: `ecluses-${String(i + 1).padStart(4, '0')}`,
  theme: 'ecluses',
  reponses: ['a'],
  enonce: `Énoncé ${i + 1}`,
  explication: 'Explication',
  difficulte: 2,
  propositions: [
    { id: 'a', texte: 'Première proposition' },
    { id: 'b', texte: 'Deuxième proposition' },
  ],
  sources: [{ texte: 'RIPAM, règle 26', ref: 'decret-77-733' }],
}));

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
});
afterEach(cleanup);

const commencer = () => fireEvent.click(screen.getByRole('button', { name: /Commencer l’examen/ }));

/** Joue l'examen lancé jusqu'au verdict et rend ses questions. */
function finir(): string[] {
  const ids = charger().enCours!.ids;
  for (let i = 0; i < ids.length; i++) {
    fireEvent.click(screen.getByRole('button', { name: /^(Passer|Valider et passer)$/ }));
  }
  return ids;
}

it('ouvert, refait ou relancé par l’onglet, l’examen évite ce qui vient d’être vu', () => {
  let etat = charger();
  const dejaVues = banque.slice(0, 40).map((q) => q.id);
  for (const id of dejaVues) etat = enregistrerReponse(etat, id, true, '2026-12-24');
  sauvegarder(etat);

  render(<Quiz mode="examen" questions={banque} />);
  commencer();
  const premier = finir();

  fireEvent.click(screen.getByRole('button', { name: 'Refaire un examen' }));
  const deuxieme = finir();

  act(() => {
    window.dispatchEvent(new Event(EVENEMENT_RETOUCHE));
  });
  commencer();
  const troisieme = finir();

  // Quarante déjà vues, puis trois examens : la banque entière, sans une redite.
  expect(new Set([...dejaVues, ...premier, ...deuxieme, ...troisieme]).size).toBe(160);
}, 20_000);
