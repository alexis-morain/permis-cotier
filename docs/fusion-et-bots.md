# Fusion, bots et passation

Extrait du CLAUDE.md le 2026-12-24. Chemins relatifs à la racine du projet.

## Les deux régimes de fusion

- **Vert suffit** : `scripts/`, `tests/`, la logique de `src/lib/` couverte par
  ses tests, la documentation. La CI verte, puis la fusion.
- **Relu par Alexis** : tout ce que nomme la règle ci-dessus. Depuis le
  téléphone, Alexis met en file et lit ; la fusion se fait au Mac, après
  relecture contre la source, au navigateur ou au simulateur.

Une session cloud **ne fusionne jamais elle-même** : elle ouvre la PR et
s'arrête.

**Les bots sur une PR.** `autofix.yml` lance `scripts/regenerer.sh`, qui ne
relance que les générateurs dont le `--verifier` échoue, et autofix.ci pousse le
diff dans la PR, forks compris. `triage.yml` (sur le signal de `pr-signal.yml`,
par `workflow_run`) pose les labels de zone, de taille et `à-relire`.
`claude.yml` ne répond qu'à un `@claude` d'Alexis ; CodeRabbit relit seul chaque PR,
en second avis. `ai-review.yml` relit les PR d'Alexis (branches du dépôt, hors
`pr-*`, hors brouillon, 10 lignes ajoutées ou supprimées et plus) par une session Claude neuve, sans
le contexte de la session qui a écrit : justesse d'abord, questions contre leur
source comprises. Il commente, ne bloque rien ; le label `ai-review` redemande
un passage après de nouveaux commits. Sur une PR extérieure, la CI refuse un `relu_par:
alexis` ajouté. `stale.yml` ne relance que les PR marquées `attente-auteur`.

**`main` est protégée** (ruleset « main protégée », 21 novembre 2026) : pas de
poussée directe, tout passe par une PR, la fusion attend le job `verifier` de la
CI au vert, ni force-push ni suppression. `gh pr merge --auto` attend donc la CI
de lui-même. Personne n'a de passe-droit : en urgence, Alexis désactive le
ruleset (Settings > Rules) et le réactive après.

## La passation

`docs/prompts/en-cours.md` porte un seul prompt et l'un de trois états :
`aucun`, `à exécuter`, `consommé le AAAA-MM-JJ par #<PR>`. Une session qui le
prend le passe à `consommé` **dans la PR qu'elle ouvre**, jamais avant. Un
prompt consommé ne se rejoue pas sans relecture d'Alexis.

À ne pas confondre avec `prompts/question.md`, le gabarit de génération des
questions de la banque.

## Comment on travaille

Une branche par session, jamais de travail sur `main`. Sur le Mac, un worktree
par session, `npm ci` dedans (un `node_modules` en lien symbolique construit
faux), et `git branch --show-current` avant tout commit : deux sessions sur un
même checkout se basculent la branche. Pas de Prettier au dépôt. TDD sur ce qui
a un test possible.

Tout changement visible dans l'app réécrit `ios/a-tester.txt` et, s'il se voit,
`ios/nouveautes.txt`. Ce qui ne vaut que pour l'app passe par le greffon
`siteSansApp()` d'`astro.config.mjs`, et se mesure au diff de `dist/` contre
`main` et à `npm run poids`.

**Historique réécrit le 3 octobre** : tout clone, stash ou branche plus ancien
porte des adresses personnelles. Ne jamais le fusionner ni le pousser. Git signe
en noreply.
