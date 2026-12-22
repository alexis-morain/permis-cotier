/**
 * Ce que le site dit de lui-même aux moteurs et aux modèles.
 *
 * Trois choses vivent ici, et nulle part ailleurs :
 *   - l'identité du site : son nom, son auteur, la phrase qui le résume ;
 *   - la fabrique des titres, pour qu'aucune page n'invente sa propre règle ;
 *   - les données structurées, écrites en JSON-LD.
 *
 * Sur les données structurées, une seule règle tient tout le fichier : on ne
 * déclare que ce que la page montre vraiment. Un balisage qui promet ce qui
 * n'est pas à l'écran se retourne contre le site le jour où Google le vérifie,
 * et il vérifie. D'où l'absence de `SearchAction` — il n'y a pas de recherche
 * sur ce site — et d'`aggregateRating`, que personne n'a noté.
 */

export const SITE = {
  /** Le nom, tel qu'il s'écrit partout : onglet, partage, JSON-LD, manifeste. */
  nom: 'Le Permis Côtier',
  /** Domaine de repli. `Astro.site` fait foi ; ceci sert quand il manque. */
  domaine: 'https://lepermiscotier.fr',
  auteur: 'Alexis Morain',
  /** Deux phrases : ce que le site est, et ce qui le distingue. */
  description:
    'Examens blancs au format de l’épreuve et entraînement par thème pour le permis plaisance option côtière. Gratuit, sans inscription, chaque question cite le texte réglementaire dont elle est tirée.',
  langue: 'fr-FR',
} as const;

/** L'identifiant d'App Store Connect (`scripts/app_store.py`). */
const ID_APP_STORE = '6818903859';

/**
 * L'app iOS sur l'App Store. L'identifiant nourrit aussi la bannière que
 * Safari pose en haut de page sur iPhone.
 */
export const APP_STORE = {
  id: ID_APP_STORE,
  /**
   * L'identifiant de fournisseur du compte (session d'App Store Connect,
   * 22 décembre 2026). Public par nature : tout lien de campagne le porte.
   */
  fournisseur: '129557172',
  url: 'https://apps.apple.com/fr/app/le-permis-c%C3%B4tier/id6818903859',
  /**
   * La fenêtre « Écrire un avis » de l'App Store. Sur le site, une page web
   * ordinaire. Dans l'app, `itms-apps` ouvre l'application App Store elle-même :
   * un lien https passerait par Safari intégré, qui montre la page web de la
   * fiche au lieu de la fenêtre de note.
   */
  urlNote: `https://apps.apple.com/app/id${ID_APP_STORE}?action=write-review`,
  urlNoteApp: `itms-apps://apps.apple.com/app/id${ID_APP_STORE}?action=write-review`,
} as const;

/**
 * Un lien vers l'app marqué pour App Analytics (Acquisition > Campagnes) : on y
 * lit combien de téléchargements vient de chaque endroit du site. Umami ne voit
 * que le clic ; Apple voit l'installation. `ct` : 40 caractères au plus, sans
 * espace.
 */
export function lienAppStore(campagne: string): string {
  if (!/^[a-z0-9-]{1,40}$/.test(campagne)) throw new Error(`Campagne App Store illisible : « ${campagne} »`);
  return `${APP_STORE.url}?pt=${APP_STORE.fournisseur}&ct=${campagne}&mt=8`;
}

/** Le contenu de la bannière de Safari, marquée comme les liens. */
export function banniereAppStore(): string {
  return `app-id=${APP_STORE.id}, affiliate-data=pt=${APP_STORE.fournisseur}&ct=site-banniere`;
}

/**
 * Le don, sur Buy Me a Coffee. Une seule adresse pour tout le dépôt : le site
 * et l'app la lisent ici.
 */
// La page d'Alexis, donnée le 15 novembre.
export const DON = 'https://buymeacoffee.com/alexismorain';

/** Le dépôt public : code sous licence MIT, banque sous CC BY-SA 4.0. */
export const DEPOT = 'https://github.com/alexis-morain/permis-cotier';

