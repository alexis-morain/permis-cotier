# La banque de questions

Extrait du CLAUDE.md le 2026-12-24. Chemins relatifs à la racine du projet.

## La banque

**Les familles.** Deux membres d'une même famille ne tombent jamais dans le même
examen blanc. Une famille réunit ce qui **se renseigne** (énoncé identique, même
bonne réponse, réponse de l'une en distracteur de l'autre) ; une tournure
partagée ne suffit pas. `npm run doublons` rend les candidates, la CI refuse le
reste.

**La profondeur.** `couverture.py --profondeur` dit combien d'examens blancs un
thème tient avant de tout resservir : c'est ce qui décide où écrire. Écrire fait
monter la médiane : viser l'écart, pas le zéro. `vhf` est épuisé dans ses
sources.

- **Un doublon se cherche par règle citée, jamais par notion** : comparer à la
  banque sur l'énoncé **et** sur le texte de la bonne réponse ; « 2 milles » et
  « 1 mille » se ressemblent pour rien.
- `verifier_conversion.py` connaît **sept gestes** (conversion, relecture en
  bloc, resourcement, rééquilibrage, illustration, reformulation, retrait) et refuse de les mêler ; hors
  relecture, une question touchée redescend en `relu_par: claude`. **Une
  retouche d'explication n'en est aucun** : il la signale, par construction.
  L'illustration ne bouge que `enonce`, `visuel`, `famille` et `meta` ; retirer
  un visuel n'est aucun geste. Le retrait passe une question de `publie` à
  `retire` sans rien y toucher d'autre que `meta`.
  La reformulation réécrit `enonce` et/ou le texte des propositions (lettres,
  nombre, réponses, explication, sources, visuel, notion, thème constants) et
  rend `relu_par` à `claude`.
- **Aucun énoncé ni proposition publié ne nomme un numéro de règle, d'article,
  d'annexe ou de division** (l'épreuve demande le fond) : `valider.py` le
  refuse, la source reste dans `sources` et l'explication. Exception au cas
  par cas : `NUMERO_PERMIS` dans `valider.py`, avec sa justification.
- Deux branches qui bumpent `data/VERSION` prennent le même numéro et fusionnent
  sans bruit : vérifier après tout merge. L'app cherche la banque **par
  version**, et `/banque/v/` est en cache long : tout texte publié qui change
  bumpe la version.
- Une **fiche maison** se reconnaît à sa section « Nature de cette fiche »,
  jamais à son en-tête. Il y en a sept : `aism-mbs`, météo, carte, carburant,
  VHF, conduite d'urgence, ski nautique. Le balisage a sa source officielle.
- La division 219 exclut la plaisance (art. 219-01) : mauvais droit. La VHF se
  source sur l'arrêté du 18 mai 2005 art. 1er, la division 240 art. 240-2.04 à
  -2.06, -2.20 et -3.03, et l'annexe IV du RIPAM. Une leçon du modèle affirme
  au-delà de ses sources : relire par sources.
- Un visuel dont dépend la réponse se vérifie contre le texte : article d'abord.
  Pondération par thème non publiée : part entière à chaque thème, reste au sort.
- Un `alt` dans un YAML : pas de « : » suivi d'une espace, guillemets doubles
  sur une ligne, et **il décrit ce qu'on voit, jamais la règle** (sinon c'est la
  réponse).
- Les noms des SVG de `/visuels/navires/` disent la réponse, comme
  `feux/chalut.svg`. Le test de `navires.py` exige chaque situation du YAML dans
  ses tables attendues : une situation ajoutée sans sa ligne de test est rouge.
- Les rythmes de feux **abrègent la pause entre groupes**, et les sons taisent
  l'intervalle : le nombre d'éclats est exact, la période non. Aucune question
  de durée ne part d'une image.
- Le son prolongé isolé est le signal du coude (34 e) **et** du navire ayant de
  l'erre (35 a) : une question sans contexte est fausse.
- Rose des vents de `carte.py` : écart vrai/magnétique **ouvert à quinze
  degrés**.
