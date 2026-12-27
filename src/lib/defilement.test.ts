/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { defilerSec, degagerLEnonce, hauteurDeReprise, libererLaBarre, remonterAuBloc } from './defilement';

/**
 * Le pas à pas d'une leçon descendait une page déjà en haut, et remontait
 * d'une page lue jusqu'en bas par un saut suivi d'une glissade. Ce module
 * dit où aller, et y va sec.
 */
describe('où remonter', () => {
  it('remonte au haut du bloc, moins sa marge, quand on est plus bas', () => {
    expect(hauteurDeReprise(669, 158, 16)).toBe(142);
  });

  it('ne descend jamais une page plus haute que le bloc', () => {
    expect(hauteurDeReprise(0, 158, 16)).toBe(0);
    expect(hauteurDeReprise(100, 158, 16)).toBe(100);
  });

  it('ne passe jamais au-dessus du haut de la page', () => {
    expect(hauteurDeReprise(300, 4, 16)).toBe(0);
  });
});

describe('défiler sec', () => {
  let appels: { y: number; style: string }[];

  beforeEach(() => {
    appels = [];
    document.documentElement.style.scrollBehavior = '';
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 600 });
    window.scrollTo = vi.fn((_x: unknown, y?: number) => {
      appels.push({ y: y as number, style: document.documentElement.style.scrollBehavior });
    }) as unknown as typeof window.scrollTo;
  });

  it('coupe le défilement doux le temps de l’appel, puis le rend', () => {
    defilerSec(0);
    expect(appels).toEqual([{ y: 0, style: 'auto' }]);
    expect(document.documentElement.style.scrollBehavior).toBe('');
  });

  // Chrome lit le style calculé, pas le style posé : sans recalcul entre la
  // coupure et l'appel, il glissait encore (vu à la sonde, pas en test).
  it('fait recalculer le style avant de défiler', () => {
    const ordre: string[] = [];
    const lire = vi.spyOn(window, 'getComputedStyle').mockImplementation(() => {
      ordre.push(`style:${document.documentElement.style.scrollBehavior}`);
      return { scrollBehavior: 'auto' } as CSSStyleDeclaration;
    });
    window.scrollTo = vi.fn(() => ordre.push('scrollTo')) as unknown as typeof window.scrollTo;
    defilerSec(0);
    expect(ordre).toEqual(['style:auto', 'scrollTo']);
    lire.mockRestore();
  });

  it('ne bouge pas une page déjà à la bonne hauteur', () => {
    defilerSec(600);
    expect(appels).toEqual([]);
  });

  it('remonte au bloc sans jamais descendre', () => {
    const bloc = document.createElement('div');
    document.body.append(bloc);
    // Le bloc commence 158 px sous le haut de la page : à 600 de défilement,
    // il est à -442 dans la fenêtre.
    bloc.getBoundingClientRect = () => ({ top: -442 }) as DOMRect;
    remonterAuBloc(bloc, 16);
    expect(appels).toEqual([{ y: 142, style: 'auto' }]);

    appels = [];
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    bloc.getBoundingClientRect = () => ({ top: 158 }) as DOMRect;
    remonterAuBloc(bloc, 16);
    expect(appels).toEqual([]);
  });

  it('descend au bloc seulement quand la barre du bas couvre la fin de l’énoncé', () => {
    document.body.innerHTML = '<div class="jeu"><h2></h2><div class="jeu__actions--collant"></div></div>';
    const [bloc, enonce, barre] = ['.jeu', 'h2', '.jeu__actions--collant'].map((x) => document.querySelector(x)!);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    bloc!.getBoundingClientRect = () => ({ top: 105 }) as DOMRect;
    barre!.getBoundingClientRect = () => ({ top: 269 }) as DOMRect;
    enonce!.getBoundingClientRect = () => ({ bottom: 256 }) as DOMRect;
    degagerLEnonce(enonce!, bloc!, 16);
    expect(appels).toEqual([]);
    enonce!.getBoundingClientRect = () => ({ bottom: 319 }) as DOMRect;
    degagerLEnonce(enonce!, bloc!, 16);
    expect(appels).toEqual([{ y: 89, style: 'auto' }]);
  });

  it('décolle la barre du bas tant que l’énoncé ne tient pas au-dessus, et la recolle à la question suivante', () => {
    document.body.innerHTML = '<div class="jeu"><h2></h2><img class="jeu__visuel"><div class="jeu__actions--collant"></div></div>';
    const [bloc, enonce, barre, visuel] = ['.jeu', 'h2', '.jeu__actions--collant', 'img'].map((x) => document.querySelector(x)!);
    let bas = 292;
    enonce!.getBoundingClientRect = () => ({ bottom: bas }) as DOMRect;
    // Décollée, la barre retombe à sa place, sous les propositions.
    barre!.getBoundingClientRect = () => ({ top: bloc!.hasAttribute('data-barre-libre') ? 480 : 269 }) as DOMRect;

    libererLaBarre(enonce!, bloc!);
    expect(bloc!.hasAttribute('data-barre-libre')).toBe(true);
    // Mesurée collée, pas à la place que la question d'avant lui a laissée.
    libererLaBarre(enonce!, bloc!);
    expect(bloc!.hasAttribute('data-barre-libre')).toBe(true);

    bas = 200;
    libererLaBarre(enonce!, bloc!);
    expect(bloc!.hasAttribute('data-barre-libre')).toBe(false);

    // Dans l'app, le visuel passe avant l'énoncé et le pousse en arrivant.
    bas = 310;
    visuel!.dispatchEvent(new Event('load'));
    expect(bloc!.hasAttribute('data-barre-libre')).toBe(true);

    // Un visuel qui arrive une question trop tard ne dit plus rien.
    libererLaBarre(enonce!, bloc!);
    enonce!.remove();
    bas = 0;
    visuel!.dispatchEvent(new Event('load'));
    expect(bloc!.hasAttribute('data-barre-libre')).toBe(true);
  });
});
