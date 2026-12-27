/**
 * `scripts/verifier-petit-ecran.mjs --bas` : le verdict est une fonction pure ;
 * le banc Chromium tourne dans la CI, sur les deux builds.
 */
import { describe, it, expect } from 'vitest';
import { defautsBas } from '../scripts/verifier-petit-ecran.mjs';

describe('verifier-petit-ecran --bas', () => {
  const m = { dossier: 'dist', chemin: '/examen', largeur: 640, hauteur: 330, basEnonce: 292, hautBarre: 648, bouton: true };

  it('accepte une barre sous l’énoncé et un bouton atteignable', () => {
    expect(defautsBas([m, { ...m, hautBarre: 292 }])).toEqual([]);
  });

  it('refuse une barre sur l’énoncé, et un bouton hors d’atteinte', () => {
    expect(defautsBas([{ ...m, hautBarre: 269 }])).toEqual(['dist /examen à 640 × 330 : l’énoncé finit à 292, la barre du bas commence à 269']);
    expect(defautsBas([{ ...m, bouton: false }])).toHaveLength(1);
  });
});
