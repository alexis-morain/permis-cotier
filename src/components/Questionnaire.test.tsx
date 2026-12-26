/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Questionnaire from './Questionnaire';
import { leconsDuParcours } from '../lib/parcours';
import { aujourdhui, charger } from '../lib/progression';
import { jourPlus } from '../lib/jour';

// Le vrai cours, tel que la page le donne.
const lecons = leconsDuParcours().map((l) => ({ code: l.notion.code, nom: l.notion.nom, chemin: l.chemin }));

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
});
afterEach(() => cleanup());

function continuer() {
  fireEvent.click(screen.getByRole('button', { name: /Continuer|Terminer/ }));
}

describe('questionnaire de départ', () => {
  it('remonte sec en haut à chaque écran, sans glisser', () => {
    render(<Questionnaire lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /famille/ }));
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 400 });
    continuer();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('commence par la raison, et l’écrit dès la case cochée', () => {
    render(<Questionnaire lecons={lecons} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Pourquoi');
    fireEvent.click(screen.getByRole('button', { name: /Louer un bateau/ }));
    expect(charger().profil.motivations).toEqual(['location']);
    expect(charger().profil.rempliLe).toBeNull();
  });

  it('va jusqu’au bout, garde tout, et date le remplissage', () => {
    render(<Questionnaire lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /famille/ }));
    continuer();
    fireEvent.change(screen.getByLabelText(/en une phrase/), { target: { value: 'Emmener mon père pêcher.' } });
    continuer();
    fireEvent.click(screen.getByRole('button', { name: /pars de zéro/ }));
    continuer();
    fireEvent.click(screen.getByRole('button', { name: /Tranquille/ }));
    continuer();
    fireEvent.change(screen.getByLabelText(/Date de l’examen/), { target: { value: '2027-01-15' } });
    continuer();
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Léa' } });
    continuer();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('C’est noté, Léa.');
    // Une phrase, sans sur-titre ; la phrase du candidat garde son point, sans second.
    expect(document.querySelector('.rappel')!.textContent).toBe('Tu passes ce permis pour Emmener mon père pêcher.');
    expect(document.querySelector('.rappel q')!.textContent).toBe('Emmener mon père pêcher.');
    expect(document.querySelector('.rappel__amorce')).toBeNull();
    // Qui part de zéro est envoyé au cours.
    expect(screen.getByRole('link', { name: 'Commencer le cours' }).getAttribute('href')).toBe('/cours');

    const p = charger().profil;
    expect(p).toMatchObject({ prenom: 'Léa', motivations: ['famille'], depart: 'zero', rythme: 10 });
    expect(p.rempliLe).not.toBeNull();
    expect(charger().dateExamen).toBe('2027-01-15');
  });

  it('se laisse quitter sans rien exiger', () => {
    render(<Questionnaire lecons={lecons} />);
    expect(screen.getByRole('link', { name: 'Plus tard' }).getAttribute('href')).toBe('/profil');
    continuer();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('avec tes mots');
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Pourquoi');
  });

  it('finit la phrase du rappel avec la case cochée', () => {
    render(<Questionnaire lecons={lecons} />);
    fireEvent.click(screen.getByRole('button', { name: /Louer un bateau/ }));
    for (let k = 0; k < 6; k++) continuer();
    expect(document.querySelector('.rappel')!.textContent).toBe(
      'Tu passes ce permis pour louer un bateau cet été, sans demander à personne.',
    );
  });

  it('finit sur le plan jusqu’à la date posée', () => {
    render(<Questionnaire lecons={lecons} />);
    for (let k = 0; k < 4; k++) continuer();
    fireEvent.change(screen.getByLabelText(/Date de l’examen/), { target: { value: jourPlus(aujourdhui(), 30) } });
    continuer();
    continuer();
    expect(screen.getByText(/^Dans 30 jours/).textContent).toMatch(
      /^Dans 30 jours\. 5 leçons par jour pour finir le cours avant le .+, puis un examen blanc par jour\. D’ici là, un par semaine\.$/,
    );
  });

  it('ne dit pas de plan sans date', () => {
    render(<Questionnaire lecons={lecons} />);
    for (let k = 0; k < 6; k++) continuer();
    expect(screen.queryByText(/par jour/)).toBeNull();
  });

  it('dit à quoi servent la raison, la phrase et la date', () => {
    render(<Questionnaire lecons={lecons} />);
    expect(document.querySelector('.questionnaire__ecran > .discret')!.textContent).toBe(
      'Coche ce qui te ressemble. C’est la seule réponse qu’on te relira\u00a0: le jour où un examen blanc est recalé.',
    );
    continuer();
    expect(screen.getByText(/qui complète « Je passe ce permis pour… »\. Elle remplace la case cochée\./)).toBeTruthy();
    expect(screen.getByLabelText(/en une phrase/).getAttribute('placeholder')).toBe('emmener mon père pêcher au large, cet été');
    for (let k = 0; k < 3; k++) continuer();
    expect(screen.getByText('Elle sert à compter les jours et à répartir ce qui reste à voir. Laisse vide si tu ne sais pas encore.')).toBeTruthy();
  });
});
