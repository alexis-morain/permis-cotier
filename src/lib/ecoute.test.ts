import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { choisirVoix, creerLecteurDeFiche, texteALire } from './ecoute';
import { schemaRevision, type BlocRevision } from './revision';

const RESUME = 'Une phrase pour ouvrir la fiche.';
/** Ce que dit un seul bloc, sans le titre du thème, le résumé ni le titre de section. */
const dire = (bloc: BlocRevision) =>
  texteALire('Balisage', {
    resume: RESUME,
    sections: [{ titre: 'Les latérales', largeur: 'pleine', notions: ['x'], blocs: [bloc] }],
  }).slice(3);

describe('texteALire', () => {
  it('ouvre par le thème, le résumé phrase par phrase, puis le titre de section', () => {
    expect(
      texteALire('Balisage', {
        resume: 'Le voyant d’abord. Puis la couleur.',
        sections: [{ titre: 'Les latérales', largeur: 'pleine', notions: ['x'], blocs: [{ regles: ['Rouge à bâbord.'] }] }],
      }),
    ).toEqual(['Balisage.', 'Le voyant d’abord.', 'Puis la couleur.', 'Les latérales.', 'Rouge à bâbord.']);
  });

  it('dit chaque règle, coupée à la phrase, sans couper un nombre ni un article', () => {
    expect(dire({ regles: ['Règle 2.1.1 : 112,5 degrés. Pas de chiffre', 'Vraiment ? Oui.'] })).toEqual([
      'Règle 2.1.1 : 112,5 degrés.',
      'Pas de chiffre.',
      'Vraiment ?',
      'Oui.',
    ]);
  });

  it('nomme l’astuce et le piège', () => {
    expect(dire({ astuce: 'La forme dit la même chose.' })).toEqual(['Pour retenir : La forme dit la même chose.']);
    expect(dire({ piege: 'Compter depuis le port. Non.' })).toEqual(['Piège : Compter depuis le port.', 'Non.']);
  });

  it('dit un tableau ligne par ligne, chaque valeur après sa colonne', () => {
    expect(
      dire({
        tableau: {
          colonnes: ['Navire', 'De jour', 'De nuit'],
          lignes: [
            ['Mouillage', 'Une boule', 'Un feu blanc.'],
            ['Échoué', 'Trois boules', 'Feu blanc, deux rouges'],
          ],
        },
      }),
    ).toEqual([
      'Mouillage : De jour Une boule, De nuit Un feu blanc.',
      'Échoué : De jour Trois boules ; De nuit Feu blanc, deux rouges.',
    ]);
  });

  it('donne sa colonne à un en-tête qui n’est qu’un nombre ou une lettre', () => {
    expect(dire({ tableau: { colonnes: ['Force', 'Nom'], lignes: [['5', 'Bonne brise']] } })).toEqual([
      'Force 5 : Nom Bonne brise.',
    ]);
    expect(dire({ tableau: { colonnes: ['Canal', 'Usage'], lignes: [['72, 77', 'Entre navires']] } })).toEqual([
      'Canal 72, 77 : Usage Entre navires.',
    ]);
  });

  it('dit une cellule image par son alt', () => {
    expect(
      dire({ tableau: { colonnes: ['Marque', 'Feu'], lignes: [[{ visuel: 'a.svg', alt: 'Une bouée jaune.' }, 'Jaune']] } }),
    ).toEqual(['Une bouée jaune : Feu Jaune.']);
  });

  it('dit une galerie par ses noms, une seule fois la même phrase', () => {
    const image = { visuel: 'a.svg', alt: 'Un feu rouge.' };
    expect(
      dire({
        galerie: [
          { ...image, nom: 'Fermée', lignes: ['Accès interdit'] },
          { ...image, nom: 'Fermée', lignes: ['Accès interdit'] },
          { ...image, nom: 'Isophase' },
        ],
      }),
    ).toEqual(['Fermée : Accès interdit.', 'Isophase.']);
  });

  it('tait un schéma, mais dit sa légende', () => {
    expect(dire({ schema: { fichier: 'a.svg', alt: 'Un dessin.' } })).toEqual([]);
    expect(dire({ schema: { fichier: 'a.svg', alt: 'Un dessin.', legende: 'Les trois zones' } })).toEqual(['Les trois zones.']);
  });

  const dossier = new URL('../../data/revision/', import.meta.url);
  it.each(readdirSync(dossier).filter((f) => f.endsWith('.yaml')))('%s : que des morceaux courts et finis', (fichier) => {
    const morceaux = texteALire('Thème', schemaRevision.parse(parse(readFileSync(new URL(fichier, dossier), 'utf8'))));
    for (const m of morceaux) {
      expect(m).toMatch(/[.!?…:]$/);
      expect(m).not.toMatch(/undefined|\[object|\s{2}|\.\.|\.svg/);
      expect(m.length, m).toBeLessThan(400);
    }
  });
});

const voix = (lang: string, localService = true, parDefaut = false) => ({ lang, localService, default: parDefaut });

describe('choisirVoix', () => {
  it('préfère fr-FR, locale, puis celle du système', () => {
    const thomas = voix('fr-FR', true, true);
    expect(choisirVoix([voix('en-US'), voix('fr-CA'), voix('fr-FR', false), voix('fr-FR'), thomas])).toBe(thomas);
  });
  it('préfère une voix locale à une distante, et lit fr_FR', () => {
    const quebec = voix('fr-CA');
    expect(choisirVoix([voix('fr-FR', false), quebec])).toBe(quebec);
    expect(choisirVoix([voix('fr_FR')])).not.toBeNull();
  });
  it('ne prend ni le frison ni l’anglais', () => {
    expect(choisirVoix([voix('fry-NL'), voix('en-GB')])).toBeNull();
  });
});

function banc(morceaux = ['Un.', 'Deux.', 'Trois.']) {
  const dits: SpeechSynthesisUtterance[] = [];
  const synthese = {
    speaking: false,
    pending: false,
    speak: vi.fn((e: SpeechSynthesisUtterance) => void dits.push(e)),
    cancel: vi.fn(),
    getVoices: () => [voix('fr-FR')] as SpeechSynthesisVoice[],
  };
  const etats: string[] = [];
  const lecteur = creerLecteurDeFiche(
    morceaux,
    synthese,
    (text) => ({ text }) as SpeechSynthesisUtterance,
    (etat, fini) => etats.push(fini ? `${etat} (fin)` : etat),
  );
  const finir = (e = dits.at(-1)!) => e.onend?.({} as SpeechSynthesisEvent);
  return { lecteur, synthese, etats, dits, finir, textes: () => dits.map((e) => e.text) };
}

describe('creerLecteurDeFiche', () => {
  it('enchaîne les morceaux un par un, en français, puis revient au repos', () => {
    const b = banc();
    b.lecteur.lire();
    expect(b.textes()).toEqual(['Un.']);
    expect(b.dits[0]).toMatchObject({ lang: 'fr-FR', voice: { lang: 'fr-FR' } });
    b.finir();
    b.finir();
    expect(b.textes()).toEqual(['Un.', 'Deux.', 'Trois.']);
    b.finir();
    expect(b.etats).toEqual(['lecture', 'repos (fin)']);
    b.lecteur.lire();
    expect(b.textes().at(-1)).toBe('Un.');
  });

  it('reprend au début du morceau coupé, même si sa fin arrive après la pause', () => {
    const b = banc();
    b.lecteur.lire();
    b.finir();
    b.lecteur.pause();
    expect(b.synthese.cancel).toHaveBeenCalledTimes(1);
    b.finir(); // le `end` tardif que `cancel()` déclenche
    b.dits.at(-1)!.onerror?.({} as SpeechSynthesisErrorEvent);
    expect(b.lecteur.etat).toBe('pause');
    b.lecteur.lire();
    expect(b.textes()).toEqual(['Un.', 'Deux.', 'Deux.']);
  });

  it('arrêté, repart du début', () => {
    const b = banc();
    b.lecteur.lire();
    b.finir();
    b.lecteur.arreter();
    expect(b.synthese.cancel).toHaveBeenCalled();
    expect(b.lecteur.etat).toBe('repos');
    b.lecteur.lire();
    expect(b.textes().at(-1)).toBe('Un.');
  });

  it('revient au repos sur une erreur', () => {
    const b = banc();
    b.lecteur.lire();
    b.dits[0]!.onerror?.({} as SpeechSynthesisErrorEvent);
    expect(b.etats).toEqual(['lecture', 'repos']);
  });

  it('au repos, arrêter ne coupe pas ce qu’un autre onglet dit', () => {
    const b = banc();
    b.lecteur.arreter();
    b.lecteur.pause();
    expect(b.synthese.cancel).not.toHaveBeenCalled();
  });
});
