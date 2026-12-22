"""Tests de `scripts/alerte_avis.py` : sélection des avis, état, rendu, envoi."""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import alerte_avis as a  # noqa: E402


def avis(i: str, date: str, note: int = 5, titre: str = "Top", corps: str = "Très utile", pays: str = "FRA") -> dict:
    return {"id": i, "createdDate": date, "rating": note, "title": titre, "body": corps, "territory": pays}


A1 = avis("a1", "2026-11-04T10:00:00-08:00")
A2 = avis("a2", "2026-12-18T09:30:00-08:00", note=4)
A3 = avis("a3", "2026-12-22T12:00:00Z", note=1, titre="<b>Nul</b>", corps="Ligne 1\nLigne 2 & plus")


def test_nouveaux_exclut_les_vus_et_trie_du_plus_ancien():
    assert [x["id"] for x in a.nouveaux([A3, A2, A1], {"a1"})] == ["a2", "a3"]
    assert a.nouveaux([A2, A1], {"a1", "a2"}) == []


def test_etat_aller_retour_et_absence(tmp_path):
    f = tmp_path / "sous" / "vus.json"
    assert a.charger_etat(f) is None
    a.ecrire_etat(f, {"b", "a"})
    assert a.charger_etat(f) == {"a", "b"}
    f.write_text("pas du json")
    assert a.charger_etat(f) is None
    f.write_text('{"vus": "oups"}')
    assert a.charger_etat(f) is None


MAINTENANT = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)
RECENT = avis("r1", "2026-12-18T17:30:00Z", note=4)       # 4 jours
LIMITE = avis("r2", "2026-12-08T13:00:00Z", note=2)       # 13 j 23 h : dedans
ANCIEN = avis("r3", "2026-12-08T11:00:00Z", note=5)       # 14 j 1 h : dehors


def test_sans_etat_et_sans_initialiser_envoie_un_courriel_etat_perdu(tmp_path):
    f = tmp_path / "vus.json"
    envoyes = []
    r = a.passer([RECENT, LIMITE, ANCIEN, A1], f, maintenant=MAINTENANT,
                 envoi=lambda lot, perdu=False: envoyes.append((lot, perdu)))
    assert r == "perdu:2"
    (lot, perdu), = envoyes
    assert perdu is True and [x["id"] for x in lot] == ["r2", "r1"]  # 14 jours, du plus ancien
    assert a.charger_etat(f) == {"a1", "r1", "r2", "r3"}  # tout est marqué vu après l'envoi


def test_etat_perdu_sans_avis_recent_previent_quand_meme(tmp_path):
    f = tmp_path / "vus.json"
    envoyes = []
    r = a.passer([A1], f, maintenant=MAINTENANT, envoi=lambda lot, perdu=False: envoyes.append((lot, perdu)))
    assert r == "perdu:0" and envoyes == [([], True)]
    assert a.charger_etat(f) == {"a1"}


def test_etat_corrompu_vaut_etat_perdu(tmp_path):
    f = tmp_path / "vus.json"
    f.write_text("{pas du json")
    envoyes = []
    assert a.passer([RECENT], f, maintenant=MAINTENANT,
                    envoi=lambda lot, perdu=False: envoyes.append(perdu)) == "perdu:1"
    assert envoyes == [True]


def test_etat_perdu_envoi_en_echec_n_ecrit_pas_l_etat(tmp_path):
    f = tmp_path / "vus.json"

    def casse(lot, perdu=False):
        raise SystemExit("Resend a refusé")

    with pytest.raises(SystemExit):
        a.passer([RECENT], f, maintenant=MAINTENANT, envoi=casse)
    assert not f.exists()  # le passage suivant retentera, aucun avis avalé


def test_initialiser_seul_marque_sans_mail(tmp_path):
    f = tmp_path / "vus.json"
    assert a.passer([A2, A1], f, initialiser=True, maintenant=MAINTENANT, envoi=pytest.fail) == "initialise"
    assert a.charger_etat(f) == {"a1", "a2"}