/**
 * Au-delà, Google coupe le titre dans la liste de résultats. La marque est
 * ajoutée seulement si l'ensemble tient : un titre tranché au milieu du nom du
 * site est pire qu'un titre sans nom du site.
 */
export const TITRE_MAX = 65;
const SUFFIXE = ` — ${SITE.nom}`;

export function titrePage(titre: string): string {
  const propre = titre.trim();
  if (propre.length === 0) return SITE.nom;
  if (propre.includes(SITE.nom)) return propre;
  return propre.length + SUFFIXE.length <= TITRE_MAX ? propre + SUFFIXE : propre;
}

/**
 * Une méta description trop longue est coupée, trop courte est réécrite par
 * Google à partir de la page. On vise la fenêtre utile et on coupe au mot.
 */
export const DESCRIPTION_MAX = 158;

export function descriptionPage(texte: string): string {
  return couperAuMot(texte, DESCRIPTION_MAX);
}

/**
 * Couper au mot, jamais au milieu. Un `slice` brut donne des titres comme
 * « Quelles sont la couleur et la f », qui coûtent le clic qu'ils devaient
 * gagner.
 */
export function couperAuMot(texte: string, limite: number): string {
  const propre = texte.replace(/\s+/g, ' ').trim();
  if (propre.length <= limite) return propre;
  // L'ellipse tient dans la limite, elle ne s'y ajoute pas.
  const coupe = propre.slice(0, limite);
  const espace = coupe.lastIndexOf(' ');
  const garde = espace > 0 ? coupe.slice(0, espace) : coupe.slice(0, limite - 1);
  return garde.replace(/[\s,;:.]+$/, '') + '…';
}

export function absolue(chemin: string, base: URL | string = SITE.domaine): string {
  return new URL(chemin, base).href;
}

/**
 * Le chemin tel qu'il est servi, et non tel qu'il est écrit sur le disque.
 *
 * Le site est construit en `format: 'file'` : une page sort en
 * `/notion/balisage-cardinal.html`, et c'est ce que `Astro.url.pathname` rend
 * au build. Mais Cloudflare la sert sur `/notion/balisage-cardinal`, et c'est
 * cette adresse-là que le sitemap annonce. Sans cette normalisation, l'URL
 * canonique d'une page désigne une autre adresse que celle par laquelle Google
 * y arrive : deux adresses pour une page, et l'indexation en pâtit.
 */
export function cheminServi(pathname: string): string {
  const sansExtension = pathname.replace(/\.html$/, '');
  const sansIndex = sansExtension.replace(/\/index$/, '/');
  if (sansIndex === '') return '/';
  return sansIndex.length > 1 ? sansIndex.replace(/\/$/, '') : sansIndex;
}

// --------------------------------------------------------------- JSON-LD

export type JsonLd = Record<string, unknown>;

/**
 * L'auteur, cité par les pages qui portent une affirmation réglementaire.
 *
 * `@id` est un identifiant, pas une adresse à visiter ; `url`, lui, doit mener
 * quelque part. D'où cette constante : la page auteur n'a pas toujours existé,
 * et pointer vers elle avant son arrivée aurait posé le même renvoi mort sur
 * les 319 pages indexables. `scripts/audit-seo.mjs` vérifie que toute adresse
 * interne du balisage correspond à une page construite.
 */
export const PAGE_AUTEUR: string | undefined = '/a-propos';

export function personneAuteur(base: URL | string): JsonLd {
  return {
    '@type': 'Person',
    '@id': absolue('/a-propos#auteur', base),
    name: SITE.auteur,
    ...(PAGE_AUTEUR ? { url: absolue(PAGE_AUTEUR, base) } : {}),
    sameAs: ['https://github.com/alexis-morain/permis-cotier'],
  };
}

export function siteWeb(base: URL | string): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': absolue('/#site', base),
    name: SITE.nom,
    alternateName: 'Permis côtier',
    url: absolue('/', base),
    description: SITE.description,
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    author: personneAuteur(base),
    publisher: { '@id': absolue('/a-propos#auteur', base) },
    license: 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
  };
}

