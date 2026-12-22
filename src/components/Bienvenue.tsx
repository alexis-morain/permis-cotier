import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { QuestionAffichable } from '../lib/affichable';
import type { LeconAccueil } from '../lib/accueil';
import {
  bienvenueVue,
  chapitresDuParcours,
  etapesDeLaPresentation,
  marquerBienvenueVue,
  phraseQuestions,
  suiteDeLaPresentation,
} from '../lib/bienvenue';
import { evenement } from '../lib/mesure';
import { basculerVersLOnglet, modeConcentration } from '../lib/natif';
import { annoncerDateExamen, aujourdhui, charger, sauvegarder } from '../lib/progression';
import { ERREURS_ADMISES, SECONDES_PAR_QUESTION, TAILLE_EXAMEN } from '../lib/quiz';
import { PROGRESSION_CHANGEE } from '../lib/vivant';
import { DemoCours, DemoExamen, mouvementReduit } from './bienvenue/demos';
import { ICONES } from './bienvenue/icones';
import QuestionEssai from './bienvenue/QuestionEssai';
import { useDateValidee } from './useDateValidee';
// Les propositions, le verdict, le score et le pavillon Q sont ceux du jeu : la
// présentation n'en redessine aucun. Cet îlot n'existe que dans la coquille
// (`[ecran].astro` est vidée hors de la cible « app »), ces feuilles n'entrent
// donc pas dans le site.
import './quiz.css';
import './bienvenue.css';

interface Props {
  /** La question de l'étape 3, ou rien : l'étape saute. */
  question: QuestionAffichable | null;
  /** Les leçons dans l'ordre du parcours : les chapitres et la première leçon s'en lisent. */
  lecons: LeconAccueil[];
  /** Les questions publiées : « Plus de 600 » s'en calcule. */
  nbQuestions: number;
  /** Rejouée depuis les Réglages : elle se ferme en revenant en arrière, et ne se range pas une seconde fois. */
  rejoue?: boolean;
}

/**
 * La présentation de l'app, en cinq étapes qu'on balaie du pouce : on est
 * accueilli, on voit le cours, on essaie une vraie question, on voit l'examen
 * blanc, on apprend comment les erreurs reviennent et on dit sa date d'épreuve.
 * Montrée une fois, à tout le monde, aussi à ceux qui ont déjà de la progression
 * (la clé de `bienvenue.ts`) ; rejouable depuis les Réglages (`/bienvenue`).
 *
 * Elle couvre l'écran (`position: fixed`) et cache la barre d'onglets native le
 * temps qu'elle dure, comme une série (`modeConcentration`). Chaque étape est
 * un écran de la piste à défilement aimanté, avec son propre bouton jaune : un
 * seul par écran. Seule l'étape qu'on regarde est atteignable (`inert`) ; le
 * focus passe au titre à chaque changement, qui dit « Étape 2 sur 5 » en
 * caché pour VoiceOver. Les flèches, Échap et Entrée suivent le Mac.
 *
 * Rendu côté client seulement (`client:only`) : la clé se lit au premier rendu.
 */
