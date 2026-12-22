import { describe, it, expect } from 'vitest';
import { IDS_POURBOIRE, produitsAffichables } from './pourboire';

describe('produitsAffichables', () => {
  it('garde nos trois identifiants, dans l’ordre petit, moyen, grand, avec le prix de StoreKit', () => {
    const rendus = produitsAffichables([
      { id: IDS_POURBOIRE[2], nom: 'x', prix: '9,99 €' },
      { id: IDS_POURBOIRE[0], nom: 'x', prix: '1,99 €' },
      { id: IDS_POURBOIRE[1], nom: 'x', prix: '4,99 €' },
    ]);
    expect(rendus.map((p) => p.prix)).toEqual(['1,99 €', '4,99 €', '9,99 €']);
    expect(rendus.map((p) => p.nom)).toEqual(['Un café', 'Un déjeuner à quai', 'Un plein de gasoil']);
  });

  it('ignore ce qui n’est pas à nous et ce qui est mal formé', () => {
    expect(produitsAffichables([{ id: 'autre', nom: 'a', prix: '1 €' }])).toEqual([]);
    expect(produitsAffichables([{ id: IDS_POURBOIRE[0], nom: 'a', prix: '' }])).toEqual([]);
    expect(produitsAffichables(null)).toEqual([]);
    expect(produitsAffichables('oups')).toEqual([]);
  });

  it('n’écrit aucun prix en dur', async () => {
    const source = (await import('node:fs')).readFileSync(new URL('./pourboire.ts', import.meta.url), 'utf-8');
    expect(source).not.toMatch(/\d[,.]\d\d\s*€/);
  });
});