/**
 * L'app « Permis Côtier » : gratuite, sur iPhone, iPad et Mac. Ne dit que ce
 * que la page montre. Pas de `aggregateRating` : personne n'a noté.
 */
export function logicielApp(base: URL | string): JsonLd {
  return {
    '@type': 'SoftwareApplication',
    '@id': absolue('/app#app', base),
    name: 'Permis Côtier',
    url: absolue('/app', base),
    downloadUrl: APP_STORE.url,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'iOS 16, iPadOS 16, macOS 15',
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    author: personneAuteur(base),
    isPartOf: { '@id': absolue('/#site', base) },
  };
}

export interface Miette {
  nom: string;
  chemin: string;
}

/**
 * Le fil d'Ariane, pour Google et pour le lecteur. Il remplace l'URL nue sous
 * le titre du résultat, et c'est le seul balisage qui dit à un moteur comment
 * le site est organisé.
 */
export function filAriane(miettes: readonly Miette[], base: URL | string): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: miettes.map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: m.nom,
      item: absolue(m.chemin, base),
    })),
  };
}

export interface QuestionFaq {
  question: string;
  reponse: string;
}

export function faq(entrees: readonly QuestionFaq[]): JsonLd {
  return {
    '@type': 'FAQPage',
    mainEntity: entrees.map((e) => ({
      '@type': 'Question',
      name: e.question,
      acceptedAnswer: { '@type': 'Answer', text: e.reponse },
    })),
  };
}

export interface QuestionBalisable {
  id: string;
  enonce: string;
  explication: string;
  propositions: readonly { id: string; texte: string }[];
  reponses: readonly string[];
  theme: string;
}

/**
 * Une question de la banque, en `Quiz`. C'est le balisage des « exercices
 * pratiques » de Google : il demande le type de question, toutes les
 * propositions, et laquelle est juste. Une question à deux bonnes réponses est
 * déclarée telle quelle, avec ses deux réponses acceptées.
 */
export function quiz(q: QuestionBalisable, nomTheme: string, base: URL | string): JsonLd {
  const justes = q.propositions.filter((p) => q.reponses.includes(p.id));
  const fausses = q.propositions.filter((p) => !q.reponses.includes(p.id));
  const reponse = (p: { texte: string }, avecExplication: boolean) => ({
    '@type': 'Answer',
    text: p.texte,
    ...(avecExplication ? { comment: { '@type': 'Comment', text: q.explication } } : {}),
  });

  // Le schéma de la banque impose une à deux bonnes réponses. Si aucune n'est
  // trouvée ici, c'est la donnée qui est fautive, pas l'affichage : mieux vaut
  // un balisage absent qu'un balisage qui ment sur la réponse.
  if (justes.length === 0) {
    throw new Error(`question sans bonne réponse : ${q.id}`);
  }

  return {
    '@type': 'Quiz',
    '@id': absolue(`/question/${q.id}#quiz`, base),
    name: `Question de ${nomTheme.toLowerCase()} — permis côtier`,
    educationalLevel: 'beginner',
    assesses: nomTheme,
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    about: { '@type': 'Thing', name: nomTheme },
    hasPart: {
      '@type': 'Question',
      eduQuestionType: 'Multiple choice',
      name: q.enonce,
      text: q.enonce,
      ...(justes.length === 1 && justes[0] !== undefined
        ? { acceptedAnswer: reponse(justes[0], true) }
        : { acceptedAnswer: justes.map((p, i) => reponse(p, i === 0)) }),
      suggestedAnswer: fausses.map((p) => reponse(p, false)),
    },
  };
}

/**
 * Une notion du programme, en ressource d'apprentissage. `teaches` est le champ
 * que les moteurs lisent pour savoir ce qu'on y apprend.
 */
