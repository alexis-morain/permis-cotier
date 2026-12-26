import type { Etat } from '../../lib/progression';
import { rienAExporter } from '../../lib/transfert';
import { useTransfert } from '../useTransfert';
import Alerte from './Alerte';

interface Props {
  etat: Etat;
  /** La progression vient d'être remplacée : l'écran relit tout. */
  surImport: () => void;
}

/** Exporter et importer sa progression, dans les Réglages de l'app : deux cellules et une alerte. */
export default function Emporter({ etat, surImport }: Props) {
  const t = useTransfert(surImport);

  return (
    <section aria-labelledby="reglages-emporter">
      <h2 id="reglages-emporter" className="reglagesApp__titre">Changer d’appareil</h2>
      <ul className="cellules">
        {!rienAExporter(etat) && (
          <li>
            <button type="button" className="cellules__ligne reglagesApp__bouton" onClick={t.exporter}>
              Exporter ma progression
            </button>
          </li>
        )}
        <li>
          <button ref={t.importer} type="button" className="cellules__ligne reglagesApp__bouton" onClick={t.ouvrir}>
            Importer un fichier
          </button>
        </li>
      </ul>
      <input {...t.champ} />
      <p className="reglagesApp__pied">
        Exporte ici, importe là-bas, dans l’app ou sur le site. Le fichier contient tes réponses,
        ton prénom et ta date d’examen.
      </p>
      <p className="reglagesApp__pied" role="status">{t.message}</p>
      {t.comparaison && (
        <Alerte
          titre="Remplacer ta progression ?"
          message={`${t.comparaison.fichier}\n${t.comparaison.ici}\nCe qui est ici sera perdu.`}
          confirmer="Remplacer"
          surAnnuler={t.annuler}
          surConfirmer={t.confirmer}
        />
      )}
    </section>
  );
}
