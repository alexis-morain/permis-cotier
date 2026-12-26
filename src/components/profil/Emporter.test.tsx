/** @vitest-environment jsdom */
/** Emporter sa progression, vu de la Fiche du site : exporter, comparer, remplacer, annoncer. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Emporter from './Emporter';
import { charger, enregistrerReponse, etatInitial, sauvegarder, type Etat } from '../../lib/progression';
import { fichierDeProgression } from '../../lib/transfert';

const ailleurs = (): Etat => enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-12-20');
const ici = (): Etat => enregistrerReponse(etatInitial(), 'meteo-0001', false, '2026-12-24');

function fichierDe(e: Etat): string {
  sauvegarder(e);
  const { contenu } = fichierDeProgression('2026-12-26');
  localStorage.clear();
  return contenu;
}

function rendre(surImport = vi.fn()) {
  const vue = render(<Emporter etat={charger()} surImport={surImport} />);
  const choisir = (contenu: string) =>
    fireEvent.change(vue.container.querySelector('input[type="file"]')!, {
      target: { files: [new File([contenu], 'p.json', { type: 'application/json' })] },
    });
  return { choisir, surImport };
}

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe('emporter sa progression', () => {
  it('télécharge le fichier et le dit', async () => {
    sauvegarder(ici());
    URL.createObjectURL = vi.fn(() => 'blob:x');
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    rendre();
    fireEvent.click(screen.getByRole('button', { name: 'Exporter ma progression' }));
    expect(await screen.findByText(/^Fichier téléchargé : permis-cotier-progression-\d{4}-\d\d-\d\d\.json\.$/)).toBeTruthy();
    expect(clic).toHaveBeenCalledOnce();
    clic.mockRestore();
  });

  it('n’offre pas d’exporter une progression vide', () => {
    rendre();
    expect(screen.queryByRole('button', { name: 'Exporter ma progression' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Importer un fichier' })).toBeTruthy();
  });

  it('compare avant d’écraser, et ne touche à rien si on annule', async () => {
    const contenu = fichierDe(ailleurs());
    sauvegarder(ici());
    const { choisir, surImport } = rendre();
    choisir(contenu);
    const annuler = await screen.findByRole('button', { name: 'Annuler' });
    expect(document.activeElement).toBe(annuler);
    expect(screen.getByText(/^Dans le fichier : 1 question vue, .*20 décembre 2026\.$/)).toBeTruthy();
    expect(screen.getByText(/^Ici : 1 question vue, .*24 décembre 2026\.$/)).toBeTruthy();
    fireEvent.click(annuler);
    expect(Object.keys(charger().questions)).toEqual(['meteo-0001']);
    expect(surImport).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Importer un fichier' }));
  });

  it('remplace après confirmation, l’annonce et rend le focus', async () => {
    const contenu = fichierDe(ailleurs());
    sauvegarder(ici());
    const { choisir, surImport } = rendre();
    choisir(contenu);
    fireEvent.click(await screen.findByRole('button', { name: 'Oui, tout remplacer' }));
    expect(Object.keys(charger().questions)).toEqual(['vhf-0001']);
    expect(surImport).toHaveBeenCalledOnce();
    expect(screen.getByRole('status').textContent).toBe('Progression importée.');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Importer un fichier' }));
  });

  it.each([
    ['étranger', '{"a":1}', 'Ce fichier ne vient pas du Permis Côtier. Rien n’a changé.'],
    ['abîmé', '{"format":"permis-cotier-progression","ver', 'Ce fichier est abîmé. Exporte-le de nouveau. Rien n’a changé.'],
    ['d’une version à venir', '{"format":"permis-cotier-progression","version":2}', 'Ce fichier vient d’une version plus récente. Recharge la page, puis recommence. Rien n’a changé.'],
  ])('refuse un fichier %s, avec la raison', async (_, contenu, phrase) => {
    sauvegarder(ici());
    const { choisir } = rendre();
    choisir(contenu);
    expect(await screen.findByText(phrase)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Annuler' })).toBeNull();
    expect(Object.keys(charger().questions)).toEqual(['meteo-0001']);
  });
});
