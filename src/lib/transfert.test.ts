/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLE_STOCKAGE,
  charger,
  enregistrerExamen,
  enregistrerProfil,
  enregistrerReponse,
  etatInitial,
  profilVide,
  sauvegarder,
  terminerLecon,
  type Etat,
} from './progression';
import { CLE_APPARENCE } from './apparence';
import {
  FORMAT,
  TAILLE_MAX,
  fichierDeProgression,
  lireFichier,
  nomDuFichier,
  phraseResume,
  remplacer,
  resumer,
  rienAExporter,
} from './transfert';

/** Une progression comme en laisse un mois d'usage : chaque champ y est. */
function complet(): Etat {
  let e = etatInitial();
  e = enregistrerReponse(e, 'feux-marques-0001', true, '2026-12-01');
  e = enregistrerReponse(e, 'feux-marques-0001', true, '2026-12-03');
  e = enregistrerReponse(e, 'vhf-0002', false, '2026-12-10');
  // Une question retirée de la banque depuis : elle voyage comme les autres.
  e = enregistrerReponse(e, 'theme-disparu-0009', true, '2026-12-10');
  e = terminerLecon(e, 'vhf-canaux', { bonnes: 2, total: 3 }, '2026-12-12');
  e = enregistrerExamen(e, {
    date: '2026-12-11',
    bonnes: 36,
    total: 40,
    reussi: true,
    parTheme: { vhf: { bonnes: 2, total: 3 } },
    graine: 123456,
    detail: { graine: 123456, reponses: [['vhf-0002', 'bc'], ['vhf-0003', '']] },
  });
  e = enregistrerExamen(e, { date: '2026-12-12', bonnes: 20, total: 40, reussi: false });
  e = enregistrerProfil(e, {
    ...profilVide(),
    prenom: 'Zoé',
    motivations: ['famille'],
    phrase: 'aller pêcher « au large »',
    depart: 'zero',
    rythme: 20,
    rempliLe: '2026-12-01',
  });
  return {
    ...e,
    dateExamen: '2027-02-01',
    badges: { vhf: { parcouru: '2026-12-12' } },
    enCours: {
      mode: 'examen', theme: null, ids: ['vhf-0002', 'vhf-0003'], graine: 7, index: 1,
      selections: [['a'], []], echeance: 1_797_000_000_000,
      journal: [{ id: 'vhf-0002', juste: false, ms: 900 }], majLe: 1_797_000_000_000,
    },
    enCoursSerie: {
      mode: 'entrainement', theme: '/revoir', ids: ['vhf-0002'], index: 0,
      selections: [[]], echeance: null, journal: [], majLe: 1_797_000_000_000,
    },
  };
}

const texteDe = (e: Etat) => {
  sauvegarder(e);
  return fichierDeProgression('2026-12-26').contenu;
};

/** Le fichier d'une progression complète, modifié à la main avant relecture. */
function altere(changer: (f: Record<string, any>) => void): string {
  const f = JSON.parse(texteDe(complet()));
  changer(f);
  return JSON.stringify(f);
}

beforeEach(() => localStorage.clear());

