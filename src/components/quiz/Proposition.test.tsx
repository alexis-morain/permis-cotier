// @vitest-environment jsdom
import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import Proposition from './Proposition';

afterEach(cleanup);

const base = { texte: 'Une marque de tribord', rang: 0, corrigee: true, desactivee: true, basculer: () => {} };

describe('Proposition corrigée', () => {
  it('dit en toutes lettres la bonne réponse qu’on a oubliée', () => {
    render(<ul><Proposition {...base} cochee={false} etat="juste" oubliee /></ul>);
    expect(document.querySelector('.proposition__marque')?.textContent).toBe('oubliée');
    expect(screen.getByRole('button').textContent).toContain(', bonne réponse');
  });

  it('ne marque rien sur une bonne réponse cochée', () => {
    render(<ul><Proposition {...base} cochee etat="juste" /></ul>);
    expect(document.querySelector('.proposition__marque')).toBeNull();
  });

  it('ne marque rien avant la correction', () => {
    render(<ul><Proposition {...base} corrigee={false} cochee={false} etat="juste" oubliee /></ul>);
    expect(document.querySelector('.proposition__marque')).toBeNull();
  });
});
