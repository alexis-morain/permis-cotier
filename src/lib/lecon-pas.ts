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