describe('le fichier', () => {
  it('porte son jour dans son nom, son format et la version du schéma', () => {
    expect(nomDuFichier('2026-12-26')).toBe('permis-cotier-progression-2026-12-26.json');
    const f = JSON.parse(texteDe(complet()));
    expect(f.format).toBe(FORMAT);
    expect(f.version).toBe(1);
    expect(f.exporteLe).toBe('2026-12-26');
  });

  it('fait l’aller-retour sans rien changer', () => {
    const texte = texteDe(complet());
    const avant = localStorage.getItem(CLE_STOCKAGE);
    const lu = lireFichier(texte);
    if (!lu.ok) throw new Error(lu.raison);
    localStorage.clear();
    expect(remplacer(lu)).toBe(true);
    expect(JSON.parse(localStorage.getItem(CLE_STOCKAGE)!)).toEqual(JSON.parse(avant!));
    expect(charger()).toEqual(complet());
  });

  it('emporte l’apparence du site, qui ne sait rien des sons de l’app', () => {
    localStorage.setItem(CLE_APPARENCE, 'sombre');
    const texte = texteDe(complet());
    expect(JSON.parse(texte).reglages).toEqual({ apparence: 'sombre' });
    localStorage.clear();
    const lu = lireFichier(texte);
    if (lu.ok) remplacer(lu);
    expect(localStorage.getItem(CLE_APPARENCE)).toBe('sombre');
  });

  it('laisse l’apparence en place, et ignore ceux de l’app, sur le site', () => {
    localStorage.setItem(CLE_APPARENCE, 'clair');
    const lu = lireFichier(altere((f) => { f.reglages = { son: false, rappel: true }; }));
    if (!lu.ok) throw new Error(lu.raison);
    remplacer(lu);
    expect(localStorage.getItem(CLE_APPARENCE)).toBe('clair');
    expect(localStorage.getItem('permis-cotier:son')).toBeNull();
    expect(localStorage.getItem('permis-cotier:rappel-a-revoir')).toBeNull();
  });

  it('se relit toujours, même tiré d’un état local un peu abîmé', () => {
    const e = complet();
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify({
      ...e,
      questions: { ...e.questions, 'vhf-0009': { vues: -3, ratees: 9, derniereReussie: true, vueLe: 'hier', succes: 1 } },
      badges: { vhf: { parcouru: '2026-12-12', inconnu: 'x' }, feux: 3 },
      activite: { ...e.activite, hier: 4 },
    }));
    const lu = lireFichier(fichierDeProgression('2026-12-26').contenu);
    if (!lu.ok) throw new Error(lu.raison);
    expect(Object.keys(lu.etat.questions)).toHaveLength(3);
    expect(lu.etat.badges).toEqual(e.badges);
    expect(lu.etat.activite).toEqual(e.activite);
  });
});

describe('ce qui n’entre pas', () => {
  it.each([
    ['du texte', 'bonjour'],
    ['un fichier vide', ''],
    ['null', 'null'],
    ['une liste', '[]'],
    ['un JSON d’ailleurs', '{"name":"autre","version":"1.0.0"}'],
  ])('refuse %s comme étranger', (_, texte) => {
    expect(lireFichier(texte)).toEqual({ ok: false, raison: 'etranger' });
  });

  it('dit abîmé le nôtre quand il est coupé en route', () => {
    expect(lireFichier(texteDe(complet()).slice(0, 300))).toEqual({ ok: false, raison: 'abime' });
  });

  it('refuse un schéma plus récent, sans le lire', () => {
    expect(lireFichier(altere((f) => { f.version = 2; f.etat = 'autre forme'; }))).toEqual({ ok: false, raison: 'plus-recent' });
    expect(lireFichier(altere((f) => { f.etat.version = 2; }))).toEqual({ ok: false, raison: 'plus-recent' });
  });

  it.each<[string, (f: Record<string, any>) => void]>([
    ['une version qui n’en est pas une', (f) => { f.version = '1'; }],
    ['une version zéro', (f) => { f.version = 0; }],
    ['aucun état', (f) => { delete f.etat; }],
    ['des questions en texte', (f) => { f.etat.questions = 'x'; }],
    ['une question sans date', (f) => { delete f.etat.questions['vhf-0002'].vueLe; }],
    ['une question vue moins un fois', (f) => { f.etat.questions['vhf-0002'].vues = -1; }],
    ['plus de ratées que de vues', (f) => { f.etat.questions['vhf-0002'].ratees = 99; }],
    ['un compte à virgule', (f) => { f.etat.questions['vhf-0002'].vues = 1.5; }],
    ['un 31 février', (f) => { f.etat.questions['vhf-0002'].revoirLe = '2026-02-31'; }],
    ['un identifiant avec une balise', (f) => { f.etat.questions['<b>'] = f.etat.questions['vhf-0002']; }],
    ['un examen à 41 sur 40', (f) => { f.etat.examens[0].bonnes = 41; }],
    ['un examen nul', (f) => { f.etat.examens.push(null); }],
    ['trop d’examens', (f) => { f.etat.examens = Array(51).fill(f.etat.examens[0]); }],
    ['un détail d’examen illisible', (f) => { f.etat.examens[1].detail = { graine: 'x' }; }],
    ['une leçon sans jour', (f) => { f.etat.lecons['vhf-canaux'].faiteLe = 'mardi'; }],
    ['une date d’épreuve illisible', (f) => { f.etat.dateExamen = 'bientôt'; }],
    ['une activité négative', (f) => { f.etat.activite['2026-12-10'] = -2; }],
    ['un badge sans date', (f) => { f.etat.badges.vhf = { parcouru: 1 }; }],
    ['un prénom qui n’est pas un texte', (f) => { f.etat.profil.prenom = {}; }],
    ['un prénom interminable', (f) => { f.etat.profil.prenom = 'a'.repeat(41); }],
    ['un rythme de zéro', (f) => { f.etat.profil.rythme = 0; }],
    ['un examen en cours sans questions', (f) => { f.etat.enCours.ids = null; }],
    ['un examen en cours hors de sa série', (f) => { f.etat.enCours.index = 12; }],
    ['une apparence inconnue', (f) => { f.reglages.apparence = 'fluo'; }],
  ])('refuse %s comme abîmé', (_, changer) => {
    expect(lireFichier(altere(changer))).toEqual({ ok: false, raison: 'abime' });
  });

  it('refuse un fichier énorme avant de le lire', () => {
    expect(lireFichier(' '.repeat(TAILLE_MAX + 1))).toEqual({ ok: false, raison: 'etranger' });
  });
});

