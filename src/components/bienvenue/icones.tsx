/** Les icônes des trois lignes de la première étape, au trait de l'encre : celles de l'accueil. */
const trait = { width: 22, height: 22, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 } as const;

export const ICONES = {
  cours: (
    <svg {...trait}><path d="M5 3h8a2 2 0 0 1 2 2v12H7a2 2 0 0 1-2-2z" /><path d="M5 14a2 2 0 0 1 2-2h8" /></svg>
  ),
  questions: (
    <svg {...trait}><circle cx="10" cy="10" r="7" /><path d="M7.9 7.8a2.2 2.2 0 1 1 3.1 2c-.7.4-1 .9-1 1.6M10 14v.1" /></svg>
  ),
  examen: (
    <svg {...trait}><rect x="4" y="3" width="12" height="14" rx="2" /><path d="M7 7h6M7 10h6M7 13h3" /></svg>
  ),
};

/** La coche d'un chapitre fait, dans le disque plein. */
export const COCHE = (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7.5l2.8 2.8L11 4.5" />
  </svg>
);
