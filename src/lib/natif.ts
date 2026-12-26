import { POUR_APP } from './cible';
import { avecGreffon } from './greffons';
import { jouer } from './son';
import type { Son } from './son';
import { EVENEMENT_DATE_EXAMEN } from './progression';
import { aujourdhui } from './jour';
import { lireEtat, marquerDemandee, noteDue } from './evaluation';
import { charger } from './progression';
import {
  EVENEMENT_RAPPEL_REVISION,
  ID_RAPPEL_REVISION,
  annoncerRappelRevision,
  prochainRappel,
  rappelActif,
  textesDuRappel,
} from './rappel-revision';
import { PROGRESSION_CHANGEE } from './vivant';
import { produitsAffichables, type EtatAchat, type ProduitPourboire } from './pourboire';

/**
 * Ce que l'app sait faire et que le site ne sait pas.
 *
 * Une seule règle ici : `POUR_APP` est une constante figée à la construction,
 * et chaque fonction commence par la tester avant un `import()` dynamique. Sur
 * le site, la branche est morte et Rollup l'ôte avec les paquets Capacitor
 * qu'elle référence : rien n'entre dans le bundle web. Dans la coquille, le
 * greffon n'est chargé qu'au premier usage.
 *
 * Les gestes qu'on lance sans attendre de réponse (`vibrer`,
 * `programmerRappels`, `modeConcentration`) ne sont pas `async` : ils rendent
 * `undefined` sur le site, et la promesse de leur version app sinon. Rollup ne
 * retire pas l'appel d'une fonction `async`, même vide ; il retire celui d'une
 * fonction qui ne fait que `return`. C'est ce qui garde ce module entier hors
 * du site, et aucun état au niveau du module ne doit l'y ramener.
 *
 * Rien de ce qui suit n'est indispensable au jeu. Une permission refusée, un
 * greffon absent, un simulateur sans moteur haptique : on ne montre jamais
 * d'erreur, on ne fait simplement rien. Un examen ne s'interrompt pas parce
 * qu'une vibration a échoué.
 */

/**
 * Le retour d'un geste : la vibration, et le son du même nom (`son.ts`), que
 * le réglage peut couper. Cocher, corriger, finir une leçon, une série, un
 * examen blanc : chaque écran n'a qu'un appel à faire.
 */
export function vibrer(genre: Son): Promise<void> | undefined {
  if (!POUR_APP) return;
  return vibrerDansLApp(genre);
}

async function vibrerDansLApp(genre: Son): Promise<void> {
  void jouer(genre);
  // Une série ou un examen vient de s'écrire : les échéances ont bougé.
  if (genre === 'fin-serie' || genre === 'reussi' || genre === 'echoue') annoncerRappelRevision();
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (genre === 'choix') {
      // Cocher une case : une impulsion légère, pas un verdict.
      await Haptics.impact({ style: ImpactStyle.Light });
      return;
    }
    const echec = genre === 'faux' || genre === 'echoue';
    await Haptics.notification({
      type: echec ? NotificationType.Error : NotificationType.Success,
    });
  } catch {
    // Pas de moteur haptique, ou l'utilisateur l'a coupé. Sans conséquence.
  }
}

/**
 * Le partage natif, sur l'écran de résultat. `ancre`, le bouton cliqué : sur
 * Mac, la feuille de partage est une bulle qui pointe dessus (`PartageMacPlugin`
 * reçoit sa place en pixels CSS) ; l'iPhone ignore la clé.
 */
export async function partager(titre: string, texte: string, url?: string, ancre?: Element): Promise<boolean> {
  if (!POUR_APP) return false;
  try {
    const { Share } = await import('@capacitor/share');
    if (!(await Share.canShare()).value) return false;
    const options = { title: titre, text: texte, url, dialogTitle: titre };
    if (ancre) {
      const { x, y, width, height } = ancre.getBoundingClientRect();
      Object.assign(options, { ancre: { x, y, largeur: width, hauteur: height } });
    }
    await Share.share(options);
    return true;
  } catch {
    // Feuille de partage refermée sans rien choisir : ce n'est pas une erreur.
    return false;
  }
}

/**
 * Les rappels avant l'épreuve, la seule fonction que le web ne rend pas sur
 * iOS et celle qui justifie honnêtement l'existence de l'app.
 *
 * Quatre rappels, adossés à la date que le candidat pose dans la Fiche ou le
 * questionnaire de départ : J-7, J-3, J-1 et le matin même. (L'accueil du
 * site l'annonce aussi, mais personne n'écoute hors de la coquille.) Chacun à neuf heures — un rappel de révision
 * qui tombe à trois heures du matin se fait couper les notifications.
 *
 * Les identifiants sont fixes : reprogrammer efface les précédents plutôt que
 * de les empiler. Changer de date deux fois ne donne pas huit rappels.
 */
