#!/usr/bin/env python3
"""Un courriel à chaque nouvel avis App Store (iOS et Mac confondus).

    python scripts/alerte_avis.py --etat etat/vus.json             # envoie les avis jamais signalés
    python scripts/alerte_avis.py --etat etat/vus.json --initialiser   # marque tout comme vu, sans mail
    python scripts/alerte_avis.py --etat etat/vus.json --essai /tmp/avis.html   # rien n'est envoyé

Source : `/v1/apps/{APP_ID}/customerReviews`, par `app_store.py`. Les notes sans
texte (étoiles seules) ne passent pas par cette API : aucune alerte pour elles.
L'API ne dit pas non plus si l'avis vient de l'iPhone ou du Mac.

L'état est un fichier JSON des identifiants d'avis déjà signalés. Il n'est écrit
qu'après un envoi réussi : un envoi qui échoue laisse l'état intact, et le passage
suivant renvoie les mêmes avis.

Sans état (cache perdu, fichier corrompu, premier passage) et sans `--initialiser`,
le script ne marque rien en silence : il envoie un courriel « état perdu » qui
liste les avis des 14 derniers jours, puis enregistre l'état. 14 jours, parce
que GitHub supprime un cache non lu depuis 7 jours : la fenêtre couvre tout le
trou possible, au prix d'au plus un rappel d'avis déjà vus. Seul `--initialiser`
(lancement à la main) marque tout comme vu sans courrier.

Variables : ASC_KEY_ID, ASC_ISSUER_ID et ASC_KEY_P8 ou ASC_KEY_PATH (comme
`app_store.py`) ; RESEND_API_KEY et RAPPORT_DESTINATAIRE pour l'envoi. Aucun
secret, adresse ni texte d'avis n'est écrit dans la sortie.
"""
from __future__ import annotations

import argparse
import hashlib
import html as htmllib
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import app_store  # noqa: E402
import rapport_mensuel as rapport  # noqa: E402  (client Resend, reprise sur coupure)

EXPEDITEUR = "Le Permis Côtier <avis@lepermiscotier.fr>"
LIEN_AVIS = "https://appstoreconnect.apple.com/apps/6818903859/distribution/activity/ios/ratingsResponses"
NBSP = " "
FENETRE_PERDU = timedelta(days=14)


# --- Lecture ------------------------------------------------------------------


def lire_avis() -> list[dict]:
    """Les avis, du plus récent au plus ancien : `{id, ...attributs}`."""
    donnees, _ = app_store.lister(f"/v1/apps/{app_store.APP_ID}/customerReviews",
                                  {"sort": "-createdDate", "limit": "200"})
    return [{**d["attributes"], "id": d["id"]} for d in donnees]


# --- État ---------------------------------------------------------------------


def charger_etat(chemin: Path) -> set[str] | None:
    """Les identifiants déjà signalés, ou None si l'état est absent ou illisible."""
    try:
        vus = json.loads(chemin.read_text(encoding="utf-8")).get("vus")
    except (OSError, ValueError, AttributeError):
        return None
    if not isinstance(vus, list):
        return None
    return {str(i) for i in vus}


def ecrire_etat(chemin: Path, vus: set[str]) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    temporaire = chemin.with_suffix(".tmp")
    temporaire.write_text(json.dumps({"vus": sorted(vus)}, indent=1) + "\n", encoding="utf-8")
    temporaire.replace(chemin)


def nouveaux(avis: list[dict], vus: set[str]) -> list[dict]:
    """Les avis jamais signalés, du plus ancien au plus récent."""
    return sorted((a for a in avis if a["id"] not in vus), key=lambda a: a.get("createdDate") or "")


# --- Rendu --------------------------------------------------------------------


def etoiles(note: int | None) -> str:
    n = max(0, min(5, note or 0))
    return "★" * n + "☆" * (5 - n)


def date_lisible(brut: str | None) -> str:
    if not brut:
        return "date inconnue"
    try:
        d = datetime.fromisoformat(brut.replace("Z", "+00:00")).astimezone(rapport.PARIS)
    except ValueError:
        return brut[:10]
    return d.strftime("%d/%m/%Y à %H:%M")


