import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import {
  NAVIRES,
  NOM_FEU,
  OU_EST_DIT_LE_SECTEUR,
  etendue,
  feuxVisibles,
  navireParCode,
  normaliser,
  phraseDeLecture,
  position,
  projeter,
  type CodeNavire,
  type TypeFeu,
} from './simulateur-feux';

const ANGLES = [0, 45, 90, 112, 113, 135, 180, 225, 247, 248, 270, 315] as const;

/** Les feux attendus, écrits à la main depuis les règles 21, 23, 25 et 30. */
const T = 'tribord';
const B = 'babord';
const P = 'poupe';
const M = 'tete-de-mat';
const H = 'tout-horizon';

/** Douze listes, une par angle de `ANGLES`. */
const ATTENDUS: Record<CodeNavire, TypeFeu[][]> = {
  'moteur-moins-50': [[M, T, B], [M, T], [M, T], [M, T], [P], [P], [P], [P], [P], [M, B], [M, B], [M, B]],
  'moteur-50-et-plus': [
    [M, M, T, B], [M, M, T], [M, M, T], [M, M, T],
    [P], [P], [P], [P], [P],
    [M, M, B], [M, M, B], [M, M, B],
  ],
  'moteur-moins-12': [[H, T, B], [H, T], [H, T], [H, T], [H], [H], [H], [H], [H], [H, B], [H, B], [H, B]],
  voilier: [[T, B], [T], [T], [T], [P], [P], [P], [P], [P], [B], [B], [B]],
  'voilier-fanal': [[T, B], [T], [T], [T], [P], [P], [P], [P], [P], [B], [B], [B]],
  'mouillage-moins-50': ANGLES.map(() => [H]),
  'mouillage-50-et-plus': ANGLES.map(() => [H, H]),
};

describe('les feux visibles', () => {
  for (const navire of NAVIRES) {
    it.each(ANGLES.map((a, i) => [a, i] as const))(`${navire.code}, vu à %i°`, (angle, i) => {
      const vus = feuxVisibles(navire, angle).map((f) => f.type).sort();
      expect(vus).toEqual([...ATTENDUS[navire.code][i]!].sort());
    });
  }

  it('chaque type a la couleur de la règle 21', () => {
    const couleurs = { [M]: 'blanc', [T]: 'vert', [B]: 'rouge', [P]: 'blanc', [H]: 'blanc' };
    for (const f of NAVIRES.flatMap((n) => n.feux)) expect(f.couleur).toBe(couleurs[f.type]);
  });
});

describe('les secteurs', () => {
  it('font 225, 112,5, 112,5, 135 et 360 degrés', () => {
    const attendu = { [M]: 225, [T]: 112.5, [B]: 112.5, [P]: 135, [H]: 360 };
    for (const f of NAVIRES.flatMap((n) => n.feux)) expect(etendue(f)).toBe(attendu[f.type]);
  });

  it('tête de mât et poupe font le tour : jamais ensemble, toujours l’un des deux', () => {
    const navire = navireParCode('moteur-moins-50');
    for (let a = 0; a < 360; a += 1) {
      const types = feuxVisibles(navire, a).map((f) => f.type);
      expect(Number(types.includes(M)) + Number(types.includes(P)), `${a}°`).toBe(1);
    }
  });

  it('les deux feux de côté ne se voient ensemble que droit devant', () => {
    for (const code of ['moteur-moins-50', 'voilier', 'voilier-fanal'] as const) {
      const ensemble = Array.from({ length: 360 }, (_, a) => a).filter((a) => {
        const types = feuxVisibles(navireParCode(code), a).map((f) => f.type);
        return types.includes(T) && types.includes(B);
      });
      expect(ensemble).toEqual([0]);
    }
  });
});

describe('les dispositions prescrites', () => {
  const feux = (code: CodeNavire, type: TypeFeu) => navireParCode(code).feux.filter((f) => f.type === type);

  it('règle 23 a) ii) : le second feu de tête de mât est à l’arrière du premier et plus haut', () => {
    const [premier, second] = feux('moteur-50-et-plus', M);
    expect(second!.x).toBeLessThan(premier!.x);
    expect(second!.z).toBeGreaterThan(premier!.z);
  });

  it('règle 30 a) : le feu de l’arrière est plus bas que celui de l’avant', () => {
    const [avant, arriere] = feux('mouillage-50-et-plus', H);
    expect(arriere!.x).toBeLessThan(avant!.x);
    expect(arriere!.z).toBeLessThan(avant!.z);
  });

  it('règle 25 b) : les feux du fanal unique sont réunis en haut du mât', () => {
    const { feux: reunis, silhouette } = navireParCode('voilier-fanal');
    expect(new Set(reunis.map((f) => `${f.x}/${f.z}`)).size).toBe(1);
    expect(reunis[0]!.z).toBeGreaterThanOrEqual(silhouette.mats[0]!.z);
  });

  it('le vert est à tribord, le rouge à bâbord', () => {
    for (const f of NAVIRES.flatMap((n) => n.feux)) {
      if (f.type === T) expect(f.y).toBeGreaterThan(0);
      if (f.type === B) expect(f.y).toBeLessThan(0);
    }
  });
});

describe('la projection', () => {
  const navire = navireParCode('moteur-moins-50');
  const x = (type: TypeFeu, angle: number) => projeter(navire.feux.find((f) => f.type === type)!, angle).x;

  it('de face, le rouge est à droite et le vert à gauche', () => {
    expect(x(B, 0)).toBeGreaterThan(0);
    expect(x(T, 0)).toBeLessThan(0);
  });

  it('par le travers tribord, l’avant est à droite ; par bâbord, à gauche', () => {
    expect(projeter({ x: 1, y: 0, z: 0 }, 90).x).toBeCloseTo(1);
    expect(projeter({ x: 1, y: 0, z: 0 }, 270).x).toBeCloseTo(-1);
  });

  it('par l’arrière, tribord est à droite', () => {
    expect(projeter({ x: 0, y: 1, z: 0 }, 180).x).toBeCloseTo(1);
  });
});

