import { describe, it, expect } from 'vitest';
import {
  TAILLE_EXAMEN,
  ERREURS_ADMISES,
  SECONDES_PAR_QUESTION,
  aleaSeme,
  repartirParTheme,
  tirerExamen,
  corriger,
  calculerResultat,
  ordonnerEntrainement,
  serieDuJour,
  erreursDeLExamen,
  lienErreursExamen,
  questionsParIds,
  serieCourte,
  TAILLE_SERIE_COURTE,
  INTERVALLES,
  intervalle,
  estRetenue,
  estDue,
  TAILLE_SERIE_PAR_DEFAUT,
} from './quiz';
import { jourPlus } from './jour';
import { THEMES, cibleTotaleJ1 } from './themes';
import type { QuestionJouable, Progression } from './quiz';

function q(id: string, theme: string, reponses: string[] = ['a']): QuestionJouable {
  return {
    id,
    theme,
    reponses,
    propositions: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
  };
}

/** Une banque complète : la cible J1 de chaque thème, multipliée par `facteur`. */
function banque(facteur = 1): QuestionJouable[] {
  return THEMES.flatMap((t) =>
    Array.from({ length: t.cibleJ1 * facteur }, (_, i) =>
      q(`${t.code}-${String(i + 1).padStart(4, '0')}`, t.code),
    ),
  );
}

describe('constantes de l’épreuve', () => {
  it('reprend le format de l’arrêté', () => {
    expect(TAILLE_EXAMEN).toBe(40);
    expect(ERREURS_ADMISES).toBe(5);
    expect(SECONDES_PAR_QUESTION).toBe(20);
  });
});

describe('répartition des questions par thème', () => {
  it('distribue exactement la taille demandée', () => {
    const r = repartirParTheme(40, Object.fromEntries(THEMES.map((t) => [t.code, 99])));
    expect(Object.values(r).reduce((a, b) => a + b, 0)).toBe(40);
  });

  it('respecte les proportions du programme', () => {
    // La taille demandée est la somme des cibles : chaque thème doit alors
    // retrouver exactement la sienne, sans arrondi.
    const r = repartirParTheme(cibleTotaleJ1(), Object.fromEntries(THEMES.map((t) => [t.code, 99])));
    for (const t of THEMES) expect(r[t.code]).toBe(t.cibleJ1);
  });

  it('donne au thème le plus lourd au moins autant qu’au plus léger', () => {
    const r = repartirParTheme(40, Object.fromEntries(THEMES.map((t) => [t.code, 99])));
    expect(r['feux-marques']!).toBeGreaterThan(r['ecluses']!);
  });

  it('ne demande jamais plus de questions qu’un thème n’en a', () => {
    const dispo = Object.fromEntries(THEMES.map((t) => [t.code, 1]));
    const r = repartirParTheme(40, dispo);
    for (const t of THEMES) expect(r[t.code]!).toBeLessThanOrEqual(1);
  });

  it('reporte sur les autres thèmes ce qu’un thème pauvre ne peut pas fournir', () => {
    const dispo = Object.fromEntries(THEMES.map((t) => [t.code, 99]));
    dispo['feux-marques'] = 0;
    const r = repartirParTheme(40, dispo);
    expect(r['feux-marques']).toBe(0);
    expect(Object.values(r).reduce((a, b) => a + b, 0)).toBe(40);
  });

  it('plafonne à ce qui existe quand la banque est trop petite', () => {
    const dispo = Object.fromEntries(THEMES.map((t) => [t.code, 1]));
    const r = repartirParTheme(40, dispo);
    expect(Object.values(r).reduce((a, b) => a + b, 0)).toBe(14);
  });
});