def lignes_avis(a: dict) -> list[str]:
    note = a.get("rating")
    return [
        f"{etoiles(note)} ({note}/5)",
        (a.get("title") or "(sans titre)").strip(),
        (a.get("body") or "").strip(),
        f"Pays : {a.get('territory') or 'inconnu'} · {date_lisible(a.get('createdDate'))}",
    ]


def sujet_de(avis: list[dict], perdu: bool = False) -> str:
    if perdu:
        return f"État des avis perdu : {len(avis)} avis des 14 derniers jours" if avis else "État des avis perdu : aucun avis récent"
    if len(avis) == 1:
        return f"Nouvel avis App Store : {etoiles(avis[0].get('rating'))}"
    return f"{len(avis)} nouveaux avis App Store"


def rendre(avis: list[dict], perdu: bool = False) -> tuple[str, str, str]:
    e = htmllib.escape
    sujet = sujet_de(avis, perdu)
    texte = [sujet, ""]
    corps = [f"<h1>{e(sujet)}</h1>"]
    if perdu:
        intro = ("La mémoire des avis déjà signalés a disparu (cache expiré ou fichier illisible). "
                 "Voici les avis des 14 derniers jours, dont certains ont peut-être déjà été signalés. "
                 "L'état est reconstitué : les prochains courriels ne porteront que sur les nouveaux avis."
                 + ("" if avis else " Aucun avis sur cette période."))
        texte += [intro, ""]
        corps.append(f"<p>{e(intro)}</p>")
    for a in avis:
        note, titre, texte_avis, lieu = lignes_avis(a)
        texte += [note, titre, texte_avis, lieu, ""]
        corps.append(
            f"<div class=\"avis\"><p class=\"note\">{e(note)}</p><p class=\"titre\"><b>{e(titre)}</b></p>"
            f"<p style=\"white-space:pre-wrap\">{e(texte_avis)}</p><p class=\"lieu\">{e(lieu)}</p></div>"
        )
    texte.append(f"Répondre dans App Store Connect : {LIEN_AVIS}")
    corps.append(f"<p><a href=\"{e(LIEN_AVIS)}\">Ouvrir les avis dans App Store Connect</a></p>")
    corps.append("<p class=\"lieu\">L'API d'Apple ne donne pas la plateforme (iPhone ou Mac) ; "
                 "les notes sans texte n'y figurent pas.</p>")
    style = ("body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#111;max-width:640px;margin:0 auto;"
             "padding:16px;line-height:1.45}h1{font-size:20px}.avis{border-top:1px solid #ddd;padding:8px 0}"
             ".note{font-size:18px;margin:4px 0}.lieu{color:#666;font-size:13px}")
    page = (f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>{e(sujet)}</title>'
            f"<style>{style}</style></head><body>{''.join(corps)}</body></html>")
    return sujet, page, "\n".join(texte) + "\n"


# --- Envoi --------------------------------------------------------------------


def cle_idempotence(avis: list[dict], perdu: bool = False, jour: str = "") -> str:
    """Stable pour un même lot : un rejeu dans les 24 h ne double pas le courrier."""
    graine = ("perdu:" + jour + ":" if perdu else "") + ",".join(sorted(a["id"] for a in avis))
    return f"avis-app-store-{hashlib.sha256(graine.encode()).hexdigest()[:32]}"


def envoyer(avis: list[dict], destinataire: str, cle: str, perdu: bool = False, poster=rapport.poster) -> None:
    sujet, html, texte = rendre(avis, perdu)
    statut, brut = poster(rapport.RESEND, {
        "from": EXPEDITEUR, "to": [destinataire], "subject": sujet, "html": html, "text": texte,
    }, {
        "Authorization": f"Bearer {cle}",
        "Content-Type": "application/json",
        "User-Agent": rapport.UA_RAPPORT,
        "Idempotency-Key": cle_idempotence(avis, perdu, datetime.now(timezone.utc).strftime("%Y-%m-%d")),
    })
    if statut >= 300:
        try:
            message = json.loads(brut).get("message", "")
        except (ValueError, AttributeError):
            message = ""
        raise SystemExit(f"Resend a refusé l'envoi : HTTP {statut} {message}".rstrip())