const RAPPELS = [
  { jours: 7, id: 1707, titre: 'Ton examen est dans une semaine', corps: 'Un examen blanc de quarante questions prend un petit quart d’heure.' },
  { jours: 3, id: 1703, titre: 'Plus que trois jours', corps: 'Un examen blanc par jour d’ici là, et tes erreurs entre deux.' },
  { jours: 1, id: 1701, titre: 'C’est demain', corps: 'Un dernier examen blanc ce soir, et au lit.' },
  { jours: 0, id: 1700, titre: 'C’est aujourd’hui', corps: 'Bonne épreuve. Tu as révisé pour ça.' },
];

export function programmerRappels(dateExamen: string | null): Promise<void> | undefined {
  if (!POUR_APP) return;
  return programmerDansLApp(dateExamen);
}

/**
 * La coquille écoute la date : la Fiche, le questionnaire de départ et
 * l'accueil du site l'annoncent par `annoncerDateExamen()` (`progression.ts`)
 * sans rien importer d'ici, et ce seul écouteur, posé une fois par webview
 * depuis `Coquille.astro`, arme ou tait les rappels. Rend de quoi débrancher.
 */
export function armerLesRappelsSurLaDate(): () => void {
  if (!POUR_APP) return () => {};
  // Les annonces se suivent dans l'ordre : le sélecteur de date d'iOS en
  // envoie une par cran, et une date posée puis effacée aussitôt ne doit pas
  // laisser le `schedule` de la première arriver après le `cancel` de la
  // seconde. Chaque programmation attend la précédente.
  let file: Promise<void> = Promise.resolve();
  const ecouter = (evenement: Event) => {
    const date = (evenement as CustomEvent<string | null>).detail ?? null;
    file = file.then(() => programmerDansLApp(date));
  };
  window.addEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
  return () => window.removeEventListener(EVENEMENT_DATE_EXAMEN, ecouter);
}

async function programmerDansLApp(dateExamen: string | null): Promise<void> {
  const idsRappels = RAPPELS.map((r) => r.id);
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    // On efface d'abord, toujours : une date retirée doit taire les rappels.
    const enAttente = await LocalNotifications.getPending();
    const aAnnuler = enAttente.notifications.filter((n) => idsRappels.includes(n.id));
    if (aAnnuler.length > 0) await LocalNotifications.cancel({ notifications: aAnnuler });

    if (!dateExamen) return;

    // La permission ne se demande qu'ici : au moment où le candidat vient de
    // poser sa date, donc où l'app peut dire à quoi elle sert. Demander au
    // premier lancement, sans raison visible, se fait refuser.
    const etat = await LocalNotifications.checkPermissions();
    if (etat.display !== 'granted') {
      const demande = await LocalNotifications.requestPermissions();
      if (demande.display !== 'granted') return;
    }

    const jour = new Date(`${dateExamen}T09:00:00`);
    if (Number.isNaN(jour.getTime())) return;

    const maintenant = Date.now();
    const aPoser = RAPPELS.map((rappel) => {
      const quand = new Date(jour);
      quand.setDate(quand.getDate() - rappel.jours);
      return { rappel, quand };
    })
      // Un rappel dont l'heure est passée ne se programme pas : iOS le
      // délivrerait immédiatement, ce qui n'a aucun sens.
      .filter(({ quand }) => quand.getTime() > maintenant)
      .map(({ rappel, quand }) => ({
        id: rappel.id,
        title: rappel.titre,
        body: rappel.corps,
        schedule: { at: quand, allowWhileIdle: true },
      }));

    if (aPoser.length > 0) await LocalNotifications.schedule({ notifications: aPoser });
  } catch {
    // Greffon absent, permission révoquée entre-temps : sans conséquence.
  }
}

/**
 * Le rappel des questions à revoir (`rappel-revision.ts`) : UNE notification
 * à 18 h, le jour où cinq questions au moins sont dues. Reprogrammée à chaque
 * ouverture de l'app, retour au premier plan, changement d'onglet, fin de
 * série ou d'examen, et quand le réglage bouge : on annule toujours, puis on
 * repose. Coupée, ou sans rien à revoir, elle n'existe pas.
 *
 * La permission n'est demandée qu'au geste d'activation du réglage
 * (`demander`), jamais à l'ouverture : refusée, le rappel ne part simplement
 * pas. Rend de quoi débrancher.
 */
