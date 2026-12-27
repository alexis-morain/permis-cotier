import { etendue, feuxVisibles, projeter } from '../lib/simulateur-feux';
import type { Feu, Navire, Point } from '../lib/simulateur-feux';

/** Les teintes de `scripts/feux.py` : un feu de nuit est saturé, un peu délavé en son centre. */
const TEINTES = { blanc: '#fdf3dc', rouge: '#f04438', vert: '#2ec26b' } as const;
const CIEL = '#080f18';
const EAU = '#0d1926';
const COQUE = '#141f2c';
const MAT = '#1d2a38';

const LARGEUR = 360;
const HAUTEUR = 216;
const FLOTTAISON = 184;

interface Props {
  navire: Navire;
  angle: number;
}

type Plan = readonly [number, number];

/** L'enveloppe convexe d'un nuage de points : le contour d'un volume vu de loin. */
function enveloppe(points: readonly Plan[]): Plan[] {
  const tries = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const moitie = (suite: readonly Plan[]) => {
    const pile: Plan[] = [];
    for (const p of suite) {
      while (pile.length > 1) {
        const [a, b] = [pile[pile.length - 2]!, pile[pile.length - 1]!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        pile.pop();
      }
      pile.push(p);
    }
    return pile.slice(0, -1);
  };
  return [...moitie(tries), ...moitie(tries.reverse())];
}

function coins(arriere: number, avant: number, largeur: number, z: number): Point[] {
  return [arriere, avant].flatMap((x) => [-largeur / 2, largeur / 2].map((y) => ({ x, y, z })));
}

/** La nuit telle que l'observateur la voit : une silhouette, et les feux ouverts de son côté. */
export function VueObservateur({ navire, angle }: Props) {
  const plan = (p: Point): Plan => {
    const { x, z } = projeter(p, angle);
    return [LARGEUR / 2 + x, FLOTTAISON - z];
  };
  const forme = (points: readonly Point[]) =>
    enveloppe(points.map(plan)).map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

  const { coque, blocs, mats, voiles } = navire.silhouette;
  const demi = coque.longueur / 2;
  const volumes = [
    [
      ...coins(-demi, demi * 0.45, coque.largeur, coque.pont),
      ...coins(-demi * 0.94, demi * 0.4, coque.largeur * 0.8, 0),
      { x: demi, y: 0, z: coque.etrave },
      { x: demi * 0.88, y: 0, z: 0 },
    ],
    ...blocs.map((b) => [...coins(b.arriere, b.avant, b.largeur, b.bas), ...coins(b.arriere, b.avant, b.largeur, b.haut)]),
  ];

  return (
    <svg className="simulateur__nuit" viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(TEINTES) as Feu['couleur'][]).map((c) => (
          <radialGradient key={c} id={`halo-${c}`}>
            <stop offset="0" stopColor={TEINTES[c]} stopOpacity="0.6" />
            <stop offset="0.3" stopColor={TEINTES[c]} stopOpacity="0.24" />
            <stop offset="0.62" stopColor={TEINTES[c]} stopOpacity="0.07" />
            <stop offset="1" stopColor={TEINTES[c]} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <rect width={LARGEUR} height={HAUTEUR} fill={CIEL} />
      <rect y={FLOTTAISON - 6} width={LARGEUR} height={HAUTEUR} fill={EAU} />
      {voiles.map((v, i) => <polygon key={i} points={forme(v)} fill={COQUE} opacity="0.75" />)}
      {mats.map((m) => {
        const [x, y] = plan({ x: m.x, y: 0, z: m.z });
        return <line key={m.x} x1={x} x2={x} y1={y} y2={FLOTTAISON - coque.pont} stroke={MAT} strokeWidth="2.5" strokeLinecap="round" />;
      })}
      {volumes.map((v, i) => <polygon key={i} points={forme(v)} fill={COQUE} stroke={MAT} strokeLinejoin="round" />)}
      {feuxVisibles(navire, angle).map((f) => {
        const [cx, cy] = plan(f);
        return (
          <g key={`${f.type}-${f.x}`} data-feu={f.type}>
            <circle cx={cx} cy={cy} r="19" fill={`url(#halo-${f.couleur})`} />
            <circle cx={cx} cy={cy} r="5" fill={TEINTES[f.couleur]} />
          </g>
        );
      })}
    </svg>
  );
}

const CENTRE = 100;

/** Le point d'un cercle à cet angle, l'avant en haut. */
function surLeCercle(angle: number, rayon: number): Plan {
  const a = (angle * Math.PI) / 180;
  return [CENTRE + rayon * Math.sin(a), CENTRE - rayon * Math.cos(a)];
}

function Secteur({ feu, rayon, ouvert }: { feu: Feu; rayon: number; ouvert: boolean }) {
  const trait = { fill: TEINTES[feu.couleur], fillOpacity: ouvert ? 0.92 : 0.2, stroke: CIEL, strokeWidth: 1.5 };
  const arc = etendue(feu);
  if (arc === 360) return <circle cx={CENTRE} cy={CENTRE} r={rayon} {...trait} />;
  const point = (a: number) => surLeCercle(a, rayon).map((n) => n.toFixed(1)).join(' ');
  return (
    <path
      d={`M ${CENTRE} ${CENTRE} L ${point(feu.debut)} A ${rayon} ${rayon} 0 ${arc > 180 ? 1 : 0} 1 ${point(feu.fin)} Z`}
      strokeLinejoin="round"
      {...trait}
    />
  );
}

/** La même scène vue du ciel : les secteurs, vifs quand ils t'éclairent, et toi autour. */
export function VueDuDessus({ navire, angle }: Props) {
  const visibles = new Set(feuxVisibles(navire, angle).map((f) => f.type));
  // Deux feux du même type couvrent le même secteur : un seul dessin.
  const secteurs = navire.feux.filter((f, i, tous) => tous.findIndex((g) => g.type === f.type) === i);
  const [x, y] = surLeCercle(angle, 88);
  // Des virgules dans les attributs : « 200 200 » passerait pour un millier et
  // `insecables.ts` y glisserait une espace fine, qui casse le dessin.
  return (
    <svg className="simulateur__dessus" viewBox="0,0,200,200" aria-hidden="true" focusable="false">
      <rect width="200" height="200" fill={EAU} />
      <circle cx={CENTRE} cy={CENTRE} r="88" fill="none" stroke="#3a4a5c" strokeDasharray="2 5" />
      {[...secteurs]
        .sort((a, b) => Number(b.couleur === 'blanc') - Number(a.couleur === 'blanc'))
        .map((f) => <Secteur key={f.type} feu={f} rayon={f.couleur === 'blanc' ? 74 : 50} ouvert={visibles.has(f.type)} />)}
      <path d="M100,74 Q115,93,111,114 L111,126 H89 L89,114 Q85,93,100,74 Z" fill={CIEL} stroke="#fdf3dc" strokeWidth="1.5" />
      <circle className="simulateur__toi" cx={x} cy={y} r="8" fill="#ffc72c" stroke={CIEL} strokeWidth="2" />
    </svg>
  );
}