# --- Passage ------------------------------------------------------------------


def recents(avis: list[dict], maintenant: datetime) -> list[dict]:
    """Les avis des 14 derniers jours, du plus ancien au plus récent."""
    limite = maintenant - FENETRE_PERDU
    sortie = []
    for a in avis:
        try:
            d = datetime.fromisoformat((a.get("createdDate") or "").replace("Z", "+00:00"))
        except ValueError:
            sortie.append(a)  # date illisible : dans le doute, on la montre
            continue
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        if d >= limite:
            sortie.append(a)
    return sorted(sortie, key=lambda a: a.get("createdDate") or "")


def passer(avis: list[dict], etat: Path, *, initialiser: bool = False, essai: Path | None = None,
           envoi=None, maintenant: datetime | None = None) -> str:
    """Un passage. `envoi(lot, perdu=False)` envoie le courrier ; rend ce qui s'est passé, en un mot."""
    tous = {a["id"] for a in avis}
    vus = charger_etat(etat)
    if essai is not None:
        # Aperçu : sans état, tous les avis ; rien n'est envoyé ni écrit.
        lot = nouveaux(avis, vus or set())
        if lot:
            essai.write_text(rendre(lot)[1], encoding="utf-8")
        return "essai"
    if initialiser:
        ecrire_etat(etat, tous)
        return "initialise"
    if vus is None:
        lot = recents(avis, maintenant or datetime.now(timezone.utc))
        envoi(lot, perdu=True)  # un échec laisse l'état absent : le passage suivant retente
        ecrire_etat(etat, tous)
        return f"perdu:{len(lot)}"
    lot = nouveaux(avis, vus)
    if not lot:
        return "rien"
    envoi(lot)
    ecrire_etat(etat, vus | tous)  # après l'envoi seulement
    return f"envoye:{len(lot)}"


def main(argv: list[str] | None = None) -> int:
    parseur = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parseur.add_argument("--etat", required=True, metavar="FICHIER.json", help="identifiants d'avis déjà signalés")
    parseur.add_argument("--initialiser", action="store_true", help="marque tous les avis comme vus, sans mail")
    parseur.add_argument("--essai", metavar="CHEMIN.html", help="écrit le mail dans ce fichier, n'envoie rien")
    args = parseur.parse_args(argv)

    cle, destinataire = os.environ.get("RESEND_API_KEY", ""), os.environ.get("RAPPORT_DESTINATAIRE", "")
    if not args.essai and not args.initialiser and not (cle and destinataire):
        raise SystemExit("Poser RESEND_API_KEY et RAPPORT_DESTINATAIRE, ou lancer avec --essai ou --initialiser.")

    etat = Path(args.etat)
    avis = rapport.reessayer(lire_avis)
    resultat = passer(avis, etat, initialiser=args.initialiser,
                      essai=Path(args.essai) if args.essai else None,
                      envoi=lambda lot, perdu=False: envoyer(lot, destinataire, cle, perdu))
    if resultat == "essai":
        print(f"{len(avis)} avis lus. Essai : rien n'est envoyé ni écrit dans l'état.")
    elif resultat == "initialise":
        print(f"État initialisé : {len(avis)} avis marqués vus, aucun courrier.")
    elif resultat.startswith("perdu"):
        print("::warning::Aucun état d'avis retrouvé : courriel « état perdu » envoyé, état reconstitué.")
        print(f"{resultat.split(':')[1]} avis des 14 derniers jours listés dans le courriel.")
    elif resultat == "rien":
        print(f"{len(avis)} avis lus, aucun nouveau.")
    else:
        print(f"{resultat.split(':')[1]} nouvel avis signalé par courrier.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