describe('les règles citées', () => {
  const texte = (numero: number) =>
    readFileSync(new URL(`../../data/sources/decret-77-733/regle-${numero}.md`, import.meta.url), 'utf-8');

  it('existent dans les sources, alinéa compris', () => {
    const citees = [
      ...NAVIRES.flatMap((n) => [n.regle, ...n.feux.map((f) => f.regle)]),
      ...Object.values(OU_EST_DIT_LE_SECTEUR),
    ];
    for (const { numero, alinea } of citees) {
      expect(existsSync(new URL(`../../data/sources/decret-77-733/regle-${numero}.md`, import.meta.url))).toBe(true);
      const [lettre, sous] = alinea.split(' ');
      const contenu = texte(numero);
      const debut = contenu.search(new RegExp(`^${lettre!.replace(')', '\\)')}`, 'm'));
      expect(debut, `règle ${numero} ${alinea}`).toBeGreaterThan(-1);
      if (sous) {
        const suite = contenu.slice(debut).split(/\n[a-z]\)\s/)[0]!;
        expect(suite, `règle ${numero} ${alinea}`).toMatch(new RegExp(`^\\s+${sous.replace(')', '\\)')}`, 'm'));
      }
    }
  });

  it('chaque navire dit sa règle et chaque feu porte un nom', () => {
    for (const n of NAVIRES) {
      expect(n.nom.length).toBeGreaterThan(10);
      for (const f of n.feux) expect(NOM_FEU[f.type]).toBeTruthy();
    }
  });
});

describe('la phrase de lecture', () => {
  const lire = (code: CodeNavire, angle: number) => phraseDeLecture(navireParCode(code), angle);

  it.each([
    ['moteur-moins-50', 45, 'Tu vois : un feu blanc en haut, un feu vert plus bas. Il te montre son tribord et vient vers toi.'],
    ['moteur-moins-50', 315, 'Tu vois : un feu blanc en haut, un feu rouge plus bas. Il te montre son bâbord et vient vers toi.'],
    ['moteur-moins-50', 0, 'Tu vois : un feu blanc en haut, un feu vert à gauche et un feu rouge à droite plus bas. Tu le vois de face, il vient droit vers toi.'],
    ['moteur-moins-50', 90, 'Tu vois : un feu blanc en haut, un feu vert plus bas. Il te montre son tribord, par le travers.'],
    ['moteur-moins-50', 112, 'Tu vois : un feu blanc en haut, un feu vert plus bas. Il te montre son tribord et s’éloigne.'],
    ['moteur-moins-50', 180, 'Tu vois : un feu blanc seul. Tu le vois par l’arrière. À ce seul feu, rien ne distingue un feu de poupe d’un feu de mouillage.'],
    ['moteur-50-et-plus', 45, 'Tu vois : deux feux blancs, l’un plus haut que l’autre, un feu vert plus bas. Il te montre son tribord et vient vers toi.'],
    ['moteur-moins-12', 180, 'Tu vois : un feu blanc seul. Tu le vois par l’arrière. À ce seul feu, rien ne distingue un feu de poupe d’un feu de mouillage.'],
    ['voilier', 0, 'Tu vois : un feu vert à gauche et un feu rouge à droite. Tu le vois de face, il vient droit vers toi.'],
    ['voilier', 270, 'Tu vois : un feu rouge seul. Il te montre son bâbord, par le travers.'],
    ['voilier-fanal', 135, 'Tu vois : un feu blanc seul. Tu le vois par l’arrière. À ce seul feu, rien ne distingue un feu de poupe d’un feu de mouillage.'],
    ['mouillage-moins-50', 45, 'Tu vois : un feu blanc seul. Il est au mouillage. À ce seul feu, rien ne distingue un feu de poupe d’un feu de mouillage.'],
    ['mouillage-50-et-plus', 200, 'Tu vois : deux feux blancs, l’un plus haut que l’autre. Il est au mouillage.'],
  ] as const)('%s à %i°', (code, angle, attendu) => {
    expect(lire(code, angle)).toBe(attendu);
  });

  it('nomme la couleur de chaque feu visible, et d’aucun autre', () => {
    for (const n of NAVIRES) {
      for (let a = 0; a < 360; a += 1) {
        const vues = new Set(feuxVisibles(n, a).map((f) => f.couleur));
        for (const c of ['blanc', 'vert', 'rouge'] as const) {
          expect(phraseDeLecture(n, a).includes(` ${c}`), `${n.code} ${a}° ${c}`).toBe(vues.has(c));
        }
      }
    }
  });
});

describe('la position de l’observateur', () => {
  it.each([
    [0, 'droit devant'],
    [45, 'sur l’avant, côté tribord'],
    [90, 'par le travers tribord'],
    [135, 'sur l’arrière, côté tribord'],
    [180, 'droit derrière'],
    [225, 'sur l’arrière, côté bâbord'],
    [270, 'par le travers bâbord'],
    [315, 'sur l’avant, côté bâbord'],
  ])('%i°', (angle, attendu) => {
    expect(position(angle)).toBe(attendu);
  });

  it('un angle fait le tour', () => {
    expect(normaliser(-15)).toBe(345);
    expect(normaliser(360)).toBe(0);
    expect(normaliser(372)).toBe(12);
  });
});
