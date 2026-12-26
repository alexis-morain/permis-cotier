/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import AccueilApp from './AccueilApp';
import {
  enregistrerExamen,
  enregistrerProfil,
  enregistrerReponse,
  etatInitial,
  profilVide,
  sauvegarder,
  terminerLecon,
  type Etat,
} from '../lib/progression';
import type { LeconAccueil } from '../lib/accueil';

const lecons: LeconAccueil[] = [
  { code: 'a', nom: 'Marques latérales', chemin: '/cours/balisage/a', chapitre: 'Lire le balisage' },
  { code: 'b', nom: 'Cardinales', chemin: '/cours/balisage/b', chapitre: 'Lire le balisage' },
];
const ids = ['q1', 'q2'];
const enBanque = (codes: string[]) => codes.map((id) => ({ id, theme: 'balisage' }));

function afficher(etat?: Etat) {
  if (etat) sauvegarder(etat);
  render(<AccueilApp lecons={lecons} banque={enBanque(ids)} />);
}

const lien = (nom: string | RegExp) => screen.getByRole('link', { name: nom }).getAttribute('href');

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  // 0 h 30 à Paris le 25, encore le 24 en UTC : tout l'écran compte depuis
  // le jour parisien, sinon chaque échéance glisserait d'un jour.
  vi.setSystemTime(new Date('2026-09-24T22:30:00Z'));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('accueil de l’app, premier lancement', () => {
  it('un titre pour VoiceOver, et les quatre blocs à vide', () => {
    afficher();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil');
    expect(screen.getByRole('heading', { name: 'Marques latérales' })).toBeTruthy();
    expect(screen.getByText('Lire le balisage, leçon 1 sur 2')).toBeTruthy();
    expect(screen.getByText('0 leçon sur 2')).toBeTruthy();
    expect(lien('Commencer le cours')).toBe('/cours/balisage/a');
    expect(screen.getByText('Tes erreurs reviendront ici.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Faire ma série du jour/ })).toBeNull();
    expect(screen.getByText('Quarante questions, vingt secondes chacune.')).toBeTruthy();
    expect(lien(/Examen blanc/)).toBe('/examen');
    expect(lien(/Pose la date de ton épreuve/)).toBe('/parametres');
    expect(screen.queryByText(/jours de suite/)).toBeNull();
  });
});

describe('les fiches de révision sur l’accueil de l’app', () => {
  it('sont une rangée d’« Ensuite » qui mène à la liste des fiches', () => {
    afficher();
    expect(lien(/Fiches de révision/)).toBe('/fiches-revision');
    expect(document.querySelector('a[href="/fiches-revision"] .accueilApp__sous')?.textContent).toBe(
      'Quatorze PDF à garder sur ton téléphone',
    );
  });
  it('ne prennent pas le bouton jaune : la prochaine chose à faire reste seule', () => {
    afficher();
    expect([...document.querySelectorAll('.accueilApp a.bouton--principal')]).toHaveLength(1);
  });
});

describe('les libellés de l’accueil', () => {
  it('disent un verbe et ce qu’ils ouvrent, comme la fiche pour les mêmes destinations', () => {
    afficher(enregistrerReponse(etatInitial(), 'q1', false, '2026-09-25'));
    // Le bouton du panneau, puis la première ligne de chaque rangée.
    const libelles = [...document.querySelectorAll('.accueilApp a.bouton, .accueilApp a.accueilApp__rangee')].map(
      (a) => (a.classList.contains('bouton') ? a : a.querySelector('.accueilApp__txt'))?.firstChild?.textContent,
    );
    expect(libelles).toEqual(['Faire ma série du jour', 'Commencer le cours', 'Examen blanc', 'Ton épreuve', 'Fiches de révision']);
    expect(document.querySelector('a[href="/parametres"] .accueilApp__sous')?.textContent).toBe('Pose la date de ton épreuve');
  });
});

describe('accueil de l’app, en cours de route', () => {
  it('continue la leçon suivante et compte les questions dues', () => {
    let e = terminerLecon(etatInitial(), 'a', { bonnes: 2, total: 2 }, '2026-09-24');
    e = enregistrerReponse(e, 'q1', false, '2026-09-24');
    e = enregistrerReponse(e, 'q2', false, '2026-09-25');
    afficher(e);
    // Des questions dues : la série est en tête, le cours est la première rangée.
    expect(screen.getByText('Cardinales')).toBeTruthy();
    expect(screen.getByText('1 sur 2')).toBeTruthy();
    expect(lien(/^Continuer le cours/)).toBe('/cours/balisage/b');
    expect(screen.getByText(/questions à revoir/).textContent).toBe('2 questions à revoir');
    expect(lien('Faire ma série du jour')).toBe('/revoir');
    expect(screen.getByText('2 jours de suite')).toBeTruthy();
  });

  it('dit le nombre que /revoir joue, borné au rythme, et y mène en une touche', () => {
    const douze = Array.from({ length: 12 }, (_, k) => `q${k}`);
    let e = enregistrerProfil(etatInitial(), { ...profilVide(), rythme: 10 });
    for (const id of douze) e = enregistrerReponse(e, id, false, '2026-09-25');
    sauvegarder(e);
    render(<AccueilApp lecons={lecons} banque={enBanque(douze)} />);
    expect(screen.getByText(/questions à revoir/).textContent).toBe('10 questions à revoir');
    expect(lien('Faire ma série du jour')).toBe('/revoir');
  });

  it('rien de dû : le dit, sans bouton', () => {
    afficher(enregistrerReponse(etatInitial(), 'q1', true, '2026-09-25'));
    expect(screen.getByText('Rien à revoir aujourd’hui.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Faire ma série du jour/ })).toBeNull();
    expect(screen.queryByText(/jours de suite/)).toBeNull();
  });

  it('le dernier examen blanc, verdict écrit', () => {
    let e = enregistrerExamen(etatInitial(), { date: '2026-09-22', bonnes: 34, total: 40, reussi: true });
    afficher(e);
    // Le score en étiquette verte, le verdict aussi écrit en légende.
    expect(document.querySelector('.etiquette--juste')?.textContent).toBe('34 sur 40');
    expect(screen.getByText('Réussi, il y a 3 jours')).toBeTruthy();
    cleanup();
    e = enregistrerExamen(e, { date: '2026-09-25', bonnes: 33, total: 40, reussi: false });
    afficher(e);
    expect(document.querySelector('.etiquette--faux')?.textContent).toBe('33 sur 40');
    expect(screen.getByText('Recalé, aujourd’hui')).toBeTruthy();
    expect(lien(/Examen blanc/)).toBe('/examen');
  });
});

describe('accueil de l’app, cours terminé', () => {
  it('rien à revoir : l’examen blanc en tête, le plan du cours en rangée', () => {
    let e = etatInitial();
    for (const l of lecons) e = terminerLecon(e, l.code, { bonnes: 1, total: 1 }, '2026-09-20');
    afficher(e);
    expect(lien('Faire un examen blanc')).toBe('/examen');
    expect(screen.queryByRole('link', { name: /Continuer|Commencer/ })).toBeNull();
    expect(lien(/^Cours terminé/)).toBe('/cours');
    expect(screen.getAllByRole('link', { name: /Revoir le plan du cours/ })).toHaveLength(1);
  });
});

describe('accueil de l’app, la date de l’examen', () => {
  const avec = (dateExamen: string) => afficher({ ...etatInitial(), dateExamen });

  it('dans n jours', () => {
    avec('2026-10-07');
    expect(screen.getByText(/^Dans/).textContent).toBe('Dans 12 jours');
    // La date se règle dans Réglages, plus sur la Fiche ; la rangée l'écrit à droite.
    expect(lien(/Ton épreuve/)).toBe('/parametres');
    expect(document.querySelector('a[href="/parametres"] .accueilApp__val')?.textContent).toBe('7 octobre');
  });

  it('demain, au jour parisien', () => {
    avec('2026-09-26');
    expect(screen.getByText('Demain')).toBeTruthy();
  });

  it('le jour même', () => {
    avec('2026-09-25');
    // La rangée le dit, et le panneau du haut aussi.
    expect(document.querySelector('a[href="/parametres"] .accueilApp__sous')?.textContent).toBe('C’est aujourd’hui');
  });

  it('passée', () => {
    avec('2026-09-21');
    expect(screen.getByText('C’était il y a 4 jours')).toBeTruthy();
    expect(screen.queryByText('Pose la date de ton épreuve')).toBeNull();
  });
});

describe('quand un autre onglet écrit la progression', () => {
  it('relit le stockage sur app:progression, sans rendre l’écran à nouveau de zéro', () => {
    afficher();
    const titre = screen.getByRole('heading', { name: 'Marques latérales' });
    expect(lien('Commencer le cours')).toBe('/cours/balisage/a');

    // Une leçon faite dans l'onglet Cours, puis l'onglet Accueil revient.
    sauvegarder(terminerLecon(etatInitial(), 'a', { bonnes: 2, total: 2 }, '2026-09-24'));
    act(() => {
      window.dispatchEvent(new Event('app:progression'));
    });

    expect(screen.getByRole('heading', { name: 'Cardinales' })).toBeTruthy();
    expect(lien('Continuer le cours')).toBe('/cours/balisage/b');
    expect(screen.getByText('1 leçon sur 2')).toBeTruthy();
    // Le nœud du titre a été mis à jour, pas l'arbre jeté : rien n'a rechargé.
    expect(document.body.contains(titre)).toBe(true);
  });

  it('cesse d’écouter une fois démonté', () => {
    const retrait = vi.spyOn(window, 'removeEventListener');
    afficher();
    cleanup();
    expect(retrait).toHaveBeenCalledWith('app:progression', expect.any(Function));
  });
});

describe('accueil de l’app, la prochaine chose à faire', () => {
  const boutons = () => [...document.querySelectorAll('.accueilApp a.bouton--principal')].map((a) => a.firstChild?.textContent);
  // Le titre du panneau, puis le libellé de chaque rangée d'« Ensuite ».
  const ordre = () => [
    document.querySelector('.accueilApp__tete h2')?.textContent,
    ...[...document.querySelectorAll('.accueilApp__txt')].map((t) => t.firstChild?.textContent),
  ];

  it('rien de dû, pas de date : le cours en tête, seul bouton jaune', () => {
    afficher();
    expect(boutons()).toEqual(['Commencer le cours']);
    expect(ordre()).toEqual(['Marques latérales', 'À revoir aujourd’hui', 'Examen blanc', 'Ton épreuve', 'Fiches de révision']);
  });

  it('des questions dues : la série en tête, le cours redescend en rangée', () => {
    afficher(enregistrerReponse(etatInitial(), 'q1', false, '2026-09-25'));
    expect(boutons()).toEqual(['Faire ma série du jour']);
    expect(ordre()).toEqual(['À revoir aujourd’hui', 'Commencer le cours', 'Examen blanc', 'Ton épreuve', 'Fiches de révision']);
    expect(screen.getAllByRole('link', { name: /Faire ma série du jour/ })).toHaveLength(1);
    expect(lien(/^Commencer le cours/)).toBe('/cours/balisage/a');
  });

  const fini = () => lecons.reduce((e, l) => terminerLecon(e, l.code, { bonnes: 1, total: 1 }, '2026-09-20'), etatInitial());

  it('épreuve à sept jours, cours pas fini : les leçons du plan d’abord, puis la série', () => {
    afficher({ ...enregistrerReponse(etatInitial(), 'q1', false, '2026-09-25'), dateExamen: '2026-10-02' });
    expect(boutons()).toEqual(['Commencer le cours']);
    expect(screen.getByText('Aujourd’hui : 2 leçons, puis ta série du jour.')).toBeTruthy();
    expect(ordre()).toEqual(['Marques latérales', 'À revoir aujourd’hui', 'Examen blanc', 'Ton épreuve', 'Fiches de révision']);
  });

  it('épreuve à sept jours, cours fini : l’examen blanc en tête, une seule fois', () => {
    afficher({ ...enregistrerReponse(fini(), 'q1', false, '2026-09-25'), dateExamen: '2026-10-02' });
    expect(boutons()).toEqual(['Faire un examen blanc']);
    expect(screen.getByText('Aujourd’hui : un examen blanc, puis ta série du jour.')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Examen blanc|Faire un examen blanc/ })).toHaveLength(1);
    expect(lien(/Faire ma série du jour/)).toBe('/revoir');
  });

  it('cours fini, examen de la semaine passé, rien de dû : le thème le plus faible', () => {
    const e = enregistrerExamen(fini(), { date: '2026-09-23', bonnes: 34, total: 40, reussi: false });
    afficher({ ...e, dateExamen: '2026-10-20' });
    expect(screen.getByRole('heading', { name: 'Ton thème le plus faible' })).toBeTruthy();
    expect(boutons()).toEqual(['S’entraîner : Balisage']);
    expect(lien('S’entraîner : Balisage')).toBe('/entrainement/balisage');
  });

  it('la veille : l’examen blanc, sans la ligne du plan', () => {
    afficher({ ...etatInitial(), dateExamen: '2026-09-26' });
    expect(boutons()).toEqual(['Faire un examen blanc']);
    expect(screen.queryByText(/^Aujourd’hui :/)).toBeNull();
  });

  it('la veille d’un recalé : les erreurs d’abord, le mémo et les fiches sous le bouton', () => {
    const e = enregistrerReponse(etatInitial(), 'q1', false, '2026-09-25');
    afficher({ ...enregistrerExamen(e, { date: '2026-09-25', bonnes: 30, total: 40, reussi: false }), dateExamen: '2026-09-26' });
    expect(boutons()).toEqual(['Revoir mes erreurs']);
    expect(lien('Revoir mes erreurs')).toBe('/profil/erreurs');
    expect(screen.getByText('Revois d’abord tes erreurs, puis fais un seul examen blanc, et dors.')).toBeTruthy();
    expect(lien(/le mémo/)).toBe('/cours/balisage/memo');
  });

  it('le jour J : quoi vérifier et les fiches ; après, « Alors, reçu ? »', () => {
    afficher({ ...etatInitial(), dateExamen: '2026-09-25' });
    expect(boutons()).toEqual(['Ouvrir les fiches']);
    expect(document.querySelectorAll('.accueilApp__tete li')).toHaveLength(4);
    cleanup();
    afficher({ ...etatInitial(), dateExamen: '2026-09-24' });
    expect(screen.getByRole('heading', { name: 'Alors, reçu ?' })).toBeTruthy();
    expect(boutons()).toEqual(['Oui, voir la suite']);
    expect(lien('Pas cette fois, je pose une date')).toBeTruthy();
  });

  it('le thème de la leçon est une étiquette à la couleur de son groupe', () => {
    afficher();
    // Les leçons du test sont sous `/cours/balisage/` : le groupe bleu.
    expect(document.querySelector('.accueilApp__chapitre')?.className).toContain('etiquette--bleu');
  });
});

describe('accueil de l’app, le haut de l’écran', () => {
  it('un grand titre visible, la date du jour parisien dessous', () => {
    afficher();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.className).not.toContain('visuellement-cache');
    expect(screen.getByText('vendredi 25 septembre')).toBeTruthy();
    expect(h1.nextElementSibling?.textContent).toBe('vendredi 25 septembre');
  });

  it('les jours de suite se disent sur la ligne de la date', () => {
    afficher(enregistrerReponse(enregistrerReponse(etatInitial(), 'q1', true, '2026-09-24'), 'q2', true, '2026-09-25'));
    expect(screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent).toBe('vendredi 25 septembre, 2 jours de suite');
  });

  it('« Pose la date » est une rangée comme les autres', () => {
    afficher();
    expect(screen.getByRole('link', { name: /Pose la date de ton épreuve/ }).className).toBe('accueilApp__rangee');
  });
});

describe('un examen blanc laissé en route', () => {
  it('prend le bouton jaune, et dit où on reprend', () => {
    afficher({
      ...etatInitial(),
      enCours: { mode: 'examen', theme: null, ids, index: 1, selections: [[], []], echeance: null, journal: [], majLe: Date.now() },
    });
    expect(lien('Reprendre l’examen')).toBe('/examen');
    expect(screen.getByText('Laissé à la question 2 sur 2.')).toBeTruthy();
  });
  it('passe devant le plan, même avec une date posée', () => {
    afficher({
      ...etatInitial(),
      dateExamen: '2026-10-20',
      enCours: { mode: 'examen', theme: null, ids, index: 1, selections: [[], []], echeance: null, journal: [], majLe: Date.now() },
    });
    expect(lien('Reprendre l’examen')).toBe('/examen');
    expect(screen.queryByText(/^Aujourd’hui :/)).toBeNull();
  });
});

describe('une série quittée en route', () => {
  const serie = (theme: string, majLe = Date.now()) => ({
    mode: 'entrainement' as const, theme, ids, index: 1, selections: [[], []], echeance: null, journal: [], majLe,
  });

  it('prend le bouton jaune, et laisse le reste dans « Ensuite »', () => {
    afficher({ ...etatInitial(), enCoursSerie: serie('/entrainement/balisage') });
    expect(screen.getByRole('heading', { name: 'Ta série d’entraînement' })).toBeTruthy();
    expect(screen.getByText('Laissée à la question 2 sur 2.')).toBeTruthy();
    expect(lien('Reprendre la série')).toBe('/entrainement/balisage');
    expect(document.querySelectorAll('.bouton--principal')).toHaveLength(1);
    expect(lien(/Commencer le cours/)).toBe('/cours/balisage/a');
    expect(lien(/Examen blanc/)).toBe('/examen');
  });

  it('garde la ligne du plan quand l’épreuve a une date', () => {
    afficher({ ...etatInitial(), dateExamen: '2026-10-20', enCoursSerie: serie('/revoir') });
    expect(screen.getByRole('heading', { name: 'Ta série du jour' })).toBeTruthy();
    expect(lien('Reprendre la série')).toBe('/revoir');
    expect(screen.getByText(/^Aujourd’hui :/)).toBeTruthy();
  });

  it('s’oublie après un jour', () => {
    afficher({ ...etatInitial(), enCoursSerie: serie('/revoir', Date.now() - 25 * 3600 * 1000) });
    expect(screen.queryByText('Reprendre la série')).toBeNull();
  });

  it('attend derrière l’examen blanc en route', () => {
    afficher({ ...etatInitial(), enCours: { ...serie(''), mode: 'examen', theme: null }, enCoursSerie: serie('/revoir') });
    expect(lien('Reprendre l’examen')).toBe('/examen');
    expect(screen.queryByText('Reprendre la série')).toBeNull();
  });
});
