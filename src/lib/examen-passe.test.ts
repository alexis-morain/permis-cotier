import { describe, it, expect } from 'vitest';
import { lireDetail, rouvrirExamen } from './examen-passe';
import { creerSession, detailDeLExamen, reduire, type Session } from './session';
import type { QuestionJouable } from './quiz';

const q = (id: string, reponses = ['a']): QuestionJouable => ({
  id, theme: id.replace(/-\d+$/, ''), reponses,
  propositions: ['a', 'b', 'c'].map((p) => ({ id: p })),
});
const banque = [q('vhf-0001'), q('feux-0002', ['a', 'b']), q('meteo-0003')];

/** Un examen de trois questions : juste, une case sur deux, passée. */
function joue(): Session {
  let s = reduire(creerSession('examen', banque, 4242, 0), { type: 'commencer', maintenant: 0 });
  for (const choix of [['a'], ['b'], []]) {
    for (const proposition of choix) s = reduire(s, { type: 'basculer', proposition });
    s = reduire(s, { type: 'valider', maintenant: 1000 });
  }
  return s;
}

describe('le détail d’un examen passé', () => {
  it('garde les questions dans l’ordre, les cases cochées et la graine du mélange', () => {
    expect(detailDeLExamen(joue())).toEqual({
      graine: 4242,
      reponses: [['vhf-0001', 'a'], ['feux-0002', 'b'], ['meteo-0003', '']],
    });
  });

  it('rouvre la session de fin d’examen à l’identique', () => {
    const fin = joue();
    const { session, retirees } = rouvrirExamen(detailDeLExamen(fin), banque);
    expect(retirees).toBe(0);
    expect(session.questions).toEqual(fin.questions);
    expect(session.selections).toEqual(fin.selections);
    expect(session.graine).toBe(fin.graine);
    expect(session.resultat).toEqual(fin.resultat);
    expect(session.phase).toBe('resultat');
  });

  it('compte une question retirée de la banque sans décaler les autres ni la dire ratée', () => {
    const { session, retirees } = rouvrirExamen(detailDeLExamen(joue()), [banque[0]!, banque[2]!]);
    expect(retirees).toBe(1);
    expect(session.questions.map((x) => x.id)).toEqual(['vhf-0001', 'feux-0002', 'meteo-0003']);
    expect(session.resultat!.total).toBe(3);
    expect(session.resultat!.ratees).toEqual(['meteo-0003']);
  });

  it('se tait sur un examen d’avant, et sur un détail illisible', () => {
    const nu = { date: '2026-09-10', bonnes: 36, total: 40, reussi: true };
    expect(lireDetail(nu)).toBeNull();
    for (const detail of [null, 'x', {}, { graine: 1 }, { graine: '1', reponses: [['a', 'b']] },
      { graine: 1, reponses: [] }, { graine: 1, reponses: ['a'] }, { graine: 1, reponses: [['vhf-0001', 3]] }]) {
      expect(lireDetail({ ...nu, detail } as never), JSON.stringify(detail)).toBeNull();
    }
    expect(lireDetail(undefined)).toBeNull();
    const bon = detailDeLExamen(joue());
    expect(lireDetail({ ...nu, detail: bon })).toEqual(bon);
  });
});
