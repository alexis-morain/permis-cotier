/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ProfilCandidat from './ProfilCandidat';
import { leconsDuParcours } from '../lib/parcours';
import { jourPlus } from '../lib/jour';
import {
  aujourdhui,
  enregistrerExamen,
  enregistrerProfil,
  enregistrerReponse,
  etatInitial,
  profilVide,
  sauvegarder,
  charger,
} from '../lib/progression';

// Le vrai cours, tel que la page le donne.
const lecons = leconsDuParcours().map((l) => ({ code: l.notion.code, nom: l.notion.nom, chemin: l.chemin }));

// La banque telle que la page la donne : l'identifiant, le thème, et la
// notion — sans elle, la maîtrise par notion n'a rien à compter.
const banque = [
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `vhf-${i}`,
    theme: 'vhf',
    notion: i < 5 ? 'vhf-canaux' : 'vhf-emport',
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `feux-${i}`,
    theme: 'feux-marques',
    notion: i < 5 ? 'feux-remorquage' : 'feux-portee',
  })),
];

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
});
afterEach(() => cleanup());

describe('la fiche', () => {
  it('dit qu’elle est vide, propose un seul geste, et invite à répondre en lien de texte', () => {
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rien encore sur ta fiche.');
    expect(screen.getByText(/Elle se remplit en jouant/)).toBeTruthy();
    // Une page de zéros ne dit rien : ni indice, ni thèmes, ni examens.
    expect(document.querySelectorAll('.bouton--principal')).toHaveLength(1);
    const geste = screen.getByRole('link', { name: 'Commencer le cours' });
    expect(geste.className).toContain('bouton--principal');
    expect(geste.getAttribute('href')).toBe(lecons[0]!.chemin);
    expect(document.querySelector('.fiche__indice')).toBeNull();
    expect(document.querySelector('.fiche__jour')).toBeNull();
    expect(document.querySelector('.maitrise')).toBeNull();
    expect(document.querySelector('.fiche__examens')).toBeNull();
    // L'invitation est une phrase avec un lien ; les réglages gardent « Répondre ».
    const invitation = screen.getByRole('link', { name: 'Dis en trente secondes pourquoi tu passes le permis' });
    expect(invitation.getAttribute('href')).toBe('/profil/depart');
    expect(invitation.getAttribute('data-mesure')).toBe('profil-invitation');
    expect(invitation.className).not.toContain('bouton');
    expect(invitation.parentElement!.textContent).toBe(
      'Dis en trente secondes pourquoi tu passes le permis : on te le rappellera le jour où un examen blanc est recalé.',
    );
    expect(screen.getAllByRole('link', { name: 'Répondre' }).map((a) => a.getAttribute('href'))).toEqual(['/profil/depart']);
    expect(screen.getByText('Rien à effacer pour l’instant.')).toBeTruthy();
  });

  it('appelle le candidat par son prénom, même vide', () => {
    sauvegarder(enregistrerProfil(etatInitial(), { ...profilVide(), prenom: 'Léa' }));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Léa, rien encore sur ta fiche.');
  });

  it('met le geste du jour juste sous le titre, seul, avant les examens et l’indice', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', false, '2026-09-20'));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const tete = document.querySelector('.fiche__tete')!;
    const actions = tete.nextElementSibling!;
    expect(actions.className).toContain('jeu__actions');
    // Les derniers examens blancs passent d'abord, l'indice vient dessous.
    expect(actions.nextElementSibling!.className).toContain('fiche__examens');
    expect(actions.nextElementSibling!.nextElementSibling!.className).toContain('fiche__indice');
    // Examen blanc et cours sont dans la navigation : ici, un seul bouton.
    expect(actions.querySelectorAll('a')).toHaveLength(1);
    expect(actions.querySelector('a')!.className).toContain('bouton--principal');
    expect(screen.queryByRole('link', { name: 'Examen blanc' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Le cours' })).toBeNull();
  });

  it('parle au candidat, rappelle sa raison, et pousse sa série du jour en premier', () => {
    let e = enregistrerProfil(etatInitial(), { ...profilVide(), prenom: 'Léa', phrase: 'Emmener mon père pêcher.', rempliLe: '2026-09-01' });
    e = enregistrerReponse(e, 'vhf-0', false, aujourdhui());
    e = enregistrerReponse(e, 'vhf-1', true, aujourdhui());
    e = enregistrerExamen(e, { date: '2026-09-04', bonnes: 36, total: 40, reussi: true });
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Léa, voilà où tu en es.');
    // Le dernier examen est reçu : la raison reste dans les réglages, pas en tête.
    expect(document.querySelector('.rappel')).toBeNull();
    expect(screen.getAllByText('Emmener mon père pêcher.')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Faire ma série du jour' }).getAttribute('href')).toBe('/revoir');
    // La série joue le rythme entier, complété de neuves : le bouton ne
    // promet pas « 1 question », la phrase dit ce qui est dû.
    expect(screen.getByText('1 question à revoir aujourd’hui, en tête de ta série.')).toBeTruthy();
    // Le thème raté passe devant, avec le lien vers son entraînement.
    const themes = screen.getAllByRole('link', { name: / en banque|jamais ouvert/ });
    expect(themes[0]!.getAttribute('href')).toBe('/entrainement/vhf');
    expect(screen.getByText('36 / 40')).toBeTruthy();
    // Un seul jour n'est pas une série : rien ne la nomme encore.
    expect(document.querySelector('.jour__serie .jour__chiffre')).toBeNull();
  });

  it('dit la série dès deux jours, au texte neutre, sans pousser à la tenir', () => {
    const hier = jourPlus(aujourdhui(), -1);
    // Hier et avant-hier, rien aujourd'hui : c'est là qu'une app insisterait.
    let e = enregistrerReponse(etatInitial(), 'vhf-0', true, jourPlus(hier, -1));
    e = enregistrerReponse(e, 'vhf-1', true, hier);
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.jour__serie .jour__chiffre')?.textContent).toBe('2 jours de suite');
    const serie = document.querySelector('.jour__serie')!.textContent!;
    expect(serie).not.toMatch(/tient|démarre|avant ce soir|perdre|manque/);
  });

  it('mène à la relecture des erreurs, sans les rejouer', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.getByRole('link', { name: /Relire ce que j’ai raté/ }).getAttribute('href')).toBe(
      '/profil/erreurs',
    );
  });

  it('ne mène pas à la relecture quand rien n’a été raté', () => {
    // La page des erreurs serait vide : le lien n'y mène pas.
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.queryByRole('link', { name: /Relire ce que j’ai raté/ })).toBeNull();
  });

  it('rappelle la raison sous le titre quand le dernier examen est recalé', () => {
    let e = enregistrerProfil(etatInitial(), { ...profilVide(), motivations: ['location'], rempliLe: '2026-09-01' });
    e = enregistrerReponse(e, 'vhf-0', false, aujourdhui());
    e = enregistrerExamen(e, { date: '2026-09-04', bonnes: 30, total: 40, reussi: false });
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const r = document.querySelector('.rappel')!;
    expect(r.textContent).toBe('Tu passes ce permis pour louer un bateau cet été, sans demander à personne.');
    expect(r.querySelector('q')!.textContent).toBe('louer un bateau cet été, sans demander à personne');
    expect(document.querySelector('.fiche__tete')!.contains(r)).toBe(true);
    // Pas de sur-titre, pas de second lien : les réglages ont « Modifier mes réponses ».
    expect(document.querySelector('.rappel__amorce')).toBeNull();
    expect(r.querySelector('a')).toBeNull();
  });

  it('ne double pas le point quand la phrase du candidat en porte un', () => {
    let e = enregistrerProfil(etatInitial(), { ...profilVide(), phrase: 'Emmener mon père pêcher.', rempliLe: '2026-09-01' });
    e = enregistrerExamen(e, { date: '2026-09-04', bonnes: 30, total: 40, reussi: false });
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.rappel')!.textContent).toBe('Tu passes ce permis pour Emmener mon père pêcher.');
  });

  it('change le rythme et la date depuis les réglages', () => {
    // Une réponse, sinon la fiche est vide et le bloc « Aujourd’hui », qui
    // compte les jours avant l'examen, n'est pas affiché.
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /^40/ }));
    expect(charger().profil.rythme).toBe(40);
    fireEvent.change(screen.getByLabelText('Date de l’examen'), { target: { value: '2027-02-01' } });
    expect(charger().dateExamen).toBe('2027-02-01');
    expect(screen.getByText(/Examen dans \d+ jours/)).toBeTruthy();
  });

  it('ne propose rien à effacer tant que rien n’est enregistré', () => {
    // Un bouton désactivé à demi-opacité se devine plus qu'il ne se lit :
    // quand il n'y a rien à effacer, la fiche le dit en toutes lettres.
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.queryByRole('button', { name: /Effacer ma progression/ })).toBeNull();
    expect(screen.getByText('Rien à effacer pour l’instant.')).toBeTruthy();
  });

  it('efface tout après confirmation, fiche comprise', () => {
    sauvegarder(enregistrerProfil(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()), { ...profilVide(), prenom: 'Léa', rempliLe: '2026-09-01' }));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /Effacer ma progression/ }));
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    fireEvent.click(screen.getByRole('button', { name: 'Oui, tout effacer' }));
    expect(charger()).toEqual(etatInitial());
    const titre = screen.getByRole('heading', { level: 1 });
    expect(titre.textContent).toBe('Rien encore sur ta fiche.');
    // Ce qui s'est passé est dit, et le focus repart du haut.
    expect(screen.getByText('Fiche effacée.').getAttribute('role')).toBe('status');
    expect(document.activeElement).toBe(titre);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('demande confirmation avec Annuler d’abord, et dit ce qui part', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui());
    e = enregistrerReponse(e, 'vhf-1', false, aujourdhui());
    e = enregistrerExamen(e, { date: '2026-09-04', bonnes: 30, total: 40, reussi: false });
    e = enregistrerProfil(e, { ...profilVide(), motivations: ['peche'], rempliLe: '2026-09-01' });
    sauvegarder({ ...e, dateExamen: '2027-02-01' });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /Effacer ma progression/ }));

    const zone = document.querySelector('.reglage--danger')!;
    expect(zone.textContent).toContain('2 questions, 1 examen blanc, ta raison et ta date.');
    const boutons = [...zone.querySelectorAll('button')];
    expect(boutons.map((b) => b.textContent)).toEqual(['Annuler', 'Oui, tout effacer']);
    expect(boutons[0]!.className).toBe('bouton');
    expect(boutons[1]!.className).toBe('bouton bouton--danger');
    // Le bouton d'ouverture disparaît au clic : le focus va sur Annuler, pas sur `body`.
    expect(document.activeElement).toBe(boutons[0]);
    // Annuler ne touche à rien.
    fireEvent.click(boutons[0]!);
    expect(charger().examens).toHaveLength(1);
  });

  it('omet ce qui vaut zéro dans ce qui part', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /Effacer ma progression/ }));
    expect(document.querySelector('.reglage--danger')!.textContent).toContain('1 question.');
    expect(document.querySelector('.reglage--danger')!.textContent).not.toContain('examen');
  });
});

