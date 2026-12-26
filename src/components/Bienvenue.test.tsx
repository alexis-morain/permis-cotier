/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Bienvenue from './Bienvenue';
import type { QuestionAffichable } from '../lib/affichable';
import type { LeconAccueil } from '../lib/accueil';
import { CLE_BIENVENUE } from '../lib/bienvenue';
import { CLE_STOCKAGE, EVENEMENT_DATE_EXAMEN, aujourdhui, charger, etatInitial, sauvegarder, terminerLecon } from '../lib/progression';
import { PROGRESSION_CHANGEE } from '../lib/vivant';

// L'écran n'existe que dans la coquille : les composants du jeu qu'il emprunte
// (`Sources`) le savent par `POUR_APP`.
vi.mock('../lib/cible', () => ({ POUR_APP: true }));

const natif = vi.hoisted(() => ({
  modeConcentration: vi.fn(),
  basculerVersLOnglet: vi.fn(async () => true),
  vibrer: vi.fn(),
}));
vi.mock('../lib/natif', () => natif);

const mesure = vi.hoisted(() => ({ evenement: vi.fn() }));
vi.mock('../lib/mesure', () => mesure);

const question: QuestionAffichable = {
  id: 'barre-route-0029',
  theme: 'barre-route',
  notion: 'barre-routes-opposees',
  enonce: 'Que prévoit le RIPAM pour cette rencontre ?',
  explication: 'Chacun vient sur tribord.',
  difficulte: 2,
  visuel: { fichier: 'situations/routes-opposees.svg', alt: 'Vue de dessus, deux navires face à face.', credit: 'code' },
  propositions: [
    { id: 'a', texte: 'Tu viens sur tribord.' },
    { id: 'b', texte: 'L’autre vient sur tribord.' },
    { id: 'c', texte: 'Le plus manœuvrant s’écarte.' },
    { id: 'd', texte: 'Vous vous croisez tribord contre tribord.' },
  ],
  reponses: ['a', 'b'],
  sources: [{ texte: 'RIPAM, règle 14 a)', ref: 'decret-77-733' }],
};

const lecons: LeconAccueil[] = [
  { code: 'a1', nom: 'La bouée', chemin: '/cours/balisage/a1', chapitre: 'Lire le balisage' },
  { code: 'a2', nom: 'Le voyant', chemin: '/cours/balisage/a2', chapitre: 'Lire le balisage' },
  { code: 'b1', nom: 'Région B', chemin: '/cours/region-b/b1', chapitre: 'Le balisage en région B' },
  { code: 'c1', nom: 'Les feux', chemin: '/cours/feux/c1', chapitre: 'Les feux' },
];

function monter(props: Partial<React.ComponentProps<typeof Bienvenue>> = {}) {
  return render(<Bienvenue question={question} lecons={lecons} nbQuestions={657} {...props} />);
}

/** Le bouton jaune de l'étape qu'on regarde. */
const principal = () => {
  const visibles = Array.from(document.querySelectorAll<HTMLElement>('.bienvenue__etape:not([inert]) [data-principal]'));
  expect(visibles).toHaveLength(1);
  return visibles[0]!;
};

function aller(n: number) {
  for (let i = 0; i < n; i += 1) fireEvent.click(principal());
}

// Sans question à essayer : quatre étapes, la dernière à trois clics. L'essai a
// ses propres tests.
function jusquALaFin() {
  monter({ question: null });
  aller(3);
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => cleanup());

