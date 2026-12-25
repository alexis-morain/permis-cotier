import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { exportAnki } from '../lib/anki';
import { questionsPubliees, versionBanque } from '../lib/banque';
import type { QuestionAffichable } from '../lib/affichable';
import { resoudreSources } from '../lib/sources';

/**
 * L'export de la banque pour Anki, proposé par `/anki`. Comme la page, il est
 * branché par `astro.config.mjs` et n'existe pas dans l'app.
 *
 * Tous les visuels publiés sont des SVG dessinés par le code du dépôt, donc
 * sous la licence de la banque. Une image d'un autre format ou reprise de
 * Commons demanderait un fichier à part ou son propre crédit : le build
 * s'arrête plutôt que de sortir une carte fausse.
 */
function visuel(q: QuestionAffichable) {
  if (!q.visuel) return undefined;
  const { fichier, alt, credit } = q.visuel;
  if (credit !== 'code' || !fichier.endsWith('.svg')) {
    throw new Error(`Export Anki : ${q.id} porte ${fichier} (${credit}), l'export ne sait poser que les SVG du dépôt.`);
  }
  return { alt, svg: readFileSync(join(process.cwd(), 'public/visuels', fichier), 'utf-8') };
}

export const GET: APIRoute = async () => {
  const questions = (await questionsPubliees()).map((q) => ({
    ...q,
    sources: resoudreSources(q.sources),
    visuel: visuel(q),
  }));
  return new Response(exportAnki(questions, versionBanque()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