describe('les lignes de thème', () => {
  it('le premier jour, met en rouge les ratées, jamais ce qui n’est pas encore retenu', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui());
    e = enregistrerReponse(e, 'feux-0', true, aujourdhui());
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const vhf = screen.getByRole('link', { name: /VHF/ });
    expect(vhf.querySelector('.maitrise__lu')!.textContent).toBe('0 retenue, 1 ratée sur 1 vue, 10 en banque');
    expect(vhf.querySelector('.maitrise__pourcent')!.textContent).toBe('0\u00a0%');
    const feux = screen.getByRole('link', { name: /Feux/ });
    expect(feux.querySelector('.maitrise__lu')!.textContent).toBe('0 retenue sur 1 vue, 10 en banque');
  });

  it('accorde au pluriel et garde le compte des retenues quand il y en a', () => {
    let e = etatInitial();
    for (const id of ['vhf-0', 'vhf-1']) e = enregistrerReponse(enregistrerReponse(e, id, true, '2026-09-01'), id, true, '2026-09-02');
    e = enregistrerReponse(e, 'vhf-2', false, '2026-09-02');
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const vhf = screen.getByRole('link', { name: /VHF/ });
    expect(vhf.querySelector('.maitrise__lu')!.textContent).toBe('2 retenues, 1 ratée sur 3 vues, 10 en banque');
    expect(vhf.querySelector('.maitrise__pourcent')!.textContent).toBe('20\u00a0%');
  });

  it('dit l’ordre en une phrase, et le rappel espacé sous « Comment c’est compté »', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const themes = document.querySelector('.fiche__themes > .discret')!;
    expect(themes.textContent).toBe('Part des questions retenues, les plus fragiles d’abord.');
    expect(document.querySelector('.fiche__details')!.textContent).toMatch(/un jour plus tard,\s+puis trois, puis sept, puis vingt et un/);
  });
});

