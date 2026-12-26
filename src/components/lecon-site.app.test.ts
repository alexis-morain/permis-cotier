/** @vitest-environment jsdom */
/**
 * La leçon telle que la coquille la montre. La version du site est tenue par
 * `lecon-site.test.ts`, dans la cible par défaut.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/dom';
import { monterLecon, ID_LECON } from './lecon-site';
import { evenement } from '../lib/mesure';
import { noterLaFin } from '../lib/lecon-pas';
import { vibrer } from '../lib/natif';

vi.mock('../lib/cible', () => ({ POUR_APP: true }));
vi.mock('../lib/mesure', () => ({ evenement: vi.fn() }));
vi.mock('../lib/natif', () => ({ vibrer: vi.fn(), proposerLaNote: vi.fn() }));

const cours = { code: 'balisage', titre: 'Lire le balisage', chemin: '/cours/balisage' };
const suite = { type: 'lecon', chemin: '/cours/balisage/balisage-chenal-prefere', nom: 'Chenal préféré' };

/** Une leçon courte sans question, telle que `Lecon.astro` la rend dans l'app. */
function monter() {
  document.body.innerHTML = `
    <div class="lecon lecon--pas-a-pas">
      <div class="lecon__entete">
        <p class="lecon__chapitre"><span>Leçon 3 / 12</span><span class="discret" aria-hidden="true"> · </span><a href="/cours/balisage">Lire le balisage</a></p>
        <div class="lecon__barre" aria-hidden="true"><span style="transform:scaleX(0)"></span></div>
        <p class="visuellement-cache" aria-live="polite">Écran 1 sur 2</p>
      </div>
      <section class="ecran ecran--etape ecran--courant" tabindex="-1">
        <h2 class="ecran__titre">Signaux portuaires</h2><p>Le résumé de la notion.</p>
        <div class="lecon__suite"><button class="bouton bouton--principal" type="button">Terminer la leçon</button></div>
      </section>
      <p class="lecon__mode"><button type="button" class="bouton bouton--discret">Tout lire d’une traite</button></p>
    </div>
    <script type="application/json" id="${ID_LECON}">${JSON.stringify({ code: 'signaux-portuaires', cours, suite, questions: [] })}</script>`;
  monterLecon();
}

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  document.body.innerHTML = '';
  window.history.replaceState(null, '', '/');
});

