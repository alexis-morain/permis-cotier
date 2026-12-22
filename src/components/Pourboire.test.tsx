/** @vitest-environment jsdom */
/**
 * Le pourboire de la Fiche. Le greffon est un double : que la feuille de
 * paiement s'ouvre, c'est l'affaire du simulateur et du fichier StoreKit.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const produitsPourboire = vi.fn();
const acheterPourboire = vi.fn();
const vibrer = vi.fn();
vi.mock('../lib/natif', () => ({
  produitsPourboire: (...a: unknown[]) => produitsPourboire(...a),
  acheterPourboire: (...a: unknown[]) => acheterPourboire(...a),
  vibrer: (...a: unknown[]) => vibrer(...a),
}));

import Pourboire from './Pourboire';

const PRODUITS = [
  { id: 'fr.lepermiscotier.app.pourboire.petit', nom: 'Un café', prix: '1,99 €' },
  { id: 'fr.lepermiscotier.app.pourboire.moyen', nom: 'Un déjeuner à quai', prix: '4,99 €' },
];

const bouton = (nom: RegExp) => screen.findByRole('button', { name: nom });

describe('Pourboire', () => {
  beforeEach(() => {
    produitsPourboire.mockReset();
    acheterPourboire.mockReset();
    vibrer.mockReset();
  });
  afterEach(cleanup);

  it('ne montre rien, pas même un titre, si aucun produit n’est en vente', async () => {
    produitsPourboire.mockResolvedValue([]);
    const { container } = render(<Pourboire />);
    await act(async () => {});
    expect(produitsPourboire).toHaveBeenCalled();
    expect(container.innerHTML).toBe('');
  });

  it('ne montre rien si l’appel n’existe pas (site)', async () => {
    produitsPourboire.mockReturnValue(undefined);
    const { container } = render(<Pourboire />);
    await act(async () => {});
    expect(container.innerHTML).toBe('');
  });

  it('liste les produits avec le prix reçu', async () => {
    produitsPourboire.mockResolvedValue(PRODUITS);
    render(<Pourboire />);
    expect((await bouton(/Un café/)).textContent).toContain('1,99 €');
    expect((await bouton(/Un déjeuner à quai/)).textContent).toContain('4,99 €');
  });

  it('dit merci après un achat, et vibre', async () => {
    produitsPourboire.mockResolvedValue(PRODUITS);
    acheterPourboire.mockResolvedValue('achete');
    render(<Pourboire />);
    fireEvent.click(await bouton(/Un café/));
    expect(acheterPourboire).toHaveBeenCalledWith(PRODUITS[0]!.id);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Merci'));
    expect(vibrer).toHaveBeenCalledTimes(1);
  });

  it('ne dit rien si la personne annule', async () => {
    produitsPourboire.mockResolvedValue(PRODUITS);
    acheterPourboire.mockResolvedValue('annule');
    render(<Pourboire />);
    fireEvent.click(await bouton(/Un café/));
    await waitFor(() => expect(acheterPourboire).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByRole('status').textContent).toBe('');
    expect(vibrer).not.toHaveBeenCalled();
  });

  it('explique l’attente d’accord, puis l’échec', async () => {
    produitsPourboire.mockResolvedValue(PRODUITS);
    acheterPourboire.mockResolvedValueOnce('en-attente').mockResolvedValueOnce('echec');
    render(<Pourboire />);
    fireEvent.click(await bouton(/Un café/));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('accord'));
    fireEvent.click(await bouton(/Un café/));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('n’a pas abouti'));
  });

  it('désactive les boutons pendant un achat (pas de double paiement)', async () => {
    produitsPourboire.mockResolvedValue(PRODUITS);
    let finir: (e: string) => void = () => {};
    acheterPourboire.mockReturnValue(new Promise((r) => { finir = r; }));
    render(<Pourboire />);
    fireEvent.click(await bouton(/Un café/));
    expect((await bouton(/Un café/) as HTMLButtonElement).disabled).toBe(true);
    expect((await bouton(/Un déjeuner/) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => finir('annule'));
    expect((await bouton(/Un café/) as HTMLButtonElement).disabled).toBe(false);
  });
});
