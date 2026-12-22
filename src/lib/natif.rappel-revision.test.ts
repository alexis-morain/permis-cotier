/** @vitest-environment jsdom */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { ID_RAPPEL_REVISION, reglerRappel, annoncerRappelRevision } from './rappel-revision';
import { CLE_STOCKAGE, etatInitial } from './progression';

/** Le rappel des questions à revoir, dans la coquille, avec un greffon double. */
describe('le rappel des questions à revoir, dans la coquille', () => {
  const debranchements: (() => void)[] = [];
  afterEach(() => {
    debranchements.splice(0).forEach((d) => d());
    vi.doUnmock('./cible');
    vi.doUnmock('@capacitor/local-notifications');
    vi.doUnmock('@capacitor/app');
    vi.useRealTimers();
    localStorage.clear();
  });
  beforeEach(() => localStorage.clear());

  function greffon(permission: 'granted' | 'prompt' = 'granted', apres: 'granted' | 'denied' = 'granted') {
    return {
      cancel: vi.fn(async (_: unknown) => {}),
      checkPermissions: vi.fn(async () => ({ display: permission })),
      requestPermissions: vi.fn(async () => ({ display: apres })),
      schedule: vi.fn(async (_: unknown) => ({ notifications: [] })),
    };
  }

  function poserDues(n: number, jour = '2026-12-22') {
    const etat = etatInitial();
    for (let i = 0; i < n; i++) {
      etat.questions[`q${i}`] = { vues: 1, ratees: 0, derniereReussie: true, vueLe: '2026-12-01', succes: 1, revoirLe: jour };
    }
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(etat));
  }

  async function armer(LocalNotifications: ReturnType<typeof greffon>) {
    vi.resetModules();
    vi.doMock('./cible', () => ({ POUR_APP: true }));
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications }));
    vi.doMock('@capacitor/app', () => ({ App: { addListener: async () => ({ remove: () => {} }) } }));
    const natif = await import('./natif');
    const rp = await import('./rappel-revision');
    debranchements.push(natif.armerLeRappelDeRevision());
    await vi.waitFor(() => expect(LocalNotifications.cancel).toHaveBeenCalled());
    return { rp };
  }

  const vide = () => new Promise((r) => setTimeout(r, 20));

  it('ne pose rien tant que le réglage est coupé, et annule l’éventuel ancien', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    poserDues(8);
    const g = greffon();
    await armer(g);
    await vide();
    expect(g.cancel).toHaveBeenCalledWith({ notifications: [{ id: ID_RAPPEL_REVISION }] });
    expect(g.schedule).not.toHaveBeenCalled();
  });

  it('pose une seule notification à 18 h quand le réglage est actif', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    reglerRappel(true);
    poserDues(8);
    const g = greffon();
    await armer(g);
    await vi.waitFor(() => expect(g.schedule).toHaveBeenCalledTimes(1));
    const n = (g.schedule.mock.calls[0]![0] as { notifications: { id: number; title: string; schedule: { at: Date } }[] }).notifications;
    expect(n).toHaveLength(1);
    expect(n[0]!.id).toBe(ID_RAPPEL_REVISION);
    expect(n[0]!.title).toBe('8 questions à revoir');
    expect(n[0]!.schedule.at).toEqual(new Date(2026, 11, 22, 18, 0));
  });

  it('ne pose rien sous cinq questions', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    reglerRappel(true);
    poserDues(4);
    const g = greffon();
    await armer(g);
    await vide();
    expect(g.schedule).not.toHaveBeenCalled();
  });

  it('ne demande pas la permission à l’ouverture', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    reglerRappel(true);
    poserDues(8);
    const g = greffon('prompt');
    await armer(g);
    await vide();
    expect(g.requestPermissions).not.toHaveBeenCalled();
    expect(g.schedule).not.toHaveBeenCalled();
  });

  it('demande la permission à l’activation, même sans rien à revoir', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    const g = greffon('prompt', 'granted');
    await armer(g);
    reglerRappel(true);
    annoncerRappelRevision(true);
    await vi.waitFor(() => expect(g.requestPermissions).toHaveBeenCalledTimes(1));
    expect(g.schedule).not.toHaveBeenCalled();
  });

  it('ne programme rien si la permission est refusée', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    poserDues(8);
    const g = greffon('prompt', 'denied');
    await armer(g);
    reglerRappel(true);
    annoncerRappelRevision(true);
    await vi.waitFor(() => expect(g.requestPermissions).toHaveBeenCalled());
    await vide();
    expect(g.schedule).not.toHaveBeenCalled();
  });

  it('reprogramme quand le réglage est coupé : annule, ne repose pas', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12, 0), toFake: ['Date'] });
    reglerRappel(true);
    poserDues(8);
    const g = greffon();
    await armer(g);
    await vi.waitFor(() => expect(g.schedule).toHaveBeenCalledTimes(1));
    reglerRappel(false);
    annoncerRappelRevision(false);
    await vi.waitFor(() => expect(g.cancel.mock.calls.length).toBeGreaterThanOrEqual(2));
    await vide();
    expect(g.schedule).toHaveBeenCalledTimes(1);
  });
});
