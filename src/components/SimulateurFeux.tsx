import { useState } from 'react';
import {
  GROUPES,
  NAVIRES,
  NOM_FEU,
  OU_EST_DIT_LE_SECTEUR,
  SECTEUR_EN_MOTS,
  feuxVisibles,
  navireParCode,
  normaliser,
  phraseDeLecture,
  position,
} from '../lib/simulateur-feux';
import type { CodeNavire, Regle } from '../lib/simulateur-feux';
import { VueDuDessus, VueObservateur } from './SceneFeux';

interface Props {
  /** L'adresse du texte de chaque règle, lue au build dans `data/sources/`. */
  liens: Readonly<Record<number, string | undefined>>;
}

const RACCOURCIS = [
  { nom: 'De face', angle: 0 },
  { nom: 'Tribord', angle: 90 },
  { nom: 'Arrière', angle: 180 },
  { nom: 'Bâbord', angle: 270 },
] as const;

const PAS = 15;

/** Choisir un navire, tourner autour, lire ses feux. */
export default function SimulateurFeux({ liens }: Props) {
  const [code, setCode] = useState<CodeNavire>('moteur-moins-50');
  const [angle, setAngle] = useState(45);
  const navire = navireParCode(code);
  const visibles = feuxVisibles(navire, angle);

  const regle = ({ numero, alinea }: Regle) => {
    const texte = `règle\u00a0${numero}, ${alinea}`;
    const url = liens[numero];
    return url ? (
      <a href={url} rel="noreferrer noopener" data-mesure="source-ouverte" data-mesure-ref="decret-77-733">{texte}</a>
    ) : texte;
  };

  return (
    <div className="simulateur">
      <label className="simulateur__etiquette" htmlFor="navire">Le navire</label>
      <select id="navire" className="champ" value={code} onChange={(e) => setCode(e.target.value as CodeNavire)}>
        {GROUPES.map((groupe) => (
          <optgroup key={groupe} label={groupe}>
            {NAVIRES.filter((n) => n.groupe === groupe).map((n) => (
              <option key={n.code} value={n.code}>{n.choix}</option>
            ))}
          </optgroup>
        ))}
      </select>

      <h2 className="simulateur__nom">{navire.nom}</h2>

      <div className="simulateur__scene">
        <VueObservateur navire={navire} angle={angle} />
        <p className="simulateur__lecture" aria-live="polite" aria-atomic="true">{phraseDeLecture(navire, angle)}</p>
      </div>

      <div className="simulateur__commandes">
        <div className="simulateur__angle">
          <label className="simulateur__etiquette" htmlFor="angle">Tourne autour du navire</label>
          <p className="simulateur__valeur" aria-hidden="true">{angle} degrés, {position(angle)}</p>
          <div className="simulateur__curseur">
            <button type="button" className="bouton" aria-label="Moins 15 degrés" onClick={() => setAngle(normaliser(angle - PAS))}>− 15°</button>
            <input
              id="angle"
              type="range"
              min={0}
              max={359}
              step={1}
              value={angle}
              aria-valuetext={`${angle} degrés, ${position(angle)}`}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
            <button type="button" className="bouton" aria-label="Plus 15 degrés" onClick={() => setAngle(normaliser(angle + PAS))}>+ 15°</button>
          </div>
        </div>

        <figure className="simulateur__plan">
          <VueDuDessus navire={navire} angle={angle} />
          <figcaption className="discret">Vu du ciel, l’avant en haut. Le point jaune, c’est toi.</figcaption>
        </figure>

        <div className="simulateur__raccourcis" role="group" aria-label="Se placer autour du navire">
          {RACCOURCIS.map((r) => (
            <button key={r.nom} type="button" className="bouton" aria-pressed={angle === r.angle} onClick={() => setAngle(r.angle)}>
              {r.nom}
            </button>
          ))}
        </div>
      </div>

      <h3>Les feux que tu vois</h3>
      <ul className="simulateur__feux">
        {visibles.map((f) => (
          <li key={`${f.type}-${f.x}`}>
            <b>{NOM_FEU[f.type]}, {f.couleur}.</b> Secteur : {SECTEUR_EN_MOTS[f.type]}.
            <span className="simulateur__textes">Feu : {regle(f.regle)}. Secteur : {regle(OU_EST_DIT_LE_SECTEUR[f.type])}.</span>
          </li>
        ))}
      </ul>

      <h3>Ce que ce navire porte</h3>
      <p>{navire.note} RIPAM, {regle(navire.regle)}.</p>
    </div>
  );
}