describe('la leçon dans l’app', () => {
  // L'en-tête de la leçon colle sous l'heure : remonter au haut du bloc le
  // faisait coller par-dessus le titre de l'écran. L'app remonte en haut de
  // l'écran, là où est le bouton Retour, et jamais vers le bas.
  it('remonte sec en haut de l’écran quand on change d’écran', () => {
    monter();
    window.scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    document.querySelector<HTMLElement>('.lecon')!.getBoundingClientRect = () => ({ top: 158 - 500 }) as DOMRect;
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  it('compte l’écran où l’on est : la barre n’est pas vide à la première leçon', () => {
    monter();
    const barre = document.querySelector<HTMLElement>('.lecon__barre span')!;
    expect(barre.style.transform).toBe('scaleX(0.5)');
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    expect(barre.style.transform).toBe('scaleX(1)');
  });

  it('sort la leçon suivante de la liste de fin, pour la coller en bas', () => {
    monter();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    const bas = document.querySelector('.ecran--fin .lecon__suite')!;
    expect(bas.querySelector('a.bouton--principal')?.textContent).toBe('Leçon suivante : Chenal préféré');
    expect(document.querySelector('.fin__actions')?.textContent).not.toContain('Leçon suivante');
    expect(screen.getAllByRole('link', { name: 'Leçon suivante : Chenal préféré' })).toHaveLength(1);
  });

  it('après une vérification ratée, colle « Refaire la leçon » en bas et rend la suite à la liste', () => {
    window.history.replaceState({ index: 7 }, '', '/cours/balisage/signaux-portuaires');
    noterLaFin('signaux-portuaires', { bonnes: 1, total: 3 });
    monter();
    const principaux = document.querySelectorAll('.ecran--fin .bouton--principal');
    expect(principaux).toHaveLength(1);
    expect(principaux[0]!.textContent).toBe('Refaire la leçon');
    expect(principaux[0]!.closest('.lecon__suite')).toBeTruthy();
    expect(document.querySelector('.fin__actions')?.textContent).toContain('Leçon suivante : Chenal préféré');
  });

  it('garde la série d’où l’on vient comme geste principal, la suite dans la liste', () => {
    window.history.replaceState(null, '', '/cours/balisage/signaux-portuaires?retour=%2Frevoir');
    monter();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    const principal = document.querySelector('.ecran--fin .lecon__suite a')!;
    expect(principal.getAttribute('href')).toBe('/revoir');
    expect(principal.className).toBe('bouton bouton--principal');
    expect(document.querySelector('.fin__actions')?.textContent).toContain('Leçon suivante : Chenal préféré');
    expect(document.querySelectorAll('.ecran--fin [data-mesure="lecon-retour-serie"]')).toHaveLength(1);
  });
});

/** Une leçon de trois étapes, sans question : quatre écrans avec la fin. */
function monterLongue(search = '') {
  window.history.replaceState(null, '', `/cours/balisage/balisage-lateral${search}`);
  const etape = (n: number, courant: boolean) => `
    <section class="ecran ecran--etape${courant ? ' ecran--courant' : ''}" tabindex="-1">
      <h2 class="ecran__titre">Étape ${n}</h2><p>Texte ${n}.</p>
    </section>`;
  document.body.innerHTML = `
    <div class="lecon lecon--pas-a-pas">
      <div class="lecon__entete">
        <p class="lecon__chapitre"><span>Leçon 1 / 3</span></p>
        <div class="lecon__barre" aria-hidden="true"><span style="transform:scaleX(0)"></span></div>
        <p class="visuellement-cache" aria-live="polite">Écran 1 sur 4</p>
      </div>
      ${etape(1, true)}${etape(2, false)}${etape(3, false)}
      <p class="lecon__mode"><button type="button" class="bouton bouton--discret">Tout lire d’une traite</button></p>
    </div>
    <script type="application/json" id="${ID_LECON}">${JSON.stringify({ code: 'balisage-lateral', cours, suite, questions: [] })}</script>`;
  monterLecon();
}

const titreCourant = () => document.querySelector('.ecran--courant .ecran__titre')?.textContent;

describe('« Reprendre » rouvre la leçon où on l’a quittée (D6)', () => {
  it('rouvre au pas où l’on s’était arrêté', () => {
    monterLongue();
    expect(titreCourant()).toBe('Étape 1');
    fireEvent.click(screen.getByRole('button', { name: /Continuer|Étape|Suite/ }));
    expect(titreCourant()).toBe('Étape 2');

    // L'onglet est retouché, la leçon se rouvre.
    monterLongue();
    expect(titreCourant()).toBe('Étape 2');
    expect(document.querySelector('.visuellement-cache[aria-live]')?.textContent).toBe('Écran 2 sur 4');
  });

  it('n’en garde plus rien une fois la leçon finie', () => {
    monterLongue();
    for (let i = 0; i < 3; i++) fireEvent.click(document.querySelector('.ecran--courant .lecon__suite .bouton--principal')!);
    monterLongue();
    expect(titreCourant()).toBe('Étape 1');
  });

  it('repart du début quand on arrive d’une question ratée', () => {
    monterLongue();
    fireEvent.click(document.querySelector('.ecran--courant .lecon__suite .bouton--principal')!);
    monterLongue('?retour=%2Fentrainement%2Fbalisage');
    expect(titreCourant()).toBe('Étape 1');
  });
});

describe('le retour par l’historique retrouve « Leçon faite » (3e point du lot D10)', () => {
  const terminee = () => document.querySelector('.ecran--fin .fin__titre')?.textContent;

  it('rouvre l’écran de fin quitté, sans le refaire (ni mesure, ni vibration)', () => {
    // Astro garde ses clés dans `history.state` : l'entrée existe déjà au montage.
    window.history.replaceState({ index: 3, scrollX: 0, scrollY: 0 }, '', '/cours/balisage/signaux-portuaires');
    monter();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    expect(terminee()).toBe('Leçon faite');
    expect(vi.mocked(evenement).mock.calls.filter(([n]) => n === 'lecon-terminee')).toHaveLength(1);
    // Une clé d'Astro réécrite au défilement ne doit pas emporter la nôtre.
    window.history.replaceState({ ...window.history.state, scrollY: 120 }, '');

    // On part vers la série, la croix revient : la page est remontée de zéro.
    vi.mocked(evenement).mockClear();
    vi.mocked(vibrer).mockClear();
    monter();
    expect(terminee()).toBe('Leçon faite');
    expect(document.querySelector<HTMLElement>('.lecon__barre span')!.style.transform).toBe('scaleX(1)');
    expect(document.querySelector('.ecran--fin .lecon__suite a')?.textContent).toBe('Leçon suivante : Chenal préféré');
    expect(evenement).not.toHaveBeenCalledWith('lecon-terminee', expect.anything());
    expect(evenement).not.toHaveBeenCalledWith('lecon-commencee', expect.anything());
    expect(vibrer).not.toHaveBeenCalled();
  });

  it('ne rouvre pas la fin sur une entrée neuve : la leçon repart du début', () => {
    window.history.replaceState({ index: 3 }, '', '/cours/balisage/signaux-portuaires');
    monter();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    // Un lien suivi pousse une entrée neuve, sans notre clé.
    window.history.replaceState({ index: 4, scrollX: 0, scrollY: 0 }, '');
    monter();
    expect(terminee()).toBeUndefined();
    expect(document.querySelector('.ecran--courant .ecran__titre')?.textContent).toBe('Signaux portuaires');
  });

  it('« Revoir la leçon » efface la trace : un retour ne saute plus à la fin', () => {
    window.history.replaceState({ index: 3 }, '', '/cours/balisage/signaux-portuaires');
    monter();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer la leçon' }));
    fireEvent.click(screen.getByRole('button', { name: 'Revoir la leçon' }));
    monter();
    expect(terminee()).toBeUndefined();
  });
});