describe('le déclenchement', () => {
  it('couvre l’écran à la première ouverture, et cache la barre d’onglets', () => {
    monter();
    expect(screen.getByRole('dialog', { name: 'Présentation de l’app' })).toBeTruthy();
    expect(natif.modeConcentration).toHaveBeenCalledWith(true);
  });

  it('ne revient pas quand elle a été vue', () => {
    localStorage.setItem(CLE_BIENVENUE, '2026-12-01');
    monter();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(natif.modeConcentration).not.toHaveBeenCalled();
  });

  it('se rejoue sur demande, même vue', () => {
    localStorage.setItem(CLE_BIENVENUE, '2026-12-01');
    monter({ rejoue: true });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('est montrée aux candidats qui ont déjà une progression', () => {
    sauvegarder(terminerLecon(etatInitial(), 'a1', { bonnes: 3, total: 3 }, '2026-11-01'));
    monter();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

describe('les cinq étapes', () => {
  it('ouvre sur le titre et les trois lignes, comptées depuis les données', () => {
    monter();
    expect(screen.getByRole('heading', { name: /Le permis côtier, trois minutes à la fois\./ })).toBeTruthy();
    expect(screen.getByText('Plus de 600 questions')).toBeTruthy();
    expect(screen.getByText(/3 chapitres/)).toBeTruthy();
    expect(screen.getByText(/40 questions, 20 secondes/)).toBeTruthy();
    expect(screen.getByText(/Gratuit, sans compte, sans publicité, hors ligne/)).toBeTruthy();
    expect(principal().textContent).toBe('Découvrir');
  });

  it('a cinq étapes titrées, chacune lisible « Étape n sur 5 »', () => {
    monter();
    const etapes = Array.from(document.querySelectorAll('.bienvenue__etape'));
    expect(etapes).toHaveLength(5);
    etapes.forEach((e, i) => expect(e.getAttribute('aria-label')).toBe(`Étape ${i + 1} sur 5`));
    const titres = screen.getAllByRole('heading', { level: 2, hidden: true }).map((h) => h.textContent);
    expect(titres[1]).toContain('Apprends en leçons courtes');
    expect(titres[2]).toContain('Essaie une question');
    expect(titres[3]).toContain('L’examen blanc, comme le jour J');
    expect(titres[4]).toContain('Tes erreurs reviennent au bon moment');
  });

  it('saute l’essai quand la banque n’a pas de question à montrer', () => {
    monter({ question: null });
    expect(document.querySelectorAll('.bienvenue__etape')).toHaveLength(4);
  });

  it('n’expose que l’étape courante aux technologies d’assistance', () => {
    monter();
    const etapes = Array.from(document.querySelectorAll('.bienvenue__etape'));
    expect(etapes.map((e) => e.hasAttribute('inert'))).toEqual([false, true, true, true, true]);
    aller(1);
    expect(etapes.map((e) => e.hasAttribute('inert'))).toEqual([true, false, true, true, true]);
  });

  it('déplace le focus sur le titre de l’étape où l’on arrive', () => {
    monter();
    aller(1);
    expect(document.activeElement?.tagName).toBe('H2');
    expect(document.activeElement?.textContent).toContain('Étape 2 sur 5');
    expect(document.activeElement?.textContent).toContain('Apprends en leçons courtes');
  });

  it('fait glisser la piste vers l’étape suivante', () => {
    monter();
    aller(1);
    expect(Element.prototype.scrollTo).toHaveBeenCalled();
  });

  it('rend les démos muettes, avec leur équivalent en texte', () => {
    monter();
    expect(document.querySelector('.demoCours')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.demoExamen')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText(/chaque leçon se termine par une courte vérification/i)).toBeTruthy();
    expect(screen.getByText(/20 secondes par question, 5 erreurs admises/)).toBeTruthy();
  });

  it('montre trois chapitres réels dans la démo du cours', () => {
    monter();
    const titres = Array.from(document.querySelectorAll('.demoCours__titre')).map((t) => t.textContent);
    expect(titres).toEqual(['Lire le balisage', 'Le balisage en région B', 'Les feux']);
  });
});

describe('« Passer »', () => {
  it('est là aux étapes 1 à 4, pas à la dernière', () => {
    monter();
    expect(screen.getByRole('button', { name: 'Passer' })).toBeTruthy();
    aller(2);
    expect(screen.getByRole('button', { name: 'Passer' })).toBeTruthy();
  });

  it('ferme la présentation, la range, rend la barre d’onglets et le dit à la mesure', () => {
    monter();
    aller(1);
    fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(CLE_BIENVENUE)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(natif.modeConcentration).toHaveBeenLastCalledWith(false);
    expect(mesure.evenement).toHaveBeenCalledWith('bienvenue-passe', { etape: 2 });
  });
});

describe('l’étape 3, la question à essayer', () => {
  function jusquAEssai() {
    monter();
    aller(2);
  }
  const cocher = (texte: RegExp) => fireEvent.click(screen.getByRole('button', { name: texte }));

  it('montre le visuel avec sa description, l’énoncé et les propositions', () => {
    jusquAEssai();
    const img = document.querySelector<HTMLImageElement>('.bienvenue__visuel')!;
    expect(img.getAttribute('src')).toBe('/visuels/situations/routes-opposees.svg');
    expect(img.alt).toBe(question.visuel!.alt);
    expect(screen.getByText(question.enonce)).toBeTruthy();
    expect(screen.getByText(/plusieurs bonnes réponses/)).toBeTruthy();
  });

  it('grise « Valider » tant que rien n’est coché', () => {
    jusquAEssai();
    expect((principal() as HTMLButtonElement).disabled).toBe(true);
    cocher(/Tu viens sur tribord/);
    expect((principal() as HTMLButtonElement).disabled).toBe(false);
  });

  it('dit « Juste » avec l’explication et la source quand les deux bonnes réponses sont cochées', () => {
    jusquAEssai();
    cocher(/Tu viens sur tribord/);
    cocher(/L’autre vient sur tribord/);
    fireEvent.click(principal());
    const verdict = screen.getByRole('status');
    expect(within(verdict).getByText('Juste')).toBeTruthy();
    expect(within(verdict).getByText(question.explication)).toBeTruthy();
    expect(within(verdict).getByText('Source')).toBeTruthy();
    expect(principal().textContent).toBe('Continuer');
  });

  it('dit « Faux » avec le mot, pas seulement la couleur, sur une mauvaise réponse', () => {
    jusquAEssai();
    cocher(/Vous vous croisez/);
    fireEvent.click(principal());
    const verdict = screen.getByRole('status');
    expect(within(verdict).getByText('Faux')).toBeTruthy();
    expect(verdict.className).toContain('verdict--fausse');
  });

  it('dit qu’il en manquait une quand une seule des deux bonnes est cochée', () => {
    jusquAEssai();
    cocher(/Tu viens sur tribord/);
    fireEvent.click(principal());
    const verdict = screen.getByRole('status');
    expect(within(verdict).getByText('Faux, il en manquait une')).toBeTruthy();
    expect(document.querySelectorAll('.proposition__marque')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /L’autre vient sur tribord/ }).textContent).toContain('oubliée');
  });

  it('ne parle pas d’oubli à qui a coché une case fausse avec la bonne', () => {
    jusquAEssai();
    cocher(/Tu viens sur tribord/);
    cocher(/Vous vous croisez/);
    fireEvent.click(principal());
    expect(within(screen.getByRole('status')).getByText('Faux')).toBeTruthy();
  });

  it('ne compte rien dans la progression', () => {
    jusquAEssai();
    cocher(/Tu viens sur tribord/);
    cocher(/L’autre vient sur tribord/);
    fireEvent.click(principal());
    expect(localStorage.getItem(CLE_STOCKAGE)).toBeNull();
    expect(Object.keys(charger().questions)).toHaveLength(0);
  });

  it('« Continuer » passe à l’examen blanc', () => {
    jusquAEssai();
    cocher(/Tu viens sur tribord/);
    fireEvent.click(principal());
    fireEvent.click(principal());
    expect(document.activeElement?.textContent).toContain('L’examen blanc, comme le jour J');
  });
});

describe('l’étape 5, les erreurs et la date', () => {

  it('dit la révision espacée comme elle est faite', () => {
    jusquALaFin();
    expect(screen.getByText(/une question ratée revient dès ta prochaine série/i)).toBeTruthy();
    expect(screen.getByText(/un jour, trois jours, une semaine, puis trois semaines/i)).toBeTruthy();
  });

  it('pose la date exactement comme les Réglages : stockage et annonce des rappels', () => {
    const annonces: Array<string | null> = [];
    const ecouter = (e: Event) => annonces.push((e as CustomEvent<string | null>).detail);
    window.addEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
    jusquALaFin();
    const champ = screen.getByLabelText('Quand passes-tu l’épreuve ?');
    fireEvent.change(champ, { target: { value: '2027-03-12' } });
    // Le sélecteur d'iOS envoie un `change` par cran : rien n'est posé ni
    // annoncé (donc aucune permission demandée) tant qu'il n'est pas fermé.
    expect(charger().dateExamen).toBeNull();
    expect(annonces).toEqual([]);
    fireEvent.blur(champ);
    window.removeEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
    expect(charger().dateExamen).toBe('2027-03-12');
    expect(annonces).toEqual(['2027-03-12']);
  });

  it('refuse une date passée : le champ a pour minimum le jour même', () => {
    jusquALaFin();
    const champ = screen.getByLabelText('Quand passes-tu l’épreuve ?') as HTMLInputElement;
    expect(champ.min).toBe(aujourdhui());
    fireEvent.change(champ, { target: { value: '2020-01-01' } });
    fireEvent.blur(champ);
    expect(charger().dateExamen).toBeNull();
    expect(champ.value).toBe('');
  });

  it('marque le champ vide pour son invite', () => {
    jusquALaFin();
    const champ = screen.getByLabelText('Quand passes-tu l’épreuve ?');
    expect(champ.hasAttribute('data-vide')).toBe(true);
    fireEvent.change(champ, { target: { value: '2027-03-12' } });
    expect(champ.hasAttribute('data-vide')).toBe(false);
  });

  it('garde le reste de la progression en posant la date', () => {
    sauvegarder(terminerLecon(etatInitial(), 'a1', { bonnes: 2, total: 3 }, '2026-11-01'));
    jusquALaFin();
    fireEvent.change(screen.getByLabelText('Quand passes-tu l’épreuve ?'), { target: { value: '2027-03-12' } });
    fireEvent.blur(screen.getByLabelText('Quand passes-tu l’épreuve ?'));
    expect(Object.keys(charger().lecons)).toEqual(['a1']);
  });

  it('« Je ne sais pas encore » ne pose rien et le dit', () => {
    jusquALaFin();
    fireEvent.click(screen.getByRole('button', { name: 'Je ne sais pas encore' }));
    expect(charger().dateExamen).toBeNull();
    expect(screen.getByText(/Tu pourras la poser dans les Réglages/)).toBeTruthy();
  });

  it('propose la première leçon quand aucune n’est faite, avec un lien vers l’accueil', () => {
    jusquALaFin();
    const lien = principal() as HTMLAnchorElement;
    expect(lien.textContent).toBe('Commencer la première leçon');
    expect(lien.getAttribute('href')).toBe('/cours/balisage/a1');
    expect(screen.getByRole('button', { name: 'Aller à l’accueil' })).toBeTruthy();
  });

  it('dit « C’est parti » et ferme sur l’accueil quand une leçon est déjà faite', () => {
    sauvegarder(terminerLecon(etatInitial(), 'a1', { bonnes: 3, total: 3 }, '2026-11-01'));
    jusquALaFin();
    expect(principal().textContent).toBe('C’est parti');
    expect(screen.queryByRole('button', { name: 'Aller à l’accueil' })).toBeNull();
    fireEvent.click(principal());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(CLE_BIENVENUE)).not.toBeNull();
    expect(mesure.evenement).toHaveBeenCalledWith('bienvenue-fini', { date: 'non' });
  });

  it('dit à la mesure si une date a été posée', () => {
    sauvegarder(terminerLecon(etatInitial(), 'a1', { bonnes: 3, total: 3 }, '2026-11-01'));
    jusquALaFin();
    fireEvent.change(screen.getByLabelText('Quand passes-tu l’épreuve ?'), { target: { value: '2027-03-12' } });
    fireEvent.blur(screen.getByLabelText('Quand passes-tu l’épreuve ?'));
    fireEvent.click(principal());
    expect(mesure.evenement).toHaveBeenCalledWith('bienvenue-fini', { date: 'oui' });
  });

  it('« Aller à l’accueil » ferme sans lancer la leçon', () => {
    jusquALaFin();
    fireEvent.click(screen.getByRole('button', { name: 'Aller à l’accueil' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(CLE_BIENVENUE)).not.toBeNull();
  });

  it('rend la barre d’onglets avant de partir vers la leçon', () => {
    jusquALaFin();
    const lien = principal();
    lien.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(lien);
    expect(natif.modeConcentration).toHaveBeenLastCalledWith(false);
    expect(localStorage.getItem(CLE_BIENVENUE)).not.toBeNull();
  });

  it('se ferme en partant vers la leçon, et l’accueil relit la date posée', () => {
    // Au retour sur l'accueil, la présentation ne doit plus couvrir l'écran.
    const relue = vi.fn();
    window.addEventListener(PROGRESSION_CHANGEE, relue);
    jusquALaFin();
    const lien = principal();
    lien.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(lien);
    window.removeEventListener(PROGRESSION_CHANGEE, relue);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(relue).toHaveBeenCalled();
  });
});

describe('la présentation rejouée depuis les Réglages', () => {
  it('rend la main à l’écran d’avant en fermant', () => {
    vi.spyOn(history, 'length', 'get').mockReturnValue(2);
    const retour = vi.spyOn(history, 'back').mockImplementation(() => {});
    localStorage.setItem(CLE_BIENVENUE, '2026-12-01');
    monter({ rejoue: true });
    fireEvent.click(screen.getByRole('button', { name: 'Passer' }));
    expect(retour).toHaveBeenCalled();
    expect(localStorage.getItem(CLE_BIENVENUE)).toBe('2026-12-01');
    retour.mockRestore();
    vi.restoreAllMocks();
  });
});

describe('la mesure', () => {
  it('compte chaque étape vue, une fois', () => {
    monter();
    expect(mesure.evenement).toHaveBeenCalledWith('bienvenue-etape', { etape: 1 });
    aller(1);
    expect(mesure.evenement).toHaveBeenCalledWith('bienvenue-etape', { etape: 2 });
    const vues = mesure.evenement.mock.calls.filter(([nom]) => nom === 'bienvenue-etape');
    expect(vues).toHaveLength(2);
  });
});

describe('le clavier du Mac', () => {
  it('les flèches changent d’étape', () => {
    monter();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(document.activeElement?.textContent).toContain('Étape 2 sur 5');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(document.activeElement?.textContent).toContain('Étape 1 sur 5');
  });

  it('ne sortent pas de la piste', () => {
    monter();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(document.activeElement?.textContent).toContain('Étape 1 sur 5');
  });

  it('Échap passe', () => {
    monter();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Entrée fait ce que fait le bouton jaune', () => {
    monter();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(document.activeElement?.textContent).toContain('Étape 2 sur 5');
  });

  it('Entrée ne vole pas la touche au champ de date', () => {
    jusquALaFin();
    const champ = screen.getByLabelText('Quand passes-tu l’épreuve ?');
    act(() => champ.focus());
    fireEvent.keyDown(champ, { key: 'Enter' });
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