describe('les paliers de chaque thème', () => {
  /** Retenue : réussie deux jours différents. */
  const retenir = (e: ReturnType<typeof etatInitial>, id: string) =>
    enregistrerReponse(enregistrerReponse(e, id, true, '2026-09-01'), id, true, '2026-09-02');
  const ligne = (nom: RegExp) => screen.getByRole('link', { name: nom }).closest('li')!;

  it('montre les paliers gagnés avec leur fait daté, puis le prochain comme un fait', () => {
    sauvegarder({ ...retenir(etatInitial(), 'vhf-0'), badges: { vhf: { parcouru: '2026-10-12' } } });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const vhf = ligne(/VHF/);
    // Une ligne courte : les noms des paliers gagnés, le fait daté replié dessous.
    expect(vhf.querySelector('.paliers summary')!.textContent).toBe('Parcouru');
    const gagnes = [...vhf.querySelectorAll('.paliers li')].map((li) => li.textContent);
    expect(gagnes).toEqual(['Parcouru Toutes les leçons de la VHF et du SMDSM suivies, le 12 octobre.']);
    expect(vhf.querySelector('.paliers__prochain')!.textContent).toBe('1 retenue sur 10\u00a0; à 8, le palier Retenu.');
  });

  it('garde un palier gagné même quand le compte du jour est retombé', () => {
    sauvegarder({ ...enregistrerReponse(etatInitial(), 'feux-0', false, aujourdhui()), badges: { 'feux-marques': { retenu: '2026-10-01' } } });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(ligne(/Feux/).querySelector('.paliers li')!.textContent).toBe(
      'Retenu Au moins quatre questions sur cinq retenues, le 1er octobre.',
    );
  });

  it('ne dit rien d’un thème jamais ouvert, et le range en bas', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(ligne(/Feux/).querySelector('.paliers')).toBeNull();
    const neufs = document.querySelector('.maitrise--neufs')!;
    expect(neufs.previousElementSibling!.textContent).toBe('Pas encore ouverts');
    expect(neufs.textContent).toContain('Feux');
    expect(document.querySelector('.maitrise:not(.maitrise--neufs)')!.textContent).not.toContain('Feux');
  });

  it('ne compte jamais les badges ni ne fait de compte à rebours', () => {
    sauvegarder({ ...retenir(etatInitial(), 'vhf-0'), badges: { vhf: { parcouru: '2026-10-12', retenu: '2026-10-13' } } });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const texte = document.body.textContent!;
    expect(texte).not.toMatch(/\d+ (badges?|paliers?)\b/i);
    expect(texte).not.toMatch(/badge/i);
    expect(texte).not.toMatch(/plus que|encore \d+ (question|leçon|examen)/i);
  });
});

