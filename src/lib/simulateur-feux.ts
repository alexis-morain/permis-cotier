/**
 * Le simulateur de feux : quels feux d'un navire se voient, selon l'endroit
 * d'où on le regarde de nuit.
 *
 * Le droit vient d'un seul endroit, `data/sources/decret-77-733/` : la règle 21
 * dit la couleur et le secteur de chaque feu, les règles 23, 25 et 30 disent
 * quel navire porte lesquels. Rien d'autre n'est affirmé ici. Les places sur
 * la coque (`x`, `y`, `z`) et les silhouettes sont un dessin : l'annexe qui
 * règle les hauteurs et les écartements n'est pas dans les sources, la page
 * dit donc que le dessin est schématique. Seul l'ordre est tenu par les
 * tests : second feu de tête de mât derrière le premier et plus haut, feu
 * arrière du mouillage plus bas.
 *
 * **Angle** : le relèvement de l'observateur vu du navire, en degrés entiers,
 * dans le sens des aiguilles d'une montre. 0 devant, 90 par le travers
 * tribord, 180 derrière, 270 par le travers bâbord. Les limites de secteur,
 * 112,5 et 247,5, tombent entre deux entiers : aucun angle ne s'y pose.
 */

type Couleur = 'blanc' | 'vert' | 'rouge';
export type TypeFeu = 'tete-de-mat' | 'tribord' | 'babord' | 'poupe' | 'tout-horizon';

/** Un alinéa du règlement, lu dans `regle-<numero>.md`. */
export interface Regle {
  readonly numero: 21 | 23 | 25 | 30;
  readonly alinea: string;
}

/** Un point du navire : `x` vers l'avant, `y` vers tribord, `z` vers le haut, zéro à la flottaison. */
export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Un arc d'horizon, parcouru dans le sens des aiguilles d'une montre depuis l'avant. */
interface Secteur {
  readonly debut: number;
  readonly fin: number;
}

export interface Feu extends Point, Secteur {
  readonly type: TypeFeu;
  readonly couleur: Couleur;
  /** L'alinéa qui prescrit ce feu à ce navire. */
  readonly regle: Regle;
}

export interface Silhouette {
  readonly coque: { readonly longueur: number; readonly largeur: number; readonly pont: number; readonly etrave: number };
  readonly blocs: readonly { readonly arriere: number; readonly avant: number; readonly largeur: number; readonly bas: number; readonly haut: number }[];
  readonly mats: readonly { readonly x: number; readonly z: number }[];
  readonly voiles: readonly (readonly Point[])[];
}

export type CodeNavire =
  | 'moteur-moins-50'
  | 'moteur-50-et-plus'
  | 'moteur-moins-12'
  | 'voilier'
  | 'voilier-fanal'
  | 'mouillage-moins-50'
  | 'mouillage-50-et-plus';

export const GROUPES = ['Au moteur, faisant route', 'À la voile, faisant route', 'Au mouillage'] as const;

export interface Navire {
  readonly code: CodeNavire;
  readonly groupe: (typeof GROUPES)[number];
  /** Le choix dans la liste, sous le nom de son groupe, complet : fermée, la liste ne montre que lui. */
  readonly choix: string;
  readonly nom: string;
  readonly auMouillage: boolean;
  /** L'alinéa qui fixe la disposition, et ce qu'il en dit. */
  readonly regle: Regle;
  readonly note: string;
  readonly feux: readonly Feu[];
  readonly silhouette: Silhouette;
}

/** Couleur et secteur de chaque feu : la règle 21, et elle seule. */
const DEFINITION: Readonly<Record<TypeFeu, Secteur & { readonly couleur: Couleur }>> = {
  'tete-de-mat': { couleur: 'blanc', debut: 247.5, fin: 112.5 },
  tribord: { couleur: 'vert', debut: 0, fin: 112.5 },
  babord: { couleur: 'rouge', debut: 247.5, fin: 360 },
  poupe: { couleur: 'blanc', debut: 112.5, fin: 247.5 },
  'tout-horizon': { couleur: 'blanc', debut: 0, fin: 360 },
};

