/**
 * « Écouter la fiche » : ce qui se dit d'une fiche de révision, et la machine
 * qui le fait dire par la synthèse vocale du système.
 *
 * Rien ne sort du navigateur : ni fichier audio, ni appel réseau. Une voix
 * locale passe donc avant une voix distante, que Chrome ferait parler depuis
 * un serveur et qui se tairait hors ligne.
 *
 * Le texte vient des données, pas de la page : un tableau se dit ligne par
 * ligne, chaque valeur précédée de sa colonne, ce que le DOM ne donne pas. Un
 * schéma ne se lit pas, son `alt` décrit un dessin qu'on n'a pas sous les
 * yeux ; sa légende, si.
 */
import type { BlocRevision, Revision } from './revision';

/** Un point final quand la phrase n'en a pas : sans lui, la voix enchaîne. */
function clore(texte: string): string {
  return /[.!?…:]$/.test(texte) ? texte : `${texte}.`;
}

/**
 * Une phrase par morceau. « Reprendre » relit le morceau depuis son début, et
 * Chrome coupe un énoncé trop long : les deux demandent des morceaux courts.
 * Une phrase finit sur une ponctuation suivie d'une majuscule, d'un guillemet
 * ou d'un chiffre ; « 2.1.1 » n'en est donc pas une.
 */
function phrases(texte: string): string[] {
  return clore(texte.replace(/\s+/g, ' ').trim())
    .replace(/([.!?…])\s(?=[\p{Lu}\d«])/gu, '$1\n')
    .split('\n');
}

type Tableau = Extract<BlocRevision, { tableau: unknown }>['tableau'];

/** Un en-tête de ligne qui ne dit rien sans sa colonne : « 5 », « 72, 77 », « A ». */
const TETE_NUE = /^(?:[\d, ]+|\p{Lu})$/u;

/** « Mouillage : De nuit Un feu blanc, De jour Une boule. » ; « Force 5 : Nom Bonne brise, … » */
function ligneDeTableau(colonnes: Tableau['colonnes'], ligne: Tableau['lignes'][number]): string {
  const [premiere = '', ...valeurs] = ligne.map((c) => (typeof c === 'string' ? c : c.alt).replace(/\.$/, ''));
  const tete = TETE_NUE.test(premiere) ? `${colonnes[0]} ${premiere}` : premiere;
  const dites = valeurs.map((v, i) => `${colonnes[i + 1]} ${v}`);
  // Une valeur qui porte déjà une virgule : le point-virgule sépare les colonnes.
  const separateur = valeurs.some((v) => v.includes(', ')) ? ' ; ' : ', ';
  return clore(dites.length > 0 ? `${tete} : ${dites.join(separateur)}` : tete);
}

function morceauxDuBloc(bloc: BlocRevision): string[] {
  if ('schema' in bloc) return bloc.schema.legende ? phrases(bloc.schema.legende) : [];
  if ('galerie' in bloc) {
    const dits = bloc.galerie.map((g) => clore(g.lignes?.length ? `${g.nom} : ${g.lignes.join(', ')}` : g.nom));
    // Deux images peuvent porter la même légende (deux feux d'écluse « Fermée ») :
    // à l'oreille, c'est la même phrase deux fois.
    return [...new Set(dits)];
  }
  if ('tableau' in bloc) return bloc.tableau.lignes.map((l) => ligneDeTableau(bloc.tableau.colonnes, l));
  if ('regles' in bloc) return bloc.regles.flatMap(phrases);
  if ('astuce' in bloc) return phrases(`Pour retenir : ${bloc.astuce}`);
  return phrases(`Piège : ${bloc.piege}`);
}

/** Les morceaux à dire, dans l'ordre de la fiche. */
export function texteALire(nom: string, fiche: Pick<Revision, 'resume' | 'sections'>): string[] {
  return [
    clore(nom),
    ...phrases(fiche.resume),
    ...fiche.sections.flatMap((s) => [clore(s.titre), ...s.blocs.flatMap(morceauxDuBloc)]),
  ];
}

/** L'essentiel d'une `SpeechSynthesisVoice`. */
export type Voix = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>;

/**
 * La voix française à prendre, ou `null`. Locale d'abord, puis `fr-FR` avant
 * les autres français, puis celle que le système donne par défaut : sur les
 * appareils Apple, les voix fantaisie d'Eloquence sont aussi en `fr-FR`.
 * Android écrit `fr_FR`.
 */
export function choisirVoix<V extends Voix>(voix: readonly V[]): V | null {
  const note = (v: V) =>
    (v.localService ? 4 : 0) + (/^fr[-_]fr$/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0);
  let choisie: V | null = null;
  for (const v of voix) {
    if (/^fr(?:[-_]|$)/i.test(v.lang) && (!choisie || note(v) > note(choisie))) choisie = v;
  }
  return choisie;
}

export type Synthese = Pick<SpeechSynthesis, 'speak' | 'cancel' | 'getVoices' | 'speaking' | 'pending'>;

export type Etat = 'repos' | 'lecture' | 'pause';

export interface LecteurDeFiche {
  readonly etat: Etat;
  /** Depuis le début, ou depuis le début du morceau où la pause a coupé. */
  lire(): void;
  pause(): void;
  arreter(): void;
}

/**
 * Dit les morceaux l'un après l'autre, chacun lancé par la fin du précédent.
 *
 * La pause coupe et garde l'indice. `speechSynthesis.pause()` et `resume()`
 * ne servent pas : selon le navigateur, ils ne font rien, ou ne reprennent
 * jamais.
 */
export function creerLecteurDeFiche(
  morceaux: readonly string[],
  synthese: Synthese,
  enoncer: (texte: string) => SpeechSynthesisUtterance,
  /** `fini` : la fiche est allée au bout, elle n'a pas été arrêtée. */
  surEtat: (etat: Etat, fini: boolean) => void,
): LecteurDeFiche {
  let etat: Etat = 'repos';
  let indice = 0;
  // L'énoncé qu'on attend. Les autres ne comptent plus : `cancel()` fait
  // encore partir leur `end` ou leur `error`, après coup. Le garder ici évite
  // aussi que Chrome le ramasse avant sa fin, et ne l'annonce jamais.
  let attendu: SpeechSynthesisUtterance | null = null;

  const passer = (suivant: Etat, fini = false) => {
    etat = suivant;
    if (suivant === 'repos') indice = 0;
    surEtat(suivant, fini);
  };

  const taire = () => {
    attendu = null;
    synthese.cancel();
  };

  const dire = () => {
    const enonce = enoncer(morceaux[indice] ?? '');
    enonce.lang = 'fr-FR';
    const voix = choisirVoix(synthese.getVoices());
    if (voix) enonce.voice = voix;
    enonce.onend = () => {
      if (attendu !== enonce) return;
      attendu = null;
      indice += 1;
      if (indice < morceaux.length) dire();
      else passer('repos', true);
    };
    enonce.onerror = () => {
      if (attendu !== enonce) return;
      taire();
      passer('repos');
    };
    attendu = enonce;
    synthese.speak(enonce);
  };

  return {
    get etat() {
      return etat;
    },
    lire() {
      if (etat === 'lecture') return;
      // Un autre onglet du navigateur peut parler : la file est commune.
      if (synthese.speaking || synthese.pending) synthese.cancel();
      passer('lecture');
      dire();
    },
    pause() {
      if (etat !== 'lecture') return;
      taire();
      passer('pause');
    },
    arreter() {
      if (etat === 'repos') return;
      taire();
      passer('repos');
    },
  };
}
