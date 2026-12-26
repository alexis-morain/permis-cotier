/** @vitest-environment jsdom */
/**
 * L'écran de leçon en DOM nu : ce que l'îlot `Lecon` faisait une fois
 * hydraté, le script de la page le fait maintenant sans React. Mêmes textes,
 * même ARIA, mêmes attributs de mesure ; les tests reprennent ceux de l'îlot,
 * dans la cible du site. La variante de la coquille est tenue par
 * `lecon-site.app.test.ts`.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/dom';
import { ecransDe, libelleSuite, monterLecon, ID_LECON, type Suite } from './lecon-site';
import type { LeconAffichable } from '../lib/cours';
import type { QuestionAffichable } from '../lib/affichable';
import { aujourdhui, charger, etatInitial, sauvegarder, terminerLecon } from '../lib/progression';
import { estDue } from '../lib/quiz';
import { notionsDuTheme } from '../lib/notions';
import { proposerLaNote, vibrer } from '../lib/natif';
import { evenement } from '../lib/mesure';
import { lienAppStore } from '../lib/seo';

// Le retour d'un geste, vibration et son (`natif.ts`) : on regarde ce que la
// leçon demande, pas ce que le greffon en fait. La mesure de même.
vi.mock('../lib/natif', () => ({ vibrer: vi.fn(), proposerLaNote: vi.fn() }));
vi.mock('../lib/mesure', () => ({ evenement: vi.fn() }));

function question(id: string, reponses = ['a']): QuestionAffichable {
  return {
    id,
    theme: 'balisage',
    notion: 'balisage-lateral',
    reponses,
    enonce: `Énoncé de ${id}`,
    explication: `Explication de ${id}`,
    difficulte: 1,
    propositions: [
      { id: 'a', texte: 'Première' },
      { id: 'b', texte: 'Deuxième' },
      { id: 'c', texte: 'Troisième' },
    ],
    sources: [{ texte: 'Balisage AISM', ref: 'aism-mbs', url: '/source/aism-mbs' }],
  };
}

const ecrite: LeconAffichable = {
  code: 'balisage-lateral',
  nom: 'Marques latérales',
  courte: false,
  duree: 3,
  accroche: 'Tu rentres au port en venant du large.',
  etapes: [
    { titre: 'Le sens conventionnel', paragraphes: ['Du large vers le port.', 'En sortant, tout s’inverse.'] },
    { titre: 'Bâbord', paragraphes: ['Rouge et cylindrique.'], visuel: 'balisage/laterale-babord.svg', alt: 'Une bouée rouge.' },
  ],
  piege: 'En sortant, la rouge est à droite.',
  retenir: ['Rouge à bâbord.', 'Vert à tribord.'],
  sources: [
    { texte: 'Balisage AISM, région A', ref: 'aism-mbs', provenance: 'fiche', url: '/source/aism-mbs' },
  ],
  questions: [question('balisage-0001'), question('balisage-0002', ['b'])],
};

const courte: LeconAffichable = {
  code: 'signaux-portuaires',
  nom: 'Signaux portuaires',
  courte: true,
  duree: 1,
  etapes: [{ titre: 'Signaux portuaires', paragraphes: ['Le résumé de la notion.'] }],
  retenir: [],
  sources: [],
  questions: [],
};

const cours = { code: 'balisage', titre: 'Lire le balisage', chemin: '/cours/balisage' };
const chenal: Suite = { type: 'lecon', chemin: '/cours/balisage/balisage-chenal-prefere', nom: 'Chenal préféré' };

/** La page telle que `Lecon.astro` et `[notion].astro` la rendent avant le script. */
function pageServeur(lecon: LeconAffichable, suite: Suite | null = chenal, autres: object = {}): string {
  const ecrans = ecransDe(lecon);
  const types = ecrans.map((e) => e.type);
  const n = lecon.questions.length;
  const sections = ecrans.map((e, i) => {
    if (e.type === 'fin') return '';
    let corps = '';
    if (e.type === 'accroche') corps = `<p class="ecran__accroche">${e.texte}</p>`;
    if (e.type === 'etape') {
      corps = `<h2 class="ecran__titre">${lecon.courte ? '' : `<span class="ecran__numero">${e.numero}</span>`}${e.etape.titre}</h2>`;
      if (e.etape.visuel) corps += `<figure class="ecran__visuel"><img src="/visuels/${e.etape.visuel}" alt="${e.etape.alt}"></figure>`;
      corps += e.etape.paragraphes.map((p) => `<p>${p}</p>`).join('');
    }
    if (e.type === 'piege') corps = `<div class="piege"><p class="piege__titre">Le piège</p><p>${e.texte}</p></div>`;
    if (e.type === 'retenir') corps = `<div class="retenir"><p class="retenir__titre">À retenir</p><ul>${e.lignes.map((l) => `<li>${l}</li>`).join('')}</ul></div>`;
    if (e.type === 'verification') {
      corps = `<h2 class="ecran__titre">Vérifie ce que tu as retenu</h2><p class="discret">${n} questions de la banque sur cette notion. La vérification a besoin de JavaScript.</p>`;
    }
    if (i === 0) corps += `<div class="lecon__suite"><button class="bouton bouton--principal" type="button">${libelleSuite(types, 0)}</button></div>`;
    return `<section class="ecran ecran--${e.type}${i === 0 ? ' ecran--courant' : ''}"${i === 0 ? ' tabindex="-1"' : ''}>${corps}</section>`;
  });
  const bloc = { code: lecon.code, cours, ...(suite ? { suite } : {}), questions: lecon.questions, ...autres };
  return `
    <article>
      <div class="lecon lecon--pas-a-pas">
        <div class="lecon__entete">
          <p class="lecon__chapitre"><a href="/cours/balisage">Lire le balisage</a><span class="discret"> · leçon 1 sur 12 · ${lecon.duree} min</span></p>
          <div class="lecon__barre" aria-hidden="true"><span style="transform:scaleX(0)"></span></div>
          <p class="visuellement-cache" aria-live="polite">Écran 1 sur ${ecrans.length}</p>
        </div>
        ${sections.join('')}
        <p class="lecon__mode"><button type="button" class="bouton bouton--discret">Tout lire d’une traite</button></p>
      </div>
    </article>
    <script type="application/json" id="${ID_LECON}">${JSON.stringify(bloc)}</script>`;
}

