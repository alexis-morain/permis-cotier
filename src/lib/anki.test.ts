import { describe, expect, it } from 'vitest';
import { exportAnki, noteAnki, type QuestionPourAnki } from './anki';

const question: QuestionPourAnki = {
  id: 'balisage-0001',
  theme: 'balisage',
  notion: 'cardinales',
  enonce: 'Que dit\tcette <marque> & son feu ?\nRéponds.',
  propositions: [
    { id: 'a', texte: 'Passe au nord' },
    { id: 'b', texte: 'Passe au "sud"' },
    { id: 'c', texte: 'Passe à l’est' },
  ],
  reponses: ['a'],
  explication: 'Le danger est au sud.',
  sources: [
    { texte: 'RIPAM, règle 26', url: 'https://exemple.fr/?a=1&b=2' },
    { texte: 'Balisage', url: '/source/fiche-balisage' },
    { texte: 'Sans adresse' },
  ],
};
const champs = (q: QuestionPourAnki) => noteAnki(q).split('\t');

describe('noteAnki', () => {
  it('rend cinq colonnes sur une ligne : identifiant, paquet, recto, verso, étiquette', () => {
    const ligne = noteAnki(question);
    expect(ligne).not.toMatch(/[\r\n]/);
    const [id, paquet, , , etiquette, ...reste] = ligne.split('\t');
    expect(id).toBe('lepermiscotier.fr-balisage-0001');
    expect(paquet).toBe('Permis côtier::Balisage');
    expect(etiquette).toBe('permis-cotier::balisage::cardinales');
    expect(reste).toEqual([]);
  });

  it('se passe de notion', () => {
    expect(champs({ ...question, notion: undefined })[4]).toBe('permis-cotier::balisage');
  });

  it('échappe le HTML, les tabulations et les retours à la ligne', () => {
    const recto = champs(question)[2]!;
    expect(recto).toContain('Que dit cette &lt;marque&gt; &amp; son feu ?<br>Réponds.');
    expect(recto).toContain('&quot;sud&quot;');
    expect(recto).toContain('Une ou deux bonnes réponses');
  });

  it('ne commence jamais un champ par un guillemet, qu’Anki lirait comme un délimiteur', () => {
    for (const c of champs({ ...question, enonce: '"Pan pan" veut dire quoi ?' })) expect(c).not.toMatch(/^"/);
  });

  it('donne au verso la lettre que montre le recto', () => {
    const lettres = new Set<string>();
    for (let n = 1; n <= 40; n++) {
      const [, , recto, verso] = champs({ ...question, id: `balisage-${String(n).padStart(4, '0')}` });
      const lettre = /([A-D])\. Passe au nord/.exec(recto!)![1]!;
      expect(verso).toContain(`<b>${lettre}. Passe au nord</b>`);
      expect(verso).not.toContain('Passe à l’est');
      lettres.add(lettre);
    }
    // Dans le fichier, la bonne réponse est presque toujours en « a ».
    expect([...lettres].sort()).toEqual(['A', 'B', 'C']);
  });

  it('garde le même ordre d’un export à l’autre', () => {
    expect(noteAnki(question)).toBe(noteAnki(structuredClone(question)));
  });

  it('range deux bonnes réponses dans l’ordre du recto', () => {
    const [, , recto, verso] = champs({ ...question, reponses: ['a', 'c'] });
    const lues = [...verso!.matchAll(/<b>([A-D]\. [^<]+)<\/b>/g)].map((m) => m[1]!);
    expect(lues).toHaveLength(2);
    expect(lues).toEqual([...lues].sort());
    for (const l of lues) expect(recto).toContain(l);
  });

  it('porte l’explication, les sources en adresses complètes, la licence et la page de la question', () => {
    const verso = champs(question)[3]!;
    expect(verso).toContain('Le danger est au sud.');
    expect(verso).toContain('<a href="https://exemple.fr/?a=1&amp;b=2">RIPAM, règle 26</a>');
    expect(verso).toContain('<a href="https://lepermiscotier.fr/source/fiche-balisage">Balisage</a>');
    expect(verso).toContain('<br>Sans adresse</p>');
    expect(verso).toContain('https://lepermiscotier.fr/question/balisage-0001');
    expect(verso).toContain('Alexis Morain');
    expect(verso).toContain('CC BY-SA 4.0');
  });

  it('pose le SVG dans le recto, avec sa description', () => {
    const [, , recto, verso] = champs({
      ...question,
      visuel: { alt: 'Une marque "noire"', svg: '<svg>\n\t<rect/>\r\n</svg>\n' },
    });
    expect(recto).toContain('aria-label="Une marque &quot;noire&quot;"');
    expect(recto).toMatch(/<svg>\s+<rect\/>\s+<\/svg>/);
    expect(verso).not.toContain('<svg>');
  });
});

describe('exportAnki', () => {
  const lignes = exportAnki([question, { ...question, id: 'balisage-0002' }], '1.2.3').split('\n');

  it('ouvre sur les en-têtes du manuel, avant tout commentaire', () => {
    expect(lignes.slice(0, 6)).toEqual([
      '#separator:Tab',
      '#html:true',
      '#notetype:Basique',
      '#guid column:1',
      '#deck column:2',
      '#tags column:5',
    ]);
  });

  it('dit la version, la licence et l’auteur en commentaire', () => {
    const commentaires = lignes.slice(6).filter((l) => l.startsWith('#')).join('\n');
    expect(commentaires).toContain('1.2.3');
    expect(commentaires).toContain('Alexis Morain, CC BY-SA 4.0');
    expect(commentaires).toContain('https://lepermiscotier.fr');
  });

  it('compte une ligne par question et finit par un retour à la ligne', () => {
    expect(lignes.at(-1)).toBe('');
    expect(lignes.slice(0, -1).filter((l) => !l.startsWith('#'))).toHaveLength(2);
  });
});