describe('ce que lit un lecteur d’écran', () => {
  it('dit les maxima de chaque part de l’indice', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.indice__jauge')!.getAttribute('aria-label')).toBe(
      '1 point sur 20 pour ce qui est vu, 0 sur 35 pour ce qui est retenu, 0 sur 45 pour les examens blancs',
    );
  });

  it('écrit chaque jour en texte caché, pas en aria-label sur un li sans rôle', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const cases = [...document.querySelectorAll('ol.jours > li')];
    expect(cases).toHaveLength(14);
    for (const c of cases) expect(c.hasAttribute('aria-label')).toBe(false);
    const derniere = cases[13]!;
    expect(derniere.querySelector('.visuellement-cache')!.textContent).toMatch(/ : 1 réponse$/);
    expect(derniere.querySelector('span[aria-hidden="true"]')!.textContent).toHaveLength(1);
  });
});

describe('les réglages', () => {
  it('dit ce qui efface vraiment la fiche, et nomme le lien de la date avec une majuscule', () => {
    sauvegarder({ ...enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()), dateExamen: '2027-02-01' });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.getByText('Tout reste dans ce navigateur : effacer les données du site efface la fiche. Pour changer d’appareil, exporte ta progression plus bas.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Effacer la date' }));
    expect(charger().dateExamen).toBeNull();
  });
});

