import { useEffect, useState } from 'react';
import type { ChapitreDuParcours } from '../../lib/bienvenue';
import { ERREURS_ADMISES, SECONDES_PAR_QUESTION, TAILLE_EXAMEN } from '../../lib/quiz';
import { COCHE } from './icones';

/** `prefers-reduced-motion`, lu une fois : une démo qui bouge seule s'arrête alors sur son état final. */
export function mouvementReduit(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * La mini-démo du parcours : trois chapitres réels, avec le disque et le rail de
 * l'écran Cours. Le premier est fait, le deuxième se remplit (le rail avance,
 * puis le disque se plein et prend sa coche), le troisième attend. L'état
 * sans animation est l'état final, celui que garde `prefers-reduced-motion`.
 * Décorative : le texte de l'étape dit la même chose.
 */
export function DemoCours({ chapitres }: { chapitres: readonly ChapitreDuParcours[] }) {
  return (
    <ol className="demoCours" aria-hidden="true">
      {chapitres.slice(0, 3).map((c, i) => (
        <li key={c.titre} className={`demoCours__rangee${i === 0 ? ' demoCours__rangee--fait' : i === 1 ? ' demoCours__rangee--en-cours' : ''}`}>
          <span className="demoCours__disque">
            <span className="demoCours__numero">{i + 1}</span>
            {i < 2 && <span className="demoCours__plein" />}
            {i < 2 && <span className="demoCours__coche">{COCHE}</span>}
          </span>
          <span className="demoCours__corps">
            <span className="demoCours__titre">{c.titre}</span>
            <span className="demoCours__meta">{c.lecons} leçon{c.lecons > 1 ? 's' : ''}</span>
            <span className="demoCours__rail"><span /></span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Le tic de la démo, en millisecondes : un chiffre par seconde serait trop lent à l'œil. */
const TIC = 700;
const DEPART = 14;
/** Tics passés sur le jeu avant la bascule, puis tics passés sur le résultat avant de reprendre. */
const SUR_LE_JEU = 6;
const SUR_LE_RESULTAT = 6;

/**
 * La mini-démo de l'examen : l'en-tête de l'épreuve (✕, « 12 / 40 », le chrono
 * qui décompte, la jauge fine), puis le score « 36 / 40 » avec l'étiquette
 * « Reçu » et le pavillon Q du résultat. Les deux se succèdent au même endroit,
 * en boucle, tant que l'étape est celle qu'on regarde (`actif`). Le résultat
 * n'est monté qu'à son tour : le pavillon se hisse à chaque passage.
 *
 * Sous `prefers-reduced-motion`, rien ne bouge : l'en-tête puis le résultat, l'un
 * sous l'autre, tels qu'ils finissent. Décorative, pour VoiceOver comme pour
 * la boucle : le texte de l'étape dit la même chose.
 */
export function DemoExamen({ actif }: { actif: boolean }) {
  const [reduit] = useState(mouvementReduit);
  const [tic, setTic] = useState(0);

  useEffect(() => {
    if (!actif || reduit) return;
    setTic(0);
    const id = setInterval(() => setTic((t) => (t + 1) % (SUR_LE_JEU + SUR_LE_RESULTAT)), TIC);
    return () => clearInterval(id);
  }, [actif, reduit]);

  const surLeResultat = reduit || tic >= SUR_LE_JEU;
  const restant = reduit ? SECONDES_PAR_QUESTION : Math.max(DEPART - Math.min(tic, SUR_LE_JEU), 0);

  return (
    <div className={`demoExamen${reduit ? ' demoExamen--fixe' : ''}`} aria-hidden="true">
      <div className={`demoExamen__jeu${surLeResultat && !reduit ? ' demoExamen__jeu--efface' : ''}`}>
        <div className="jeu__entete demoExamen__entete">
          <span className="jeu__croix"><span>✕</span></span>
          <div className="jeu__avancement"><span style={{ transform: `scaleX(${12 / TAILLE_EXAMEN})` }} /></div>
          <span className="jeu__compteur">12 / {TAILLE_EXAMEN}</span>
          <span className={`jeu__chrono display${restant <= 5 ? ' jeu__chrono--urgent' : ''}`}>
            {restant}<span className="discret"> s</span>
          </span>
        </div>
        <p className="demoExamen__legende">Une question, {SECONDES_PAR_QUESTION} secondes.</p>
      </div>
      {surLeResultat && (
        <div className="demoExamen__resultat">
          <div className="resultat--recu">
            <p className="resultat__score">36<small> / {TAILLE_EXAMEN}</small></p>
            <p className="resultat__verdict">
              <span className="etiquette etiquette--juste">Reçu</span>
              <span>{TAILLE_EXAMEN - 36} erreurs sur les {ERREURS_ADMISES} admises.</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
