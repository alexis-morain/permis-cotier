/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { monterEcoute } from './ecoute-fiche';

const cible = vi.hoisted(() => ({ POUR_APP: false }));
vi.mock('../lib/cible', () => cible);

const FR = { lang: 'fr-FR', localService: true, default: true };
const EN = { lang: 'en-US', localService: true, default: true };

class FausseSynthese extends EventTarget {
  voix: unknown[] = [FR];
  speaking = false;
  pending = false;
  dits: { text: string; onend?: () => void }[] = [];
  getVoices = () => this.voix;
  speak = (e: { text: string }) => {
    this.speaking = true;
    this.dits.push(e);
  };
  cancel = vi.fn(() => {
    this.speaking = false;
  });
}

let synthese: FausseSynthese;

function monter() {
  document.body.innerHTML = `<span data-ecoute="balisage" data-morceaux='["Un.","Deux."]' hidden>
    <button class="ecoute__lire">Écouter la fiche</button>
    <button class="ecoute__arreter" hidden>Arrêter</button><span role="status"></span></span>`;
  const lieu = document.querySelector<HTMLElement>('[data-ecoute]')!;
  monterEcoute(lieu);
  const [lire, arreter] = lieu.querySelectorAll('button');
  return { lieu, lire: lire!, arreter: arreter!, annonce: lieu.querySelector('[role="status"]')! };
}

beforeEach(() => {
  vi.useFakeTimers();
  synthese = new FausseSynthese();
  vi.stubGlobal('speechSynthesis', synthese);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
});
afterEach(() => {
  document.dispatchEvent(new Event('astro:before-swap'));
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('quand les commandes se montrent', () => {
  it('avec une voix française', () => {
    expect(monter().lieu.hidden).toBe(false);
  });
  it('jamais sans l’API', () => {
    vi.unstubAllGlobals();
    const { lieu } = monter();
    vi.runAllTimers();
    expect(lieu.hidden).toBe(true);
  });
  it('jamais sans voix française', () => {
    synthese.voix = [EN];
    const { lieu } = monter();
    vi.runAllTimers();
    expect(lieu.hidden).toBe(true);
  });
  it('dès que les voix arrivent', () => {
    synthese.voix = [];
    const { lieu } = monter();
    expect(lieu.hidden).toBe(true);
    synthese.voix = [EN, FR];
    synthese.dispatchEvent(new Event('voiceschanged'));
    expect(lieu.hidden).toBe(false);
  });
  it('après l’attente si la liste reste vide, puis plus si elle arrive sans français', () => {
    synthese.voix = [];
    const { lieu } = monter();
    vi.runAllTimers();
    expect(lieu.hidden).toBe(false);
    synthese.voix = [EN];
    synthese.dispatchEvent(new Event('voiceschanged'));
    expect(lieu.hidden).toBe(true);
  });
});

describe('les commandes', () => {
  it('écouter, pause, reprendre, arrêter : le texte dit l’état, l’annonce aussi', () => {
    const { lire, arreter, annonce } = monter();
    lire.click();
    expect([lire.textContent, arreter.hidden, annonce.textContent]).toEqual(['Pause', false, 'Lecture en cours']);
    lire.click();
    expect([lire.textContent, arreter.hidden, annonce.textContent]).toEqual(['Reprendre', false, 'En pause']);
    lire.click();
    expect(synthese.dits.map((e) => e.text)).toEqual(['Un.', 'Un.']);
    arreter.focus();
    arreter.click();
    expect([lire.textContent, arreter.hidden, annonce.textContent]).toEqual(['Écouter la fiche', true, 'Lecture arrêtée']);
    expect(document.activeElement).toBe(lire);
  });

  it('à la fin de la fiche, revient au départ', () => {
    const { lire, annonce } = monter();
    lire.click();
    synthese.dits[0]!.onend?.();
    synthese.dits[1]!.onend?.();
    expect([lire.textContent, annonce.textContent]).toEqual(['Écouter la fiche', 'Fin de la fiche']);
  });

  it.each([
    ['le site', () => window.dispatchEvent(new Event('pagehide'))],
    ['l’app', () => document.dispatchEvent(new Event('astro:before-swap'))],
  ])('quitter la page coupe la lecture, dans %s', (_, quitter) => {
    const { lire } = monter();
    lire.click();
    quitter();
    expect(synthese.cancel).toHaveBeenCalled();
    expect(lire.textContent).toBe('Écouter la fiche');
  });

  it.each([
    ['l’app met en pause', true, 'Reprendre'],
    ['le site continue', false, 'Pause'],
  ])('écran caché : %s', (_, pourApp, libelle) => {
    cible.POUR_APP = pourApp;
    const { lire } = monter();
    lire.click();
    const visibilite = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(lire.textContent).toBe(libelle);
    visibilite.mockRestore();
    cible.POUR_APP = false;
  });

  it('compte une écoute, pas les reprises', () => {
    const track = vi.fn();
    vi.stubGlobal('umami', { track });
    const { lire } = monter();
    lire.click();
    lire.click();
    lire.click();
    expect(track.mock.calls).toEqual([['fiche-ecoute', { theme: 'balisage' }]]);
  });
});