export function ressource(
  params: {
    nom: string;
    resume: string;
    chemin: string;
    theme: string;
    nombreQuestions: number;
    /** Ce qu'est la page : une fiche par défaut, une leçon pour le cours. */
    type?: string | readonly string[];
  },
  base: URL | string,
): JsonLd {
  return {
    '@type': 'LearningResource',
    '@id': absolue(`${params.chemin}#ressource`, base),
    name: params.nom,
    description: params.resume,
    url: absolue(params.chemin, base),
    teaches: params.nom,
    about: { '@type': 'Thing', name: params.theme },
    educationalLevel: 'beginner',
    learningResourceType:
      params.type ?? (params.nombreQuestions > 0 ? ['Fiche de révision', 'Questions d’entraînement'] : 'Fiche de révision'),
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    isPartOf: { '@id': absolue('/#site', base) },
    author: personneAuteur(base),
    license: 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
  };
}

/**
 * Un cours du programme, un par thème, en `Course`. On ne déclare que ce que
 * la page tient : gratuit, en ligne, à son rythme, et la charge de travail,
 * qui est la somme des durées des leçons. Les leçons écrites sont ses
 * parties ; une leçon courte, en `noindex`, n'y entre pas.
 */
export function cours(
  params: {
    code: string;
    titre: string;
    promesse: string;
    theme: string;
    /** Minutes de lecture, toutes leçons comprises. */
    minutes: number;
    lecons: readonly { nom: string; chemin: string; ecrite: boolean }[];
  },
  base: URL | string,
): JsonLd {
  const chemin = `/cours/${params.code}`;
  return {
    '@type': 'Course',
    '@id': absolue(`${chemin}#cours`, base),
    name: params.titre,
    description: params.promesse,
    url: absolue(chemin, base),
    about: { '@type': 'Thing', name: params.theme },
    educationalLevel: 'beginner',
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR', category: 'Free' },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'Online',
      courseWorkload: `PT${Math.max(1, Math.round(params.minutes))}M`,
    },
    numberOfCredits: 0,
    hasPart: params.lecons
      .filter((l) => l.ecrite)
      .map((l) => ({ '@type': 'LearningResource', name: l.nom, url: absolue(l.chemin, base) })),
    provider: { '@id': absolue('/a-propos#auteur', base) },
    isPartOf: { '@id': absolue('/#site', base) },
    author: personneAuteur(base),
    license: 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
  };
}

/**
 * Une page rédigée qui répond à une question, avec les textes sur lesquels elle
 * s'appuie. `citation` est ce qui distingue ce site d'un blog : chaque page dit
 * d'où elle tient ce qu'elle affirme.
 */
export function articlePage(
  params: {
    titre: string;
    description: string;
    chemin: string;
    modifieLe: string;
    citations?: readonly string[];
  },
  base: URL | string,
): JsonLd {
  return {
    '@type': 'Article',
    '@id': absolue(`${params.chemin}#article`, base),
    headline: params.titre,
    description: params.description,
    url: absolue(params.chemin, base),
    dateModified: params.modifieLe,
    inLanguage: SITE.langue,
    isAccessibleForFree: true,
    isPartOf: { '@id': absolue('/#site', base) },
    author: personneAuteur(base),
    publisher: { '@id': absolue('/a-propos#auteur', base) },
    ...(params.citations?.length ? { citation: params.citations } : {}),
  };
}

