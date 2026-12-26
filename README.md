# permis-cotier

Site de révision au permis plaisance option côtière. Examens blancs au format de
l'épreuve et entraînement par thème, gratuits, sans compte, hors ligne une fois
la page visitée.

Chaque question cite le texte réglementaire dont elle est tirée. La banque est
écrite depuis les articles, jamais reprise chez un éditeur.

**En ligne : https://lepermiscotier.fr**

Un Worker Cloudflare relié à ce dépôt sert le site : un push sur `main`
construit et déploie. `www` redirige vers l'apex en 301, et le sous-domaine de
préversion reste fermé. Une préversion, elle, referme son `robots.txt` toute
seule tant que son hôte finit par `.workers.dev` ou `.pages.dev`.

## Ce que ce site n'est pas

Il n'est ni officiel, ni agréé, ni « conforme ». L'administration ne publie
aucune banque de questions d'État, et personne ne peut prétendre reproduire
celle de l'examen. Le site prépare **au format de l'épreuve** : 40 questions,
1 ou 2 bonnes réponses, 5 erreurs admises, 20 secondes par question.

**Une seule personne relit, Alexis Morain.** Au 12 octobre 2026, la banque
compte 658 questions, dont 509 relues ; les 149 autres, écrites ou retouchées
depuis, attendent leur relecture. Les 105 leçons sont relues. C'est le même œil
pour toutes. Le champ
`meta.relu_par` de chaque fichier porte le nom de son relecteur : `alexis` une
fois relue, `claude` tant qu'elle attend. Une question y retombe quand elle
change : celle dont on remplace la citation était relue sur un texte que le
candidat ne verra plus. Le pied de page du site compte les deux au
moment du build, il dit donc toujours le vrai chiffre du jour. Une deuxième
relecture par un tiers est prévue avant décembre 2026. En attendant, une erreur
est possible : le bouton de signalement est sur chaque question, et les
signalements sont traités dans la semaine.

Le site n'est pas entièrement statique. Un script Worker, `src/worker.ts`,
répond à une seule adresse, `POST /api/signaler` : il vérifie un jeton
Turnstile, puis ouvre une issue publique dans ce dépôt. Tout le reste — chaque
page, chaque redirection, la page 404 — reste servi par les actifs, qui passent
avant le script. Le formulaire retombe sur un courrier pré-rempli à la moindre
panne, endpoint éteint compris. Le signalement lui-même ne porte ni adresse, ni
adresse IP, ni identifiant : ni l'issue ni le Worker n'en gardent trace, et le
site ne pose aucun cookie. La page, elle, charge deux choses qui voient
l'adresse du visiteur comme tout serveur voit celle de qui l'appelle : le
widget anti-robot de Cloudflare et la mesure d'audience. « Aucune donnée
personnelle » promettrait donc plus que ce qui est tenu ; ce qui est tenu, et
qui est vérifié par les tests, c'est que le signalement n'en porte aucune.

La fréquentation est comptée par une instance Umami auto-hébergée : pas de
cookie, pas d'identifiant de visiteur, rien qui suive quelqu'un d'un site à
l'autre, et le compte ne se remplit que depuis `lepermiscotier.fr` — ni une
préversion, ni un poste de développement n'y entrent. Chacun peut s'en retirer
depuis les réglages. Les noms d'événements sont dans `src/lib/mesure.ts`.

Les mots tapés dans la recherche sont comptés, eux aussi : ceux qui ne trouvent
rien disent quelle leçon écrire ensuite. Le mot part seul, mis en minuscules et
sans accents, une fois la frappe finie, jamais lettre par lettre. Rien ne part
s'il ressemble à une adresse électronique, à un lien ou à une suite de six
chiffres, ni au-delà de soixante signes. La règle est dans `termeMesurable`,
`src/lib/recherche.ts`, avec ses tests.

## Le format de l'épreuve

