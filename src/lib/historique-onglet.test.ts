/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  noterLaPage,
  cheminPrecedent,
  revenirOuAller,
  suivreLeRetour,
  suivreLeRetourDeLaSerie,
} from './historique-onglet';

/**
 * L'historique d'un onglet de la coquille (audit d'ergonomie du 22 décembre,
 * D1, D2, D3). Le routeur d'Astro numérote les entrées (`history.state.index`),
 * mais ne dit pas quelle page se cache derrière : on la note à chaque page
 * affichée, et on sait alors si « Retour » ou la croix d'une série ramène à
 * l'écran d'où l'on vient.
 */

function histoire(index: number | undefined) {
  return { state: index === undefined ? null : { index }, back: vi.fn() } as unknown as History;
}
function ici(chemin: string) {
  return new URL(chemin, 'https://app.test') as unknown as Location;
}

beforeEach(() => sessionStorage.clear());

describe('noterLaPage et cheminPrecedent', () => {
  it('ne connaît rien d’une arrivée directe', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    expect(cheminPrecedent(histoire(0))).toBeNull();
  });

  it('rend la page de l’entrée précédente, requête comprise', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    noterLaPage(histoire(1), ici('/cours/balisage/cardinales?retour=%2Frevoir'));
    expect(cheminPrecedent(histoire(1))).toBe('/accueil');
    noterLaPage(histoire(2), ici('/cours/balisage'));
    expect(cheminPrecedent(histoire(2))).toBe('/cours/balisage/cardinales?retour=%2Frevoir');
  });

  it('oublie ce qui suivait quand on repart d’une entrée plus ancienne', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    noterLaPage(histoire(1), ici('/revoir'));
    noterLaPage(histoire(2), ici('/cours/a/b'));
    // Retour à l'entrée 1, puis une autre page prend la place de l'entrée 2.
    noterLaPage(histoire(1), ici('/revoir'));
    noterLaPage(histoire(2), ici('/profil'));
    expect(cheminPrecedent(histoire(2))).toBe('/revoir');
  });

  it('ignore une page sans numéro d’entrée', () => {
    noterLaPage(histoire(undefined), ici('/accueil'));
    expect(cheminPrecedent(histoire(undefined))).toBeNull();
  });

  it('tient la barre oblique finale pour la même page', () => {
    noterLaPage(histoire(0), ici('/entrainement/'));
    noterLaPage(histoire(1), ici('/entrainement/balisage'));
    expect(cheminPrecedent(histoire(1))).toBe('/entrainement');
  });
});

describe('revenirOuAller : la croix d’une série', () => {
  it('revient à l’écran d’origine quand la série suit une page de l’onglet', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    const h = histoire(1);
    noterLaPage(h, ici('/revoir'));
    const aller = vi.fn();
    expect(revenirOuAller('/entrainement', h, aller)).toBe('arriere');
    expect(h.back).toHaveBeenCalledOnce();
    expect(aller).not.toHaveBeenCalled();
  });

  it('se replie sur le repli à l’arrivée directe, jamais sans rien faire', () => {
    const h = histoire(0);
    noterLaPage(h, ici('/revoir'));
    const aller = vi.fn();
    expect(revenirOuAller('/entrainement', h, aller)).toBe('repli');
    expect(h.back).not.toHaveBeenCalled();
    expect(aller).toHaveBeenCalledWith('/entrainement');
  });

  it('se replie aussi quand l’entrée d’avant n’est pas connue', () => {
    const h = histoire(3);
    const aller = vi.fn();
    expect(revenirOuAller('/entrainement', h, aller)).toBe('repli');
    expect(aller).toHaveBeenCalledWith('/entrainement');
  });
});

