/** @vitest-environment jsdom */
/** Emporter sa progression dans la coquille : réglages, rappels et feuille de partage. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EVENEMENT_DATE_EXAMEN, enregistrerReponse, etatInitial, sauvegarder } from './progression';
import { EVENEMENT_RAPPEL_REVISION, rappelActif, reglerRappel } from './rappel-revision';
import { reglerSon, sonActif } from './son';
import { fichierDeProgression, lireFichier, remplacer, sortir } from './transfert';

vi.mock('./cible', () => ({ POUR_APP: true, surMac: () => false }));

const FICHIER = { nom: 'permis-cotier-progression-2026-12-26.json', contenu: '{"a":1}' };
const poser = (cle: string, value: unknown) =>
  Object.defineProperty(navigator, cle, { value, configurable: true });

beforeEach(() => localStorage.clear());
afterEach(() => {
  for (const cle of ['canShare', 'share', 'clipboard']) Reflect.deleteProperty(navigator, cle);
});

describe('dans l’app', () => {
  it('emporte sons et rappel, et repose les rappels sur l’autre appareil', () => {
    sauvegarder({ ...enregistrerReponse(etatInitial(), 'vhf-0001', true, '2026-12-20'), dateExamen: '2027-02-01' });
    reglerSon(false);
    reglerRappel(true);
    const { contenu } = fichierDeProgression('2026-12-26');
    expect(JSON.parse(contenu).reglages).toEqual({ son: false, rappel: true });

    localStorage.clear();
    const annonces: unknown[] = [];
    const ecouter = (e: Event) => annonces.push([e.type, (e as CustomEvent).detail]);
    window.addEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
    window.addEventListener(EVENEMENT_RAPPEL_REVISION, ecouter);
    const lu = lireFichier(contenu);
    if (!lu.ok) throw new Error(lu.raison);
    expect(remplacer(lu)).toBe(true);
    window.removeEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
    window.removeEventListener(EVENEMENT_RAPPEL_REVISION, ecouter);

    expect(sonActif()).toBe(false);
    expect(rappelActif()).toBe(true);
    expect(annonces).toEqual([[EVENEMENT_RAPPEL_REVISION, true], [EVENEMENT_DATE_EXAMEN, '2027-02-01']]);
  });

  it('ne redemande pas la permission quand le rappel était déjà actif', () => {
    reglerRappel(true);
    const lu = lireFichier(fichierDeProgression('2026-12-26').contenu);
    if (!lu.ok) throw new Error(lu.raison);
    const demandes: unknown[] = [];
    const ecouter = (e: Event) => demandes.push((e as CustomEvent).detail);
    window.addEventListener(EVENEMENT_RAPPEL_REVISION, ecouter);
    remplacer(lu);
    window.removeEventListener(EVENEMENT_RAPPEL_REVISION, ecouter);
    expect(demandes).toEqual([false]);
  });

  it('partage un vrai fichier, daté', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    poser('canShare', () => true);
    poser('share', share);
    expect(await sortir(FICHIER)).toBe('partage');
    const [fichier] = share.mock.calls[0]![0].files as File[];
    expect(fichier!.name).toBe(FICHIER.nom);
    expect(fichier!.type).toBe('application/json');
  });

  it('ne dit rien quand la feuille se referme, et ne copie pas', async () => {
    const writeText = vi.fn();
    poser('canShare', () => true);
    poser('share', () => Promise.reject(new DOMException('', 'AbortError')));
    poser('clipboard', { writeText });
    expect(await sortir(FICHIER)).toBe('annule');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copie le texte quand la feuille ne prend pas de fichier', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    poser('clipboard', { writeText });
    expect(await sortir(FICHIER)).toBe('copie');
    expect(writeText).toHaveBeenCalledWith(FICHIER.contenu);
  });

  it('dit l’échec quand rien ne marche', async () => {
    expect(await sortir(FICHIER)).toBe('echec');
  });
});
