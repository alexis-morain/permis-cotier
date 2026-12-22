import { describe, it, expect } from 'vitest';
import {
  GUIDE_TOUS as GUIDE,
  pageGuide,
  autresPages,
  voisinsDuGuide,
  VOISINS_MAX,
  sourcesResolues,
  notionsDuGuide,
  guidesDeLaNotion,
  notionsCitees,
} from './guide';
import { NOTIONS } from './notions';
import { estRefDeFiche } from './fiches-fichiers';
import { TITRE_MAX, titrePage } from './seo';

describe('table du guide', () => {
  it('donne un slug unique à chaque page', () => {
    const slugs = GUIDE.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('retrouve une page par son slug, et rien sinon', () => {
    expect(pageGuide('prix-du-permis-cotier')?.court).toBe('Ce que ça coûte');
    expect(pageGuide('inexistante')).toBeUndefined();
  });

  it('tient les deux pages du lot F : le CPF et le candidat libre', () => {
    expect(pageGuide('permis-cotier-cpf')).toBeDefined();
    expect(pageGuide('permis-cotier-candidat-libre')).toBeDefined();
  });

  it('n’inscrit pas une page dans sa propre liste « le reste du guide »', () => {
    for (const p of GUIDE) {
      expect(autresPages(p.slug, GUIDE).map((a) => a.slug)).not.toContain(p.slug);
      expect(autresPages(p.slug, GUIDE)).toHaveLength(GUIDE.length - 1);
    }
  });

  it('limite le pied de page à six voisins, déterministes, sans la page elle-même', () => {
    for (const p of GUIDE) {
      const v = voisinsDuGuide(p.slug, GUIDE).map((a) => a.slug);
      expect(v.length).toBeLessThanOrEqual(VOISINS_MAX);
      expect(v).not.toContain(p.slug);
      expect(new Set(v).size).toBe(v.length);
      expect(voisinsDuGuide(p.slug, GUIDE).map((a) => a.slug)).toEqual(v);
    }
  });

  it('met d’abord les guides qui partagent une notion, puis les plus proches par date', () => {
    const base = GUIDE[0]!;
    const communes = (slug: string) =>
      notionsDuGuide(slug).filter((n) => notionsDuGuide(base.slug).includes(n)).length;
    const tous = GUIDE.filter((p) => p.slug !== base.slug);
    const attendu = tous.filter((p) => communes(p.slug) > 0).length;
    const vus = voisinsDuGuide(base.slug, GUIDE, tous.length).map((p) => communes(p.slug) > 0);
    // tous ceux qui partagent une notion passent avant ceux qui n'en partagent aucune
    expect(vus.slice(0, attendu).every(Boolean)).toBe(true);
    expect(vus.slice(attendu).some(Boolean)).toBe(false);
    const sans = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      ...base,
      slug: `x${i}`,
      publieLe: `2027-01-${String(4 + i).padStart(2, '0')}`,
    }));
    // aucune notion commune : les plus proches par date, de part et d'autre
    expect(voisinsDuGuide('x4', sans).map((p) => p.slug)).toEqual(['x3', 'x5', 'x2', 'x6', 'x1', 'x7']);
  });

  it('tient dans la largeur affichée par Google, marque comprise', () => {
    for (const p of GUIDE) {
      expect(titrePage(p.titre).length, `titre de ${p.slug}`).toBeLessThanOrEqual(TITRE_MAX);
    }
  });
});

describe('sources citées', () => {
  it('résout l’URL Légifrance de chaque texte extrait dans data/sources/', () => {
    // Trois des sept identifiants recopiés à la main étaient faux : ils sont
    // désormais lus dans le fichier extrait, et ce test le vérifie.
    for (const p of GUIDE) {
      const resolues = sourcesResolues(p);
      expect(resolues, `sources de ${p.slug}`).toHaveLength(p.sources.length);
      p.sources.forEach((citee, i) => {
        if (!citee.fichier) return;
        expect(resolues[i]?.provenance).toBe('officiel');
        expect(resolues[i]?.url, `${p.slug} : ${citee.texte}`).toMatch(
          /^https:\/\/www\.legifrance\.gouv\.fr\//,
        );
      });
    }
  });

  it('ne cite hors Légifrance qu’une publication de l’administration ou du Parlement', () => {
    // Le CPF et l'inscription à l'examen ne sont pas tout entiers dans les
    // textes : la page cite alors service-public, le ministère ou le Sénat,
    // jamais un site d'école ou d'éditeur.
    const officiel = /^https:\/\/(?:[a-z-]+\.)*(?:gouv\.fr|senat\.fr|assemblee-nationale\.fr|meteofrance\.fr|shom\.fr|anfr\.fr)\//;
    for (const p of GUIDE) {
      for (const citee of p.sources) {
        if (citee.fichier || estRefDeFiche(citee.ref)) continue;
        expect(citee.url, `${p.slug} : ${citee.texte}`).toMatch(officiel);
      }
    }
  });

  it('fonde la page CPF sur l’article du code du travail qui liste ce que le CPF finance', () => {
    const page = pageGuide('permis-cotier-cpf');
    expect(page?.sources.map((s) => `${s.ref}/${s.fichier ?? ''}`)).toContain(
      'code-travail/article-l6323-6',
    );
  });

  it('garde une source sans URL au lieu de la faire disparaître de la page', () => {
    // La version précédente filtrait sur l'URL : une fiche du site, qui n'en a
    // pas dans son en-tête, tombait de la page sans que rien ne le signale.
    const page = {
      ...GUIDE[0]!,
      sources: [{ texte: 'Fiche météorologie', ref: 'fiche-meteo' }],
    };
    const resolues = sourcesResolues(page);
    expect(resolues).toHaveLength(1);
    expect(resolues[0]?.url).toBe('/source/fiche-meteo');
  });
});

describe('maillage entre le guide et le programme', () => {
  it('ne cite que des notions qui existent', () => {
    const connues = new Set(NOTIONS.map((n) => n.code));
    for (const code of notionsCitees()) {
      expect(connues.has(code), `notion « ${code} » citée par le guide`).toBe(true);
    }
  });

  it('se lit dans les deux sens', () => {
    for (const p of GUIDE) {
      for (const code of notionsDuGuide(p.slug)) {
        expect(guidesDeLaNotion(code, GUIDE).map((g) => g.slug)).toContain(p.slug);
      }
    }
  });

  it('ne renvoie rien pour une notion hors table', () => {
    expect(guidesDeLaNotion('balisage-lateral')).toEqual([]);
    expect(notionsDuGuide('inexistante')).toEqual([]);
  });
});
