import { Fragment } from 'react';
import type { Etat } from '../../lib/progression';
import { rienAExporter } from '../../lib/transfert';
import { useTransfert } from '../useTransfert';

interface Props {
  etat: Etat;
  /** La progression vient d'être remplacée : la fiche relit tout. */
  surImport: () => void;
}

/** Exporter et importer sa progression, dans les réglages de la Fiche du site. */
export default function Emporter({ etat, surImport }: Props) {
  const t = useTransfert(surImport);

  return (
    <div className="reglage" id="emporter">
      <dt className="reglage__titre">Changer d’appareil</dt>
      <dd>
        {/* Deux clés : sans elles, React change « Exporter » en « Annuler » sur place, et `autoFocus` ne joue pas. */}
        {t.comparaison ? (
          <Fragment key="comparaison">
            <div id="emporter-compare">
              <p>{t.comparaison.fichier}</p>
              <p>{t.comparaison.ici}</p>
              <p>L’import remplace tout ce qui est ici.</p>
            </div>
            <div className="jeu__actions">
              <button className="bouton" type="button" aria-describedby="emporter-compare" onClick={t.annuler} autoFocus>
                Annuler
              </button>
              <button className="bouton bouton--danger" type="button" onClick={t.confirmer}>
                Oui, tout remplacer
              </button>
            </div>
          </Fragment>
        ) : (
          <Fragment key="gestes">
            <p>
              Exporte ici, importe là-bas, sur le site ou dans l’app. Le fichier contient tes réponses,
              ton prénom et ta date d’examen.
            </p>
            <div className="jeu__actions">
              {!rienAExporter(etat) && (
                <button className="bouton" type="button" onClick={t.exporter}>
                  Exporter ma progression
                </button>
              )}
              <button ref={t.importer} className="bouton" type="button" onClick={t.ouvrir}>
                Importer un fichier
              </button>
            </div>
          </Fragment>
        )}
        <input {...t.champ} />
        <p className="emporter__message" role="status">{t.message}</p>
      </dd>
    </div>
  );
}