export function armerLeRappelDeRevision(): () => void {
  if (!POUR_APP) return () => {};
  let file: Promise<void> = Promise.resolve();
  const reprogrammer = (demander: boolean) => {
    file = file.then(() => reprogrammerDansLApp(demander));
  };
  const surReglage = (evenement: Event) => reprogrammer((evenement as CustomEvent<boolean>).detail === true);
  const surChangement = () => reprogrammer(false);
  window.addEventListener(EVENEMENT_RAPPEL_REVISION, surReglage);
  window.addEventListener(PROGRESSION_CHANGEE, surChangement);
  const retirer = surRetourAuPremierPlan(surChangement);
  surChangement();
  return () => {
    window.removeEventListener(EVENEMENT_RAPPEL_REVISION, surReglage);
    window.removeEventListener(PROGRESSION_CHANGEE, surChangement);
    retirer();
  };
}

async function reprogrammerDansLApp(demander: boolean): Promise<void> {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: ID_RAPPEL_REVISION }] });
    if (!rappelActif()) return;

    // À l'activation, la permission se demande tout de suite, même sans rien
    // à revoir encore : c'est là que la personne voit à quoi elle sert.
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      if (!demander) return;
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return;
    }

    const etat = charger();
    const rappel = prochainRappel(etat.questions, new Date(), aujourdhui(), etat.profil.rythme ?? undefined);
    if (!rappel) return;

    const { title, body } = textesDuRappel(rappel.nombre);
    await LocalNotifications.schedule({
      notifications: [
        { id: ID_RAPPEL_REVISION, title, body, schedule: { at: rappel.quand, allowWhileIdle: true } },
      ],
    });
  } catch {
    // Greffon absent, permission révoquée entre-temps : sans conséquence.
  }
}

/**
 * Le retour au premier plan.
 *
 * Le chrono d'examen est une horloge murale — `session.ts` compare des
 * millisecondes, il ne compte pas les battements — mais l'affichage, lui, vient
 * d'un `setInterval` qu'une app suspendue gèle tout net, là où un onglet caché
 * n'était qu'étranglé. Sans ce signal, on revient sur un chrono figé à la
 * seconde où l'app est partie, alors que le temps a couru.
 *
 * Rend la fonction qui débranche l'écoute.
 */
export function surRetourAuPremierPlan(faire: () => void): () => void {
  if (!POUR_APP) return () => {};
  let debrancher: (() => void) | undefined;
  let vivant = true;

  void (async () => {
    try {
      const { App } = await import('@capacitor/app');
      const abonnement = await App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) faire();
      });
      if (vivant) debrancher = () => void abonnement.remove();
      else void abonnement.remove();
    } catch {
      // Greffon absent : le `visibilitychange` du web reste branché à côté.
    }
  })();

  return () => {
    vivant = false;
    debrancher?.();
  };
}

/**
 * Le plein écran de l'épreuve.
 *
 * Une série qui commence cache la barre d'onglets native ; le résultat ou
 * l'arrêt la ramène. C'est le geste d'une app d'apprentissage : pendant les
 * vingt secondes d'une question, rien d'autre à l'écran. Le greffon `Ecran`
 * est écrit dans la coquille (`ios/App/App/EcranPlugin.swift`), une méthode,
 * `pleinEcran({ actif, examen })`. Absent, rien ne se passe.
 *
 * `examen` dit au Mac quelles commandes du menu « Examen » s'appliquent :
 * « Passer la question » n'existe qu'en examen blanc.
 */
export function modeConcentration(actif: boolean, examen = false): Promise<void> | undefined {
  if (!POUR_APP) return;
  return concentrerDansLApp(actif, examen);
}

async function concentrerDansLApp(actif: boolean, examen: boolean): Promise<void> {
  try {
    await avecGreffon('Ecran', (g) => g.pleinEcran({ actif, examen }));
  } catch {
    // Greffon absent, ou coquille d'une autre version : la barre reste.
  }
}

/**
 * Les adresses de départ des cinq onglets de la coquille, dans l'ordre de
 * `BarreOnglets.swift`. Un test du dépôt tient les deux listes ensemble.
 */
export const RACINES_DES_ONGLETS = ['/accueil', '/cours', '/examen', '/entrainement', '/profil'] as const;