export default function Bienvenue({ question, lecons, nbQuestions, rejoue = false }: Props) {
  const [ouverte, setOuverte] = useState(() => rejoue || !bienvenueVue());
  const etapes = useMemo(() => etapesDeLaPresentation(question !== null), [question]);
  const total = etapes.length;
  const dernier = total - 1;
  const chapitres = useMemo(() => chapitresDuParcours(lecons), [lecons]);

  const [etape, setEtape] = useState(0);
  const [date, setDate] = useState(() => charger().dateExamen ?? '');
  const [sansDate, setSansDate] = useState(false);
  // La date se valide à la fermeture du sélecteur, pas à chaque cran
  // (`useDateValidee`) ; en quittant la présentation, un brouillon part aussi.
  const { champ: champDate, retenir: retenirLaDate } = useDateValidee(date, (valeur) => poserLaDate(valeur));
  const [reduit] = useState(mouvementReduit);

  const piste = useRef<HTMLDivElement>(null);
  const titres = useRef<Array<HTMLHeadingElement | null>>([]);
  /** L'étape où la piste glisse : tant qu'elle n'y est pas, `onScroll` ne renvoie pas en arrière. */
  const versEtape = useRef<number | null>(null);
  const dejaVues = useRef(new Set<number>());

  // La barre d'onglets native se cache le temps de la présentation, et revient à la fermeture.
  useEffect(() => {
    if (!ouverte) return;
    void modeConcentration(true);
    return () => void modeConcentration(false);
  }, [ouverte]);

  // Chaque étape vue est comptée une fois ; le focus passe à son titre.
  useEffect(() => {
    if (!ouverte) return;
    titres.current[etape]?.focus({ preventScroll: true });
    if (dejaVues.current.has(etape)) return;
    dejaVues.current.add(etape);
    evenement('bienvenue-etape', { etape: etape + 1 });
  }, [ouverte, etape]);

  /** Fermer : range le jour, rend la barre d'onglets, dit à la mesure d'où l'on sort. */
  function conclure(genre: 'passe' | 'fini') {
    retenirLaDate();
    marquerBienvenueVue(aujourdhui());
    void modeConcentration(false);
    if (genre === 'passe') evenement('bienvenue-passe', { etape: etape + 1 });
    else evenement('bienvenue-fini', { date: charger().dateExamen ? 'oui' : 'non' });
  }

  /** Ferme l'îlot sans naviguer : au retour sur l'accueil, rien ne le couvre plus. */
  function refermer(genre: 'passe' | 'fini') {
    conclure(genre);
    setOuverte(false);
    // L'accueil de dessous a lu la progression avant la date qu'on vient de poser.
    window.dispatchEvent(new Event(PROGRESSION_CHANGEE));
  }

  function fermer(genre: 'passe' | 'fini', versLAccueil = false) {
    refermer(genre);
    if (!rejoue) return;
    // Rejouée, la présentation est sa propre page : on rend l'écran d'avant.
    if (history.length > 1) history.back();
    else location.assign('/parametres');
    if (versLAccueil) void basculerVersLOnglet('/accueil');
  }

  function aller(i: number) {
    const cible = Math.min(Math.max(i, 0), dernier);
    if (cible === etape) return;
    setEtape(cible);
    const el = piste.current;
    if (!el) return;
    versEtape.current = cible;
    el.scrollTo({ left: cible * el.clientWidth, behavior: reduit ? 'auto' : 'smooth' });
    // Une glissade qui n'arrive jamais ne doit pas figer le balayage.
    window.setTimeout(() => {
      if (versEtape.current === cible) versEtape.current = null;
    }, 700);
  }

  function surDefilement() {
    const el = piste.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (versEtape.current !== null) {
      if (i === versEtape.current) versEtape.current = null;
      return;
    }
    if (i !== etape && i >= 0 && i <= dernier) setEtape(i);
  }

  // Le Mac : flèches pour changer d'étape, Échap pour passer, Entrée pour le
  // bouton jaune, sauf quand un champ ou un bouton a le focus et la garde.
  useEffect(() => {
    if (!ouverte) return;
    function touche(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const cible = e.target instanceof Element ? e.target : null;
      const dansUnChamp = !!cible?.closest('input, textarea, select, [contenteditable]');
      if (e.key === 'ArrowRight' && !dansUnChamp) aller(etape + 1);
      else if (e.key === 'ArrowLeft' && !dansUnChamp) aller(etape - 1);
      else if (e.key === 'Escape' && etape < dernier) fermer('passe');
      else if (e.key === 'Enter' && !dansUnChamp && !cible?.closest('button, a, summary')) {
        document.querySelector<HTMLElement>('.bienvenue__etape:not([inert]) [data-principal]')?.click();
      }
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  if (!ouverte) return null;

  const titre = (i: number, texte: ReactNode) => (
    <h2
      className="bienvenue__titre"
      tabIndex={-1}
      ref={(el) => {
        titres.current[i] = el;
      }}
    >
      <span className="visuellement-cache">Étape {i + 1} sur {total}. </span>
      {texte}
    </h2>
  );

  function poserLaDate(valeur: string) {
    setDate(valeur);
    setSansDate(valeur === '');
    // Comme les Réglages : le même enregistrement, la même annonce, qui arme les rappels.
    const dateExamen = valeur || null;
    sauvegarder({ ...charger(), dateExamen });
    annoncerDateExamen(dateExamen);
  }

  /** Une étape : son corps qui défile, son pied qui colle. */
  const etapeSimple = (corps: ReactNode, pied: ReactNode) => (
    <>
      <div className="bienvenue__corps">{corps}</div>
      <div className="bienvenue__pied"><div className="bienvenue__pied-interieur">{pied}</div></div>
    </>
  );

  const suivante = (libelle: string) => (
    <button className="bouton bouton--principal bienvenue__principal" type="button" data-principal onClick={() => aller(etape + 1)}>
      {libelle}
    </button>
  );

  const contenu = (nom: string, i: number): ReactNode => {
    switch (nom) {
      case 'bienvenue':
        return etapeSimple(
          <>
            {titre(i, 'Le permis côtier, trois minutes à la fois.')}
            <p className="bienvenue__soustitre">Apprends, entraîne-toi, passe l’examen blanc.</p>
            <ul className="bienvenue__lignes">
              <Ligne icone={ICONES.cours} titre="Un cours en leçons courtes" sous={`${chapitres.length} chapitre${chapitres.length > 1 ? 's' : ''}, un par thème`} />
              <Ligne icone={ICONES.questions} titre={phraseQuestions(nbQuestions)} sous="Chacune cite son texte officiel" />
              <Ligne
                icone={ICONES.examen}
                titre="L’examen blanc du jour J"
                sous={`${TAILLE_EXAMEN} questions, ${SECONDES_PAR_QUESTION} secondes chacune, ${ERREURS_ADMISES} erreurs admises`}
              />
            </ul>
            <p className="bienvenue__gratuit">Gratuit, sans compte, sans publicité, hors ligne.</p>
          </>,
          suivante('Découvrir'),
        );
      case 'cours':
        return etapeSimple(
          <>
            {titre(i, 'Apprends en leçons courtes')}
            <DemoCours chapitres={chapitres} />
            <p className="bienvenue__phrase">Un chapitre par thème, et chaque leçon se termine par une courte vérification.</p>
          </>,
          suivante('Continuer'),
        );
      case 'examen':
        return etapeSimple(
          <>
            {titre(i, 'L’examen blanc, comme le jour J')}
            <DemoExamen actif={etape === i} />
            <p className="bienvenue__phrase">
              {`Plein écran, ${SECONDES_PAR_QUESTION} secondes par question, ${ERREURS_ADMISES} erreurs admises. Le verdict ne tombe qu’à la fin.`}
            </p>
          </>,
          suivante('Continuer'),
        );
      case 'revision': {
        const suite = suiteDeLaPresentation(charger(), lecons);
        const commencer = suite.genre === 'premiere-lecon';
        return etapeSimple(
          <>
            {titre(i, 'Tes erreurs reviennent au bon moment')}
            <p className="bienvenue__phrase">
              Une question ratée revient dès ta prochaine série. À chaque réussite, elle s’éloigne : un jour, trois jours, une semaine, puis trois semaines.
            </p>
            <div className="bienvenue__date">
              <label htmlFor="bienvenue-date" className="bienvenue__etiquette">Quand passes-tu l’épreuve ?</label>
              <input
                id="bienvenue-date"
                className="champ bienvenue__champ"
                type="date"
                {...champDate}
              />
              <button className="bouton bouton--discret bienvenue__inconnue" type="button" onClick={() => poserLaDate('')}>
                Je ne sais pas encore
              </button>
              <p className="bienvenue__note" role={sansDate ? 'status' : undefined}>
                {sansDate
                  ? 'Tu pourras la poser dans les Réglages, quand tu le sauras.'
                  : 'Avec une date, l’app te rappelle une semaine avant, trois jours avant, la veille et le matin même. Rien d’autre.'}
              </p>
            </div>
          </>,
          <>
            {suite.genre === 'premiere-lecon' ? (
              <a
                className="bouton bouton--principal bienvenue__principal"
                href={suite.chemin}
                data-principal
                onClick={() => refermer('fini')}
              >
                Commencer la première leçon
              </a>
            ) : (
              <button className="bouton bouton--principal bienvenue__principal" type="button" data-principal onClick={() => fermer('fini', true)}>
                C’est parti
              </button>
            )}
            {commencer && (
              <button className="bouton bouton--discret bienvenue__second" type="button" onClick={() => fermer('fini', true)}>
                Aller à l’accueil
              </button>
            )}
          </>,
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="bienvenue" role="dialog" aria-modal="true" aria-label="Présentation de l’app">
      <div className="bienvenue__haut">
        <ol className="bienvenue__points" aria-hidden="true">
          {etapes.map((nom, i) => (
            <li key={nom} className={i === etape ? 'bienvenue__point bienvenue__point--actif' : 'bienvenue__point'} />
          ))}
        </ol>
        {etape < dernier && (
          <button className="bienvenue__passer" type="button" onClick={() => fermer('passe')}>
            Passer
          </button>
        )}
      </div>
      <div className="bienvenue__piste" ref={piste} onScroll={surDefilement} onPointerDown={() => { versEtape.current = null; }}>
        {etapes.map((nom, i) => (
          <div
            key={nom}
            className={`bienvenue__etape${i === etape ? ' bienvenue__etape--active' : ''}`}
            role="group"
            aria-roledescription="étape"
            aria-label={`Étape ${i + 1} sur ${total}`}
            inert={i !== etape}
          >
            {nom === 'essai' && question ? (
              <QuestionEssai
                question={question}
                titre={titre(i, 'Essaie une question')}
                actif={i === etape}
                surContinuer={() => aller(etape + 1)}
              />
            ) : (
              contenu(nom, i)
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Une ligne de la première étape : l'icône dans un carré lavis, le titre, sa légende. */
function Ligne({ icone, titre, sous }: { icone: ReactNode; titre: string; sous: string }) {
  return (
    <li className="bienvenue__ligne">
      <span className="bienvenue__ico" aria-hidden="true">{icone}</span>
      <span className="bienvenue__ligne-texte">
        {titre}
        <small className="bienvenue__sous">{sous}</small>
      </span>
    </li>
  );
}
