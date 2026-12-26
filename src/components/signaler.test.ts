/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Le script du formulaire de signalement, hors du laboratoire.
 *
 * Il est écrit en ligne dans `signaler.astro`, et c'est de là qu'on le lit :
 * un double dans un module serait un double à tenir. Le test vit ici et non
 * dans `src/pages/`, où Astro en ferait une route. Le DOM ci-dessous reprend
 * les identifiants de la page ; si la page les change, ce test le dit.
 *
 * Trois pannes et une réussite : Turnstile qui ne charge pas, le Worker qui
 * rend 503, le réseau qui se tait après l'envoi — et l'issue ouverte.
 */
const page = readFileSync(join(process.cwd(), 'src/pages/signaler.astro'), 'utf8');
const script = /<script is:inline>\n([\s\S]*?)<\/script>/.exec(page)?.[1];
if (!script) throw new Error('script en ligne introuvable dans signaler.astro');

/** L'attente au-delà de laquelle le formulaire renonce au Worker, lue dans la page. */
const ATTENTE = Number(/ATTENTE_WORKER = (\d+)/.exec(script)?.[1]);

/** `envoi` absent : la page telle que l'app la construit, sans adresse de Worker. */
function monter(avecTurnstile: boolean, envoi: string | null = avecTurnstile ? '/api/signaler' : null) {
  document.body.innerHTML = `
    <form id="signalement" data-adresse="contact@lepermiscotier.fr" data-turnstile="${avecTurnstile ? 'cle' : ''}"${envoi === null ? '' : ` data-envoi="${envoi}"`}>
      <input id="question" value="balisage-0001" />
      <select id="motif"><option value="reponse" selected>r</option><option value="autre">a</option></select>
      <textarea id="details">La règle 26.</textarea>
      <button id="envoyer" type="submit">Envoyer le signalement</button>
    </form>
    <div id="confirmation-envoi" hidden tabindex="-1">
      <p id="lien-issue-ligne" hidden><a id="lien-issue" href="#">suivre</a></p>
    </div>
    <div id="confirmation" hidden tabindex="-1"><b id="confirmation-id">de la question</b></div>`;
  new Function(script!)();
}

const bouton = () => document.getElementById('envoyer') as HTMLButtonElement;
const courrier = () => !(document.getElementById('confirmation') as HTMLElement).hidden;
const envoye = () => !(document.getElementById('confirmation-envoi') as HTMLElement).hidden;

function soumettre() {
  document.getElementById('signalement')!.dispatchEvent(new Event('submit', { cancelable: true }));
}

// Les minuteurs sont faux : on fait tourner la boucle sans attendre d'horloge.
const attendre = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
  delete (window as { turnstile?: unknown }).turnstile;
  // jsdom ne navigue pas : poser `location.href` sur un `mailto:` ne fait que
  // se plaindre dans la console virtuelle. On tait la plainte.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('le signalement hors du laboratoire', () => {
  it('lit son attente dans la page', () => {
    expect(ATTENTE).toBeGreaterThanOrEqual(10_000);
  });

  it('retombe sur le courrier quand Turnstile n’a pas chargé', () => {
    monter(true);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    soumettre();
    expect(fetch).not.toHaveBeenCalled();
    expect(courrier()).toBe(true);
    expect(document.getElementById('confirmation-id')?.textContent).toBe('balisage-0001');
  });

  it('sans adresse de Worker, comme dans l’app, retombe sur le courrier même avec un jeton', () => {
    monter(true, null);
    (window as { turnstile?: unknown }).turnstile = { getResponse: () => 'jeton', reset: vi.fn() };
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    soumettre();
    expect(fetch).not.toHaveBeenCalled();
    expect(courrier()).toBe(true);
    expect(envoye()).toBe(false);
  });

  it('poste à l’adresse que la page lui donne', async () => {
    monter(true);
    (window as { turnstile?: unknown }).turnstile = { getResponse: () => 'jeton', reset: vi.fn() };
    const fetch = vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetch);
    soumettre();
    await attendre();
    expect(fetch).toHaveBeenCalledWith('/api/signaler', expect.anything());
  });

  it('retombe sur le courrier quand le Worker rend 503, et rend le bouton', async () => {
    monter(true);
    (window as { turnstile?: unknown }).turnstile = { getResponse: () => 'jeton', reset: vi.fn() };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
    soumettre();
    expect(bouton().disabled).toBe(true);
    await attendre();
    await attendre();
    expect(courrier()).toBe(true);
    expect(bouton().disabled).toBe(false);
    expect(bouton().textContent).toBe('Envoyer le signalement');
  });

  it('renonce au Worker qui ne répond jamais, et retombe sur le courrier', async () => {
    monter(true);
    (window as { turnstile?: unknown }).turnstile = { getResponse: () => 'jeton', reset: vi.fn() };
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, options: RequestInit) =>
          new Promise((_, rejeter) => {
            signal = options.signal as AbortSignal;
            signal.addEventListener('abort', () => rejeter(new DOMException('coupé', 'AbortError')));
          }),
      ),
    );
    soumettre();
    expect(bouton().textContent).toBe('Envoi…');
    await vi.advanceTimersByTimeAsync(ATTENTE - 1);
    expect(courrier()).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    await attendre();
    expect(signal?.aborted).toBe(true);
    expect(courrier()).toBe(true);
    expect(bouton().disabled).toBe(false);
  });

  it('annonce l’issue ouverte quand tout va bien', async () => {
    monter(true);
    (window as { turnstile?: unknown }).turnstile = { getResponse: () => 'jeton', reset: vi.fn() };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ url: 'https://github.com/x/y/issues/1' }) })),
    );
    soumettre();
    await attendre();
    await attendre();
    expect(envoye()).toBe(true);
    expect(courrier()).toBe(false);
    expect((document.getElementById('lien-issue') as HTMLAnchorElement).href).toBe('https://github.com/x/y/issues/1');
  });
});

describe('la page de signalement sans avertissement de contenu mixte', () => {
  // Chrome signale en « Mixed Content » tout formulaire dont l'action est un
  // `mailto:` sur une page en https. Hors du <noscript>, que le navigateur ne
  // lit pas quand le script tourne, il ne doit rien en rester.
  const [formulaire] = /<form [\s\S]*?<\/form>/.exec(page)!;
  const sansScript = [...formulaire.matchAll(/<noscript>[\s\S]*?<\/noscript>/g)].map((m) => m[0]).join('');
  const avecScript = formulaire.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');

  it('n’a pas de formulaire vers un mailto: quand le script tourne', () => {
    expect(avecScript).not.toMatch(/\s(form)?action=/);
    expect(avecScript).toContain('data-adresse={ADRESSE}');
  });

  it('garde le courrier sans JavaScript, avant l’autre bouton d’envoi', () => {
    expect(sansScript).toContain('formaction={`mailto:${ADRESSE}`}');
    expect(sansScript).toContain('formenctype="text/plain"');
    expect(sansScript).toContain('<a href={`mailto:${ADRESSE}`}>');
    // La touche Entrée prend le premier bouton d'envoi du formulaire.
    expect(formulaire.indexOf('formaction=')).toBeLessThan(formulaire.indexOf('id="envoyer"'));
  });
});
