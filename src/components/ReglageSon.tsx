import { useEffect, useState } from 'react';
import { jouer, reglerSon, sonActif } from '../lib/son';
import { surMac } from '../lib/cible';

/**
 * L'interrupteur des sons de l'app, sur l'écran des réglages.
 *
 * Une vraie case à cocher sous le rôle `switch` : VoiceOver dit « Jouer les
 * sons, interrupteur, activé », et toute la ligne se touche, 44 pt de haut.
 * La case est cachée à l'œil, pas au lecteur d'écran ; le rail et le curseur
 * sont dessinés à côté.
 *
 * Rallumer joue le son d'une bonne réponse : on entend tout de suite ce
 * qu'on vient d'activer. Couper ne joue rien, évidemment.
 */
export default function ReglageSon() {
  const [actif, setActif] = useState(true);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    setActif(sonActif());
    setPret(true);
  }, []);

  // Rien tant que l'état n'est pas lu : un interrupteur qui bascule seul au
  // chargement ferait douter de ce qu'il enregistre.
  if (!pret) return null;

  function basculer(valeur: boolean) {
    reglerSon(valeur);
    setActif(valeur);
    if (valeur) void jouer('juste');
  }

  return (
    <div className="reglageSon">
      <label className="interrupteur">
        <span className="interrupteur__libelle">Jouer les sons</span>
        <input
          className="interrupteur__case"
          type="checkbox"
          role="switch"
          checked={actif}
          aria-describedby="reglage-son-aide"
          onChange={(e) => basculer(e.target.checked)}
        />
        <span className="interrupteur__rail" aria-hidden="true" />
      </label>
      {/* Un Mac n'a pas de bouton silencieux : la session audio ambiante y
          suit le volume du système, et les sons restent actifs par défaut. */}
      <p id="reglage-son-aide" className="discret">
        {surMac() ? 'Les sons suivent le volume de ton Mac.' : 'Les sons suivent le mode silencieux de ton appareil.'}
      </p>
      <style>{`
        .reglageSon p { margin-top: 0.25rem; }
        .interrupteur {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          /* En très grand texte, l'interrupteur passe sous son libellé au lieu de sortir de l'écran. */
          flex-wrap: wrap;
          gap: 0 1rem;
          min-height: 2.75rem;
          font-weight: 600;
          cursor: pointer;
        }
        .interrupteur__libelle { flex: 1 1 5em; min-width: 0; overflow-wrap: anywhere; }
        .interrupteur__case {
          position: absolute;
          opacity: 0;
          width: 1px;
          height: 1px;
          margin: 0;
        }
        .interrupteur__rail {
          flex: none;
          position: relative;
          width: 3.25rem;
          height: 2rem;
          border: 1px solid var(--filet-fort);
          border-radius: 1rem;
          background: var(--fond-2);
          transition: background var(--transition), border-color var(--transition);
        }
        .interrupteur__rail::before {
          content: '';
          position: absolute;
          top: 0.25rem;
          left: 0.25rem;
          width: 1.375rem;
          height: 1.375rem;
          border-radius: 50%;
          background: var(--filet-fort);
          transition: transform var(--transition), background var(--transition);
        }
        .interrupteur__case:checked + .interrupteur__rail {
          background: var(--action);
          border-color: var(--action);
        }
        .interrupteur__case:checked + .interrupteur__rail::before {
          background: var(--sur-action);
          transform: translateX(1.25rem);
        }
        .interrupteur__case:focus-visible + .interrupteur__rail {
          outline: 2px solid var(--anneau);
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .interrupteur__rail, .interrupteur__rail::before { transition: none; }
        }
      `}</style>
    </div>
  );
}
