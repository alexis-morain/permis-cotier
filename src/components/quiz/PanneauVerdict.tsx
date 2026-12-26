import { useRef, type RefObject } from 'react';
import type { QuestionAffichable } from '../../lib/banque';
import type { Action, Mode, Session } from '../../lib/session';
import { POUR_APP } from '../../lib/cible';
import { LienLecon, Signaler, Sources } from './Morceaux';

interface Props {
  mode: Mode;
  session: Session;
  question: QuestionAffichable;
  /** Où ramène la leçon ouverte depuis un verdict raté. */
  retourLecon: string;
  arretDemande: boolean;
  demanderArret: (oui: boolean) => void;
  /** Quitter une série d'entraînement (la croix, après confirmation). */
  sortir: () => void;
  envoyer: (action: Action) => void;
  verdict: RefObject<HTMLDivElement | null>;
  continuer: RefObject<HTMLButtonElement | null>;
}

/**
 * Le verdict, puis la barre d'action, ou la confirmation d'arrêt. Dans l'app
 * ils forment un seul bloc collé au bas de l'écran : le panneau de correction
 * monte au-dessus du bouton « Continuer », sur le même fond.
 */
export default function PanneauVerdict(props: Props) {
  const { mode, session, question, retourLecon, arretDemande, verdict } = props;
  // Dans l'app, le verdict est un mot qui monte avec le panneau ; sur le
  // site, une phrase au-dessus de l'explication.
  const app = POUR_APP;
  const mots = app
    ? { juste: 'Juste', faux: 'Faux', suivante: 'Continuer' }
    : { juste: 'Bonne réponse', faux: 'Raté', suivante: 'Question suivante' };
  return (
    <>
      {session.corrigee && (
        <div
          className={`verdict verdict--${session.juste ? 'juste' : 'fausse'}`}
          ref={verdict}
          role="status"
        >
          <p className="verdict__titre">{session.juste ? mots.juste : mots.faux}</p>
          <p>{question.explication}</p>
          <Sources sources={question.sources} />
          {!session.juste && <LienLecon question={question} retour={retourLecon} />}
          {app && <Signaler id={question.id} />}
        </div>
      )}

      {arretDemande ? <ConfirmationArret {...props} /> : <BarreAction {...props} app={app} suivante={mots.suivante} />}
    </>
  );
}

/**
 * Pendant la confirmation le temps continue de courir, comme à l'épreuve :
 * aucun temps n'est rendu. Seule la question ne change pas sous la feuille
 * (`Quiz`, `differe`) ; si l'échéance tombe feuille ouverte, « Continuer
 * l'examen » passe aussitôt à la question suivante. En entraînement, la même feuille demande de
 * confirmer le départ d'une série entamée.
 */
function ConfirmationArret({ mode, session, demanderArret, sortir, envoyer, continuer }: Props) {
  if (mode === 'entrainement') {
    return (
      <div className="arret" role="group" aria-label="Quitter la série">
        <p className="arret__question">Quitter la série ?</p>
        <p className="discret">
          {session.journal.length > 1
            ? `Tes ${session.journal.length} réponses restent comptées`
            : 'Ta réponse reste comptée'}{' '}
          dans ta progression. Les questions qui restent ne seront pas jouées.
        </p>
        <div className="jeu__actions">
          <button className="bouton bouton--principal" type="button" ref={continuer} onClick={() => demanderArret(false)}>
            Continuer la série
          </button>
          <button className="bouton" type="button" onClick={sortir}>
            Quitter la série
          </button>
        </div>
      </div>
    );
  }
  const restantes = session.questions.length - session.index;
  return (
    <div className="arret" role="group" aria-label="Arrêter l’examen">
      <p className="arret__question">Arrêter l’examen maintenant ?</p>
      <p className="discret">
        {session.index === 0
          ? 'Aucune question n’a encore été validée : tu n’auras pas de résultat.'
          : `Il te reste ${restantes} question${restantes > 1 ? 's' : ''}. Ton résultat portera ${
              session.index === 1
                ? 'sur la seule que tu as jouée'
                : `sur les ${session.index} que tu as jouées`
            }, pas sur ${session.questions.length}.`}
      </p>
      <div className="jeu__actions">
        <button
          className="bouton bouton--principal"
          type="button"
          ref={continuer}
          onClick={() => demanderArret(false)}
        >
          Continuer l’examen
        </button>
        <button className="bouton" type="button" onClick={() => envoyer({ type: 'terminer' })}>
          Arrêter et voir le résultat
        </button>
      </div>
    </div>
  );
}

function BarreAction({ mode, session, question, demanderArret, envoyer, suivante, app }: Props & { suivante: string; app: boolean }) {
  const selection = session.selections[session.index] ?? [];
  /** En examen : le dernier toucher du bouton validait une réponse cochée. */
  const vientDeValider = useRef(false);
  // En examen, rien de coché : « Passer » est le geste permis, pas le geste
  // attendu. Dans l'app, il se tait en secondaire ; le jaune revient avec
  // « Valider et passer ». Le site garde son bouton noir, `Arrêter` à côté.
  const passer = mode === 'examen' && selection.length === 0;
  return (
    <div
      className={`jeu__actions jeu__actions--collant${
        session.corrigee ? (session.juste ? ' jeu__actions--juste' : ' jeu__actions--fausse') : ''
      }`}
    >
      {session.corrigee ? (
        <button
          className="bouton bouton--principal"
          type="button"
          onClick={() => envoyer({ type: 'suivante', maintenant: Date.now() })}
        >
          {suivante}
        </button>
      ) : (
        <button
          className={app && passer ? 'bouton' : 'bouton bouton--principal'}
          type="button"
          disabled={mode === 'entrainement' && selection.length === 0}
          onClick={(e) => {
            // Un double toucher sur « Valider et passer » tombait sur le
            // « Passer » qui prend sa place : la question suivante était
            // perdue sans avoir été lue. `detail` compte les touchers
            // rapprochés ; passer exprès, même vite, reste possible.
            if (mode === 'examen') {
              const doublon = e.detail > 1 && selection.length === 0 && vientDeValider.current;
              vientDeValider.current = selection.length > 0;
              if (doublon) return;
            }
            envoyer({ type: 'valider', maintenant: Date.now() });
          }}
        >
          {/* En examen, rien de coché : le bouton dit ce qu'il fait, il saute
              la question, comptée sans réponse comme au buzzer. */}
          {mode === 'examen' ? (passer ? 'Passer' : 'Valider et passer') : 'Valider'}
        </button>
      )}
      {!app &&
        (mode === 'examen' ? (
          <button className="bouton" type="button" onClick={() => demanderArret(true)}>
            Arrêter
          </button>
        ) : (
          <Signaler id={question.id} />
        ))}
      {/* L'aide clavier ne sert qu'avant la correction, et la feuille la
          cache là où il n'y a pas de clavier. */}
      {!app && !session.corrigee && (
        <p className="jeu__aide">
          <kbd>A</kbd> à <kbd>D</kbd> pour cocher, <kbd>Entrée</kbd> pour valider
        </p>
      )}
    </div>
  );
}
