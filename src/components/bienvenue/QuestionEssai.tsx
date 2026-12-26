import { useState, type ReactNode } from 'react';
import type { QuestionAffichable } from '../../lib/affichable';
import { vibrer } from '../../lib/natif';
import Proposition from '../quiz/Proposition';
import { Sources } from '../quiz/Morceaux';

interface Props {
  question: QuestionAffichable;
  /** Le titre de l'étape, que la page pose à son rang pour le focus. */
  titre: ReactNode;
  /** L'étape est-elle celle qu'on regarde ? Sinon rien n'est atteignable. */
  actif: boolean;
  surContinuer: () => void;
}

/**
 * L'étape 3 : une vraie question de la banque, jouable. Les mêmes composants
 * que l'écran de jeu (`Proposition`, `Sources`), les mêmes styles : cocher,
 * « Valider » grisé tant que rien n'est coché, puis la feuille du verdict qui
 * monte du bas, verte ou rouge, avec le signe et le mot. Une ligne apprend
 * qu'il peut y avoir plusieurs bonnes réponses.
 *
 * Cette réponse ne compte nulle part : ni `enregistrerReponse`, ni le jour
 * d'activité, ni la révision espacée. Elle n'a rien à voir avec ce que le
 * candidat sait, et ne doit pas faire croire qu'il a déjà révisé.
 */
export default function QuestionEssai({ question, titre, actif, surContinuer }: Props) {
  const [selection, setSelection] = useState<string[]>([]);
  const [corrigee, setCorrigee] = useState(false);
  const [visuelAbsent, setVisuelAbsent] = useState(false);

  const juste =
    selection.length === question.reponses.length && question.reponses.every((r) => selection.includes(r));

  // Que des bonnes cases, mais pas toutes. À l'épreuve c'est faux, et un
  // « Faux » sec laisse croire que la case cochée l'était.
  const incomplete = !juste && selection.every((id) => question.reponses.includes(id));

  function valider() {
    setCorrigee(true);
    void vibrer(juste ? 'juste' : 'faux');
  }

  return (
    <>
      <div className="bienvenue__corps">
        {titre}
        <p className="bienvenue__consigne">
          Il peut y avoir plusieurs bonnes réponses : coche-les toutes, puis valide.
        </p>
        {question.visuel && (visuelAbsent ? (
          <div className="jeu__visuel jeu__visuel--absent"><span>{question.visuel.alt}</span></div>
        ) : (
          <img
            className="jeu__visuel bienvenue__visuel"
            src={`/visuels/${question.visuel.fichier}`}
            alt={question.visuel.alt}
            onError={() => setVisuelAbsent(true)}
          />
        ))}
        <p className="bienvenue__enonce">{question.enonce}</p>
        <ul className="propositions">
          {question.propositions.map((p, rang) => {
            const cochee = selection.includes(p.id);
            const bonne = question.reponses.includes(p.id);
            return (
              <Proposition
                key={p.id}
                texte={p.texte}
                rang={rang}
                cochee={cochee}
                etat={bonne ? 'juste' : cochee ? 'fausse' : null}
                corrigee={corrigee}
                oubliee={bonne && !cochee && selection.some((id) => question.reponses.includes(id))}
                desactivee={corrigee || !actif}
                basculer={() => {
                  void vibrer('choix');
                  setSelection((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]));
                }}
              />
            );
          })}
        </ul>
      </div>

      <div className={`bienvenue__pied${corrigee ? ` bienvenue__pied--feuille bienvenue__pied--${juste ? 'juste' : 'fausse'}` : ''}`}>
        <div className="bienvenue__pied-interieur">
          {corrigee && (
            <div className={`verdict verdict--${juste ? 'juste' : 'fausse'} bienvenue__verdict`} role="status">
              <p className="verdict__titre">{juste ? 'Juste' : incomplete ? 'Faux, il en manquait une' : 'Faux'}</p>
              <p>{question.explication}</p>
              <Sources sources={question.sources} />
            </div>
          )}
          {corrigee ? (
            <button className="bouton bouton--principal bienvenue__principal" type="button" data-principal onClick={surContinuer}>
              Continuer
            </button>
          ) : (
            <button
              className="bouton bouton--principal bienvenue__principal"
              type="button"
              data-principal
              disabled={selection.length === 0}
              onClick={valider}
            >
              Valider
            </button>
          )}
        </div>
      </div>
    </>
  );
}
