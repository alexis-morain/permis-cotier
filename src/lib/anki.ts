import { lettreAffichee, melangerPropositions } from './melange';
import { DEPOT, SITE } from './seo';
import { themeParCode } from './themes';

/**
 * La banque au format texte d'Anki.
 *
 * Le format est celui du manuel, https://docs.ankiweb.net/importing/text-files.html :
 * des en-têtes `#clé:valeur` en tête de fichier, puis une note par ligne, les
 * champs séparés par des tabulations. Le HTML y est permis, un retour à la
 * ligne s'écrit `<br>`, et un champ qui commence par un guillemet droit serait
 * lu comme un champ délimité : le texte est donc échappé, guillemets compris.
 *
 * L'identifiant va dans la colonne GUID. Le manuel conseille plutôt de poser
 * ses propres identifiants dans le premier champ, mais ce champ est le recto du
 * type « Basique », et un fichier texte ne peut pas apporter un type de note à
 * lui. Le préfixe du domaine écarte toute collision avec un autre paquet.
 * **Ne jamais changer sa forme** : un réimport doublerait les notes de tous.
 */

export interface QuestionPourAnki {
  id: string;
  theme: string;
  notion?: string;
  enonce: string;
  propositions: readonly { id: string; texte: string }[];
  reponses: readonly string[];
  explication: string;
  /** Sources résolues ; une adresse qui commence par `/` est une page du site. */
  sources: readonly { texte: string; url?: string }[];
  /** Le contenu du SVG, posé tel quel dans la carte : Anki n'a rien à télécharger. */
  visuel?: { alt: string; svg: string };
}

/**
 * Les propositions sont mélangées comme à l'écran : dans le fichier, la bonne
 * est presque toujours en « a » (voir `melange.ts`). La graine est fixe pour
 * qu'une carte garde son ordre d'un réimport à l'autre.
 */
const GRAINE = 0;

function html(texte: string): string {
  return texte
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\t/g, ' ')
    .replace(/\r\n?|\n/g, '<br>');
}

const absolue = (url: string) => new URL(url, SITE.domaine).href;
const lien = (url: string, texte: string) => `<a href="${html(absolue(url))}">${html(texte)}</a>`;

/** Une question, sur une ligne : GUID, paquet, recto, verso, étiquette. */
export function noteAnki(q: QuestionPourAnki): string {
  const propositions = melangerPropositions(q.propositions, GRAINE, q.id).map((p, rang) => ({
    juste: q.reponses.includes(p.id),
    ligne: `${lettreAffichee(rang)}. ${html(p.texte)}`,
  }));

  const visuel = q.visuel
    ? `<div role="img" aria-label="${html(q.visuel.alt)}">${q.visuel.svg.trim().replace(/[\t\r\n]+/g, ' ')}</div>`
    : '';
  const recto =
    `<div>${html(q.enonce)}</div>${visuel}` +
    `<p>${propositions.map((p) => p.ligne).join('<br>')}</p>` +
    '<p><small>Une ou deux bonnes réponses</small></p>';

  const verso =
    `<p>${propositions.filter((p) => p.juste).map((p) => `<b>${p.ligne}</b>`).join('<br>')}</p>` +
    `<p>${html(q.explication)}</p>` +
    `<p>${q.sources.map((s) => (s.url ? lien(s.url, s.texte) : html(s.texte))).join('<br>')}</p>` +
    `<p><small>${lien(`/question/${q.id}`, `Question ${q.id}`)}, Alexis Morain, lepermiscotier.fr, CC BY-SA 4.0</small></p>`;

  return [
    `lepermiscotier.fr-${q.id}`,
    `Permis côtier::${themeParCode(q.theme)?.nom ?? q.theme}`,
    recto,
    verso,
    ['permis-cotier', q.theme, q.notion].filter(Boolean).join('::'),
  ].join('\t');
}

/** Le fichier entier. Un en-tête inconnu d'Anki est un commentaire, ignoré. */
export function exportAnki(questions: readonly QuestionPourAnki[], version: string): string {
  return [
    '#separator:Tab',
    '#html:true',
    '#notetype:Basique',
    '#guid column:1',
    '#deck column:2',
    '#tags column:5',
    `# Banque de questions permis côtier, version ${version}, ${questions.length} questions`,
    '# Alexis Morain, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
    `# ${SITE.domaine} et ${DEPOT}`,
    ...questions.map(noteAnki),
    '',
  ].join('\n');
}