export const NOM_FEU: Readonly<Record<TypeFeu, string>> = {
  'tete-de-mat': 'Feu de tête de mât',
  tribord: 'Feu de côté tribord',
  babord: 'Feu de côté bâbord',
  poupe: 'Feu de poupe',
  'tout-horizon': 'Feu visible sur tout l’horizon',
};

/** Le secteur en toutes lettres, tel que la règle 21 le décrit. */
export const SECTEUR_EN_MOTS: Readonly<Record<TypeFeu, string>> = {
  'tete-de-mat': '225 degrés, de l’avant jusqu’à 22,5 degrés sur l’arrière du travers de chaque bord',
  tribord: '112,5 degrés, de l’avant jusqu’à 22,5 degrés sur l’arrière du travers tribord',
  babord: '112,5 degrés, de l’avant jusqu’à 22,5 degrés sur l’arrière du travers bâbord',
  poupe: '135 degrés, 67,5 degrés de chaque bord à partir de l’arrière',
  'tout-horizon': '360 degrés',
};

export const OU_EST_DIT_LE_SECTEUR: Readonly<Record<TypeFeu, Regle>> = {
  'tete-de-mat': { numero: 21, alinea: 'a)' },
  tribord: { numero: 21, alinea: 'b)' },
  babord: { numero: 21, alinea: 'b)' },
  poupe: { numero: 21, alinea: 'c)' },
  'tout-horizon': { numero: 21, alinea: 'e)' },
};

function feu(type: TypeFeu, numero: Regle['numero'], alinea: string, x: number, y: number, z: number): Feu {
  return { type, ...DEFINITION[type], regle: { numero, alinea }, x, y, z };
}

const MOTEUR: Silhouette = {
  coque: { longueur: 190, largeur: 44, pont: 22, etrave: 32 },
  blocs: [{ arriere: -55, avant: 25, largeur: 34, bas: 22, haut: 52 }],
  mats: [{ x: 20, z: 95 }],
  voiles: [],
};

const PETIT_MOTEUR: Silhouette = {
  coque: { longueur: 116, largeur: 34, pont: 14, etrave: 19 },
  blocs: [{ arriere: -20, avant: 22, largeur: 26, bas: 14, haut: 34 }],
  mats: [{ x: -5, z: 64 }],
  voiles: [],
};

const GRAND_NAVIRE: Silhouette = {
  coque: { longueur: 300, largeur: 56, pont: 24, etrave: 34 },
  blocs: [{ arriere: -138, avant: -82, largeur: 50, bas: 24, haut: 68 }],
  mats: [{ x: 96, z: 92 }, { x: -92, z: 132 }],
  voiles: [],
};

const VOILIER: Silhouette = {
  coque: { longueur: 150, largeur: 36, pont: 14, etrave: 18 },
  blocs: [{ arriere: -25, avant: 25, largeur: 22, bas: 14, haut: 21 }],
  mats: [{ x: 12, z: 146 }],
  voiles: [
    [{ x: 10, y: 0, z: 28 }, { x: 10, y: 0, z: 142 }, { x: -62, y: 12, z: 30 }],
    [{ x: 72, y: 0, z: 20 }, { x: 13, y: 0, z: 134 }, { x: 2, y: 14, z: 24 }],
  ],
};

