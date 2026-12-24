# Pièges de code du site

Extrait du CLAUDE.md le 2026-12-24. Chemins relatifs à la racine du projet.

## Pièges de code

- **Toucher une leçon ou un YAML de `data/revision/` périme sa fiche PDF**, même pour la seule méta
  (`relu_par`, `relu_le`) : l'empreinte de `empreintes.json` couvre le fichier entier, et la CI rougit
  (« PDF périmé »). `npm run build && npm run fiches`, puis ne garder que les PDF concernés et
  `empreintes.json` (`git checkout` des autres : Chrome y réécrit la date).
- **La typographie française est posée au build** (`scripts/typographie.mjs`, `src/lib/insecables.ts`) :
  HTML de `dist/`, sources `src/**/*.ts(x)` via un greffon Vite, banque via `versAffichable`. Ne pas
  recopier d'insécable à la main, ne pas toucher `data/questions/`. Une chaîne de code entière comme
  `' : '` n'est pas transformée (sinon `split` casse) ; `scripts/verifier-typographie.mjs` garde `dist` et `dist-app`.
- **L'écran de jeu est en morceaux** : `Quiz.tsx` tient la session,
  `src/components/quiz/` les écrans, `quiz/effets.ts` les effets, appelés
  dans l'ordre d'origine (React lance les effets dans l'ordre de leur
  déclaration). Recopier un texte de composant à la main perd ses espaces
  insécables : `Quiz.test.tsx` les attend avant « : ».
- **La couleur ne suffit jamais à dire une bonne réponse** : `/question/[id]`
  l'écrit sous un titre « Réponse », l'accueil la nomme. Un cadre vert seul viole
  WCAG 1.4.1.
- **La lettre affichée n'est pas l'identifiant du YAML** : `melange.ts` mélange
  par session, le clavier suit la lettre affichée, et `/question/[id]` garde
  l'ordre du fichier puisqu'il montre déjà la réponse.
- **Le jour est parisien**, `src/lib/jour.ts` : aucune date ne se lit ailleurs
  que par ce module (`toISOString()` rendait la veille entre minuit et 1 h).
- Le chrono est une horloge murale (`echeance` en ms) : l'intervalle d'un onglet
  caché est étranglé, celui d'une app suspendue gèle. Il bat dans l'en-tête
  (`quiz/Chrono.tsx`) et n'envoie `echu` qu'à l'échéance : un `tic` par
  seconde au réducteur refaisait tout l'écran. Deux onglets partagent un
  `enCours`, et **un examen laissé ouvert avance tout seul** : 20 s par question.
- **Astro empaquette CSS et îlots de tout composant importé, rendu ou non** :
  d'où `siteSansApp()`. `astro preview` sert l'ancien build par son service
  worker, le désinscrire. Un `{POUR_APP ? … : …}` en milieu de phrase mange une
  espace à la compression : brancher des paragraphes.
- **Un module Astro est différé, il part après la peinture** : ce qui doit
  changer avant passe par un script en ligne empaqueté au build
  (`virtual:bande-avant-rendu`, esbuild). CLS et images se mesurent en Chromium
  headless par CDP.
  Le CLS des quatre écrans de jeu est gardé par `scripts/verifier-cls.mjs` (CI et `check.sh`, Chrome mobile,
  JS de l'îlot retardé de 1,5 s, seuil 0,1, médiane de 3 passages) ; en local, `CHROME` désigne l'exécutable si Chrome n'est pas installé.
- Le site est en format `file` (la coquille en `directory`) : avec
  `trailingSlash: never`, un dossier ferait rediriger /examen à chaque
  navigation. D'où `cheminServi()` dans `seo.ts` : une canonique qui désigne
  ailleurs perd l'indexation.
- Chaque page de guide porte son propre `FAQPage`, l'accueil non ; `audit:seo`
  ne le voit pas.
- **Les articles du guide sont datés** (`publieLe`) : un article daté d'après le build n'existe
  nulle part (page, hub, sitemap, `llms.txt`, recherche, maillage, indexation). Un article =
  deux fichiers dans `src/articles-guide/` (`<slug>.ts`, `<slug>.astro`), aucune liste à éditer ;
  procédure et champs : `docs/guide-articles.md`. Prévisualiser : `DATE_PUBLICATION=AAAA-MM-JJ`.
  `guide-lundi.yml` relance le build de `main` chaque lundi (Workers Builds, API) et prévient
  IndexNow. Les modules lus par `verifier-indexation.mjs` sous Node (`indexation.ts`,
  `guide-publication.ts`, les fiches `.ts`) n'importent rien d'extensionless ni de Vite.
- **Cloudflare additionne les valeurs de `_headers`** qui matchent, la première
  gagne : les motifs porteurs de durée ne se recouvrent jamais (d'où
  `/banque/v/`), et **`/_astro/*` porte sa propre règle**. Se mesure au
  `curl -sI`, jamais en lisant le fichier.
- Le Worker de `src/worker.ts` passe **derrière** les actifs, sans
  `run_worker_first` : un fichier à `dist/api/signaler` masquerait l'endpoint
  sans bruit. Il ne traite que `POST /api/signaler`. `functions/api/` est inerte.
  `workers_dev = false`, sinon `deploy` rouvre la préversion. Après tout
  déploiement, `POST {}` doit rendre 400.
- **Les 108 SVG de `/visuels/` restent au précache** : les en sortir rendrait
  `/examen` injouable hors ligne.
- `@vitejs/plugin-react` figé en v4, la v5 casse le dev d'Astro 5. `affichable.ts`
  et son test croisent leurs clés avec le schéma, qui importe `astro/zod`.
- Le détecteur impeccable lève un `useState of null` fantôme sur le serveur de
  dev : le lancer sur `astro preview` du build.