describe('la jauge de l’indice', () => {
  it('donne ses parts en propriété personnalisée, pas en largeur', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui());
    e = enregistrerReponse(e, 'vhf-1', true, aujourdhui());
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);

    const parts = [...document.querySelectorAll('.indice__part')] as HTMLElement[];
    expect(parts.length).toBe(3);
    for (const part of parts) {
      // `width` est interdite d'animation par DESIGN.md : la part passe par
      // une propriété personnalisée, que la feuille de style met en `scaleX`.
      expect(part.style.width).toBe('');
      expect(part.style.getPropertyValue('--part')).not.toBe('');
    }
  });
});

describe('les notions faibles', () => {
  it('remonte les plus faibles en tête, avec leur leçon et leur série', () => {
    // Deux notions travaillées : « canaux » ratée, « portée » retenue.
    let e = enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui());
    e = enregistrerReponse(e, 'feux-5', true, '2026-09-01');
    e = enregistrerReponse(e, 'feux-5', true, '2026-09-08');
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);

    const faibles = [...document.querySelectorAll('.faible')];
    expect(faibles.length).toBe(3);
    expect(faibles[0]!.textContent).toContain('Canaux');
    expect(faibles[0]!.querySelector('.faible__lecon')?.getAttribute('href')).toBe(
      '/cours/vhf/vhf-canaux',
    );
    expect(faibles[0]!.querySelector('.faible__serie')?.getAttribute('href')).toBe(
      '/entrainement/notion/vhf-canaux',
    );
    // La maîtrise par thème reste : on ajoute l'étage du dessous.
    expect(screen.getByRole('heading', { name: 'Thème par thème' })).toBeTruthy();
  });

  it('compte les ratées de la notion, et le dit en une phrase', () => {
    let e = enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui());
    e = enregistrerReponse(e, 'vhf-1', false, aujourdhui());
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const premiere = document.querySelector('.faible')!;
    expect(premiere.querySelector('.faible__note')!.textContent).toBe('2 ratées sur 2 vues, 5 en banque');
    expect(premiere.querySelector('.maitrise__faible')!.textContent).toBe('2');
    expect(document.querySelector('.fiche__faibles > .discret')!.textContent).toBe(
      'Les trois notions qui ont le plus coûté. Une leçon de trois minutes chacune.',
    );
  });

  it('ne montre rien tant que la banque n’a pas de notion', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui()));
    render(<ProfilCandidat banque={banque.map(({ id, theme }) => ({ id, theme }))} lecons={lecons} />);
    expect(document.querySelector('.faible')).toBeNull();
  });
});

describe('le changement de comptage', () => {
  // L'avis s'éteint seul le 10 octobre 2026 (FIN_AVIS_COMPTAGE) : sans date
  // figée, ce test est tombé ce jour-là.
  afterEach(() => vi.useRealTimers());

  it('le dit une fois à qui révisait déjà, sans en faire un événement', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-01T10:00:00Z'));
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, '2026-09-05'));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.getByText(/on compte autrement/)).toBeTruthy();
  });

  it('se tait à partir du 10 octobre, jour parisien', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-09T22:30:00Z'));
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, '2026-09-05'));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.queryByText(/on compte autrement/)).toBeNull();
  });

  it('ne dit rien à qui commence aujourd’hui', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(screen.queryByText(/on compte autrement/)).toBeNull();
  });
});

