/**
 * Le pas où l'on a quitté une leçon, pour que « Reprendre » rouvre là
 * (audit d'ergonomie du 22 décembre, D6). Dans l'app, retoucher l'onglet Cours
 * ramène à la racine : la leçon se rouvrait à l'accroche, alors que le bouton
 * promettait de reprendre.
 *
 * Dans l'app seulement : sur le site, une leçon s'ouvre toujours au début.
 *
 * Une clé à part de la progression, une entrée par leçon : la progression
 * garde ce qui est fait, ici ce qui est en cours. Rien n'est gardé au pas 0 ni
 * à la fin (la leçon faite n'est plus « en cours »).
 */

import { POUR_APP } from './cible';

const CLE = 'permis-cotier:lecon-pas';

type Pas = Record<string, number>;

function lire(stockage: Storage | null): Pas {
  try {
    const brut = JSON.parse(stockage?.getItem(CLE) ?? '{}');
    return brut && typeof brut === 'object' ? (brut as Pas) : {};
  } catch {
    return {};
  }
}

function stockageParDefaut(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Le pas à rouvrir, borné aux écrans de la leçon (`derniere` exclu : la fin n'est pas un pas). */
export function pasEnregistre(code: string, derniere: number, stockage: Storage | null = stockageParDefaut()): number {
  if (!POUR_APP) return 0;
  const pas = lire(stockage)[code];
  return typeof pas === 'number' && Number.isInteger(pas) && pas > 0 && pas < derniere ? pas : 0;
}

/** Garde le pas où l'on est ; au pas 0 ou à la fin, oublie la leçon. */
export function noterLePas(code: string, pas: number, derniere: number, stockage: Storage | null = stockageParDefaut()): void {
  if (!stockage || !POUR_APP) return;
  const carte = lire(stockage);
  if (pas > 0 && pas < derniere) carte[code] = pas;
  else delete carte[code];
  try {
    stockage.setItem(CLE, JSON.stringify(carte));
  } catch {
    // Stockage plein ou fermé : la leçon se rouvrira au début, rien de plus.
  }
}

/*
 * La fin vue, par entrée d'historique (lot D10, 3e point). « S'entraîner sur
 * cette notion » ouvre une série, dont la croix revient par `history.back()` :
 * la leçon est alors remontée de zéro, et comme la leçon faite n'est plus « en
 * cours » (plus haut), elle repartait à l'accroche. On laisse donc, dans
 * `history.state` de l'entrée où la fin a été vue, la trace de ce qu'on y a vu.
 *
 * Pourquoi `history.state` et pas `sessionStorage` : c'est la seule chose qui
 * appartient à l'entrée. Une clé par leçon dirait « la fin a été vue » aussi à
 * qui rouvre la leçon depuis l'onglet Cours (entrée neuve), qui doit repartir
 * au début. Le ClientRouter d'Astro y garde ses clés (`index`, `scrollX`,
 * `scrollY`) et ne les réécrit qu'en étalant l'état existant
 * (`{ ...history.state, ...positions }`, `astro/dist/transitions/router.js`) :
 * notre clé survit au défilement. Une entrée neuve (lien suivi) est poussée
 * sans elle.
 *
 * Seul un état déjà posé par Astro est touché : sans lui (page chargée hors
 * du routeur), `index` manquerait et le routeur s'y perdrait.
 */
const CLE_FIN = 'leconFin';

export interface FinNotee {
  bonnes: number;
  total: number;
}

function etatCourant(): Record<string, unknown> | null {
  if (typeof history === 'undefined') return null;
  const etat: unknown = history.state;
  return etat && typeof etat === 'object' ? (etat as Record<string, unknown>) : null;
}

/** Laisse dans l'entrée courante la trace de la fin vue de `code`, avec son score. */
export function noterLaFin(code: string, score: FinNotee): void {
  const etat = etatCourant();
  if (!etat || !POUR_APP) return;
  try {
    history.replaceState({ ...etat, [CLE_FIN]: { code, bonnes: score.bonnes, total: score.total } }, '');
  } catch {
    // Un état refusé : le retour repartira du début, rien de plus.
  }
}

/** Le score de la fin vue de `code` sur cette entrée, ou `null` si on ne l'y a pas vue. */
export function finNotee(code: string): FinNotee | null {
  if (!POUR_APP) return null;
  const trace = etatCourant()?.[CLE_FIN];
  if (!trace || typeof trace !== 'object') return null;
  const { code: c, bonnes, total } = trace as Record<string, unknown>;
  return c === code && Number.isInteger(bonnes) && Number.isInteger(total)
    ? { bonnes: bonnes as number, total: total as number }
    : null;
}

/** Efface la trace : la leçon est refaite, un retour ne doit plus sauter à la fin. */
export function oublierLaFin(): void {
  const etat = etatCourant();
  if (!etat || !(CLE_FIN in etat) || !POUR_APP) return;
  const { [CLE_FIN]: _, ...reste } = etat;
  try {
    history.replaceState(reste, '');
  } catch {
    // voir `noterLaFin`
  }
}