def test_rendu_etat_perdu():
    sujet, html, texte = a.rendre([RECENT], perdu=True)
    assert sujet == "État des avis perdu : 1 avis des 14 derniers jours"
    assert "perdu" in texte and "14 derniers jours" in html and a.LIEN_AVIS in texte
    sujet0, _, texte0 = a.rendre([], perdu=True)
    assert "aucun avis" in texte0 and sujet0.startswith("État des avis perdu")


def test_cle_idempotence_etat_perdu_distincte():
    assert a.cle_idempotence([RECENT], perdu=True) != a.cle_idempotence([RECENT])
    assert a.cle_idempotence([], perdu=True, jour="2026-12-22") != a.cle_idempotence([], perdu=True, jour="2026-12-23")


def test_passage_envoie_les_nouveaux_puis_ne_les_renvoie_pas(tmp_path):
    f = tmp_path / "vus.json"
    a.ecrire_etat(f, {"a1", "a2"})
    envoyes = []
    assert a.passer([A3, A2, A1], f, envoi=envoyes.append) == "envoye:1"
    assert [x["id"] for x in envoyes[0]] == ["a3"]
    assert a.charger_etat(f) == {"a1", "a2", "a3"}
    assert a.passer([A3, A2, A1], f, envoi=envoyes.append) == "rien"
    assert len(envoyes) == 1


def test_envoi_en_echec_laisse_l_etat_intact(tmp_path):
    f = tmp_path / "vus.json"
    a.ecrire_etat(f, {"a1", "a2"})

    def casse(_):
        raise SystemExit("Resend a refusé")

    with pytest.raises(SystemExit):
        a.passer([A3, A2, A1], f, envoi=casse)
    assert a.charger_etat(f) == {"a1", "a2"}  # le prochain passage renverra a3
    envoyes = []
    assert a.passer([A3, A2, A1], f, envoi=envoyes.append) == "envoye:1"


def test_plusieurs_nouveaux_un_seul_courrier(tmp_path):
    f = tmp_path / "vus.json"
    a.ecrire_etat(f, {"a1"})
    envoyes = []
    assert a.passer([A3, A2, A1], f, envoi=envoyes.append) == "envoye:2"
    assert len(envoyes) == 1 and [x["id"] for x in envoyes[0]] == ["a2", "a3"]


def test_initialiser_force_meme_avec_etat(tmp_path):
    f = tmp_path / "vus.json"
    a.ecrire_etat(f, {"a1"})
    assert a.passer([A3, A2, A1], f, initialiser=True, envoi=pytest.fail) == "initialise"
    assert a.charger_etat(f) == {"a1", "a2", "a3"}


def test_essai_n_envoie_rien_et_n_ecrit_pas_l_etat(tmp_path):
    f, sortie = tmp_path / "vus.json", tmp_path / "essai.html"
    assert a.passer([A2, A1], f, essai=sortie, envoi=pytest.fail) == "essai"
    assert not f.exists()
    assert "Top" in sortie.read_text(encoding="utf-8")
    a.ecrire_etat(f, {"a1", "a2"})
    sortie.unlink()
    a.passer([A2, A1], f, essai=sortie, envoi=pytest.fail)
    assert not sortie.exists()  # rien de nouveau, rien à montrer


def test_rendu_un_avis():
    sujet, html, texte = a.rendre([A3])
    assert sujet == "Nouvel avis App Store : ★☆☆☆☆"
    assert "&lt;b&gt;Nul&lt;/b&gt;" in html and "<b>Nul</b>" not in html  # échappé
    assert "Ligne 2 &amp; plus" in html
    assert "Pays : FRA" in texte and "22/12/2026" in texte
    assert a.LIEN_AVIS in html and a.LIEN_AVIS in texte
    assert "pas la plateforme" in html


