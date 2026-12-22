# Ajouter un article au guide

Les articles du guide sont **datés** : un article dont `publieLe` est postérieur
à la date du build n'existe pas (ni page, ni ligne au hub, ni sitemap, ni
`llms.txt`, ni recherche, ni maillage). Le build du lundi matin le fait naître
(`.github/workflows/guide-lundi.yml`).

Ajouter un article = **ajouter deux fichiers**, rien d'autre. Aucune liste
partagée à éditer : six PR d'articles peuvent avancer en parallèle sans conflit.

## Les deux fichiers

Modèle complet : `src/articles-guide/permis-hauturier.ts` et `.astro`.

### `src/articles-guide/<slug>.ts` : la fiche

Exporte `article`, `satisfies ArticleGuide` :

| Champ | Contenu |
|---|---|
| `slug` | Le nom du fichier, sans extension. Minuscules, chiffres, tirets. Unique. |
| `publieLe` | `AAAA-MM-JJ`, le lundi de sortie. **Unique** parmi les articles. |
| `verifieLe` | `AAAA-MM-JJ`, quand les textes cités ont été relus. |
| `titre` | Le H1 et le `<title>`. 60 caractères au plus, sens net. |
| `court` | Libellé court (fil d'Ariane, recherche). |
| `question` | La question posée, telle qu'on la pose (hub, liens). |
| `reponse` | **La réponse en une phrase.** Elle ouvre la page, sert de méta description et d'entrée de `llms.txt`. |
| `sources` | Les textes cités. `{ texte, ref, fichier }` pour un extrait de `data/sources/<ref>/<fichier>.md` (l'URL Légifrance est lue dans le fichier) ; `{ texte, ref, url }` pour une page de l'administration ou du Parlement (`*.gouv.fr`, `senat.fr`, `assemblee-nationale.fr`, `meteofrance.fr`, `shom.fr`, `anfr.fr`, sous-domaines compris) ; `{ texte, ref }` pour une fiche maison (`fiche-*`). Jamais une école. |
| `notions` | Codes de notion du programme que l'article met en contexte (`src/lib/notions.ts`) : la fiche de la notion renvoie vers l'article, et l'article vers la notion. |
| `questions` | La FAQ : **4 à 6** `{ question, reponse }`. Elle est affichée en bas de page **et** balisée `FAQPage` : ne pas la recopier dans le corps. |

### `src/articles-guide/<slug>.astro` : le corps

Le corps seulement : pas de frontmatter, pas de H1, pas de réponse en tête, pas de
FAQ, pas de liste des sources (le gabarit les pose). Contenu :

- **4 à 6 `<h2>`** (rédigés comme des questions ou des affirmations nettes) ;
- **700 à 1 200 mots, FAQ comprise** ;
- des liens vers **au moins 2 guides voisins** en `href="/guide/<slug>"`, et seulement
  vers des guides publiés **le même jour ou avant** : un lien vers un guide futur
  est refusé par les tests ;
- un encadré final (`<div class="encadre">…`) vers le thème, la leçon ou
  l'entraînement qui correspond ;
- chaque affirmation sort d'un texte de `data/sources/` ou d'une page de
  l'administration ; un fait non sourçable est retiré.

## Vérifier

```bash
npx vitest run src/lib/guide                       # fiche, corps, sources, dates, liens
DATE_PUBLICATION=AAAA-MM-JJ npx astro build        # prévisualise : l'article existe à cette date
DATE_PUBLICATION=AAAA-MM-JJ node scripts/verifier-indexation.mjs
scripts/check.sh                                   # le gate complet
```

Sans `DATE_PUBLICATION`, le build lit le jour courant à Paris : un article futur
ne se construit pas. Le garde-fou `verifier-indexation.mjs` cherche l'adresse de
chaque article futur dans tout le build et refuse la moindre trace.

Ce que les tests refusent : source introuvable dans `data/sources/`, `publieLe` ou
`verifieLe` absent ou impossible, slug ou date en double, FAQ hors de 4 à 6, titre
trop long, nombre de mots ou de H2 hors bornes, lien vers un guide inexistant ou
postérieur, fichier orphelin dans `src/articles-guide/`.

## La PR

Titre `[à relire] …`, label `à-relire`, une PR par mois (4 à 5 articles). **On ne
fusionne pas soi-même.** Une PR peut être fusionnée bien avant la date : rien ne
sort avant le lundi prévu. Aucune question de la banque n'est touchée :
`data/VERSION` ne bouge pas.

## Où ça se lit

- Le hub `/guide`, la recherche, `llms.txt`, le sitemap : la liste des pages publiées
  (`GUIDE` de `src/lib/guide.ts`). Le pied de chaque page (« Le reste du guide ») n'en porte
  que six (`voisinsDuGuide`) : d'abord les guides qui partagent une notion, puis les plus
  proches par date de publication.
- L'accueil ne liste que les sept pages d'origine, et un lien « Tout le guide » dès
  qu'un article est publié.
- Les sept pages d'origine restent des fichiers de `src/pages/guide/` avec leur
  entrée dans `PAGES_D_ORIGINE` : ne pas les migrer sans raison.
