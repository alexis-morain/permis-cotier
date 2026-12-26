import { dateLisible } from '../../lib/jour';
import { phraseDuJour, type Plan } from '../../lib/plan';
import { ARelire } from './JourEpreuve';

/**
 * « D'ici ton épreuve » : le compte à rebours, le conseil du plan, la part du
 * jour, trois lignes au plus. Le bouton, juste après, est celui de la Fiche.
 * La veille, le plan ne parle que si le dernier examen blanc est recalé.
 */
export default function PlanEpreuve({ plan, date }: { plan: Plan; date: string }) {
  return (
    <section className="fiche__plan" aria-labelledby="plan-titre">
      <h2 id="plan-titre">D’ici ton épreuve</h2>
      {plan.jours === 1 ? (
        <>
          <p><b>Examen demain.</b> {plan.phrase ?? 'Deux examens blancs ce soir, puis dors.'}</p>
          {plan.aRelire && <ARelire aRelire={plan.aRelire} />}
        </>
      ) : (
        <>
          <p><b>Examen dans {plan.jours} jours</b>, le {dateLisible(date)}.</p>
          <p>{plan.phrase}</p>
          <p>{phraseDuJour(plan)}</p>
        </>
      )}
    </section>
  );
}