export const NAVIRES: readonly Navire[] = [
  {
    code: 'moteur-moins-50',
    groupe: GROUPES[0],
    choix: 'Moteur, moins de 50 m',
    nom: 'Navire à propulsion mécanique de moins de 50 m, faisant route',
    auMouillage: false,
    regle: { numero: 23, alinea: 'a)' },
    note: 'Un feu de tête de mât, des feux de côté et un feu de poupe. Sous 50 m, un second feu de tête de mât est permis, pas exigé.',
    feux: [
      feu('tete-de-mat', 23, 'a) i)', 20, 0, 95),
      feu('tribord', 23, 'a) iii)', 12, 22, 44),
      feu('babord', 23, 'a) iii)', 12, -22, 44),
      feu('poupe', 23, 'a) iv)', -93, 0, 28),
    ],
    silhouette: MOTEUR,
  },
  {
    code: 'moteur-50-et-plus',
    groupe: GROUPES[0],
    choix: 'Moteur, 50 m et plus',
    nom: 'Navire à propulsion mécanique de 50 m et plus, faisant route',
    auMouillage: false,
    regle: { numero: 23, alinea: 'a) ii)' },
    note: 'À partir de 50 m, un second feu de tête de mât est exigé, à l’arrière du premier et plus haut que lui.',
    feux: [
      feu('tete-de-mat', 23, 'a) i)', 96, 0, 92),
      feu('tete-de-mat', 23, 'a) ii)', -92, 0, 132),
      feu('tribord', 23, 'a) iii)', -84, 28, 56),
      feu('babord', 23, 'a) iii)', -84, -28, 56),
      feu('poupe', 23, 'a) iv)', -148, 0, 30),
    ],
    silhouette: GRAND_NAVIRE,
  },
  {
    code: 'moteur-moins-12',
    groupe: GROUPES[0],
    choix: 'Moteur, moins de 12 m, feux simplifiés',
    nom: 'Navire à propulsion mécanique de moins de 12 m, faisant route',
    auMouillage: false,
    regle: { numero: 23, alinea: 'd) i)' },
    note: 'Une faculté : sous 12 m, il peut montrer un feu blanc visible sur tout l’horizon et des feux de côté, au lieu des feux de tête de mât, de côté et de poupe.',
    feux: [
      feu('tout-horizon', 23, 'd) i)', -5, 0, 64),
      feu('tribord', 23, 'd) i)', 18, 16, 28),
      feu('babord', 23, 'd) i)', 18, -16, 28),
    ],
    silhouette: PETIT_MOTEUR,
  },
  {
    code: 'voilier',
    groupe: GROUPES[1],
    choix: 'Voilier, feux séparés',
    nom: 'Navire à voile faisant route',
    auMouillage: false,
    regle: { numero: 25, alinea: 'a)' },
    note: 'Des feux de côté et un feu de poupe. Pas de feu de tête de mât parmi les feux exigés à la voile.',
    feux: [
      feu('tribord', 25, 'a) i)', 60, 12, 26),
      feu('babord', 25, 'a) i)', 60, -12, 26),
      feu('poupe', 25, 'a) ii)', -73, 0, 22),
    ],
    silhouette: VOILIER,
  },
  {
    code: 'voilier-fanal',
    groupe: GROUPES[1],
    choix: 'Voilier de moins de 20 m, fanal unique',
    nom: 'Navire à voile de moins de 20 m, fanal unique en haut du mât',
    auMouillage: false,
    regle: { numero: 25, alinea: 'b)' },
    note: 'Une faculté : sous 20 m, les feux de côté et le feu de poupe peuvent être réunis en un seul fanal, au sommet ou à la partie supérieure du mât. Les secteurs ne changent pas.',
    feux: [
      feu('tribord', 25, 'b)', 12, 6, 150),
      feu('babord', 25, 'b)', 12, -6, 150),
      feu('poupe', 25, 'b)', 12, 0, 150),
    ],
    silhouette: VOILIER,
  },
  {
    code: 'mouillage-moins-50',
    groupe: GROUPES[2],
    choix: 'Au mouillage, moins de 50 m',
    nom: 'Navire de moins de 50 m au mouillage',
    auMouillage: true,
    regle: { numero: 30, alinea: 'b)' },
    note: 'Une faculté : sous 50 m, un seul feu blanc visible sur tout l’horizon peut remplacer les deux feux de mouillage.',
    feux: [feu('tout-horizon', 30, 'b)', 20, 0, 95)],
    silhouette: MOTEUR,
  },
  {
    code: 'mouillage-50-et-plus',
    groupe: GROUPES[2],
    choix: 'Au mouillage, 50 m et plus',
    nom: 'Navire de 50 m et plus au mouillage',
    auMouillage: true,
    regle: { numero: 30, alinea: 'a)' },
    note: 'Un feu blanc visible sur tout l’horizon à l’avant, un second à l’arrière ou près de l’arrière, plus bas que le premier.',
    feux: [
      feu('tout-horizon', 30, 'a) i)', 130, 0, 100),
      feu('tout-horizon', 30, 'a) ii)', -144, 0, 52),
    ],
    silhouette: { ...GRAND_NAVIRE, mats: [{ x: 130, z: 100 }, { x: -144, z: 52 }] },
  },
];