/** Emballe un ou plusieurs nœuds dans un graphe unique, prêt à sérialiser. */
export function graphe(noeuds: readonly JsonLd[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': noeuds });
}

/**
 * Le titre d'une page question : l'énoncé entier.
 *
 * Le tronquer pour tenir en soixante caractères produisait des doublons —
 * « Tu barres un navire à propulsion… » désignait deux questions différentes —
 * et deux pages au même titre se font concurrence sur la même requête. Un titre
 * long n'est pas pénalisé, il est seulement coupé à l'affichage : sur ces pages
 * de longue traîne, l'unicité vaut mieux que la brièveté.
 *
 * Le discriminant sert au seul cas que l'énoncé ne sépare pas : quatre
 * questions sur les cardinales portent le même texte et ne diffèrent que par
 * leur dessin. On y ajoute alors le texte du visuel.
 */
export function titreQuestion(enonce: string, discriminant?: string): string {
  const propre = enonce.replace(/\s+/g, ' ').trim();
  if (!discriminant) return propre;
  const marque = discriminant.replace(/\s+/g, ' ').trim();
  if (marque === '' || propre.toLowerCase().includes(marque.toLowerCase())) return propre;
  return `${propre} — ${couperAuMot(marque, 60)}`;
}


/**
 * Le nom court d'une fiche : ce qui s'affiche dans un fil d'Ariane ou une
 * liste.
 *
 * Les fiches portent des titres à deux temps : « Ski nautique et activités
 * nautiques tractées : les arrêtés des préfets maritimes ». Au-delà de la
 * fenêtre de Google, on garde le premier temps, qui nomme le sujet, plutôt que
 * de trancher le second au milieu d'un mot.
 */
export function courtFiche(titre: string, limite: number = TITRE_MAX): string {
  const propre = titre.replace(/\s+/g, ' ').trim();
  if (propre.length <= limite) return propre;
  const tete = propre.split(' : ')[0] ?? propre;
  return tete.length <= limite && tete !== propre ? tete : couperAuMot(propre, limite);
}

/**
 * Le titre d'une page de fiche.
 *
 * Il dit ce qu'est la page, comme « … : le cours » le fait pour un cours. Sans
 * cela, la fiche sur l'autonomie en carburant et le thème du même nom portent
 * le même titre et se font concurrence sur la même requête. Le sujet est
 * raccourci d'autant que la mention prend, pour que l'ensemble tienne dans la
 * fenêtre de Google sans être coupé.
 */
const MENTION_FICHE = ' : la fiche';

export function titreFiche(titre: string): string {
  return `${courtFiche(titre, TITRE_MAX - MENTION_FICHE.length)}${MENTION_FICHE}`;
}

/**
 * La méta description d'une page de fiche. Le sujet la rend unique ; la suite
 * dit ce que la page apporte que Légifrance n'a pas, puisque la fiche n'y est
 * pas et n'y sera jamais.
 */
export function descriptionFiche(titre: string): string {
  return descriptionPage(
    `${courtFiche(titre)} : la fiche du site, ce sur quoi elle s’appuie, et les questions qui la vérifient.`,
  );
}

export interface QuestionDecrite {
  id: string;
  enonce: string;
  explication: string;
}

/**
 * Les méta descriptions des pages question, une par question et jamais deux
 * fois la même.
 *
 * L'explication seule suffit presque toujours, et c'est la meilleure
 * description : elle répond. Mais deux questions sur le marnage ouvrent sur la
 * même définition, et la coupure à cent cinquante-huit signes les rendait
 * identiques — deux pages qui se font concurrence sur la même requête. On
 * préfixe alors de l'énoncé, et seulement celles-là : l'énoncé médian fait
 * cent trois signes, le mettre partout mangerait la réponse.
 *
 * Deux questions que même leur énoncé ne sépare pas sont un doublon dans la
 * banque, pas un défaut d'affichage : le build s'arrête et les nomme.
 */
export function descriptionsDesQuestions(
  questions: readonly QuestionDecrite[],
): Map<string, string> {
  const descriptions = new Map<string, string>();
  const parTexte = new Map<string, string[]>();
  for (const q of questions) {
    const texte = descriptionPage(q.explication);
    descriptions.set(q.id, texte);
    parTexte.set(texte, [...(parTexte.get(texte) ?? []), q.id]);
  }

  const enTete = new Map(questions.map((q) => [q.id, q.enonce]));
  for (const [, ids] of parTexte) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      const q = questions.find((x) => x.id === id)!;
      descriptions.set(id, descriptionPage(`${enTete.get(id)} ${q.explication}`));
    }
  }

  const vues = new Map<string, string>();
  for (const [id, texte] of descriptions) {
    const premier = vues.get(texte);
    if (premier) {
      throw new Error(
        `questions ${premier} et ${id} : même énoncé et même explication, elles ne peuvent pas avoir deux descriptions`,
      );
    }
    vues.set(texte, id);
  }
  return descriptions;
}
