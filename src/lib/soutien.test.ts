import { describe, it, expect } from 'vitest';
import { LIENS_DE_SOUTIEN } from './soutien';

describe('liens de soutien', () => {
  it('sont quatre, GitHub Sponsors en tête, tous en https', () => {
    expect(LIENS_DE_SOUTIEN.map((l) => l.cle)).toEqual(['github-sponsors', 'ko-fi', 'buymeacoffee', 'paypal']);
    for (const l of LIENS_DE_SOUTIEN) expect(l.url).toMatch(/^https:\/\//);
  });
  it('n’ont ni doublon d’adresse ni nom vide', () => {
    expect(new Set(LIENS_DE_SOUTIEN.map((l) => l.url)).size).toBe(4);
    for (const l of LIENS_DE_SOUTIEN) expect(l.nom.length).toBeGreaterThan(0);
  });
});