def test_rendu_plusieurs_avis_et_champs_absents():
    vide = {"id": "x", "createdDate": None, "rating": None}
    sujet, _, texte = a.rendre([A2, vide])
    assert sujet == "2 nouveaux avis App Store"
    assert "(sans titre)" in texte and "date inconnue" in texte and "Pays : inconnu" in texte


def test_date_en_heure_de_paris():
    assert a.date_lisible("2026-12-22T23:30:00Z") == "23/12/2026 à 00:30"


def test_envoyer_poste_sans_fuite_et_cle_stable():
    appels = []

    def poster(url, corps, entetes):
        appels.append((url, corps, entetes))
        return 200, b"{}"

    a.envoyer([A2, A1], "dest@example.test", "re_cle", poster=poster)
    a.envoyer([A1, A2], "dest@example.test", "re_cle", poster=poster)
    (url, corps, entetes), (_, _, entetes2) = appels
    assert url.startswith("https://api.resend.com")
    assert corps["to"] == ["dest@example.test"] and corps["from"].endswith("@lepermiscotier.fr>")
    assert entetes["Idempotency-Key"] == entetes2["Idempotency-Key"]  # l'ordre ne change pas la clé
    assert a.cle_idempotence([A3]) != a.cle_idempotence([A2])


def test_envoyer_refus_ne_montre_ni_cle_ni_adresse():
    with pytest.raises(SystemExit) as e:
        a.envoyer([A1], "dest@example.test", "re_secret",
                  poster=lambda *_: (422, json.dumps({"message": "domaine"}).encode()))
    assert "422" in str(e.value) and "re_secret" not in str(e.value) and "dest@" not in str(e.value)


def test_main_essai_sans_secrets(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(a, "lire_avis", lambda: [A2, A1])
    sortie = tmp_path / "e.html"
    assert a.main(["--etat", str(tmp_path / "v.json"), "--essai", str(sortie)]) == 0
    assert sortie.exists()
    assert "Top" not in capsys.readouterr().out  # aucun texte d'avis dans les logs


def test_main_sans_etat_envoie_le_courriel_etat_perdu(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(a, "lire_avis", lambda: [A2, A1])
    monkeypatch.setenv("RESEND_API_KEY", "k")
    monkeypatch.setenv("RAPPORT_DESTINATAIRE", "d@example.test")
    envoyes = []
    monkeypatch.setattr(a, "envoyer", lambda lot, dest, cle, perdu=False: envoyes.append(perdu))
    assert a.main(["--etat", str(tmp_path / "v.json")]) == 0
    sortie = capsys.readouterr().out
    assert envoyes == [True]  # état perdu : un courriel, pas un silence
    assert "::warning::" in sortie and "d@example.test" not in sortie


def test_main_sans_secrets_refuse(tmp_path, monkeypatch):
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    monkeypatch.delenv("RAPPORT_DESTINATAIRE", raising=False)
    with pytest.raises(SystemExit):
        a.main(["--etat", str(tmp_path / "v.json")])


def test_workflow_planifie_dans_l_environnement_des_secrets():
    import yaml

    texte = (Path(__file__).resolve().parents[1] / ".github" / "workflows" / "avis-app-store.yml").read_text(encoding="utf-8")
    flux = yaml.safe_load(texte)
    declencheurs = flux.get("on", flux.get(True))
    assert "schedule" in declencheurs and "workflow_dispatch" in declencheurs
    job = flux["jobs"]["avis"]
    assert job["environment"] == "app-store"
    cache = next(e for e in job["steps"] if str(e.get("uses", "")).startswith("actions/cache"))
    assert cache["with"]["key"].startswith("avis-vus-") and cache["with"]["restore-keys"] == "avis-vus-"
    assert "${{ github.run_id }}" in cache["with"]["key"]  # clé neuve à chaque passage
    assert flux["concurrency"]["cancel-in-progress"] is False
