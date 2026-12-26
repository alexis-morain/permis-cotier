/** @vitest-environment jsdom */
/** Le jour où le schéma change : un fichier d'avant ne doit jamais s'importer comme une progression vide. */
import { expect, it, vi } from 'vitest';
import { enregistrerReponse, etatInitial } from './progression';
import { FORMAT, lireFichier } from './transfert';

// Un schéma 2 dont `charger` ne saurait pas migrer la version 1.
vi.mock('./progression', async (original) => {
  const vrai = await original<typeof import('./progression')>();
  return { ...vrai, VERSION_STOCKAGE: 2, charger: () => vrai.etatInitial() };
});

it('refuse un fichier dont la relecture perdrait la progression', () => {
  const etat = enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-12-20');
  const contenu = JSON.stringify({ format: FORMAT, version: 1, exporteLe: '2026-12-26', etat, reglages: {} });
  expect(lireFichier(contenu)).toEqual({ ok: false, raison: 'abime' });
});
