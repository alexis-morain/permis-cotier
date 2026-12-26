import { APRES } from '../../lib/regle-du-jour';
import type { Plan } from '../../lib/plan';

/**
 * Le jour J, puis « Alors, reçu ? » pendant un mois : ce qui remplace le geste
 * du jour, sur la Fiche comme sur l'accueil de l'app, qui prêtent leurs classes.
 *
 * Aucun `data-mesure` ici : la réponse du candidat ne part pas, même comptée.
 */
export default function JourEpreuve({
  moment,
  poserUneDate = '/parametres',
  accueil = false,
}: {
  moment: 'jourJ' | 'apres';
  /** Où se change la date : les Réglages de l'app, ou le champ de la fiche du site. */
  poserUneDate?: string;
  accueil?: boolean;
}) {
  const ligne = accueil ? 'accueilApp__ligne' : undefined;
  const bouton = accueil ? ' accueilApp__bouton' : '';
  return (
    <section className={accueil ? 'accueilApp__tete' : 'fiche__plan'} aria-labelledby="epreuve-titre">
      <h2 id="epreuve-titre" className={accueil ? 'accueilApp__titre' : undefined}>
        {moment === 'jourJ' ? 'C’est aujourd’hui' : APRES.titre}
      </h2>
      {moment === 'jourJ' ? (
        <>
          <p className={ligne}>Avant de partir :</p>
          <ul className="epreuve__liste">
            <li>ta pièce d’identité, vérifiée avant l’épreuve ;</li>
            <li>ta convocation, si tu en as reçu une ;</li>
            <li>l’heure et l’adresse ;</li>
            <li>le trajet, avec de la marge.</li>
          </ul>
          <p className={ligne}>Relis une fiche si tu veux. Bon vent.</p>
          <p className="jeu__actions">
            <a className={`bouton bouton--principal${bouton}`} href="/fiches-revision">Ouvrir les fiches</a>
          </p>
        </>
      ) : (
        <>
          <p className={ligne}>{APRES.phrase}</p>
          <p className="jeu__actions">
            <a className={`bouton bouton--principal${bouton}`} href={APRES.oui.href}>{APRES.oui.texte}</a>
            <a className={`bouton${bouton}`} href={poserUneDate}>{APRES.non}</a>
          </p>
        </>
      )}
    </section>
  );
}

/** La veille d'un recalé : de quoi relire sans jouer. */
export function ARelire({ aRelire, classe }: { aRelire: NonNullable<Plan['aRelire']>; classe?: string }) {
  return (
    <p className={classe}>
      À relire aussi{'\u00a0'}: <a href={aRelire.href}>le mémo «{'\u00a0'}{aRelire.nom}{'\u00a0'}»</a> et{' '}
      <a href="/fiches-revision">les fiches de révision</a>.
    </p>
  );
}
