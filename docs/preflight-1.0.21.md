# Preflight Apple — 1.0.21 (la présentation, branche `app/bienvenue`)

Fait le 6 décembre 2026, **avant la fusion**, comme le veut `docs/app-ios.md`
(« Avant chaque version »), en lecture locale. La 1.0.20 est en vente
(`READY_FOR_DISTRIBUTION`), rien en revue : la fusion fait partir la 1.0.21.

Ce qui sépare cette version de la 1.0.20, côté Apple : **un écran de plus,
dans la webview**. Une présentation en cinq étapes au premier lancement,
rejouable depuis les Réglages (`Bienvenue.tsx`, pages `/accueil` et
`/bienvenue` de `[ecran].astro`). Aucun fichier natif ne change :
`Info.plist`, `PrivacyInfo.xcprivacy`, entitlements, `Package.swift`,
`pbxproj`, `capacitor.config.json` et les Swift sont ceux de la 1.0.20. Sous
`ios/`, seuls `a-tester.txt` et `nouveautes.txt` changent.

## Bloquants

**Aucun.**

## Relu

- **5.1.1, données** : la présentation n'écrit que dans `localStorage`, sur
  l'appareil (`permis-cotier:bienvenue` = un jour ; la date d'épreuve, comme
  les Réglages). Rien ne part. Les trois appels `evenement('bienvenue-…')`
  restent muets dans l'app : Umami n'y est pas chargé. Le label de
  confidentialité ne bouge pas.
- **4.5.4 / 5.1.1 (iv), notifications** : la demande d'autorisation vient
  après la pose d'une date, par le même chemin que les Réglages
  (`annoncerDateExamen`, rappels). Elle n'est jamais faite au lancement, et
  « Je ne sais pas encore » ne demande rien.
- **4.2, fonctionnalité minimale** : la présentation fait jouer une vraie
  question de la banque, avec sa correction. Elle ne remplace aucun écran et
  se passe d'un tap (« Passer », Échap sur Mac).
- **2.3.12, nouveautés** : `ios/nouveautes.txt` décrit ce qu'on voit, sans
  nom de chantier. `verifier-fiche` vert (« plus de 600 questions »).

## Vu au simulateur (6 décembre)

iPhone 17 Pro (iOS 26.5), iPhone SE 3 (iOS 17.5), iPad A16 (iOS 26.5) : les
cinq étapes, réponse juste et réponse fausse, date posée (rappels dans
`PendingNotifications.plist`) ou laissée, « Commencer la première leçon » puis
retour à l'accueil sans présentation, « Aller à l'accueil », second lancement
sans présentation. Dynamic Type au plus grand sur SE et mouvement réduit.

## Non vu

VoiceOver, clavier et menus de l'app Mac (tests jsdom seulement). La
présentation vaut aussi pour l'app Mac, qui ne part qu'à la main.

## Ménage

- Au plus grand Dynamic Type sur un iPhone SE, le corps d'une étape ne garde
  qu'environ 170 points de haut entre le haut et le bouton : tout se lit en
  défilant, mais c'est serré.
- Sous iOS 17, toucher le champ de date y pose aussitôt le jour même, ce qui
  déclenche la demande de notifications par-dessus le calendrier. Les Réglages
  font de même depuis toujours ; à reprendre aux deux endroits si on veut
  attendre la fermeture du calendrier.
