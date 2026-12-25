/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import ExamenPasse from './ExamenPasse';
import type { QuestionAffichable } from '../lib/banque';
import { charger, enregistrerExamen, etatInitial, sauvegarder } from '../lib/progression';
import { melangerPropositions } from '../lib/melange';

function question(id: string, reponses = ['a']): QuestionAffichable {
  return {
    id, theme: 'balisage', notion: 'balisage-lateral', reponses,
    enonce: `Énoncé de ${id}`, explication: `Explication de ${id}`, difficulte: 2,
    propositions: ['a', 'b', 'c'].map((p) => ({ id: p, texte: `Proposition ${p}` })),
    sources: [{ texte: 'Balisage AISM', ref: 'aism-mbs' }],
  };
}
const banque = [question('balisage-0001'), question('balisage-0002', ['a', 'b']), question('balisage-0003')];
const examen = {
  date: '2026-10-12', bonnes: 1, total: 3, reussi: false,
  detail: {
    graine: 4242,
    reponses: [['balisage-0001', 'a'], ['balisage-0002', 'b'], ['balisage-0003', 'c']] as [string, string][],
  },
};
const ouvrir = (recherche: string) => history.replaceState(null, '', `/profil/examen${recherche}`);

beforeEach(() => {
  localStorage.clear();
  ouvrir('?n=1');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('un examen blanc rouvert', () => {
  it('redonne sa date, son score et son verdict', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    render(<ExamenPasse questions={banque} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ton examen blanc du 12 octobre');
    expect(document.querySelector('.examenPasse__verdict')!.textContent).toBe('Recalé, 1 sur 3.');
  });

  it('ouvre une question sur la revue de fin d’examen : cases, oubli, explication, source, signalement', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    render(<ExamenPasse questions={banque} />);
    const ligne = screen.getByRole('button', { name: /Question 2\.\s*Énoncé de balisage-0002/ });
    expect(ligne.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(ligne);
    const item = document.querySelector<HTMLElement>('.revue__item')!;
    expect(item.textContent).toContain('Question 2 sur 3');
    expect(item.textContent).toContain('bonne réponse, oubliée');
    expect(item.textContent).toContain('ta réponse, juste');
    expect(item.textContent).toContain('Explication de balisage-0002');
    expect(item.textContent).toContain('Balisage AISM');
    expect(item.querySelector('a[href^="/signaler"]')).toBeTruthy();
    // Les propositions gardent l'ordre vu le jour de l'examen.
    expect([...item.querySelectorAll('.proposition__texte')].map((n) => n.textContent)).toEqual(
      melangerPropositions(banque[1]!.propositions, 4242, 'balisage-0002').map((p) => p.texte),
    );
    // La leçon d'une ratée ramène à cet examen.
    expect(item.querySelector('a[href^="/cours/"]')!.getAttribute('href')).toContain('retour=%2Fprofil%2Fexamen%3Fn%3D1');
  });

  it('recalé : les erreurs d’abord, tout à la demande, comme à la fin de l’examen', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    render(<ExamenPasse questions={banque} />);
    expect(document.querySelectorAll('.recap__liste > li')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Voir les 3 questions' }));
    expect(document.querySelectorAll('.recap__liste > li')).toHaveLength(3);
  });

  it('saute une question retirée de la banque, en le disant d’une ligne', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    render(<ExamenPasse questions={[banque[0]!, banque[2]!]} />);
    expect(screen.getByText('Une question de cet examen a été retirée du site depuis : elle n’est plus montrée.')).toBeTruthy();
    expect(screen.queryByText(/balisage-0002/)).toBeNull();
    // Son numéro reste le sien : la troisième ne devient pas la deuxième.
    expect(screen.getByRole('button', { name: /Question 3\.\s*Énoncé de balisage-0003/ })).toBeTruthy();
  });

  it('ne plante pas quand toutes les questions ont été retirées', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    render(<ExamenPasse questions={[]} />);
    expect(screen.getByText('Les 3 questions de cet examen ont été retirées du site depuis : elles ne sont plus montrées.')).toBeTruthy();
    expect(document.querySelector('.recap')).toBeNull();
  });

  it('dit qu’un examen sans détail, ou un rang inconnu, n’est plus là', () => {
    const { detail: _, ...ancien } = examen;
    sauvegarder(enregistrerExamen(etatInitial(), ancien));
    for (const recherche of ['?n=1', '?n=9', '', '?n=abc']) {
      ouvrir(recherche);
      render(<ExamenPasse questions={banque} />);
      const vide = screen.getByRole('heading', { level: 1 }).parentElement!;
      expect(vide.textContent, recherche).toContain('Le détail de cet examen n’est pas gardé.');
      expect(within(vide).getByRole('link', { name: 'Voir ma fiche' }).getAttribute('href')).toBe('/profil');
      cleanup();
    }
  });

  it('ne change rien à la progression', () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    const avant = charger();
    render(<ExamenPasse questions={banque} />);
    fireEvent.click(screen.getAllByRole('button')[0]!);
    expect(charger()).toEqual(avant);
  });

  it('dit que les questions ne sont pas arrivées quand la banque ne vient pas', async () => {
    sauvegarder(enregistrerExamen(etatInitial(), examen));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('réseau'); }));
    render(<ExamenPasse source="/banque/v/1.json" />);
    expect(await screen.findByText('Les questions ne sont pas arrivées.')).toBeTruthy();
  });
});
