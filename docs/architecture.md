# Architecture

Extrait du CLAUDE.md le 2026-12-24. Chemins relatifs à la racine du projet.

## Architecture

Le README tient l'arborescence. Ce qui ne s'y lit pas :

```
data/sources/decret-77-733/   les 38 règles du RIPAM, tirées du PDF de _brut/
data/sources/                 19 dossiers ; les `fiche-*` sont écrites à la main
data/visuels/navires.yaml     les situations que dessine scripts/navires.py
src/lib/                      seo, guide, affichable (la banque servie en JSON),
                              cible et natif pour la coquille, jour, melange
src/pages/banque/v/           la banque par version : `<version>.json` (complet, lu par l'app iOS,
                              l'examen, les révisions : adresse et contenu inchangés) et, pour le
                              site seul, `<version>/<thème>.json` + `<version>/index.json`
                              (`{id, theme, notion}`, pour badges et indice). Les pages de thème et
                              de notion chargent thème + index, le complet en repli hors ligne ;
                              ces fichiers sont à la demande au service worker (CacheFirst, cache
                              nommé par la version), jamais au précache.
src/pages-web/                les pages du site absentes de l'app, branchées par `injectRoute` :
                              /soutenir, /anki et son fichier /permis-cotier-anki.txt (`src/lib/anki.ts`)
src/pages/source/             les sept fiches maison publiées, et leur sommaire
src/worker.ts                 le Worker : POST /api/signaler, le reste aux actifs
ios/App/App/                  coquille : BarreOnglets, EcranWeb, RouteurDuSite,
                              greffons Ecran, Son et Note ; Sons/ en WAV
prompts/question.md           gabarit de génération des questions
docs/prompts/en-cours.md      la passation aux sessions cloud
```
