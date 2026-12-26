/**
 * Les gestes de navigation de l'écran de jeu qui ne sont pas des effets de
 * la série (`effets.ts`) : le gel du chrono pendant la feuille d'arrêt,
 * « Refaire un examen », la retouche de l'onglet sur un verdict.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { creerSession, reduire } from '../../lib/session';
import type { Action, Mode, Session } from '../../lib/session';
import { aleaSeme, tirerExamen } from '../../lib/quiz';
import { charger } from '../../lib/progression';
import type { Etat } from '../../lib/progression';
import type { QuestionAffichable } from '../../lib/banque';
import type { BadgeAnnonce } from '../../lib/badges-geste';
import { defilerSec } from '../../lib/defilement';
import { EVENEMENT_RETOUCHE } from '../../lib/retouche';

/**
 * Le temps ne s'arrête pas devant la feuille d'arrêt : l'horloge murale court,
 * aucun temps n'est rendu. Seule la question ne change pas sous la feuille :
 * le chrono diffère `echu` tant qu'elle est ouverte (`differe`). À « Continuer
 * l'examen », si l'échéance est passée entre-temps, on passe tout de suite à
 * la question suivante, la réponse cochée comptant comme à l'échéance.
 */
export function useEcheanceDifferee(mode: Mode, arretDemande: boolean, echeance: number | null, echoir: () => void): boolean {
  const differe = mode === 'examen' && arretDemande;
  const avant = useRef(differe);
  useEffect(() => {
    if (avant.current && !differe && echeance !== null && Date.now() >= echeance) echoir();
    avant.current = differe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [differe]);
  return differe;
}

interface Refaire {
  mode: Mode;
  questions: QuestionAffichable[];
  session: Session;
  envoyer: (action: Action | { type: 'restaurer'; session: Session }) => void;
  journalEcrit: MutableRefObject<number>;
  setGagnes: Dispatch<SetStateAction<BadgeAnnonce[]>>;
  setVisuelAbsent: Dispatch<SetStateAction<string | null>>;
  setDepart: Dispatch<SetStateAction<Etat>>;
}

/**
 * « Refaire un examen » : quarante autres questions, lancées tout de suite.
 * L'écran des règles, l'élève vient de le lire. Même geste que « Encore 10 » :
 * le journal repart de zéro.
 *
 * Et la retouche de l'onglet Examen sur un verdict, qui ramène aux règles
 * comme la retouche d'un onglet ramène partout ailleurs à sa racine : le
 * verdict n'est pas dans l'historique, la coquille le dit par `app:retouche`.
 */
export function useRefaireEtRetoucher({ mode, questions, session, envoyer, journalEcrit, setGagnes, setVisuelAbsent, setDepart }: Refaire) {
  const refaireExamen = useCallback(() => {
    journalEcrit.current = 0;
    setGagnes([]);
    setVisuelAbsent(null);
    const maintenant = Date.now();
    envoyer({
      type: 'restaurer',
      session: reduire(creerSession('examen', tirerExamen(questions, charger().questions, aleaSeme(maintenant >>> 0))), {
        type: 'commencer',
        maintenant,
      }),
    });
    defilerSec(0);
  }, [questions, envoyer, journalEcrit, setGagnes, setVisuelAbsent]);

  const surVerdict = session.phase === 'resultat';
  useEffect(() => {
    if (mode !== 'examen' || !surVerdict) return;
    const retourner = () => {
      journalEcrit.current = 0;
      setGagnes([]);
      const etat = charger();
      setDepart(etat);
      envoyer({ type: 'restaurer', session: creerSession('examen', tirerExamen(questions, etat.questions, aleaSeme(Date.now() >>> 0))) });
      defilerSec(0);
    };
    window.addEventListener(EVENEMENT_RETOUCHE, retourner);
    return () => window.removeEventListener(EVENEMENT_RETOUCHE, retourner);
  }, [mode, surVerdict, questions, envoyer, journalEcrit, setGagnes, setDepart]);

  return { refaireExamen };
}