export function navireParCode(code: CodeNavire): Navire {
  return NAVIRES.find((n) => n.code === code)!;
}

/** Un angle quelconque, ramené entre 0 et 359. */
export function normaliser(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/** L'ouverture d'un secteur, en degrés. */
export function etendue({ debut, fin }: Secteur): number {
  return fin > debut ? fin - debut : fin - debut + 360;
}

export function feuxVisibles(navire: Navire, angle: number): Feu[] {
  return navire.feux.filter((f) => normaliser(angle - f.debut) <= etendue(f));
}

/**
 * Où un point du navire tombe dans l'image, à plat : `x` vers la droite de
 * l'observateur, `z` vers le haut. L'observateur regarde le navire en son
 * milieu. De face, le bâbord du navire est donc à droite.
 */
export function projeter(point: Point, angle: number): { x: number; z: number } {
  const a = (angle * Math.PI) / 180;
  return { x: point.x * Math.sin(a) - point.y * Math.cos(a), z: point.z };
}

/** Où se tient l'observateur, en mots. */
export function position(angle: number): string {
  if (angle === 0) return 'droit devant';
  if (angle === 180) return 'droit derrière';
  const bord = angle < 180 ? 'tribord' : 'bâbord';
  if (angle === 90 || angle === 270) return `par le travers ${bord}`;
  return `sur l’${angle < 90 || angle > 270 ? 'avant' : 'arrière'}, côté ${bord}`;
}

function cequOnVoit(feux: readonly Feu[]): string {
  const couleurs = feux.map((f) => f.couleur);
  const blancs = couleurs.filter((c) => c === 'blanc').length;
  const vert = couleurs.includes('vert');
  const rouge = couleurs.includes('rouge');
  if (feux.length === 1) return `un feu ${couleurs[0]} seul`;
  const cotes = vert && rouge ? 'un feu vert à gauche et un feu rouge à droite' : vert ? 'un feu vert' : rouge ? 'un feu rouge' : '';
  if (blancs === 0) return cotes;
  const hauts = blancs === 2 ? 'deux feux blancs, l’un plus haut que l’autre' : 'un feu blanc en haut';
  return cotes ? `${hauts}, ${cotes} plus bas` : hauts;
}

function ceQueCaDit(navire: Navire, angle: number): string {
  if (navire.auMouillage) return 'Il est au mouillage.';
  if (angle === 0) return 'Tu le vois de face, il vient droit vers toi.';
  if (angle > 112.5 && angle < 247.5) return 'Tu le vois par l’arrière.';
  const bord = angle < 180 ? 'tribord' : 'bâbord';
  if (angle === 90 || angle === 270) return `Il te montre son ${bord}, par le travers.`;
  return `Il te montre son ${bord} et ${angle < 90 || angle > 270 ? 'vient vers toi' : 's’éloigne'}.`;
}

/** Ce que l'observateur voit et ce qu'il en lit. Jamais qui doit manœuvrer. */
export function phraseDeLecture(navire: Navire, angle: number): string {
  const feux = feuxVisibles(navire, angle);
  // Un seul feu blanc ne dit pas son secteur : poupe (règle 21 c) et mouillage (règle 30 b) se ressemblent.
  const doute = feux.length === 1 && feux[0]?.couleur === 'blanc' ? ' À ce seul feu, rien ne distingue un feu de poupe d’un feu de mouillage.' : '';
  return `Tu vois : ${cequOnVoit(feux)}. ${ceQueCaDit(navire, angle)}${doute}`;
}