describe('suivreLeRetour : le bouton Retour des pages', () => {
  function pageAvecRetour(href: string) {
    document.body.innerHTML = `<div class="retour"><a class="retour__lien" href="${href}">Retour</a></div>`;
    return document.querySelector<HTMLAnchorElement>('.retour__lien')!;
  }

  it('suit l’historique quand l’écran d’avant est une page de l’onglet (Accueil > leçon > Retour)', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    const h = histoire(1);
    noterLaPage(h, ici('/cours/balisage/cardinales'));
    const lien = pageAvecRetour('/cours/balisage');
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
    lien.addEventListener('click', (e) => suivreLeRetour(e, h));
    lien.dispatchEvent(clic);
    expect(h.back).toHaveBeenCalledOnce();
    expect(clic.defaultPrevented).toBe(true);
  });

  it('garde le lien hiérarchique à l’arrivée directe', () => {
    const h = histoire(0);
    noterLaPage(h, ici('/cours/balisage/cardinales'));
    const lien = pageAvecRetour('/cours/balisage');
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
    lien.addEventListener('click', (e) => suivreLeRetour(e, h));
    lien.dispatchEvent(clic);
    expect(h.back).not.toHaveBeenCalled();
    expect(clic.defaultPrevented).toBe(false);
  });

  it('laisse passer un clic de modification (nouvel onglet, etc.)', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    const h = histoire(1);
    noterLaPage(h, ici('/cours/balisage'));
    const lien = pageAvecRetour('/cours');
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true });
    lien.addEventListener('click', (e) => suivreLeRetour(e, h));
    lien.dispatchEvent(clic);
    expect(h.back).not.toHaveBeenCalled();
  });

  it('ne se mêle de rien d’autre qu’un lien Retour', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    const h = histoire(1);
    noterLaPage(h, ici('/cours'));
    document.body.innerHTML = '<a id="x" href="/examen">Examen</a>';
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
    document.getElementById('x')!.addEventListener('click', (e) => suivreLeRetour(e, h));
    document.getElementById('x')!.dispatchEvent(clic);
    expect(h.back).not.toHaveBeenCalled();
  });
});

describe('le lien « Revenir à ta série » au clic', () => {
  it('revient en arrière, requête de la série comprise', () => {
    noterLaPage(histoire(0), { pathname: '/examen', search: '' });
    noterLaPage(histoire(1), { pathname: '/revoir', search: '?examen=a,b' });
    const h = histoire(2);
    noterLaPage(h, { pathname: '/cours/balisage/cardinales', search: '?retour=%2Frevoir' });
    document.body.innerHTML = '<a data-mesure="lecon-retour-serie" href="/revoir">Revenir à ta série du jour</a>';
    const lien = document.querySelector('a')!;
    const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
    lien.addEventListener('click', (e) => suivreLeRetour(e, h));
    lien.dispatchEvent(clic);
    expect(h.back).toHaveBeenCalledOnce();
    expect(clic.defaultPrevented).toBe(true);
  });
});

describe('suivreLeRetourDeLaSerie : « Revenir à ta série » d’une leçon', () => {
  it('revient en arrière quand l’entrée d’avant est la série visée', () => {
    noterLaPage(histoire(0), ici('/entrainement'));
    noterLaPage(histoire(1), ici('/entrainement/balisage'));
    const h = histoire(2);
    noterLaPage(h, ici('/cours/balisage/cardinales?retour=%2Fentrainement%2Fbalisage'));
    expect(suivreLeRetourDeLaSerie('/entrainement/balisage', h)).toBe(true);
    expect(h.back).toHaveBeenCalledOnce();
  });

  it('suit le lien tel quel quand l’entrée d’avant est autre chose', () => {
    noterLaPage(histoire(0), ici('/accueil'));
    const h = histoire(1);
    noterLaPage(h, ici('/cours/balisage/cardinales?retour=%2Fentrainement%2Fbalisage'));
    expect(suivreLeRetourDeLaSerie('/entrainement/balisage', h)).toBe(false);
    expect(h.back).not.toHaveBeenCalled();
  });
});