/**
 * La racine d'onglet que vise un lien, ou `null`. Seule la racine nue compte :
 * `/profil/erreurs` ou `/examen?…` restent dans l'onglet où on les ouvre.
 */
export function ongletVise(url: URL): string | null {
  if (url.search || url.hash) return null;
  const chemin = url.pathname.replace(/\/(index\.html)?$/, '');
  return (RACINES_DES_ONGLETS as readonly string[]).includes(chemin) ? chemin : null;
}

/**
 * Un lien vers la racine d'un autre onglet : la coquille bascule d'onglet,
 * au lieu d'ouvrir l'écran sous l'onglet courant. « Faire un examen blanc »
 * depuis l'Accueil ouvre donc l'onglet Examen, et la barre dit où l'on est
 * (audit du 14 octobre, P2-1).
 *
 * Rend `false` quand rien n'a basculé — site, greffon absent, ou lien vers
 * l'onglet courant — pour que l'appelant navigue comme avant.
 */
export async function basculerVersLOnglet(chemin: string): Promise<boolean> {
  if (!POUR_APP) return false;
  let bascule = false;
  try {
    await avecGreffon('Ecran', async (g) => {
      bascule = (await g.onglet({ chemin })).bascule === true;
    });
  } catch {
    return false;
  }
  return bascule;
}

/**
 * Un lien vers un autre site : Légifrance, GitHub, Wikimedia, une licence.
 *
 * Dans l'app, il s'ouvre dans Safari intégré, par-dessus l'écran, et un geste
 * le referme. Ouvert dans la webview de l'onglet, il remplacerait l'app par
 * le site d'un autre, sans barre d'adresse ni moyen propre d'en revenir.
 *
 * Rend `false` quand rien ne s'est ouvert, pour que l'appelant se rabatte sur
 * le navigateur.
 */
export async function ouvrirDehors(url: string): Promise<boolean> {
  if (!POUR_APP) return false;
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url, presentationStyle: 'popover' });
    return true;
  } catch {
    return false;
  }
}

/**
 * La fenêtre de note d'Apple, si elle n'a été demandée ni depuis moins de 120
 * jours ni dans la même version majeure. À n'appeler qu'au verdict d'un examen
 * blanc reçu, jamais en pleine épreuve ni sur un échec. Le système plafonne de
 * toute façon à trois affichages par an et peut ne rien montrer : on compte la
 * demande, pas l'affichage.
 */
export function proposerLaNote(): Promise<void> | undefined {
  if (!POUR_APP) return;
  return proposerDansLApp();
}

async function proposerDansLApp(): Promise<void> {
  try {
    const { App } = await import('@capacitor/app');
    const majeure = Number.parseInt((await App.getInfo()).version, 10) || 0;
    if (!noteDue(lireEtat(), aujourdhui(), majeure)) return;
    marquerDemandee(aujourdhui(), majeure);
    await avecGreffon('Note', (g) => g.demander());
  } catch {
    // Greffon absent, coquille plus ancienne : pas de fenêtre, et c'est tout.
  }
}

/**
 * Le pourboire de la Fiche (`pourboire.ts`). `produitsPourboire` rend ce qui
 * est en vente, ou une liste vide (produits pas encore approuvés, pas de
 * réseau, greffon absent) : l'écran cache alors tout le bloc, sans erreur.
 * Sur le site : `undefined`.
 */
export function produitsPourboire(): Promise<ProduitPourboire[]> | undefined {
  if (!POUR_APP) return;
  return produitsDansLApp();
}

async function produitsDansLApp(): Promise<ProduitPourboire[]> {
  let brut: unknown = null;
  try {
    await avecGreffon('Pourboire', async (g) => {
      brut = (await g.produits())?.produits;
    });
  } catch {
    return [];
  }
  return produitsAffichables(brut);
}

/** Lance l'achat de `id` : la feuille de paiement d'Apple. Jamais d'exception. */
export function acheterPourboire(id: string): Promise<EtatAchat> | undefined {
  if (!POUR_APP) return;
  return acheterDansLApp(id);
}

const ETATS: readonly EtatAchat[] = ['achete', 'annule', 'en-attente', 'echec'];

async function acheterDansLApp(id: string): Promise<EtatAchat> {
  let etat: unknown = 'echec';
  try {
    await avecGreffon('Pourboire', async (g) => {
      etat = (await g.acheter({ id }))?.etat;
    });
  } catch {
    return 'echec';
  }
  return ETATS.find((e) => e === etat) ?? 'echec';
}
