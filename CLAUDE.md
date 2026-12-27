# permis-cotier : pilote du dépôt

Ce fichier tient la technique : le gate, les règles de fusion, l'architecture,
les pièges de code, les commandes. Il ne contient ni le cap, ni les plans, ni
l'infrastructure (domaine, courrier, secrets, comptes Apple et Umami) : tout ça
vit hors du dépôt, dans le dossier de gestion d'Alexis. Une session cloud n'a
que ce dépôt ; ce qui n'est pas écrit ici, elle ne le sait pas.

Site open source de révision au permis plaisance option côtière, en ligne sur
https://lepermiscotier.fr, et sa coquille iOS (Capacitor 8). Examens blancs au
format 2022 (40 questions, 5 erreurs admises), entraînement par thème, chaque
question citant sa source.

## Le gate

```bash
scripts/check.sh            # tout ce que fait la CI, dans le même ordre ; 0 = vert
scripts/check.sh --rapide   # banque et tests seulement, sans types ni builds
```

Il s'équipe seul (`npm ci`, `.venv` et `requirements.txt`) et tourne sur un
clone nu en deux à trois minutes. Il rejoue `.github/workflows/ci.yml` étape
par étape : toute étape ajoutée à la CI s'ajoute à `check.sh` au même rang.
**Aucun saut légitime aujourd'hui** : s'il annonce un saut hors `--rapide`,
c'est un défaut à signaler, pas un vert.

**Un push sur `main` publie.** Cloudflare construit et déploie le site, et
`app-ios.yml` part vers TestFlight dès que `ci.yml` est vert sur ce commit
(`workflow_run`). Fusionner, c'est mettre en ligne.

## Le trou

Le gate dit si la banque est bien formée, si les visuels correspondent à leur
description et si le site se construit. Il ne dit pas :

1. **si une question est vraie** contre son texte source (`data/questions/`,
   `data/sources/`). Le validateur vérifie la forme et la citation, pas le droit ;
2. **si la coquille iOS marche** (`ios/`) : Swift ne se construit que sur un Mac,
   et la CI de l'app ne tourne qu'après fusion ;
3. **si le rendu est juste** : mise en page, gestes, animations, sons. Les tests
   ne voient pas l'écran.

**La règle qui en découle.** Une PR qui touche `data/questions/`,
`data/sources/`, `ios/`, ou qui change ce qu'on voit ou entend (`src/components/`,
`src/pages/`, les styles, `public/`), commence son titre par **`[à relire]`** et
dit dans sa description ce qui est à relire et comment. Une question écrite ou
retouchée par une session reste en `relu_par: claude` : seul Alexis la passe en
relue.

## Fusion et travail

- **Vert suffit** pour `scripts/`, `tests/`, la logique testée de `src/lib/` et la documentation.
  **Relu par Alexis** pour tout ce que nomme « Le trou ».
- Une session cloud **ne fusionne jamais elle-même** : elle ouvre la PR et s'arrête.
- `main` est protégée : tout passe par une PR, job `verifier` au vert, sans passe-droit.
- Une branche par session ; sur le Mac, un worktree par session avec son propre `npm ci`, et
  `git branch --show-current` avant tout commit. Pas de Prettier. TDD sur ce qui a un test possible.
- **Historique réécrit le 3 octobre** : tout clone, stash ou branche plus ancien porte des adresses
  personnelles. Ne jamais le fusionner ni le pousser. Git signe en noreply.
- Un prompt de `docs/prompts/en-cours.md` passe à `consommé` dans la PR qu'il produit ; consommé,
  il ne se rejoue pas sans Alexis.
- Tout changement visible dans l'app réécrit `ios/a-tester.txt` et, s'il se voit,
  `ios/nouveautes.txt`. Ce qui ne vaut que pour l'app passe par `siteSansApp()` (`astro.config.mjs`).
- Les fichiers dérivés (PDF des fiches, SVG, `empreintes.json`) se régénèrent par leurs
  scripts, jamais à la main.

