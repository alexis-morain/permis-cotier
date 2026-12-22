import { useEffect, useState } from 'react';
import { acheterPourboire, produitsPourboire, vibrer } from '../lib/natif';
import type { ProduitPourboire } from '../lib/pourboire';

/**
 * Le pourboire de la Fiche, sous « Soutenir le projet ». Un îlot d'app
 * seulement, monté par `SoutenirApp.astro` dans le bloc réservé à l’app.
 *
 * Tant que le greffon n'a pas rendu au moins un produit, ou s'il échoue,
 * l'îlot ne rend rien : ni titre, ni message d'erreur (les achats ne sont pas
 * encore en vente, ou la personne est hors ligne). Les prix sont ceux de
 * StoreKit. L'achat ne débloque rien : le texte le dit.
 */
export default function Pourboire() {
  const [produits, setProduits] = useState<ProduitPourboire[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let vivant = true;
    Promise.resolve(produitsPourboire()).then((liste) => {
      if (vivant && liste?.length) setProduits(liste);
    });
    return () => {
      vivant = false;
    };
  }, []);

  if (produits.length === 0) return null;

  async function acheter(id: string) {
    if (enCours) return;
    setEnCours(true);
    setMessage('');
    const etat = await acheterPourboire(id);
    setEnCours(false);
    if (etat === 'achete') {
      setMessage('Merci, c’est vraiment un coup de main.');
      void vibrer('lecon');
    } else if (etat === 'en-attente') {
      setMessage('Ton achat attend un accord (contrôle parental ou autre). Merci d’avance.');
    } else if (etat === 'echec') {
      setMessage('L’achat n’a pas abouti. En cas de débit, demande un remboursement sur reportaproblem.apple.com.');
    }
  }

  return (
    <div className="pourboire">
      <h3 className="pourboire__titre">Un pourboire</h3>
      <p className="discret">Il ne débloque rien : l’app reste la même pour tout le monde.</p>
      <ul className="cellules">
        {produits.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="cellules__ligne pourboire__achat"
              disabled={enCours}
              onClick={() => void acheter(p.id)}
            >
              <span>{p.nom}</span>
              <span className="pourboire__prix">{p.prix}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="pourboire__merci" role="status">{message}</p>
    </div>
  );
}
