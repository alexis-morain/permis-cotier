import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { aujourdhui, charger } from '../lib/progression';
import {
  TAILLE_MAX,
  fichierDeProgression,
  lireFichier,
  phraseRefus,
  phraseResume,
  phraseSortie,
  remplacer,
  sortir,
  type Lu,
} from '../lib/transfert';

/**
 * Exporter sa progression, en importer une autre : les gestes, sans la forme.
 * La Fiche du site (`profil/Emporter`) et les Réglages de l'app
 * (`reglages/Emporter`) les dessinent chacun à leur manière.
 *
 * Un fichier accepté n'écrit rien : il attend dans `comparaison`, qui dit ce
 * qu'il apporte et ce qu'il remplace, jusqu'à `confirmer`. `message` se rend
 * dans une zone `status` toujours présente. Après `annuler` comme après
 * `confirmer`, le focus revient au bouton `importer`.
 */
export function useTransfert(surImport: () => void) {
  const [message, setMessage] = useState('');
  const [lu, setLu] = useState<Lu | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const importer = useRef<HTMLButtonElement>(null);
  const rendreLeFocus = useRef(false);

  // La confirmation vient de se refermer : sans ceci, le focus tombait sur `body`.
  useEffect(() => {
    if (lu || !rendreLeFocus.current) return;
    rendreLeFocus.current = false;
    importer.current?.focus();
  }, [lu]);

  function fermer() {
    rendreLeFocus.current = true;
    setLu(null);
  }

  return {
    message,
    comparaison: lu && {
      fichier: `Dans le fichier : ${phraseResume(lu.etat)}`,
      ici: `Ici : ${phraseResume(charger())}`,
    },
    importer,
    ouvrir: () => champ.current?.click(),
    /** Les propriétés du `<input>` caché que `ouvrir` déclenche. */
    champ: {
      ref: champ,
      type: 'file',
      accept: '.json,.txt,application/json,text/plain',
      hidden: true,
      onChange: async (e: ChangeEvent<HTMLInputElement>) => {
        const fichier = e.target.files?.[0];
        if (!fichier) return;
        setMessage('');
        const contenu = fichier.size > TAILLE_MAX ? '' : await fichier.text().catch(() => '');
        // Le même fichier, choisi deux fois de suite, doit se relire.
        if (champ.current) champ.current.value = '';
        const resultat = lireFichier(contenu);
        if (resultat.ok) setLu(resultat);
        else setMessage(phraseRefus(resultat.raison));
      },
    },
    exporter: async () => {
      setMessage('');
      const fichier = fichierDeProgression(aujourdhui());
      setMessage(phraseSortie(await sortir(fichier), fichier.nom));
    },
    annuler: fermer,
    confirmer: () => {
      if (!lu) return;
      const fait = remplacer(lu);
      setMessage(fait ? 'Progression importée.' : 'L’import n’a pas marché : la mémoire est pleine ou bloquée. Rien n’a changé.');
      fermer();
      if (fait) surImport();
    },
  };
}