describe('la remesure du 4 octobre', () => {
  const recaleHier = () => {
    let e = enregistrerProfil(etatInitial(), { ...profilVide(), motivations: ['peche'], rempliLe: '2026-09-01' });
    const hier = new Date(`${aujourdhui()}T00:00:00Z`);
    hier.setUTCDate(hier.getUTCDate() - 1);
    e = enregistrerExamen(e, { date: hier.toISOString().slice(0, 10), bonnes: 31, total: 40, reussi: false });
    return e;
  };

  it('dit le score du recalé sous le titre, avec la barre, raison ou pas', () => {
    sauvegarder(recaleHier());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.fiche__tete .fiche__dernier')!.textContent).toBe('Hier, 31 sur 40, recalé : il en fallait 35.');
    cleanup();
    sauvegarder({ ...recaleHier(), profil: profilVide() });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.fiche__tete .fiche__dernier')).not.toBeNull();
  });

  it('ne dit rien de tel après un reçu', () => {
    sauvegarder(enregistrerExamen(etatInitial(), { date: aujourdhui(), bonnes: 37, total: 40, reussi: true }));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.fiche__dernier')).toBeNull();
  });

  it('range les examens blancs avant les thèmes', () => {
    sauvegarder(enregistrerReponse(recaleHier(), 'vhf-0', false, '2026-09-20'));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const sections = [...document.querySelectorAll('section')].map((s) => s.classList[0]);
    expect(sections.indexOf('fiche__examens')).toBeGreaterThan(-1);
    expect(sections.indexOf('fiche__examens')).toBeLessThan(sections.indexOf('fiche__themes'));
  });

  it('avec un examen, nomme le palier d’après lui, et met l’indice en second', () => {
    sauvegarder(recaleHier());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const bloc = document.querySelector('.indice')!;
    expect(bloc.className).toContain('indice--examens');
    expect(document.querySelector('.indice__palier')!.textContent).toBe('En route');
    expect(document.querySelector('.indice__texte')!.textContent).toContain('Ton dernier examen blanc est recalé, 9 erreurs pour cinq admises.');
    // L'indice reste lisible, nommé, après le palier.
    expect(bloc.firstElementChild!.className).toBe('indice__texte');
    expect(document.querySelector('.indice__nombre')!.textContent).toBe('Indice 35 / 100');
  });

  it('sans examen, garde l’indice en tête', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', false, '2026-09-20'));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const bloc = document.querySelector('.indice')!;
    expect(bloc.className).not.toContain('indice--examens');
    expect(bloc.firstElementChild!.className).toBe('indice__nombre');
  });

  it('écrit les parts de l’indice en points', () => {
    sauvegarder(recaleHier());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const legende = [...document.querySelectorAll('.indice__legende li')].map((li) => li.textContent);
    expect(legende).toEqual(['Vu : 0 point sur 20', 'Retenu : 0 point sur 35', 'Examens : 35 points sur 45']);
  });

  it('annonce la série que /revoir joue, pas tout le stock dû', () => {
    let e = banque.reduce((etat, q) => enregistrerReponse(etat, q.id, false, '2026-09-20'), etatInitial());
    e = { ...e, profil: { ...profilVide(), rythme: 10 } };
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.jeu__actions a')!.textContent).toBe('Faire ma série du jour');
    expect(screen.getByText(/20 questions à revoir en tout/).textContent).toBe(
      '20 questions à revoir en tout : la série du jour en prend 10, les plus anciennes d’abord.',
    );
  });

  it('montre ce qui est fait au-delà de l’objectif, plutôt qu’un plafond', () => {
    const e = banque.slice(0, 12).reduce((etat, q) => enregistrerReponse(etat, q.id, true, aujourdhui()), etatInitial());
    sauvegarder({ ...e, profil: { ...profilVide(), rythme: 10 } });
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.jour__objectif .jour__chiffre')!.textContent).toBe('12 questions');
    expect(document.querySelector('.jour__objectif .jour__note')!.textContent).toBe('Objectif du jour fait, et 2 de plus.');
  });

  describe('d’ici ton épreuve', () => {
    const bloc = () => document.querySelector('.fiche__plan');
    const principal = () => document.querySelector('.bouton--principal')!;
    const fiche = (etat: ReturnType<typeof etatInitial>, dans: number) => {
      sauvegarder({ ...etat, dateExamen: jourPlus(aujourdhui(), dans) });
      render(<ProfilCandidat banque={banque} lecons={lecons} />);
    };

    it('se tait sans date, et passé un mois', () => {
      render(<ProfilCandidat banque={banque} lecons={lecons} />);
      expect(bloc()).toBeNull();
      cleanup();
      const e = enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui());
      fiche(e, -40);
      expect(bloc()).toBeNull();
      expect(document.querySelector('.jour__examen')!.textContent).toContain('La date d’examen est passée.');
    });

    it('le jour J, même sur une fiche vide : quoi vérifier, et les fiches', () => {
      fiche(etatInitial(), 0);
      expect(screen.getByRole('heading', { name: 'C’est aujourd’hui' })).toBeTruthy();
      expect(bloc()!.querySelectorAll('li')).toHaveLength(4);
      expect(document.querySelectorAll('.bouton--principal')).toHaveLength(1);
      expect(principal().getAttribute('href')).toBe('/fiches-revision');
      expect(document.querySelector('a.bouton[href="/examen"]')).toBeNull();
    });

    it('après la date : « Alors, reçu ? », deux réponses qui ne se mesurent pas', () => {
      fiche(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()), -2);
      expect(screen.getByRole('heading', { name: 'Alors, reçu ?' })).toBeTruthy();
      expect([...bloc()!.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
        '/guide/examen-du-permis-cotier',
        '#reglage-date',
      ]);
      expect(document.getElementById('reglage-date')).toBeTruthy();
      expect(bloc()!.querySelector('[data-mesure]')).toBeNull();
      expect(document.querySelector('.jour__examen')).toBeNull();
    });

    it('la veille d’un recalé : les erreurs d’abord, le mémo et les fiches', () => {
      const e = enregistrerReponse(etatInitial(), 'vhf-0', false, aujourdhui());
      fiche(enregistrerExamen(e, { date: aujourdhui(), bonnes: 30, total: 40, reussi: false }), 1);
      const lignes = [...bloc()!.querySelectorAll('p')].map((x) => x.textContent);
      expect(lignes[0]).toBe('Examen demain. Revois d’abord tes erreurs, puis fais un seul examen blanc, et dors.');
      expect(lignes[1]).toMatch(/^À relire aussi\u00a0: le mémo «.*» et les fiches de révision\.$/);
      expect(bloc()!.querySelector('a')!.getAttribute('href')).toBe('/cours/vhf/memo');
      expect(principal().getAttribute('href')).toBe('/profil/erreurs');
    });

    it('dit le plan même sur une fiche vide : trois lignes, et le bouton du jour juste après', () => {
      fiche(etatInitial(), 30);
      expect(screen.getByRole('heading', { name: 'D’ici ton épreuve' })).toBeTruthy();
      const lignes = [...bloc()!.querySelectorAll('p')].map((x) => x.textContent!);
      expect(lignes).toHaveLength(3);
      expect(lignes[0]).toMatch(/^Examen dans 30 jours, le /);
      expect(lignes[1]).toMatch(/^5 leçons par jour pour finir le cours avant le /);
      expect(lignes[2]).toBe('Aujourd’hui : 5 leçons.');
      expect(bloc()!.nextElementSibling!.contains(principal())).toBe(true);
      expect(principal().textContent).toBe('Commencer le cours');
      expect(principal().getAttribute('href')).toBe(lecons[0]!.chemin);
      expect(document.querySelectorAll('.bouton--principal')).toHaveLength(1);
    });

    it('ne parle plus d’un nombre de questions par jour pour voir toute la banque', () => {
      fiche(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()), 10);
      expect(document.body.textContent).not.toContain('jamais vues');
      expect(document.querySelector('.jour__examen')).toBeNull();
    });

    it('garde le conseil de la veille, avec l’examen blanc en bouton', () => {
      fiche(etatInitial(), 1);
      expect(bloc()!.querySelector('p')!.textContent).toBe('Examen demain. Deux examens blancs ce soir, puis dors.');
      expect(bloc()!.querySelectorAll('p')).toHaveLength(1);
      expect(principal().getAttribute('href')).toBe('/examen');
    });
  });
});

