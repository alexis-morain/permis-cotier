/**
 * Les mots que les gens tapent et que nos pages n'écrivent pas, ou pas en titre.
 *
 * On dit « gilet de sauvetage », la division 240 dit « équipement individuel de
 * flottabilité ». Chaque page porte ici ses clés : le mot s'y cherche, et tapé
 * en entier il la met en tête. La table ne sert qu'au build
 * (`src/pages/recherche.json.ts`), le navigateur la reçoit dans l'index.
 */
export const CLES: Readonly<Record<string, readonly string[]>> = {
  '/cours/securite/securite-equipement-individuel': ['gilet de sauvetage', 'gilet', 'brassière', 'EIF'],
  // Ni les jumelles ni la drome n'ont de leçon : la liste du matériel exigé est
  // ce qui répond à « est-ce qu'il en faut ? ».
  '/cours/securite/securite-armement-cotier': ['jumelles', 'drome', 'drome de sauvetage'],
  '/cours/titre-conduite/titre-sanctions': ['alcool', 'alcoolémie', 'stupéfiants'],
  '/cours/vhf/vhf-detresse': ['mayday'],
  '/guide/prix-du-permis-cotier': ['timbre', 'timbre fiscal', 'timbre électronique'],
  '/guide/examen-du-permis-cotier': ['date examen', 'dates examen'],
  '/app': ['app', 'application', 'iphone', 'ipad', 'mac'],
};
