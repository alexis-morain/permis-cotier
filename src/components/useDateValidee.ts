import { useEffect, useRef, useState } from 'react';
import { DATE_VALIDEE_A_LA_FERMETURE } from '../lib/date-examen';
import { aujourdhui } from '../lib/progression';

/**
 * Le champ de date d'examen, validé à la fermeture du sélecteur.
 *
 * Dans l'app, le sélecteur de date d'iOS envoie un `change` à chaque cran, et
 * pose la date du jour dès qu'il s'ouvre : enregistrer à chaque `change`
 * demandait l'autorisation des notifications avant que l'élève ait choisi, et
 * gardait une date qu'il n'avait pas voulue (audit d'ergonomie du 22 décembre,
 * D7). Ici le `change` ne fait qu'écrire un brouillon ; la date est enregistrée
 * et annoncée (donc les rappels armés, la permission demandée) quand le champ
 * perd le focus, c'est-à-dire quand le sélecteur se ferme, ou si l'écran se
 * démonte avec un brouillon en main. `min` est le jour même : on ne passe pas
 * l'épreuve hier.
 *
 * Sur le site, rien ne change : pas de coquille à armer, l'écriture suit la frappe.
 */
export function useDateValidee(enregistree: string, valider: (valeur: string) => void) {
  const differe = DATE_VALIDEE_A_LA_FERMETURE;
  const [brouillon, setBrouillon] = useState(enregistree);

  // Une date posée ailleurs (« Effacer la date », « Je ne sais pas encore »,
  // un autre onglet) remplace le brouillon.
  useEffect(() => setBrouillon(enregistree), [enregistree]);

  const etat = useRef({ brouillon, enregistree, valider });
  etat.current = { brouillon, enregistree, valider };

  const min = differe ? aujourdhui() : undefined;
  const retenir = () => {
    const { brouillon: b, enregistree: e, valider: v } = etat.current;
    if (b === e) return;
    // Une date passée (frappée, ou rendue par un champ sans `min`) n'est pas
    // une date d'examen : le champ revient à ce qui était enregistré.
    if (b !== '' && min !== undefined && b < min) setBrouillon(e);
    else v(b);
  };

  // L'écran qui part avec un brouillon non validé (retour, onglet) ne le perd pas.
  useEffect(() => {
    if (!differe) return;
    return () => retenir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [differe]);

  return {
    /** Les propriétés du `<input type="date">`. */
    champ: {
      value: differe ? brouillon : enregistree,
      min,
      // Vide : l'invite « Choisir une date » (CSS), WebKit n'affiche rien d'un champ de date vide.
      'data-vide': differe && brouillon === '' ? '' : undefined,
      onChange: (e: { target: { value: string } }) => {
        if (differe) setBrouillon(e.target.value);
        else valider(e.target.value);
      },
      onBlur: () => {
        if (differe) retenir();
      },
    },
    /** Valide le brouillon tout de suite : l'écran du champ va disparaître. */
    retenir: () => {
      if (differe) retenir();
    },
  };
}