describe('les derniers examens blancs', () => {
  /** Sept examens, trois recalés, du 1er au 7 octobre. */
  function septExamens() {
    let e = etatInitial();
    [28, 36, 37, 33, 39, 35, 31].forEach((b, k) => {
      e = enregistrerExamen(e, { date: `2026-10-0${k + 1}`, bonnes: b, total: 40, reussi: 40 - b <= 5 });
    });
    return e;
  }

  it('dessine une rangée par examen, le plus récent en haut, avec un texte pour chacune', () => {
    sauvegarder(septExamens());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const barres = [...document.querySelectorAll('.barres > li')];
    expect(barres).toHaveLength(7);
    const lus = barres.map((li) => li.querySelector('.visuellement-cache')!.textContent);
    expect(lus[0]).toBe('31 sur 40, recalé, 7 octobre');
    expect(lus[4]).toBe('37 sur 40, reçu, 3 octobre');
    expect(lus[6]).toBe('28 sur 40, recalé, 1er octobre');
    // Recalé ou reçu ne tient pas à la couleur : l’étiquette écrit le score et le texte dit le verdict.
    expect(barres[0]!.className).toContain('barres__barre--recale');
    expect(barres[1]!.className).not.toContain('barres__barre--recale');
  });

  it('marque le seuil à 35 sur 40 et le nomme', () => {
    sauvegarder(septExamens());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelector('.barres__seuil')!.textContent).toBe('Seuil 35');
  });

  it('donne trois chiffres : passés, moyenne et reçus des cinq derniers', () => {
    sauvegarder(septExamens());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const chiffres = [...document.querySelectorAll('.examens-chiffres > div')].map((d) => d.textContent);
    // Les cinq derniers : 37, 33, 39, 35, 31 (moyenne 35 ; 37, 39 et 35 sont reçus).
    expect(chiffres).toEqual(['7examens passés', '35 / 40moyenne des 5 derniers', '3 sur 5reçus parmi les 5 derniers']);
  });

  it('se limite aux dix derniers', () => {
    let e = etatInitial();
    for (let k = 1; k <= 12; k++) e = enregistrerExamen(e, { date: `2026-10-${String(k).padStart(2, '0')}`, bonnes: 36, total: 40, reussi: true });
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    expect(document.querySelectorAll('.barres > li')).toHaveLength(10);
    expect(document.querySelector('.examens-chiffres')!.textContent).toContain('12examens passés');
  });

  it('ouvre les examens gardés question par question, et laisse les autres en simple ligne', () => {
    let e = enregistrerExamen(etatInitial(), { date: '2026-10-01', bonnes: 28, total: 40, reussi: false });
    e = enregistrerExamen(e, {
      date: '2026-10-12', bonnes: 37, total: 40, reussi: true,
      detail: { graine: 7, reponses: [['vhf-0', 'a']] },
    });
    // Un examen vide, que la liste écarte, ne décale pas le rang du lien.
    e = enregistrerExamen(e, { date: '2026-10-13', bonnes: 0, total: 0, reussi: false });
    sauvegarder(e);
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const rangees = [...document.querySelectorAll('.barres > li')];
    expect(rangees).toHaveLength(2);
    const lien = screen.getByRole('link', { name: 'Revoir l’examen : 37 sur 40, reçu, 12 octobre' });
    expect(lien.getAttribute('href')).toBe('/profil/examen?n=2');
    expect(rangees[1]!.querySelector('a')).toBeNull();
  });

  it('sans examen passé, tient en une ligne et mène à l’examen blanc', () => {
    sauvegarder(enregistrerReponse(etatInitial(), 'vhf-0', true, aujourdhui()));
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const section = document.querySelector('.fiche__examens')!;
    expect(section.querySelector('.barres')).toBeNull();
    expect(section.querySelector('p')!.textContent).toBe('Aucun examen blanc passé pour l’instant. Faire un examen blanc');
    expect(section.querySelector('a')!.getAttribute('href')).toBe('/examen');
    expect(section.querySelector('a')!.textContent).toBe('Faire un examen blanc');
  });

  it('passe avant l’indice, qui le suit', () => {
    sauvegarder(septExamens());
    render(<ProfilCandidat banque={banque} lecons={lecons} />);
    const sections = [...document.querySelectorAll('section')].map((s) => s.classList[0]);
    expect(sections.indexOf('fiche__examens')).toBeLessThan(sections.indexOf('fiche__indice'));
  });
});