QCM de 40 questions, 5 erreurs admises, bénéfice de 18 mois. Arrêté du
28 septembre 2007, article 1er § 1.1, modifié par l'arrêté du 22 avril 2022,
en vigueur au 1er juin 2022. L'arrêté fixe le programme et le barème, mais ni la
durée, ni le support, ni le type de question : les 20 secondes par question et
les 1 à 2 bonnes réponses viennent de la description de l'épreuve par les
opérateurs agréés.

Ce qui est coché à la fin des vingt secondes est retenu, validé ou non : la
question passe d'elle-même, et les cases cochées comptent pour ce qu'elles
valent. Aucun texte officiel ne le dit (ni l'arrêté, ni mer.gouv.fr) ; deux
descriptions concordantes de l'épreuve sur tablette, celle de digiSchool pour
La Poste (« les réponses prises en compte sont celles cochées à la fin du laps
de temps accordé ») et la FAQ de l'école Littoral Nautic, relevées le
4 octobre 2026. L'examen blanc fait de même : seules des cases vides au buzzer
font une question « sans réponse ».

Aucune pondération par thème n'est publiée. La répartition utilisée pour le
tirage est une hypothèse de travail, ajustée avec les signalements.

## Démarrer

```bash
npm install
uv venv && uv pip install -r requirements.txt
npm run dev
```

| Commande | Ce qu'elle fait |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | valide la banque puis construit le site |
| `npm test` | tests du moteur (tirage, correction, chrono, progression) |
| `npm run valider` | valide les fichiers YAML de la banque |
| `npm run credits` | régénère `data/CREDITS.md` depuis les fiches de visuels |
| `npm run longueur` | signale les questions dont la bonne réponse est longue face aux distracteurs |
| `npm run ecluses` | redessine les signaux d'écluse |
| `npm run carte` | redessine les planches de carte marine |
| `npm run navires` | redessine les navires vus sous un relèvement, feux de nuit et marques de jour, depuis `data/visuels/navires.yaml` |
| `npm run build:app` | construit `dist-app/`, ce que la coquille iOS embarque |
| `npm run build:pages` | build sans le validateur Python, celui de Cloudflare |
| `npm run budgets` | taille des composants, `POUR_APP` et poids d'`/examen`, contre `docs/budgets.md` |
| `npm run verifier:app` | ce que l'app trouve en ligne : version de la banque, CORS |
| `npm run verifier:accessibilite` | noms, `alt`, étiquettes et ARIA des pages de `dist-app/` |
| `npm run poids` | ce que pèsent l'accueil, un cours et une leçon en brotli, actifs compris ; `-- --reference <dist de main>` dit l'écart |
| `.venv/bin/python -m pytest tests -q` | tests du validateur |

## Le signalement en ligne

Quatre secrets de Worker font vivre `POST /api/signaler`, posés un par un par
`wrangler secret put <NOM>` : `TURNSTILE_SECRET_KEY`, `GITHUB_BOT_TOKEN` — un
jeton à portée fine, `Issues: Read and write` sur ce seul dépôt, et rien
d'autre —, `GITHUB_REPO`, et les trois de Resend si notification par courrier
il y a. Tant qu'il en manque un, l'endpoint rend 503 et la page passe par le
courrier : c'est un état de repos, pas une panne. `TURNSTILE_SITE_KEY` est
publique et entre au build.

La part d'un visiteur est bornée à cinq signalements par minute et par adresse,
par le binding `[[ratelimits]]` de `wrangler.toml`. Sans ce binding, l'endpoint
se ferme au lieu de servir sans borne. Si un jour `wrangler deploy` refusait ce
binding — il est facturé au plan du compte, pas au code —, la même borne se
pose au tableau de bord, en règle WAF sur la zone : *Security → WAF → Rate
limiting rules → Create rule*, expression
`(http.request.uri.path eq "/api/signaler" and http.request.method eq "POST")`,
compteur par *IP with NAT support*, 5 requêtes par période de 60 secondes,
action *Block* pendant 60 secondes. Elle vaut la même chose, à ceci près
qu'elle vit hors du dépôt et que rien ne rappelle son existence.

Le jeton GitHub expire. Le jour où il expirera, GitHub rendra 401, le Worker
rendra son 503 générique et la page retombera sur le courrier : le visiteur ne
verra rien d'anormal. `npm run verifier:prod`, lancé chaque matin par la veille,
dit l'état de l'endpoint — fermé, ou répondant — sans jamais ouvrir d'issue. Il
ne voit pas la différence entre un jeton mort et un secret absent : la date
d'expiration du jeton se note ailleurs que dans ce dépôt.

## L'app iOS

Le site est aussi une app iPhone, par une coquille Capacitor qui embarque le
build : rien n'est chargé depuis le réseau, tout fonctionne en mode avion. La
navigation est une barre d'onglets iOS native, pas un menu HTML.

```bash
npm run build:app          # dist-app/ : le site sans ce qui ne sert qu'à Google
npx cap copy ios           # recopie dans ios/App/App/public
npx cap open ios           # puis Cmd-R dans Xcode
```

`CIBLE=app` change le build : format dossier, PWA et sitemap coupés, mesure
coupée, navigation web masquée, pages `question/` non construites. Ce que la
coquille ajoute est dans `src/lib/natif.ts` — rappels avant l'épreuve, retour
haptique, partage — chaque fonction derrière un `import()` dynamique pour que le
site n'en emporte pas une ligne, ce que `npm run build` vérifie.

La banque se met à jour sans passer par l'App Store : l'app interroge
`banque/derniere.json` et télécharge la version plus récente. Seul un changement
d'écran repasse par la revue d'Apple.

Le compte développeur Apple est ouvert depuis le 3 octobre 2026. Chaque push sur
`main` construit l'app une fois la CI verte, l'envoie sur TestFlight, puis en
revue quand Apple le permet (`.github/workflows/app-ios.yml`). L'état du chantier et ce qui reste à
faire sont dans [`docs/app-ios.md`](docs/app-ios.md).

## Le cours

`/cours` prend les 105 notions du programme dans un ordre d'apprentissage.
Chaque thème a son cours, `/cours/<thème>`, quatorze en tout, qui dit pourquoi
il compte, ce qu'on saura faire, par quel bout le prendre, ses pièges, et liste
ses leçons ; une leçon par notion, à `/cours/<thème>/<notion>`. Une leçon est un
fichier `data/cours/<notion>.yaml` : accroche, étapes, piège, mémo, sources,
comme une question elle cite ses textes. Une notion sans fichier aurait une
leçon courte, le résumé de sa fiche, jouable mais en `noindex` ; toutes sont
rédigées à ce jour. Chaque leçon se termine par jusqu'à trois questions de la
banque sur la notion ; la progression reste dans le navigateur. Les leçons
écrites par le modèle sans `meta.relu_par` le disent en page : une relecture
humaine est attendue. Les anciennes adresses `/cours/<notion>` redirigent en 301
depuis `public/_redirects`.

## Comment on révise

Les propositions sont **mélangées à l'affichage**, par une graine tirée à chaque
session. Elles ne l'étaient pas : la bonne réponse était rangée en `a` dans 79 %
des fichiers, et cocher la première case rapportait 70 % d'items justes. La
correction, elle, porte toujours sur les identifiants du fichier — la lettre
affichée n'est pas l'identifiant, et le clavier suit la lettre affichée.

Un examen blanc ne tire **qu'une question par famille**. Quatre cardinales
partagent leur énoncé mot pour mot, seul le visuel change ; deux signaux de
brume partagent leur tournure sans citer le même paragraphe. Ce ne sont pas des
doublons — chacune teste autre chose — mais deux d'entre elles sur quarante
questions donnent l'impression d'une banque qui bégaie. Le champ `famille` les
relie, `npm run doublons` cherche celles qu'on aurait manquées, et la CI refuse
deux énoncés identiques au mot près sans famille commune.

Une question ne sort de la file **qu'après deux réussites, à deux jours
différents**, puis revient à 1, 3, 7 et 21 jours. Une réussite le même jour
n'avance rien : sans ce verrou, il suffisait de rejouer une question dix
secondes après l'avoir ratée pour qu'elle disparaisse à jamais, et l'indice de
préparation appelait cela « retenu ». `/revoir` joue ce qui est dû aujourd'hui,
borné par le rythme choisi.

Sous chaque réponse ratée, un lien mène à la leçon qui l'explique, et ramène à la
série en cours. `/profil/erreurs` relit ce qui a été raté — énoncé, bonne
réponse, explication, leçon — sans avoir à rejouer. `/entrainement/notion/<code>`
donne l'étage qui manquait entre les quatorze thèmes et les cent cinq notions.
Le résultat d'un examen blanc dit combien de questions sont passées au buzzer,
sans réponse ou retenues sur ce qui était coché : l'échec par lenteur est le
mode d'échec propre à cette épreuve.

Toute la progression reste dans le navigateur. Les dates sont lues en heure de
Paris (`src/lib/jour.ts`), jamais en UTC : entre minuit et 2 h, une série de
jours se rompait toute seule.

## La fiche du candidat

`/profil` dit où on en est, depuis la progression du navigateur : un indice de
préparation de 0 à 100 (vingt points pour la part de la banque vue, trente-cinq
pour la part retenue, quarante-cinq pour la moyenne des trois derniers examens
blancs, et « prêt » seulement avec deux examens reçus sur trois), l'objectif du
jour, la série de jours, la maîtrise thème par thème, les examens blancs, et les
réglages : prénom, rythme, date d'examen, apparence.

`/profil/depart` est le questionnaire de départ, six écrans, rien d'obligatoire.
La première question est pourquoi on passe le permis : la réponse revient sur
l'accueil, en tête de la fiche, et sur l'écran de résultat quand un examen blanc
est recalé. Le moteur est dans `src/lib/profil.ts`, l'état dans
`Etat.profil` et `Etat.activite` (réponses par jour). Rien ne part du navigateur.

## Chercher

La loupe de l'en-tête ouvre une fenêtre de recherche : un cours, une leçon, une
notion, un thème, une page du guide ou une question, en tapant deux ou trois
lettres. Les touches `/` et `Ctrl+K` l'ouvrent aussi, sauf sur un écran de jeu, où le chrono
tourne. Sans JavaScript, la loupe reste un lien vers `/recherche`, qui liste tout
le programme à la main : les quatorze cours, leurs cent cinq leçons, le guide.

L'index est un fichier construit au build, `/recherche.json`, chargé à la
première ouverture et non au chargement des pages, puis gardé dans le cache hors
ligne. Le classement est dans `src/lib/recherche.ts` : le titre pèse plus que le
corps, tous les mots tapés doivent porter, et l'énoncé d'une question compte
comme du corps : sans cela, cinq cents énoncés enterreraient la leçon qui les
explique.

## D'où viennent les réponses

Chaque question cite ses textes sous l'explication, et chaque ligne dit ce
qu'elle est : **« Texte officiel »** avec son lien Légifrance, ou **« Fiche du
site »** avec son lien vers `/source/<ref>`.

Cent trente-six questions sur six cent cinquante-huit ne tiennent pas sur un
article de loi, et c'est irréductible : l'échelle de Beaufort est une convention de l'OMM,
le Règlement des radiocommunications de l'UIT n'est pas ouvert, le fond de la
carte marine est le SHOM et l'OHI. Ces sujets sont écrits à la main, dans les
dossiers `fiche-…` de `data/sources`, et **les sept fiches sont publiées** : la
page dit qu'elle n'est pas un texte officiel, nomme l'autorité sur laquelle elle
s'appuie, le point du programme qu'elle couvre, et les questions qui en
dépendent. La mention de la Licence Ouverte n'apparaît que sous les sources qui
viennent vraiment de Légifrance.

## Ajouter une question

L'ordre ne change jamais : lire l'article, écrire la question, relire. Les
banques concurrentes servent à compter les thèmes, jamais à lire des questions
avant d'en écrire.

```bash
# 1. Récupérer la source, une fois par texte
python scripts/sources.py ripam --regles 20-31
python scripts/sources.py legifrance --texte LEGITEXT000006057206 --ref arrete-2007-09-28

# 2. Générer des brouillons dans data/questions/_inbox/
python scripts/generer.py --source data/sources/decret-77-733/regle-26.md \
    --theme feux-marques --n 5

# 3. Relire, corriger, passer le statut à « relu », déplacer dans le dossier du thème
# 4. Valider
npm run valider
```

Une question sans source n'entre pas. Le statut `publie` exige `meta.relu_par`.

## Structure

```
data/questions/<theme>/<id>.yaml   une question par fichier, statut dans le fichier
data/questions/_inbox/             brouillons générés, en attente de relecture
data/cours/<notion>.yaml           une leçon par notion, écrite depuis ses sources
data/sources/<ref>/                extraits d'articles cités (Licence Ouverte 2.0)
data/VERSION                       version de la banque, dans le cache hors ligne
data/CREDITS.md                    crédits des visuels, généré par script
prompts/question.md                gabarit de génération
scripts/                           sources.py, generer.py, valider.py, credits.py, doublons.py
                                   navires.py : un navire vu sous un relèvement, ses feux tirés
                                   des règles 21 à 30 du RIPAM, décrit dans data/visuels/navires.yaml
src/lib/                           moteur : thèmes, notions, parcours, cours, schéma, tirage,
                                   session, progression, profil, apparence, mesure, recherche,
                                   hors-ligne (ce qui est précaché, gardé à la demande, ou au réseau)
src/pages/                         Astro : accueil, cours, thèmes, questions, examen, entraînement,
                                   profil, recherche et son index recherche.json
src/components/                    îlot React du quiz, panneau de recherche
src/lib/signalement.ts             validation et mise en inertie du texte reçu
src/lib/sons-motifs.json           les seize signaux sonores, écrits par scripts/sons.py
                                   avec leurs frises ; signal-sonore.ts les joue en Web Audio
src/worker.ts                      le Worker : POST /api/signaler, le reste aux actifs
```

## Visuels

Aucun visuel dont dépend une réponse ne sort d'un générateur d'images. Deux
sources seulement : Wikimedia Commons, avec auteur et licence dans
`data/CREDITS.md`, ou un composant paramétré du site pour les feux de navires.
L'IA ne sert qu'aux scènes décoratives, jamais à ce qui porte la réponse.

## Soutenir

Le site et l'app sont gratuits et libres, faits et tenus par une seule personne. Si le projet t'aide, la page
[lepermiscotier.fr/soutenir](https://lepermiscotier.fr/soutenir) dit où va l'argent. Le plus court :
[GitHub Sponsors](https://github.com/sponsors/alexis-morain), mensuel ou ponctuel, sans frais. Une étoile sur ce
dépôt, un signalement d'erreur ou une contribution aident aussi. Soutien volontaire, sans contrepartie. Pas de reçu fiscal.

## Licences

- Code : [MIT](LICENSE).
- Banque de questions et visuels produits pour le projet :
  [CC BY-SA 4.0](LICENSE-BANQUE). Elle s'exporte aussi en cartes Anki :
  [lepermiscotier.fr/anki](https://lepermiscotier.fr/anki).
- Textes réglementaires cités : Licence Ouverte 2.0 (Etalab).
- Visuels repris de Commons : leur licence d'origine, tracée dans
  `data/CREDITS.md`.

Les contributions à la banque sont examinées au cas par cas. Alexis Morain reste
titulaire des droits sur la banque d'origine.