## Commandes

```bash
npm run dev | build | test       # dev ; valide puis construit ; Vitest
npm run build:app                # dist-app/ pour la coquille, puis npx cap sync ios
npm run audit:seo | poids        # relit dist/ ; poids -- --reference <dist de main>
npm run valider                  # YAML publiés, --inbox pour les brouillons
npm run doublons                 # redites candidates ; --verifier en CI
npm run credits | partage | feux | balisage | navires | ecluses | carte   # --verifier en CI
node scripts/verifier-petit-ecran.mjs   # 375 × 667 : deux propositions sous une image ; à la main, après `build:app` ; `--bas dist dist-app` est dans le gate
.venv/bin/python -m pytest tests -q          # validateur et générateurs
.venv/bin/python scripts/couverture.py       # notions ; --profondeur dit où écrire
python3 scripts/convertir.py <f> --retirer c,d   # ou --lot <fichier de lot>
python3 scripts/verifier_conversion.py --ref main   # garde-fou des conversions
```

`npm run verifier:prod` interroge le site en ligne : utile, mais hors gate.

## Les règles qui cassent quelque chose quand on les oublie

**Banque**
- Aucun énoncé ni proposition ne nomme un numéro de règle, d'article, d'annexe ou de division.
- Tout texte publié qui change bumpe `data/VERSION` ; après un merge, vérifier que deux branches
  n'ont pas pris le même numéro.
- `verifier_conversion.py` refuse de mêler ses sept gestes ; une question touchée hors relecture
  redescend en `relu_par: claude`.
- La division 219 est le mauvais droit pour la plaisance. Un visuel se vérifie contre l'article.
- Un `alt` ou un nom de fichier ne donne jamais la réponse.

**Site**
- Toucher une leçon ou un YAML de `data/revision/` périme sa fiche PDF :
  `npm run build && npm run fiches`, puis ne garder que les PDF concernés et `empreintes.json`.
- Les dates passent par `src/lib/jour.ts` (jour parisien), la typographie se pose au build.
- La couleur seule ne dit jamais une bonne réponse (WCAG 1.4.1).
- `_headers` : deux motifs porteurs de durée ne se recouvrent jamais ; se mesure au `curl -sI`.
- Rien à `dist/api/signaler`, `workers_dev = false` ; après tout déploiement, `POST {}` sur
  `/api/signaler` doit rendre 400.
- Les SVG de `/visuels/` restent au précache, sinon `/examen` meurt hors ligne.
- `@vitejs/plugin-react` reste en v4.

**App**
- Cible iOS 16.0 : rien au-dessus de Safari 16.0 sans repli.
- L'app Mac se construit par `scripts/capacitor-catalyst.sh` et se publie par `app-mac.yml`, à la
  main seulement, jamais avec l'iOS ; l'archive est signée ad hoc.

## Où lire quoi

- Avant d'écrire, convertir, illustrer ou retirer une question : `docs/banque.md`.
- Avant de toucher à `src/`, au service worker, aux en-têtes, au Worker, au chrono ou aux
  performances : `docs/pieges-code.md`.
- Avant de toucher à `ios/`, aux onglets, aux rappels ou à l'app Mac : `docs/pieges-ios-mac.md`.
- Avant d'ouvrir une version de l'app (le preflight se fait avant la fusion) : `docs/app-ios.md`.
- Avant de changer l'aspect de l'app : `docs/app-da.md`.
- Avant d'écrire un article du guide : `docs/guide-articles.md`.
- Quand un composant grossit ou que le test de poids rougit : `docs/budgets.md`.
- Quand un bot commente ou pousse sur une PR, ou pour le détail des régimes de fusion :
  `docs/fusion-et-bots.md`.
- Pour trouver un dossier, une source ou le format de `/banque/v/` : `docs/architecture.md`.
- Pour l'état daté du plan « app solide » : `docs/journal.md`.