describe('tirage de l’examen blanc', () => {
  it('tire quarante questions sur une banque complète', () => {
    expect(tirerExamen(banque(), {}, aleaSeme(1))).toHaveLength(40);
  });

  it('ne tire jamais deux fois la même question', () => {
    const tirage = tirerExamen(banque(2), {}, aleaSeme(7));
    expect(new Set(tirage.map((x) => x.id)).size).toBe(40);
  });

  it('respecte les proportions du programme en moyenne', () => {
    // Les places entières sont fixes, les décimales sont tirées au sort. On
    // juge donc la moyenne sur beaucoup de tirages, pas un tirage isolé.
    const tirages = 300;
    const cumul = new Map<string, number>();
    for (let graine = 0; graine < tirages; graine++) {
      for (const x of tirerExamen(banque(), {}, aleaSeme(graine))) {
        cumul.set(x.theme, (cumul.get(x.theme) ?? 0) + 1);
      }
    }
    for (const t of THEMES) {
      const attendu = (t.cibleJ1 / cibleTotaleJ1()) * TAILLE_EXAMEN;
      expect(Math.abs((cumul.get(t.code) ?? 0) / tirages - attendu)).toBeLessThan(0.25);
    }
  });

  it('donne toujours ses places entières au thème le plus lourd', () => {
    for (let graine = 0; graine < 50; graine++) {
      const n = tirerExamen(banque(), {}, aleaSeme(graine)).filter((x) => x.theme === 'feux-marques').length;
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(7);
    }
  });

  it('fait sortir un thème rare parfois, pas toujours', () => {
    const presences = Array.from({ length: 60 }, (_, g) =>
      tirerExamen(banque(), {}, aleaSeme(g)).some((x) => x.theme === 'ecluses'),
    );
    expect(presences.filter(Boolean).length).toBeGreaterThan(5);
    expect(presences.filter((p) => !p).length).toBeGreaterThan(5);
  });

  it('donne le même tirage pour la même graine, un autre pour une autre', () => {
    const a = tirerExamen(banque(3), {}, aleaSeme(42)).map((x) => x.id);
    const b = tirerExamen(banque(3), {}, aleaSeme(42)).map((x) => x.id);
    const c = tirerExamen(banque(3), {}, aleaSeme(43)).map((x) => x.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('mélange l’ordre au lieu de grouper les thèmes', () => {
    const themes = tirerExamen(banque(2), {}, aleaSeme(11)).map((x) => x.theme);
    const groupes = themes.filter((t, i) => t !== themes[i - 1]).length;
    expect(groupes).toBeGreaterThan(20);
  });

  it('rend tout ce qu’il a quand la banque est plus petite que l’examen', () => {
    const petite = [q('vhf-0001', 'vhf'), q('meteo-0001', 'meteo')];
    expect(tirerExamen(petite, {}, aleaSeme(1))).toHaveLength(2);
  });
});

describe('familles de questions, au tirage de l’examen', () => {
  /** Une banque complète où `combien` questions d’un thème partagent une famille. */
  function avecFamille(theme: string, combien: number, famille = 'meme-famille'): QuestionJouable[] {
    return banque(3).map((x) =>
      x.theme === theme && Number(x.id.slice(-4)) <= combien ? { ...x, famille } : x,
    );
  }

  it('n’en prend qu’une par famille, sans les écarter toutes', () => {
    let vues = 0;
    for (let graine = 0; graine < 40; graine++) {
      const tirage = tirerExamen(avecFamille('balisage', 4), {}, aleaSeme(graine));
      const n = tirage.filter((x) => x.famille === 'meme-famille').length;
      expect(n).toBeLessThanOrEqual(1);
      vues += n;
    }
    // La règle plafonne, elle n'exclut pas : les quatre cardinales restent
    // tirables, une à la fois.
    expect(vues).toBeGreaterThan(10);
  });

  it('écarte aussi la famille d’un autre thème', () => {
    const melangee = banque(3).map((x) =>
      x.id === 'balisage-0001' || x.id === 'feux-marques-0001'
        ? { ...x, famille: 'entre-themes' }
        : x,
    );
    for (let graine = 0; graine < 40; graine++) {
      const tirage = tirerExamen(melangee, {}, aleaSeme(graine));
      expect(tirage.filter((x) => x.famille === 'entre-themes').length).toBeLessThanOrEqual(1);
    }
  });

  it('ne sacrifie pas toujours le même côté d’une famille entre deux thèmes', () => {
    // À l'ordre de la banque, le thème le plus proche de « a » gardait sa
    // question à chaque tirage et l'autre perdait ses sorties, sans que rien
    // ne le montre. L'ordre des thèmes est donc tiré au sort.
    const melangee = banque(3).map((x) =>
      x.id === 'balisage-0001' || x.id === 'vhf-0001' ? { ...x, famille: 'entre-themes' } : x,
    );
    let balisage = 0;
    let vhf = 0;
    for (let graine = 0; graine < 600; graine++) {
      const ids = new Set(tirerExamen(melangee, {}, aleaSeme(graine)).map((x) => x.id));
      if (ids.has('balisage-0001')) balisage += 1;
      if (ids.has('vhf-0001')) vhf += 1;
    }
    expect(Math.min(balisage, vhf) / Math.max(balisage, vhf)).toBeGreaterThan(0.85);
  });

  it('rend quand même quarante questions quand un thème n’a qu’une famille', () => {
    // Tout `ecluses` dans une seule famille : plutôt une redite qu’un examen
    // court, c’est le nombre de questions qui fait l’épreuve.
    const banqueUnie = banque().map((x) =>
      x.theme === 'ecluses' ? { ...x, famille: 'ecluses-tout' } : x,
    );
    for (let graine = 0; graine < 20; graine++) {
      expect(tirerExamen(banqueUnie, {}, aleaSeme(graine))).toHaveLength(40);
    }
  });
});

describe('tirage de l’examen, les questions pas encore vues d’abord', () => {
  const HIER = '2026-12-24';
  const AUJOURDHUI = '2026-12-25';
  const vueLe = (jour: string) => ({ vues: 1, ratees: 0, derniereReussie: true, vueLe: jour, succes: 1 });
  const toutesVues = (questions: readonly QuestionJouable[], jour: (x: QuestionJouable) => string): Progression =>
    Object.fromEntries(questions.map((x) => [x.id, vueLe(jour(x))]));
  const rang = (x: QuestionJouable) => Number(x.id.slice(-4));

  /** Passe `n` examens, un par jour. `memoire` à faux rejoue le tirage d'avant. */
  function passer(questions: readonly QuestionJouable[], n: number, graine: number, memoire: boolean) {
    const alea = aleaSeme(graine);
    const progression: Progression = {};
    const examens: string[][] = [];
    for (let i = 0; i < n; i++) {
      const ids = tirerExamen(questions, memoire ? progression : {}, alea).map((x) => x.id);
      for (const id of ids) progression[id] = vueLe(jourPlus('2026-01-01', i));
      examens.push(ids);
    }
    return examens;
  }

  it('ne ressert rien de vu tant que chaque thème a de quoi remplir sa part', () => {
    const large = banque(3);
    const progression = toutesVues(large.filter((x) => rang(x) % 2 === 0), () => AUJOURDHUI);
    // Un thème de six questions, dont trois vues, fournit au plus une place : la moitié neuve suffit partout.
    for (let graine = 0; graine < 40; graine++) {
      const tirage = tirerExamen(large, progression, aleaSeme(graine));
      expect(tirage).toHaveLength(40);
      expect(tirage.filter((x) => progression[x.id])).toEqual([]);
    }
  });

  it('prend toutes les neuves d’un thème avant de compléter avec des vues', () => {
    const large = banque(3);
    const neuves = ['feux-marques-0001', 'feux-marques-0002'];
    const progression = toutesVues(large.filter((x) => !neuves.includes(x.id)), () => HIER);
    for (let graine = 0; graine < 40; graine++) {
      const ids = tirerExamen(large, progression, aleaSeme(graine)).map((x) => x.id);
      expect(ids).toHaveLength(40);
      expect(ids).toEqual(expect.arrayContaining(neuves));
    }
  });

  it('garde la répartition par thème, quoi qu’on ait vu', () => {
    const large = banque(3);
    // Un thème entier vu, les autres neufs : il garde sa part.
    const progression = toutesVues(large.filter((x) => x.theme === 'feux-marques'), () => AUJOURDHUI);
    const parts = (p: Progression, graine: number) => {
      const compte: Record<string, number> = {};
      for (const x of tirerExamen(large, p, aleaSeme(graine))) compte[x.theme] = (compte[x.theme] ?? 0) + 1;
      return compte;
    };
    for (let graine = 0; graine < 40; graine++) expect(parts(progression, graine)).toEqual(parts({}, graine));
  });

  it('ne prend qu’une question par famille, même quand toute la famille est neuve et le reste vu', () => {
    const large = banque(3).map((x) =>
      x.theme === 'balisage' && rang(x) <= 4 ? { ...x, famille: 'cardinales' } : x,
    );
    const progression = toutesVues(large.filter((x) => !x.famille), () => AUJOURDHUI);
    for (let graine = 0; graine < 40; graine++) {
      const tirage = tirerExamen(large, progression, aleaSeme(graine));
      expect(tirage).toHaveLength(40);
      expect(tirage.filter((x) => x.famille).length).toBe(1);
    }
  });

  it('donne deux examens différents à deux candidats au même état', () => {
    const large = banque(3);
    for (const progression of [
      toutesVues(large.filter((x) => rang(x) % 3 === 0), () => HIER),
      toutesVues(large, (x) => jourPlus(AUJOURDHUI, -(rang(x) % 5))),
    ]) {
      const [a, b] = [1, 2].map((g) => tirerExamen(large, progression, aleaSeme(g)).map((x) => x.id).sort());
      expect(a).not.toEqual(b);
    }
  });

  it('ne range pas les neuves devant : l’ordre ne dit rien de l’ancienneté', () => {
    const large = banque(3);
    // Trois neuves par thème : elles ne suffisent pas aux grands thèmes, le tirage est donc mêlé.
    const progression = toutesVues(large.filter((x) => rang(x) > 3), () => HIER);
    let sommeNeuves = 0;
    let nbNeuves = 0;
    for (let graine = 0; graine < 300; graine++) {
      tirerExamen(large, progression, aleaSeme(graine)).forEach((x, i) => {
        if (progression[x.id]) return;
        sommeNeuves += i;
        nbNeuves += 1;
      });
    }
    // Le rang moyen d'une place tirée au hasard parmi quarante est 19,5.
    expect(nbNeuves).toBeLessThan(300 * 40);
    expect(Math.abs(sommeNeuves / nbNeuves - 19.5)).toBeLessThan(1);
  });

  it('une fois tout vu, préfère les plus anciennes sans exclure les récentes', () => {
    const large = banque(3);
    const progression = toutesVues(large, (x) => (rang(x) % 2 === 0 ? jourPlus(AUJOURDHUI, -7) : AUJOURDHUI));
    let anciennes = 0;
    let recentes = 0;
    for (let graine = 0; graine < 100; graine++) {
      for (const x of tirerExamen(large, progression, aleaSeme(graine))) {
        if (rang(x) % 2 === 0) anciennes += 1;
        else recentes += 1;
      }
    }
    expect(anciennes).toBeGreaterThan(recentes * 5);
    expect(recentes).toBeGreaterThan(0);
  });

  it('tout vu le même jour, ne favorise personne', () => {
    const large = banque(3);
    const progression = toutesVues(large, () => HIER);
    const sorties = new Map<string, number>();
    for (let graine = 0; graine < 1500; graine++) {
      for (const x of tirerExamen(large, progression, aleaSeme(graine))) {
        if (x.theme === 'feux-marques') sorties.set(x.id, (sorties.get(x.id) ?? 0) + 1);
      }
    }
    const comptes = [...sorties.values()];
    expect(comptes).toHaveLength(large.filter((x) => x.theme === 'feux-marques').length);
    expect(Math.min(...comptes) / Math.max(...comptes)).toBeGreaterThan(0.6);
  });

  it('une date illisible dans le navigateur ne casse pas le tirage', () => {
    const large = banque(3);
    const progression = toutesVues(large, (x) => (rang(x) % 2 === 0 ? 'n’importe quoi' : HIER));
    const ids = tirerExamen(large, progression, aleaSeme(1)).map((x) => x.id);
    expect(new Set(ids).size).toBe(40);
  });

  it('couvre nettement plus de banque que le tirage sans mémoire, et redonne moins de la veille', () => {
    // 600 questions, dix examens : 400 places, donc 400 questions différentes au mieux.
    const large = banque(5);
    const couverture = (examens: string[][]) => new Set(examens.flat()).size;
    for (let graine = 0; graine < 10; graine++) {
      const avec = couverture(passer(large, 10, graine, true));
      const sans = couverture(passer(large, 10, graine, false));
      expect(avec).toBeGreaterThan(390);
      expect(avec).toBeGreaterThan(sans * 1.25);
    }

    // Au-delà de la banque, tout a été vu : la redite d'un examen au suivant reste sous celle d'avant.
    const redites = (examens: string[][]) =>
      examens.slice(20).reduce((n, ids, i) => n + ids.filter((id) => examens[i + 19]!.includes(id)).length, 0);
    expect(redites(passer(large, 60, 1, true))).toBeLessThan(redites(passer(large, 60, 1, false)) / 4);
  });
});

describe('correction, réponse exacte exigée', () => {
  const simple = q('vhf-0001', 'vhf', ['b']);
  const double = q('vhf-0002', 'vhf', ['b', 'd']);

  it('valide la bonne réponse unique', () => {
    expect(corriger(simple, ['b'])).toBe(true);
  });

  it('refuse une mauvaise réponse', () => {
    expect(corriger(simple, ['a'])).toBe(false);
  });

  it('refuse une bonne réponse noyée dans une mauvaise', () => {
    expect(corriger(simple, ['a', 'b'])).toBe(false);
  });

  it('valide les deux bonnes réponses quelle que soit leur saisie', () => {
    expect(corriger(double, ['b', 'd'])).toBe(true);
    expect(corriger(double, ['d', 'b'])).toBe(true);
  });

  it('refuse une réponse partielle', () => {
    expect(corriger(double, ['b'])).toBe(false);
  });

  it('compte une absence de réponse comme une erreur', () => {
    expect(corriger(simple, [])).toBe(false);
  });

  it('ignore les doublons dans la saisie', () => {
    expect(corriger(simple, ['b', 'b'])).toBe(true);
  });
});

describe('résultat de l’examen', () => {
  const quarante = Array.from({ length: 40 }, (_, i) => q(`vhf-${String(i).padStart(4, '0')}`, 'vhf', ['a']));

  function passe(bonnes: number) {
    const reponses = quarante.map((_, i) => (i < bonnes ? ['a'] : ['b']));
    return calculerResultat(quarante, reponses);
  }

  it('compte les bonnes réponses et les erreurs', () => {
    const r = passe(37);
    expect(r.bonnes).toBe(37);
    expect(r.erreurs).toBe(3);
    expect(r.total).toBe(40);
  });

  it('déclare réussi à 35 bonnes réponses sur 40', () => {
    expect(passe(35).reussi).toBe(true);
  });

  it('déclare échoué à 34 bonnes réponses sur 40', () => {
    expect(passe(34).reussi).toBe(false);
  });

  it('détaille le score par thème', () => {
    const mixte = [q('vhf-0001', 'vhf', ['a']), q('meteo-0001', 'meteo', ['a'])];
    const r = calculerResultat(mixte, [['a'], ['b']]);
    expect(r.parTheme['vhf']).toEqual({ bonnes: 1, total: 1 });
    expect(r.parTheme['meteo']).toEqual({ bonnes: 0, total: 1 });
  });

  it('compte une question sans réponse comme une erreur', () => {
    const r = calculerResultat([q('vhf-0001', 'vhf', ['a'])], [[]]);
    expect(r.bonnes).toBe(0);
    expect(r.erreurs).toBe(1);
  });

  it('liste les identifiants ratés pour la revue', () => {
    const deux = [q('vhf-0001', 'vhf', ['a']), q('vhf-0002', 'vhf', ['a'])];
    expect(calculerResultat(deux, [['a'], ['b']]).ratees).toEqual(['vhf-0002']);
  });
});

describe('ordonnancement de l’entraînement', () => {
  const questions = [
    q('vhf-0001', 'vhf'),
    q('vhf-0002', 'vhf'),
    q('vhf-0003', 'vhf'),
    q('vhf-0004', 'vhf'),
  ];

  const progression: Progression = {
    'vhf-0001': { vues: 3, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 3, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-08' },
    'vhf-0002': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-03', succes: 0, revoirLe: '2026-09-03' },
    'vhf-0004': { vues: 2, ratees: 2, derniereReussie: false, vueLe: '2026-09-02', succes: 0, revoirLe: '2026-09-02' },
  };

  it('met les ratées en premier, puis les jamais vues, puis le reste', () => {
    const ordre = ordonnerEntrainement(questions, progression).map((x) => x.id);
    expect(ordre.slice(0, 2).sort()).toEqual(['vhf-0002', 'vhf-0004']);
    expect(ordre[2]).toBe('vhf-0003');
    expect(ordre[3]).toBe('vhf-0001');
  });

  it('sort la plus ancienne ratée en premier', () => {
    const ordre = ordonnerEntrainement(questions, progression).map((x) => x.id);
    expect(ordre[0]).toBe('vhf-0004');
  });

  it('rend tout dans l’ordre reçu quand la progression est vide', () => {
    expect(ordonnerEntrainement(questions, {}).map((x) => x.id)).toEqual([
      'vhf-0001', 'vhf-0002', 'vhf-0003', 'vhf-0004',
    ]);
  });

  it('ne perd ni ne duplique aucune question', () => {
    const ordre = ordonnerEntrainement(questions, progression);
    expect(new Set(ordre.map((x) => x.id)).size).toBe(questions.length);
  });
});

describe('série courte d’un thème', () => {
  const vingt = Array.from({ length: 20 }, (_, i) => q(`vhf-${String(i + 1).padStart(4, '0')}`, 'vhf'));
  const vue = (revoirLe: string, ok: boolean) => ({
    vues: 1, ratees: ok ? 0 : 1, derniereReussie: ok, vueLe: '2026-09-01', succes: ok ? 1 : 0, revoirLe,
  });

  it('joue dix questions, pas tout le thème', () => {
    expect(TAILLE_SERIE_COURTE).toBe(10);
    expect(serieCourte(vingt, {}, aleaSeme(1))).toHaveLength(10);
  });

  it('prend tout quand le thème a moins de dix questions', () => {
    expect(serieCourte(vingt.slice(0, 7), {}, aleaSeme(1))).toHaveLength(7);
  });

  it('prend d’abord les fragiles et les jamais vues, le reste après', () => {
    const progression: Progression = {};
    // Dix questions déjà réussies, une ratée, neuf jamais vues.
    for (const x of vingt.slice(0, 10)) progression[x.id] = vue('2026-09-08', true);
    progression[vingt[10]!.id] = vue('2026-09-02', false);
    const ids = serieCourte(vingt, progression, aleaSeme(3)).map((x) => x.id);
    const reussies = new Set(vingt.slice(0, 10).map((x) => x.id));
    expect(ids).toContain(vingt[10]!.id);
    expect(ids.some((id) => reussies.has(id))).toBe(false);
  });

  it('complète avec les questions déjà réussies quand il manque des neuves', () => {
    const progression: Progression = {};
    for (const x of vingt.slice(0, 15)) progression[x.id] = vue('2026-09-08', true);
    const ids = serieCourte(vingt, progression, aleaSeme(3)).map((x) => x.id);
    expect(ids).toHaveLength(10);
    expect(vingt.slice(15).every((x) => ids.includes(x.id))).toBe(true);
  });

  it('enchaîne : une fois la série jouée, la suivante donne d’autres questions', () => {
    const premiere = serieCourte(vingt, {}, aleaSeme(5));
    const progression: Progression = Object.fromEntries(premiere.map((x) => [x.id, vue('2026-09-08', true)]));
    const suivante = serieCourte(vingt, progression, aleaSeme(6));
    const deja = new Set(premiere.map((x) => x.id));
    expect(suivante.every((x) => !deja.has(x.id))).toBe(true);
  });

  it('ne double aucune question', () => {
    const ids = serieCourte(vingt, {}, aleaSeme(9)).map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('règles du rappel espacé', () => {
  it('espace les révisions de un, trois, sept puis vingt et un jours', () => {
    expect(INTERVALLES).toEqual([1, 3, 7, 21]);
    expect(intervalle(1)).toBe(1);
    expect(intervalle(2)).toBe(3);
    expect(intervalle(3)).toBe(7);
    expect(intervalle(4)).toBe(21);
    // Au-delà du dernier palier, l'intervalle ne grandit plus.
    expect(intervalle(9)).toBe(21);
  });

  it('ne tient pour retenue qu’une question réussie deux jours différents', () => {
    const un = { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 1, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-02' };
    expect(estRetenue(un)).toBe(false);
    expect(estRetenue({ ...un, succes: 2 })).toBe(true);
    expect(estRetenue({ ...un, succes: 0, derniereReussie: false })).toBe(false);
  });

  it('dit due une question dont le jour de révision est arrivé, jamais une jamais vue', () => {
    const e = { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 1, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-04' };
    expect(estDue(e, '2026-09-03')).toBe(false);
    expect(estDue(e, '2026-09-04')).toBe(true);
    expect(estDue(e, '2026-09-30')).toBe(true);
    expect(estDue(undefined, '2026-09-30')).toBe(false);
    expect(estDue({ ...e, revoirLe: undefined }, '2026-09-30')).toBe(false);
  });
});

describe('série du jour', () => {
  const questions = [
    { ...q('vhf-0001', 'vhf'), notion: 'vhf-canaux' },
    { ...q('vhf-0002', 'vhf'), notion: 'vhf-canaux' },
    { ...q('vhf-0003', 'vhf'), notion: 'vhf-detresse' },
    { ...q('vhf-0004', 'vhf'), notion: 'vhf-detresse' },
  ];
  const progression: Progression = {
    'vhf-0001': { vues: 3, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 3, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-08' },
    'vhf-0002': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-03', succes: 0, revoirLe: '2026-09-03' },
    'vhf-0004': { vues: 2, ratees: 2, derniereReussie: false, vueLe: '2026-09-02', succes: 0, revoirLe: '2026-09-02' },
  };

  it('rend ce qui est dû aujourd’hui, la plus en retard d’abord', () => {
    const serie = serieDuJour(questions, progression, '2026-09-03', 10).map((x) => x.id);
    expect(serie.slice(0, 2)).toEqual(['vhf-0004', 'vhf-0002']);
  });

  it('laisse dehors ce qui n’est pas encore dû', () => {
    const serie = serieDuJour(questions, progression, '2026-09-03', 10).map((x) => x.id);
    expect(serie).not.toContain('vhf-0001');
  });

  it('reprend une question réussie une fois quand son jour arrive', () => {
    const serie = serieDuJour(questions, progression, '2026-09-08', 10).map((x) => x.id);
    expect(serie).toContain('vhf-0001');
  });

  it('complète avec les jamais vues quand la place reste', () => {
    const serie = serieDuJour(questions, progression, '2026-09-03', 10).map((x) => x.id);
    expect(serie).toContain('vhf-0003');
    // Les dues passent devant : elles sont le geste du jour.
    expect(serie.indexOf('vhf-0003')).toBeGreaterThan(serie.indexOf('vhf-0002'));
  });

  it('prend les jamais vues des notions les plus faibles d’abord', () => {
    const banqueLarge = [
      ...questions,
      { ...q('vhf-0005', 'vhf'), notion: 'vhf-canaux' },
      { ...q('vhf-0006', 'vhf'), notion: 'vhf-detresse' },
    ];
    // « vhf-canaux » : une retenue sur deux vues. « vhf-detresse » : zéro sur une.
    const p: Progression = {
      'vhf-0001': { vues: 3, ratees: 0, derniereReussie: true, vueLe: '2026-09-01', succes: 3, dernierSuccesLe: '2026-09-01', revoirLe: '2026-09-30' },
      'vhf-0002': { vues: 1, ratees: 1, derniereReussie: false, vueLe: '2026-09-03', succes: 0, revoirLe: '2026-09-30' },
      'vhf-0004': { vues: 2, ratees: 2, derniereReussie: false, vueLe: '2026-09-02', succes: 0, revoirLe: '2026-09-30' },
    };
    const serie = serieDuJour(banqueLarge, p, '2026-09-03', 10).map((x) => x.id);
    expect(serie.slice(0, 2)).toEqual(['vhf-0003', 'vhf-0006']);
    // « vhf-canaux » tient mieux : sa question neuve passe en dernier.
    expect(serie[2]).toBe('vhf-0005');
  });

  it('ne dépasse jamais le rythme du candidat', () => {
    expect(serieDuJour(questions, progression, '2026-09-03', 1).map((x) => x.id)).toEqual(['vhf-0004']);
    expect(serieDuJour(questions, progression, '2026-09-03', 3)).toHaveLength(3);
  });

  it('borne à vingt questions quand aucun rythme n’est donné', () => {
    expect(TAILLE_SERIE_PAR_DEFAUT).toBe(20);
    const large = Array.from({ length: 40 }, (_, i) => q(`vhf-${String(i).padStart(4, '0')}`, 'vhf'));
    expect(serieDuJour(large, {}, '2026-09-03')).toHaveLength(20);
  });

  it('ne perd ni ne duplique aucune question', () => {
    const serie = serieDuJour(questions, progression, '2026-09-03', 10);
    expect(new Set(serie.map((x) => x.id)).size).toBe(serie.length);
  });
});

describe('les erreurs d’un examen dans le lien', () => {
  const questions = Array.from({ length: 40 }, (_, i) => q(`ecluses-${String(i + 1).padStart(4, '0')}`, 'ecluses'));

  it('fait l’aller-retour', () => {
    const lien = lienErreursExamen(['ecluses-0003', 'ecluses-0001']);
    expect(lien).toBe('/revoir?examen=ecluses-0003,ecluses-0001');
    expect(erreursDeLExamen(lien.slice(lien.indexOf('?')))).toEqual(['ecluses-0003', 'ecluses-0001']);
  });

  it('reste raisonnable à quarante erreurs', () => {
    expect(lienErreursExamen(questions.map((x) => x.id)).length).toBeLessThan(600);
  });

  it('rend null sans paramètre', () => {
    expect(erreursDeLExamen('')).toBeNull();
    expect(erreursDeLExamen('?retour=%2Frevoir')).toBeNull();
  });

  it('joue ces questions-là et pas d’autres, en ignorant les inconnues et les doublons', () => {
    const joues = questionsParIds(questions, ['ecluses-0005', '<b>', 'ecluses-0002', 'ecluses-0005']);
    expect(joues.map((x) => x.id)).toEqual(['ecluses-0005', 'ecluses-0002']);
  });
});