describe('ce qui se traduit', () => {
  it('passe une question d’avant le rappel espacé par la migration', () => {
    const lu = lireFichier(altere((f) => {
      f.etat.questions = { 'vhf-0002': { vues: 2, ratees: 1, derniereReussie: true, vueLe: '2026-09-01' } };
    }));
    if (!lu.ok) throw new Error(lu.raison);
    expect(lu.etat.questions['vhf-0002']).toMatchObject({ succes: 1, revoirLe: '2026-09-02' });
  });

  it('accepte un état d’avant les champs facultatifs', () => {
    const lu = lireFichier(altere((f) => {
      for (const champ of ['enCours', 'enCoursSerie', 'lecons', 'profil', 'activite', 'badges']) delete f.etat[champ];
      delete f.reglages;
    }));
    if (!lu.ok) throw new Error(lu.raison);
    expect(lu.etat.lecons).toEqual({});
    expect(lu.etat.profil).toEqual(profilVide());
  });
});

describe('le résumé', () => {
  it('compte ce qu’il y a, et date le dernier travail', () => {
    expect(resumer(complet())).toEqual({ questions: 3, lecons: 1, examens: 2, dernier: '2026-12-12' });
    expect(phraseResume(complet())).toBe(
      '3 questions vues, 1 leçon faite, 2 examens blancs, dernier travail le 12 décembre 2026.',
    );
  });

  it('dit quand il n’y a rien', () => {
    expect(phraseResume(etatInitial())).toBe('aucune question, leçon ni examen.');
    expect(rienAExporter(etatInitial())).toBe(true);
    expect(rienAExporter({ ...etatInitial(), dateExamen: '2027-01-01' })).toBe(false);
    expect(rienAExporter(complet())).toBe(false);
  });
});

describe('le remplacement', () => {
  it('ne garde rien de l’état d’avant', () => {
    const texte = texteDe(complet());
    sauvegarder(enregistrerReponse(etatInitial(), 'meteo-0001', true, '2026-12-20'));
    const lu = lireFichier(texte);
    if (!lu.ok) throw new Error(lu.raison);
    remplacer(lu);
    expect(charger().questions['meteo-0001']).toBeUndefined();
  });

  it('dit non quand l’appareil refuse d’écrire, et ne change rien', () => {
    const lu = lireFichier(texteDe(complet()));
    if (!lu.ok) throw new Error(lu.raison);
    localStorage.setItem(CLE_APPARENCE, 'clair');
    const refus = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('plein'); });
    expect(remplacer(lu)).toBe(false);
    refus.mockRestore();
    expect(localStorage.getItem(CLE_APPARENCE)).toBe('clair');
  });
});