/** Sans suite (`null`), la leçon est la dernière du parcours. */
function monter(lecon: LeconAffichable, suite: Suite | null = chenal, autres: object = {}) {
  document.body.innerHTML = pageServeur(lecon, suite, autres);
  monterLecon();
}

const cliquer = (nom: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: nom }));
const courant = () => document.querySelector('.ecran--courant');

/** Jusqu'à la vérification de la leçon écrite. */
function allerALaVerification() {
  for (let i = 0; i < 4; i += 1) cliquer('Continuer');
  cliquer('Vérifier ce que j’ai retenu');
}

beforeEach(() => {
  vi.mocked(vibrer).mockClear();
  vi.mocked(evenement).mockClear();
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('les écrans d’une leçon', () => {
  it('enchaînent accroche, étapes, piège, mémo, vérification, fin', () => {
    expect(ecransDe(ecrite).map((e) => e.type)).toEqual([
      'accroche', 'etape', 'etape', 'piege', 'retenir', 'verification', 'fin',
    ]);
  });

  it('se réduisent au résumé et à la fin pour une leçon courte sans question', () => {
    expect(ecransDe(courte).map((e) => e.type)).toEqual(['etape', 'fin']);
  });

  it('nomment le bouton d’avance selon ce qui suit', () => {
    const types = ecransDe(ecrite).map((e) => e.type);
    expect(libelleSuite(types, 0)).toBe('Continuer');
    expect(libelleSuite(types, 4)).toBe('Vérifier ce que j’ai retenu');
    expect(libelleSuite(['etape', 'fin'], 0)).toBe('Terminer la leçon');
    expect(libelleSuite(['accroche', 'etape', 'fin'], 1)).toBe('Terminer la leçon');
  });
});

describe('l’écran de leçon', () => {
  it('garde tout le texte du serveur, l’écran courant marqué, les autres tus', () => {
    monter(ecrite);
    expect(screen.getByText('Tu rentres au port en venant du large.')).toBeTruthy();
    expect(document.body.textContent).toContain('Du large vers le port.');
    expect(document.body.textContent).toContain('Rouge à bâbord.');
    expect(document.querySelectorAll('.ecran--courant')).toHaveLength(1);
    expect(courant()?.classList.contains('ecran--accroche')).toBe(true);
    expect(courant()?.getAttribute('tabindex')).toBe('-1');
    const tus = [...document.querySelectorAll('section.ecran')].filter((s) => s.getAttribute('aria-hidden') === 'true');
    expect(tus).toHaveLength(5);
    expect(document.querySelectorAll('.lecon__suite')).toHaveLength(1);
  });

  it('remplace l’annonce de la vérification par sa première question', () => {
    monter(ecrite);
    expect(document.body.textContent).not.toContain('besoin de JavaScript');
    expect(document.querySelector('.ecran--verification .verification__enonce')?.textContent).toBe('Énoncé de balisage-0001');
  });

  it('avance d’un écran à la fois avec « Continuer »', () => {
    monter(ecrite);
    cliquer('Continuer');
    expect(courant()?.classList.contains('ecran--etape')).toBe(true);
    cliquer('Revenir');
    expect(courant()?.classList.contains('ecran--accroche')).toBe(true);
  });

  it('suit l’avancement sur la barre et l’annonce, une seule fois', () => {
    monter(ecrite);
    const barre = document.querySelector<HTMLElement>('.lecon__barre span')!;
    const annonce = document.querySelector('[aria-live]')!;
    expect(annonce.textContent).toBe('Écran 1 sur 7');
    cliquer('Continuer');
    expect(barre.style.transform).toBe(`scaleX(${1 / 6})`);
    expect(annonce.textContent).toBe('Écran 2 sur 7');
  });

  it('donne le focus à l’écran où l’on arrive', () => {
    monter(ecrite);
    cliquer('Continuer');
    vi.runAllTimers();
    expect(document.activeElement).toBe(courant());
  });

  // Viser le haut de la leçon faisait descendre une page déjà en haut, et
  // remonter une page lue jusqu'en bas par un saut puis une glissade.
  describe('le défilement d’un écran à l’autre', () => {
    /** La page défilée à `y`, la leçon commençant à `haut` px du haut de la page. */
    function poser(y: number, haut: number) {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
      document.querySelector<HTMLElement>('.lecon')!.getBoundingClientRect = () => ({ top: haut - y }) as DOMRect;
    }

    it('remonte sec, sans glisser, au haut de la leçon quand on l’a lue jusqu’en bas', () => {
      monter(ecrite);
      poser(669, 158);
      cliquer('Continuer');
      expect(window.scrollTo).toHaveBeenCalledTimes(1);
      expect(window.scrollTo).toHaveBeenCalledWith(0, 142);
      vi.runAllTimers();
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      expect(window.scrollTo).toHaveBeenCalledTimes(1);
    });

    it('ne descend pas une page déjà en haut', () => {
      monter(ecrite);
      poser(0, 158);
      cliquer('Continuer');
      vi.runAllTimers();
      expect(window.scrollTo).not.toHaveBeenCalled();
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });

    it('remonte aussi à la question suivante de la vérification', () => {
      monter(ecrite);
      allerALaVerification();
      fireEvent.click(document.querySelector('.ecran--verification .proposition')!);
      cliquer('Valider');
      vi.runAllTimers();
      vi.mocked(window.scrollTo).mockClear();
      poser(900, 158);
      cliquer('Question suivante');
      expect(window.scrollTo).toHaveBeenCalledWith(0, 142);
    });
  });

  it('annonce la vérification sur le bouton du dernier écran de contenu', () => {
    monter(ecrite);
    for (let i = 0; i < 4; i += 1) cliquer('Continuer');
    expect(screen.getByRole('button', { name: 'Vérifier ce que j’ai retenu' })).toBeTruthy();
  });

  it('corrige chaque question, compte le score et marque la leçon faite', () => {
    monter(ecrite);
    allerALaVerification();

    expect(screen.getByText('Énoncé de balisage-0001')).toBeTruthy();
    expect(screen.getByText(/Une ou deux bonnes réponses/)).toBeTruthy();
    cliquer(/Première/);
    cliquer('Valider');
    expect(screen.getByText('Bonne réponse')).toBeTruthy();
    expect(screen.queryByText(/Une ou deux bonnes réponses/)).toBeNull();
    cliquer('Question suivante');

    expect(screen.getByText('Énoncé de balisage-0002')).toBeTruthy();
    expect(screen.queryByText(/Une ou deux bonnes réponses/)).toBeNull();
    cliquer(/Première/);
    cliquer('Valider');
    expect(screen.getByText('Raté')).toBeTruthy();
    cliquer('Terminer la leçon');

    expect(screen.getByText(/à la vérification/).textContent).toContain('1 sur 2');
    expect(screen.getByRole('link', { name: /Leçon suivante/ }).getAttribute('href')).toBe('/cours/balisage/balisage-chenal-prefere');

    const etat = charger();
    expect(etat.lecons['balisage-lateral']).toMatchObject({ bonnes: 1, total: 2 });
    expect(etat.questions['balisage-0001']?.derniereReussie).toBe(true);
    expect(etat.questions['balisage-0002']?.derniereReussie).toBe(false);
  });

  it('garde le même bouton d’action de « Valider » à la question suivante', () => {
    monter(ecrite);
    allerALaVerification();
    const action = screen.getByRole('button', { name: 'Valider' }) as HTMLButtonElement;
    expect(action.disabled).toBe(true);
    cliquer(/Première/);
    expect(action.disabled).toBe(false);
    fireEvent.click(action);
    expect(action.textContent).toBe('Question suivante');
    fireEvent.click(action);
    expect(action.isConnected).toBe(true);
    expect(action.textContent).toBe('Valider');
  });

  it('ne laisse pas cocher plus de deux propositions', () => {
    monter(ecrite);
    allerALaVerification();
    cliquer(/Première/);
    cliquer(/Deuxième/);
    const troisieme = screen.getByRole('button', { name: /Troisième/ }) as HTMLButtonElement;
    expect(troisieme.disabled).toBe(true);
    expect(screen.getByRole('button', { name: /Première/ }).getAttribute('aria-pressed')).toBe('true');
    expect(troisieme.getAttribute('aria-pressed')).toBe('false');
    cliquer(/Première/);
    expect(troisieme.disabled).toBe(false);
  });

  it('montre la bonne réponse et la fausse cochée à la correction', () => {
    monter(ecrite);
    allerALaVerification();
    cliquer(/Première/);
    cliquer('Valider');
    cliquer('Question suivante');
    cliquer(/Première/);
    cliquer('Valider');
    expect(screen.getByRole('button', { name: /Première/ }).className).toBe('proposition proposition--fausse');
    expect(screen.getByRole('button', { name: /Deuxième/ }).className).toBe('proposition proposition--juste');
    expect(screen.getByRole('button', { name: /Troisième/ }).className).toBe('proposition');
    const source = screen.getByRole('link', { name: 'Balisage AISM' });
    expect(source.getAttribute('data-mesure')).toBe('source-ouverte');
    expect(source.getAttribute('target')).toBe('_blank');
    expect(screen.getByRole('link', { name: 'Signaler une erreur' }).getAttribute('href')).toBe('/signaler?question=balisage-0002');
  });

  it('termine une leçon courte sans question, marquée faite à zéro sur zéro', () => {
    monter(courte, null);
    cliquer('Terminer la leçon');
    expect(screen.getByText('Leçon faite')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Retour au cours' })).toBeTruthy();
    expect(charger().lecons['signaux-portuaires']).toMatchObject({ bonnes: 0, total: 0 });
  });

  it('tend le cours suivant après la dernière leçon d’un cours', () => {
    monter(courte, { type: 'cours', chemin: '/cours/barre-route', titre: 'Se croiser sans se toucher' });
    cliquer('Terminer la leçon');
    expect(screen.getByText(/dernière leçon de « Lire le balisage »/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cours suivant : Se croiser sans se toucher' }).getAttribute('href')).toBe('/cours/barre-route');
  });

  it('à la fin d’un cours, l’entraînement du thème vient après le cours suivant', () => {
    monter(courte, { type: 'cours', chemin: '/cours/barre-route', titre: 'Se croiser sans se toucher' });
    cliquer('Terminer la leçon');
    const fin = document.querySelector<HTMLElement>('.ecran--fin')!;
    const theme = [...fin.querySelectorAll('a')].find((a) => a.textContent === 'S’entraîner sur le thème')!;
    expect(theme.getAttribute('href')).toBe('/entrainement/balisage');
    expect(theme.getAttribute('data-mesure')).toBe('lecon-entrainement-theme');
    expect(theme.className).toBe('bouton');
    const liens = [...fin.querySelectorAll('a')].map((a) => a.textContent);
    expect(liens.indexOf('Cours suivant : Se croiser sans se toucher')).toBeLessThan(liens.indexOf('S’entraîner sur le thème'));
  });

  it('à la fin d’un cours, l’entraînement du thème remplace celui de la notion', () => {
    monter(courte, { type: 'cours', chemin: '/cours/barre-route', titre: 'Se croiser sans se toucher' });
    cliquer('Terminer la leçon');
    expect(screen.queryByRole('link', { name: 'S’entraîner sur cette notion' })).toBeNull();
  });

  describe('la ligne vers l’app, à la fin d’un cours', () => {
    const suiteCours = { type: 'cours', chemin: '/cours/barre-route', titre: 'Se croiser sans se toucher' } as const;
    const ligne = () => screen.queryByRole('link', { name: /Révise aussi hors ligne avec l’app/ });
    const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
    const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36';

    afterEach(() => vi.restoreAllMocks());

    it('sur un iPhone, mène à l’App Store, mesurée', () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(iPhone);
      monter(courte, suiteCours);
      cliquer('Terminer la leçon');
      const lien = ligne()!;
      expect(lien.getAttribute('href')).toBe(lienAppStore('site-fin-cours'));
      expect(lien.getAttribute('data-mesure')).toBe('cours-app-store');
      expect(lien.className).not.toContain('bouton');
    });

    it('sur Android, rien', () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(android);
      monter(courte, suiteCours);
      cliquer('Terminer la leçon');
      expect(ligne()).toBeNull();
    });

    it('au milieu d’un cours, rien : le cours n’est pas fini', () => {
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(iPhone);
      monter(courte);
      cliquer('Terminer la leçon');
      expect(ligne()).toBeNull();
    });
  });

  it('au milieu d’un cours, pas d’entraînement du thème : celui de la notion suffit', () => {
    monter(courte);
    cliquer('Terminer la leçon');
    expect(screen.queryByRole('link', { name: 'S’entraîner sur le thème' })).toBeNull();
  });

  it('bascule en lecture continue et revient au pas à pas', () => {
    monter(ecrite);
    const racine = document.querySelector('.lecon')!;
    expect(racine.classList.contains('lecon--pas-a-pas')).toBe(true);
    cliquer('Tout lire d’une traite');
    expect(racine.classList.contains('lecon--pas-a-pas')).toBe(false);
    expect(document.querySelectorAll('section[aria-hidden]')).toHaveLength(0);
    cliquer('Reprendre pas à pas');
    expect(racine.classList.contains('lecon--pas-a-pas')).toBe(true);
  });

  it('se refait du début avec « Refaire la leçon », la vérification remise à zéro', () => {
    monter(ecrite);
    allerALaVerification();
    for (let i = 0; i < 2; i += 1) {
      cliquer(/Première/);
      cliquer('Valider');
      cliquer(/Question suivante|Terminer la leçon/);
    }
    cliquer('Refaire la leçon');
    expect(document.querySelector('.ecran--fin')).toBeNull();
    expect(courant()?.classList.contains('ecran--accroche')).toBe(true);
    expect(document.querySelector('.verification__enonce')?.textContent).toBe('Énoncé de balisage-0001');
    allerALaVerification();
    for (let i = 0; i < 2; i += 1) {
      cliquer(/Deuxième/);
      cliquer('Valider');
      cliquer(/Question suivante|Terminer la leçon/);
    }
    expect(screen.getByText(/à la vérification/).textContent).toContain('1 sur 2');
    expect(vi.mocked(vibrer).mock.calls.filter(([g]) => g === 'lecon')).toHaveLength(2);
  });

  describe('la fin dit le score comme il est', () => {
    const trois = { ...ecrite, questions: [question('balisage-0001'), question('balisage-0002'), question('balisage-0003')] };
    /** Va au bout de la vérification avec `bonnes` réponses justes sur trois. */
    function finirAvec(bonnes: number) {
      monter(trois);
      allerALaVerification();
      for (let i = 0; i < 3; i += 1) {
        cliquer(i < bonnes ? /Première/ : /Deuxième/);
        cliquer('Valider');
        cliquer(/Question suivante|Terminer la leçon/);
      }
    }
    const titre = () => document.querySelector('.fin__titre')?.textContent;
    const premier = () => document.querySelector('.fin__actions')!.firstElementChild!;

    it('à 1 sur 3, propose d’abord de refaire la leçon, et la compte quand même faite', () => {
      finirAvec(1);
      expect(titre()).toBe('Pas encore acquis');
      expect(document.querySelector('.fin__score')?.textContent).toBe(
        '1 sur 3 à la vérification. La leçon compte comme faite, mais refais-la avant de passer à la suite. Les questions ratées t’attendent dans ta révision.',
      );
      expect(premier().textContent).toBe('Refaire la leçon');
      expect(document.querySelectorAll('.ecran--fin .bouton--principal')).toHaveLength(1);
      expect(premier().className).toBe('bouton bouton--principal');
      expect(screen.getByRole('link', { name: /Leçon suivante/ }).className).toBe('bouton');
      expect(screen.queryByRole('button', { name: 'Revoir la leçon' })).toBeNull();

      const etat = charger();
      expect(etat.lecons['balisage-lateral']).toMatchObject({ bonnes: 1, total: 3 });
      // Les ratées sont dues le jour même, donc déjà dans « À revoir ».
      expect(estDue(etat.questions['balisage-0002'], aujourdhui())).toBe(true);
      expect(estDue(etat.questions['balisage-0003'], aujourdhui())).toBe(true);
      expect(estDue(etat.questions['balisage-0001'], aujourdhui())).toBe(false);

      cliquer('Refaire la leçon');
      expect(courant()?.classList.contains('ecran--accroche')).toBe(true);
    });

    it('à 2 sur 3, la leçon est faite et la suite reste le premier bouton', () => {
      finirAvec(2);
      expect(titre()).toBe('Leçon faite');
      expect(premier().textContent).toBe('Leçon suivante : Chenal préféré');
      expect(premier().className).toBe('bouton bouton--principal');
      expect(screen.getByRole('button', { name: 'Revoir la leçon' })).toBeTruthy();
    });

    it('venu d’une série, refaire passe aussi devant le retour', () => {
      window.history.replaceState(null, '', '/cours/balisage/balisage-lateral?retour=%2Frevoir');
      finirAvec(0);
      window.history.replaceState(null, '', '/');
      expect(premier().textContent).toBe('Refaire la leçon');
      expect(document.querySelectorAll('.ecran--fin .bouton--principal')).toHaveLength(1);
      expect(document.querySelector('.ecran--fin [data-mesure="lecon-retour-serie"]')).toBeTruthy();
    });
  });

  it('ne monte rien deux fois sur la même page', () => {
    monter(ecrite);
    monterLecon();
    cliquer('Continuer');
    expect(courant()?.classList.contains('ecran--etape')).toBe(true);
    expect(document.querySelectorAll('.verification')).toHaveLength(1);
    expect(vi.mocked(evenement).mock.calls.filter(([n]) => n === 'lecon-commencee')).toHaveLength(1);
  });

  it('laisse la page du serveur telle quelle sans données lisibles', () => {
    document.body.innerHTML = pageServeur(ecrite).replace(/<script[^]*<\/script>/, '');
    const avant = document.body.innerHTML;
    monterLecon();
    expect(document.body.innerHTML).toBe(avant);
  });
});

describe('la mesure', () => {
  it('compte la leçon commencée puis terminée, avec son score', () => {
    monter(courte, null);
    expect(vi.mocked(evenement).mock.calls).toEqual([['lecon-commencee', { notion: 'signaux-portuaires', cours: 'balisage' }]]);
    cliquer('Terminer la leçon');
    expect(vi.mocked(evenement).mock.calls.at(-1)).toEqual([
      'lecon-terminee', { notion: 'signaux-portuaires', cours: 'balisage', bonnes: 0, total: 0 },
    ]);
  });

  it('porte chaque attribut de mesure de la fin sur un seul élément', () => {
    monter(ecrite);
    allerALaVerification();
    for (let i = 0; i < 2; i += 1) {
      cliquer(/Première/);
      cliquer('Valider');
      cliquer(/Question suivante|Terminer la leçon/);
    }
    const mesures = [...document.querySelectorAll('.ecran--fin [data-mesure]')].map((n) => n.getAttribute('data-mesure'));
    expect(mesures).toEqual(['lecon-suivante', 'lecon-entrainement']);
  });

  it('ouvre la fiche-mémo du cours à la fin de sa dernière leçon, et seulement là', () => {
    const finir = () => {
      allerALaVerification();
      for (let i = 0; i < 2; i += 1) {
        cliquer(/Première/);
        cliquer('Valider');
        cliquer(/Question suivante|Terminer la leçon/);
      }
    };
    monter(ecrite);
    finir();
    expect(document.querySelector('.ecran--fin a[data-mesure="lecon-memo"]')).toBeNull();

    monter(ecrite, { type: 'cours', chemin: '/cours/barre-route', titre: 'Se croiser sans se toucher' });
    finir();
    const lien = document.querySelector('.ecran--fin a[data-mesure="lecon-memo"]');
    expect(lien?.getAttribute('href')).toBe('/cours/balisage/memo');
    expect(lien?.textContent).toBe('À relire la veille');
  });
});

describe('le retour de chaque geste', () => {
  it('fait vibrer et sonner cocher, juste, faux, puis la leçon finie, dans cet ordre', () => {
    monter(ecrite);
    allerALaVerification();
    expect(vibrer).not.toHaveBeenCalled();

    cliquer(/Première/);
    expect(vi.mocked(vibrer).mock.calls).toEqual([['choix']]);
    cliquer('Valider');
    expect(vi.mocked(vibrer).mock.calls.at(-1)).toEqual(['juste']);
    cliquer('Question suivante');

    cliquer(/Première/);
    cliquer('Valider');
    cliquer('Terminer la leçon');

    expect(vi.mocked(vibrer).mock.calls).toEqual([['choix'], ['juste'], ['choix'], ['faux'], ['lecon']]);
  });

  it('ne sonne qu’une fois la fin d’une leçon courte', () => {
    monter(courte, null);
    cliquer('Terminer la leçon');
    cliquer('Tout lire d’une traite');
    cliquer('Reprendre pas à pas');
    expect(vi.mocked(vibrer).mock.calls).toEqual([['lecon']]);
  });

  const faites = (codes: string[]) =>
    localStorage.setItem(
      'permis-cotier:progression',
      JSON.stringify({
        version: 1,
        lecons: Object.fromEntries(codes.map((c) => [c, { faiteLe: '2026-12-01', bonnes: 1, total: 1 }])),
      }),
    );

  it('propose la note à la fin de la dernière leçon d’un chapitre dont toutes les leçons sont faites, une seule fois', () => {
    vi.mocked(proposerLaNote).mockClear();
    faites(['balisage-chenal-prefere']);
    monter(courte, null, { leconsDuCours: ['balisage-chenal-prefere', 'signaux-portuaires'] });
    cliquer('Terminer la leçon');
    cliquer('Tout lire d’une traite');
    cliquer('Reprendre pas à pas');
    expect(proposerLaNote).toHaveBeenCalledTimes(1);
  });

  it('ne propose pas la note si une autre leçon du chapitre n’est pas faite', () => {
    vi.mocked(proposerLaNote).mockClear();
    faites([]);
    monter(courte, null, { leconsDuCours: ['balisage-chenal-prefere', 'signaux-portuaires'] });
    cliquer('Terminer la leçon');
    expect(proposerLaNote).not.toHaveBeenCalled();
  });

  it('ne propose pas la note à la fin d’une leçon qui n’est pas la dernière du chapitre', () => {
    vi.mocked(proposerLaNote).mockClear();
    monter(courte);
    cliquer('Terminer la leçon');
    expect(proposerLaNote).not.toHaveBeenCalled();
  });
});

describe('la lecture continue', () => {
  it('ne montre ni « Leçon faite » ni le bouton de suite avant la fin', () => {
    monter(ecrite);
    cliquer('Tout lire d’une traite');
    expect(screen.queryByText('Leçon faite')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuer' })).toBeNull();
    expect(screen.getByText('Énoncé de balisage-0001')).toBeTruthy();
  });

  it('donne un bouton pour finir une leçon sans question', () => {
    monter(courte);
    cliquer('Tout lire d’une traite');
    cliquer('Terminer la leçon');
    expect(screen.getByText('Leçon faite')).toBeTruthy();
    expect(charger().lecons['signaux-portuaires']).toBeTruthy();
    expect(screen.queryAllByRole('button', { name: 'Terminer la leçon' })).toHaveLength(0);
  });
});

describe('mélange des propositions de la vérification', () => {
  const lignes = () => [...document.querySelectorAll<HTMLElement>('.propositions .proposition')];
  const textes = () => lignes().map((n) => n.children[1]?.textContent ?? '');

  it('nomme les lignes dans l’ordre de l’écran', () => {
    monter(ecrite);
    allerALaVerification();
    expect(lignes().map((n) => n.querySelector('.proposition__lettre')?.textContent)).toEqual(['A', 'B', 'C']);
  });

  it('ne déplace pas les propositions quand on coche et qu’on corrige', () => {
    monter(ecrite);
    allerALaVerification();
    const depart = textes();
    fireEvent.click(lignes()[0]!);
    expect(textes()).toEqual(depart);
    cliquer('Valider');
    expect(textes()).toEqual(depart);
  });

  // Avec trois propositions, deux tirages se ressemblent une fois sur six :
  // il faut plusieurs tours pour que l'échec soit une information.
  it('change d’ordre d’une leçon à l’autre', () => {
    const ordres = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      monter(ecrite);
      ordres.add(textes().join('|'));
    }
    expect(ordres.size).toBeGreaterThan(1);
  });
});

describe('le retour vers la série', () => {
  afterEach(() => window.history.replaceState({}, '', '/'));

  it('ramène là d’où l’on vient, en tête et à la fin', () => {
    window.history.replaceState({}, '', '/cours/balisage/balisage-lateral?retour=%2Frevoir');
    monter(courte);

    const enTete = screen.getByRole('link', { name: 'Revenir à ta série du jour' });
    expect(enTete.getAttribute('href')).toBe('/revoir');
    expect(enTete.closest('.lecon__retour')?.nextElementSibling?.className).toBe('lecon__barre');

    cliquer('Terminer la leçon');
    expect(screen.getAllByRole('link', { name: 'Revenir à ta série du jour' }).length).toBe(2);
    expect(document.querySelector('.fin__actions a')?.className).toBe('bouton bouton--principal');
    expect(screen.getByRole('link', { name: /Leçon suivante/ }).className).toBe('bouton');
  });

  it('ne propose rien quand l’adresse ne dit pas d’où l’on vient', () => {
    monter(courte);
    expect(screen.queryByRole('link', { name: /Revenir/ })).toBeNull();
  });

  it('ne suit pas une adresse qui n’est pas du site', () => {
    window.history.replaceState({}, '', '/cours/balisage/balisage-lateral?retour=https%3A%2F%2Fexemple.fr');
    monter(courte);
    expect(screen.queryByRole('link', { name: /Revenir/ })).toBeNull();
  });

  it('renvoie sur les questions de la notion, pas sur tout le thème', () => {
    monter(ecrite);
    allerALaVerification();
    for (let i = 0; i < 2; i += 1) {
      cliquer(/Première/);
      cliquer('Valider');
      cliquer(/Question suivante|Terminer la leçon/);
    }
    const lien = screen.getByRole('link', { name: /S’entraîner sur cette notion/ });
    expect(lien.getAttribute('href')).toBe('/entrainement/notion/balisage-lateral');
  });
});

/**
 * Le son des signaux (lot H) : une question de vérification qui montre une
 * frise de `sons/` porte le bouton « Écouter le signal » juste dessous. Le
 * bouton arrive en `import()`, chargé seulement pour ces questions-là.
 */
describe('le son des signaux', () => {
  beforeEach(() => {
    vi.stubGlobal('AudioContext', class { resume() { return Promise.resolve(); } });
  });
  afterEach(() => vi.unstubAllGlobals());

  const avecSon: LeconAffichable = {
    ...ecrite,
    questions: [
      { ...question('signaux-0018'), visuel: { fichier: 'sons/coude.svg', alt: 'Un son prolongé.', credit: 'code' } },
      question('balisage-0002', ['b']),
    ],
  };

  it('pose le bouton sous la frise, et le retire à la question suivante', async () => {
    monter(avecSon);
    allerALaVerification();
    await vi.dynamicImportSettled();
    const bouton = screen.getByRole('button', { name: 'Écouter le signal, 5 secondes' });
    expect(bouton.parentElement?.previousElementSibling?.matches('img.jeu__visuel')).toBe(true);
    cliquer(/Première/);
    cliquer('Valider');
    cliquer('Question suivante');
    await vi.dynamicImportSettled();
    expect(screen.queryByRole('button', { name: /Écouter le signal/ })).toBeNull();
    expect(document.querySelector('.signal-ecoute-lieu')).toBeNull();
  });

  it("n'en pose aucun sous un autre visuel", async () => {
    monter({
      ...ecrite,
      questions: [{ ...question('balisage-0001'), visuel: { fichier: 'balisage/laterale-babord.svg', alt: 'Une bouée rouge.', credit: 'code' } }],
    });
    allerALaVerification();
    await vi.dynamicImportSettled();
    expect(document.querySelector('.signal-ecoute-lieu')).toBeNull();
  });
});

describe('le badge gagné en fin de leçon', () => {
  // La banque du thème, telle que la page la passe : les identifiants seuls.
  const banque = { theme: 'signaux', banque: ['signaux-0001', 'signaux-0002'] };

  /** Toutes les leçons du thème suivies, sauf celle qu'on va finir. */
  function presqueTout() {
    const autres = notionsDuTheme('signaux').filter((n) => n.code !== 'signaux-portuaires');
    sauvegarder(autres.reduce((e, n) => terminerLecon(e, n.code, { bonnes: 0, total: 0 }, '2026-10-01'), etatInitial()));
  }

  const region = () => document.querySelector('.ecran--fin .badges-gagnes');

  beforeEach(() => vi.useRealTimers());

  it('« Parcouru » à la dernière leçon du thème, annoncé sous « Leçon faite » et gardé', async () => {
    presqueTout();
    document.body.innerHTML = pageServeur(courte, null, banque);
    monterLecon();
    cliquer('Terminer la leçon');
    expect(region()?.getAttribute('role')).toBe('status');
    await vi.waitFor(() => expect(region()?.textContent).toContain('Palier gagné'), { timeout: 3000 });
    const n = notionsDuTheme('signaux').length;
    expect(region()!.textContent).toContain('Parcouru');
    expect(region()!.textContent).toContain(`Les ${n} leçons des signaux suivies`);
    expect(charger().badges).toEqual({ signaux: { parcouru: aujourdhui() } });
    // La leçon sonne déjà : le badge ne rajoute pas un second son.
    expect(vi.mocked(vibrer).mock.calls).toEqual([['lecon']]);
  });

  it('ne s’annonce qu’une fois : la leçon refaite ne redit rien', async () => {
    presqueTout();
    document.body.innerHTML = pageServeur(courte, null, banque);
    monterLecon();
    cliquer('Terminer la leçon');
    await vi.waitFor(() => expect(region()?.textContent).toContain('Palier gagné'), { timeout: 3000 });
    cliquer('Revoir la leçon');
    cliquer('Terminer la leçon');
    await new Promise((r) => setTimeout(r, 50));
    expect(region()?.textContent ?? '').toBe('');
  });

  it('rien sans la banque du thème : la page d’avant ne casse pas', async () => {
    presqueTout();
    monter(courte, null);
    cliquer('Terminer la leçon');
    await new Promise((r) => setTimeout(r, 50));
    expect(region()?.textContent ?? '').toBe('');
    expect(charger().badges).toEqual({});
  });
});
