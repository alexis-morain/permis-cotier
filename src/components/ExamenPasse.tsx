import { useEffect, useMemo, useState } from 'react';
import type { QuestionAffichable } from '../lib/banque';
import { ATTENTE_BANQUE, chargerBanqueServie } from '../lib/banque-distante';
import { banqueGardee, plusRecente } from '../lib/banque-locale';
import { cheminExamen, lireDetail, rouvrirExamen } from '../lib/examen-passe';
import { dateLisible } from '../lib/jour';
import { charger, type DetailExamen, type ExamenPasse as Examen } from '../lib/progression';
import { Panne } from './quiz/Morceaux';
import Recap from './quiz/Recap';
import './quiz.css';
import './profil.css';

/**
 * Un examen blanc passé, relu question par question, à `/profil/examen?n=2`.
 *
 * Le récapitulatif est celui de la fin d'examen, sur une session reconstruite :
 * rien ne se rejoue ici, et rien ne s'écrit dans la progression.
 */

interface Props {
  /** La banque déjà là. Les tests s'en servent ; la page donne `source`. */
  questions?: QuestionAffichable[];
  /** URL du JSON de la banque. */
  source?: string;
}

function Revue({ examen, detail, rang, questions }: {
  examen: Examen;
  detail: DetailExamen;
  rang: number;
  questions: QuestionAffichable[];
}) {
  const { session, retirees } = useMemo(() => rouvrirExamen(detail, questions), [detail, questions]);
  const parId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const toutes = retirees === detail.reponses.length;
  return (
    <div className="examenPasse">
      <h1>Ton examen blanc du {dateLisible(examen.date)}</h1>
      <p className="examenPasse__verdict">
        <span className={`etiquette etiquette--${examen.reussi ? 'juste' : 'faux'}`}>
          {examen.reussi ? 'Reçu' : 'Recalé'}
        </span>
        <span className="visuellement-cache">,</span> {examen.bonnes} sur {examen.total}.
      </p>
      {retirees > 0 && (
        <p className="discret">
          {retirees === 1
            ? 'Une question de cet examen a été retirée du site depuis : elle n’est plus montrée.'
            : `${toutes ? 'Les ' : ''}${retirees} questions de cet examen ont été retirées du site depuis : elles ne sont plus montrées.`}
        </p>
      )}
      {!toutes && (
        <Recap session={session} parId={parId} retourLecon={cheminExamen(rang)} erreursSeules={!examen.reussi} />
      )}
    </div>
  );
}

export default function ExamenPasse({ questions, source }: Props) {
  const [chargees, setChargees] = useState<QuestionAffichable[] | null>(questions ?? null);
  const [echec, setEchec] = useState(false);
  // Change à chaque « Réessayer » : c'est ce qui relance l'effet.
  const [essai, setEssai] = useState(0);
  // Lu une fois : la page ne montre qu'un examen, et n'en écrit aucun.
  const [{ rang, examen, detail }] = useState(() => {
    const n = Number(new URLSearchParams(window.location.search).get('n'));
    const passe = charger().examens[n - 1];
    return { rang: n, examen: passe, detail: lireDetail(passe) };
  });

  useEffect(() => {
    if (!source || questions || !detail) return;
    let vivant = true;
    setEchec(false);
    const controleur = new AbortController();
    const echeance = setTimeout(() => {
      controleur.abort();
      if (vivant) setEchec(true);
    }, ATTENTE_BANQUE);
    void (async () => {
      try {
        const embarquee = await chargerBanqueServie(source, controleur.signal);
        clearTimeout(echeance);
        // L'examen a pu se jouer, dans l'app, sur une banque téléchargée plus
        // récente que celle du bundle : la même, sinon ses questions neuves
        // passeraient pour retirées.
        const gardee = await banqueGardee();
        if (vivant) setChargees((gardee && plusRecente(gardee.version, embarquee.version) ? gardee : embarquee).questions);
      } catch {
        clearTimeout(echeance);
        if (vivant) setEchec(true);
      }
    })();
    return () => {
      vivant = false;
      clearTimeout(echeance);
      controleur.abort();
    };
  }, [source, questions, detail, essai]);

  if (!examen || !detail) {
    return (
      <div className="encadre encadre--seul">
        <h1 className="encadre__titre">Le détail de cet examen n’est pas gardé.</h1>
        <p className="discret">
          Seuls les dix derniers examens blancs se rouvrent question par question. Les plus anciens gardent leur note.
        </p>
        <p><a className="bouton bouton--principal" href="/profil">Voir ma fiche</a></p>
      </div>
    );
  }
  if (echec) return <Panne reessayer={() => setEssai((n) => n + 1)} />;
  if (!chargees) return <p className="discret" aria-busy="true" aria-live="polite">Chargement de ton examen.</p>;
  return <Revue examen={examen} detail={detail} rang={rang} questions={chargees} />;
}
