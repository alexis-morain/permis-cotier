// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { IDS_POURBOIRE } from './pourboire';

/**
 * Le pourboire vu du web : sur le site rien, dans la coquille un appel au
 * greffon `Pourboire`, et jamais d'exception (liste vide, échec).
 */
describe('pourboire, sur le site', () => {
  it('ne propose ni n’achète rien', async () => {
    const { produitsPourboire, acheterPourboire } = await import('./natif');
    expect(produitsPourboire()).toBeUndefined();
    expect(acheterPourboire(IDS_POURBOIRE[0])).toBeUndefined();
  });
});

describe('pourboire, dans la coquille', () => {
  const produits = vi.fn();
  const acheter = vi.fn();

  beforeEach(() => {
    produits.mockReset();
    acheter.mockReset();
    vi.resetModules();
    vi.doMock('./cible', () => ({ POUR_APP: true }));
    vi.doMock('./greffons', () => ({
      avecGreffon: async (nom: string, faire: (g: unknown) => Promise<void>) => {
        expect(nom).toBe('Pourboire');
        return faire({ produits, acheter });
      },
    }));
  });
  afterEach(() => {
    vi.doUnmock('./cible');
    vi.doUnmock('./greffons');
  });

  it('rend nos produits, les prix tels que StoreKit les donne', async () => {
    produits.mockResolvedValue({
      produits: [
        { id: IDS_POURBOIRE[1], nom: 'Moyen', prix: '4,99 €' },
        { id: IDS_POURBOIRE[0], nom: 'Petit', prix: '1,99 €' },
      ],
    });
    const { produitsPourboire } = await import('./natif');
    const liste = await produitsPourboire();
    expect(liste?.map((p) => [p.nom, p.prix])).toEqual([['Un café', '1,99 €'], ['Un déjeuner à quai', '4,99 €']]);
  });

  it('rend une liste vide si rien n’est en vente, ou si le greffon échoue', async () => {
    produits.mockResolvedValueOnce({ produits: [] });
    const { produitsPourboire } = await import('./natif');
    expect(await produitsPourboire()).toEqual([]);
    produits.mockRejectedValueOnce(new Error('méthode inconnue'));
    expect(await produitsPourboire()).toEqual([]);
    produits.mockResolvedValueOnce(undefined);
    expect(await produitsPourboire()).toEqual([]);
  });

  it('achète par identifiant et rend l’état', async () => {
    acheter.mockResolvedValue({ etat: 'achete' });
    const { acheterPourboire } = await import('./natif');
    expect(await acheterPourboire(IDS_POURBOIRE[2])).toBe('achete');
    expect(acheter).toHaveBeenCalledWith({ id: IDS_POURBOIRE[2] });
  });

  it('rend « echec » si le greffon jette ou répond de travers', async () => {
    const { acheterPourboire } = await import('./natif');
    acheter.mockRejectedValueOnce(new Error('non'));
    expect(await acheterPourboire(IDS_POURBOIRE[0])).toBe('echec');
    acheter.mockResolvedValueOnce({ etat: 'bizarre' });
    expect(await acheterPourboire(IDS_POURBOIRE[0])).toBe('echec');
  });
});
