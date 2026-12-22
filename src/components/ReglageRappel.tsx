import { useEffect, useState } from 'react';
import { SEUIL_RAPPEL, annoncerRappelRevision, rappelActif, reglerRappel } from '../lib/rappel-revision';

/**
 * L'interrupteur du rappel des questions à revoir, coupé par défaut.
 *
 * Même interrupteur que `ReglageSon` : il en emprunte les classes
 * `.interrupteur`, dont la feuille est posée par ce composant, toujours rendu
 * sur la même page des Réglages.
 *
 * L'activer annonce à la coquille de demander l'autorisation des
 * notifications ; la couper annule la notification en attente.
 */
export default function ReglageRappel() {
  const [actif, setActif] = useState(false);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    setActif(rappelActif());
    setPret(true);
  }, []);

  if (!pret) return null;

  function basculer(valeur: boolean) {
    reglerRappel(valeur);
    setActif(valeur);
    annoncerRappelRevision(valeur);
  }

  return (
    <div className="reglageSon">
      <label className="interrupteur">
        <span className="interrupteur__libelle">Me prévenir quand des questions sont à revoir</span>
        <input
          className="interrupteur__case"
          type="checkbox"
          role="switch"
          checked={actif}
          aria-describedby="reglage-rappel-aide"
          onChange={(e) => basculer(e.target.checked)}
        />
        <span className="interrupteur__rail" aria-hidden="true" />
      </label>
      <p id="reglage-rappel-aide" className="discret">
        {`Une notification à 18 h, le jour où ${SEUIL_RAPPEL} questions ou plus sont à revoir. Rien d’autre. Refusée, l’autorisation se rouvre dans les Réglages d’iOS.`}
      </p>
    </div>
  );
}
