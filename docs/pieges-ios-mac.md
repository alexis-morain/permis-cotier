# Pièges de la coquille iOS et de l'app Mac

Extrait du CLAUDE.md le 2026-12-24. Chemins relatifs à la racine du projet.

## La coquille iOS (Mac seulement)

- **Chaque onglet Capacitor est sa propre webview, chargée une fois** : sur
  `app:onglet`, si `localStorage` a bougé, la racine reçoit `app:progression` et
  ses îlots se relisent (`surProgressionChangee`, `vivant.ts`) ; **plus de
  `location.reload()`**. Tout îlot de racine d'onglet qui lit la progression doit
  s'y rattacher. L'écran qui arrive monte en fondu de 140 ms, sans glissement :
  sous Safari 16-17 Astro joue l'ancien écran puis le nouveau, l'un après l'autre.
  La mesure se refait par `docs/captures-fluidite/mesure.mjs`. Un greffon rendu par
  une fonction `async` est pris pour une promesse et attend sans fin. `rem` ne
  suit pas Dynamic Type : `font: -apple-system-body`.
- **Un îlot qui importe `natif`** fait naître sur le site un morceau de fonctions
  vides : les écrans annoncent (`annoncerDateExamen`, `progression.ts`),
  `Coquille.astro` écoute.
- **L'app Mac (Mac Catalyst) se construit par `scripts/capacitor-catalyst.sh`**, jamais
  par `App.xcodeproj` seul : `capacitor-swift-pm` n'a pas de tranche Mac. Le script lit la
  version dans `CapApp-SPM/Package.swift`, construit Capacitor et Cordova depuis
  `ionic-team/capacitor` à ce tag (iPhone, simulateur, Catalyst ; quatre minutes, une fois
  par version), les range dans `ios/App/catalyst/<version>/capacitor-swift-pm` (ignoré) et
  pose `ios/App/catalyst/App-Mac.xcworkspace`, où ce paquet local remplace le distant de
  même nom. `--build` compile sans signature, `--signe` donne une app à lancer par `open`
  (même identifiant que l'App Store : données partagées). L'iOS et `app-ios.yml` gardent
  le paquet officiel. `cap sync` n'y change rien. Une montée de Capacitor : refaire
  `cap sync`, le script reconstruit seul. Le minimum Mac se règle par
  `IPHONEOS_DEPLOYMENT_TARGET[sdk=macosx*]` (18.0 = macOS 15), pas `MACOSX_DEPLOYMENT_TARGET`.
  Vibration et barre d'état sont remplacées sur Mac par des greffons muets (`GreffonsMuets`),
  `Browser` par le navigateur par défaut, `Share` par une bulle accrochée au bouton (`ancre`).
  Preuve des rappels sur Mac : `/usr/bin/log stream --process <pid>` (`log` seul est un
  intégré de zsh) et la table `requests` de `group.com.apple.usernoted/db2/db`.
  La barre de menus est dans `MenusMac.swift` : le menu Examen relaie à la page
  (`app:commande`), qui fait ce que font ses touches ; jamais de raccourci de menu
  sans ⌘, il volerait Entrée ou Échap à la page. `CFBundleName` passe par
  `NOM_DU_PAQUET`, « Permis Côtier » pour le seul SDK macOS. La page sait qu'elle
  est sur Mac par `surMac()` (`window.coquilleMac`, posé par `EcranWeb`).
- **L'app Mac se publie par `app-mac.yml`, à la main seulement** (case `revue`
  décochée : TestFlight seul), jamais avec l'iOS. `app_store.py --plateforme
  MAC_OS` : versions Mac à part (1.0 au départ), numéros de build communs aux
  deux plateformes. L'archive Catalyst est **signée ad hoc**, pas sans
  signature : sans signature, l'export perd le bac à sable. `ios/a-tester-mac.txt`
  et `docs/fiche-app-store/mac/` sont relus par `verifier-fiche`. État et
  preflight : `docs/app-ios.md`, `docs/preflight-mac-1.0.md`.
- **Cible iOS 16.0** (iPhone 8 et après) : rien au-dessus de Safari 16.0 sans
  repli, `elaguer-app.mjs` refuse le JavaScript plus récent. Le
  greffon `Ecran` garde un chemin d'avant iOS 18 (`basculerAvantIOS18`).
- Rappels au simulateur : la preuve est
  `data/Library/UserNotifications/<uuid>/PendingNotifications.plist` (`plutil -p`),
  `log show` ne garde rien.
- Version rejetée par Apple = TestFlight seul, resoumettre à la main. État de
  l'app : `docs/app-ios.md`.
