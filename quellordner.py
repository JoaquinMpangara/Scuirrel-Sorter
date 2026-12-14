"""Stellt die Ordner der Quellplatte in einer fertigen Eagle-Bibliothek wieder her.

Jede Aufnahme bekommt zusätzlich zu ihrer Rubrik den Ordner, in dem ihr Original lag,
unter einem eigenen Wurzelordner "Quellen". Es wird keine Audiodatei angefasst, nur die
Metadaten. Woher eine Aufnahme kam, steht in <owl>/fertig.jsonl ("quelle", relativ zur
Quellplatte). Eagle muss dabei geschlossen sein.

    python quellordner.py <bibliothek> <owl>            # anlegen
    python quellordner.py <bibliothek> <owl> --probe    # nur zählen
    python quellordner.py <bibliothek> <owl> --zurueck  # rückgängig machen
"""
import argparse
import json
import shutil
import subprocess
import time
from pathlib import Path

from einsortieren import Bibliothek, schreibe_json

WURZEL = "Quellen"
EIGENE = "Eigene SFX"           # Aufnahmen mit dem Tag "Quelle Joaquin" kamen von einer anderen Platte
EIGENE_TAG = "Quelle Joaquin"


def eagle_laeuft():
    return subprocess.run(["pgrep", "-x", "Eagle"], capture_output=True).returncode == 0


def ordnerpfad(eintrag):
    """Die Ordnernamen unter "Quellen" für eine Aufnahme, ohne den Dateinamen."""
    teile = [t.strip() for t in eintrag["quelle"].split("/")[:-1] if t.strip()]
    if EIGENE_TAG in (eintrag.get("tags") or []):
        teile = [EIGENE] + teile
    return teile


def knoten_pfad(bib, teile):
    knoten = bib._knoten(bib.meta["folders"], WURZEL)
    for name in teile:
        knoten = bib._knoten(knoten["children"], name)
    return knoten["id"]


def lege_an(bib, eintraege, sicherung, melde=print):
    if any(k["name"] == WURZEL for k in bib.meta["folders"]):
        raise SystemExit(f'Der Ordner "{WURZEL}" gibt es schon. Erst --zurueck, dann neu anlegen.')
    sicherung.mkdir(parents=True, exist_ok=True)
    shutil.copy2(bib.pfad / "metadata.json", sicherung / "metadata.json")
    shutil.copy2(bib.pfad / "mtime.json", sicherung / "mtime.json")
    vorher, fehlt, jetzt = {}, [], int(time.time() * 1000)
    for i, e in enumerate(eintraege, 1):
        meta_pfad = bib.pfad / "images" / f"{e['id']}.info" / "metadata.json"
        if not meta_pfad.exists():
            fehlt.append(e["id"])
            continue
        meta = json.loads(meta_pfad.read_text(encoding="utf-8"))
        ziel = knoten_pfad(bib, ordnerpfad({**e, "tags": meta.get("tags", [])}))
        vorher[e["id"]] = list(meta.get("folders", []))
        if ziel not in meta["folders"]:
            meta["folders"].append(ziel)
            meta["modificationTime"] = meta["lastModified"] = jetzt
            schreibe_json(meta_pfad, meta)
            bib.mtime[e["id"]] = jetzt
        if i % 5000 == 0:
            melde(f"{i} von {len(eintraege)}")
    schreibe_json(sicherung / "ordner-vorher.json", vorher)
    bib.sichere()
    return len(vorher), fehlt


def nimm_zurueck(bib, sicherung, melde=print):
    vorher = json.loads((sicherung / "ordner-vorher.json").read_text(encoding="utf-8"))
    jetzt = int(time.time() * 1000)
    for kennung, ordner in vorher.items():
        meta_pfad = bib.pfad / "images" / f"{kennung}.info" / "metadata.json"
        if not meta_pfad.exists():
            continue
        meta = json.loads(meta_pfad.read_text(encoding="utf-8"))
        if meta.get("folders") != ordner:
            meta["folders"] = ordner
            meta["modificationTime"] = meta["lastModified"] = jetzt
            schreibe_json(meta_pfad, meta)
            bib.mtime[kennung] = jetzt
    bib.meta["folders"] = [k for k in bib.meta["folders"] if k["name"] != WURZEL]
    bib.sichere()
    melde(f"{len(vorher)} Aufnahmen zurückgesetzt, Ordner \"{WURZEL}\" entfernt.")


def zaehle(knoten):
    return 1 + sum(zaehle(k) for k in knoten["children"])


def main(argumente=None):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("bibliothek")
    p.add_argument("owl")
    p.add_argument("--probe", action="store_true")
    p.add_argument("--zurueck", action="store_true")
    a = p.parse_args(argumente)
    if not a.probe and eagle_laeuft():
        raise SystemExit("Eagle läuft. Bitte erst Eagle beenden, sonst überschreibt es die Änderungen.")
    owl = Path(a.owl)
    sicherung = owl / "sicherung-quellen"
    bib = Bibliothek(a.bibliothek)
    if a.zurueck:
        return nimm_zurueck(bib, sicherung)
    eintraege = [json.loads(z) for z in (owl / "fertig.jsonl").read_text(encoding="utf-8").splitlines() if z.strip()]
    if a.probe:
        pfade = {tuple(ordnerpfad(e)) for e in eintraege}
        alle = {p[:i] for p in pfade for i in range(1, len(p) + 1)}
        print(f"{len(eintraege)} Aufnahmen, {len(alle)} Ordner unter \"{WURZEL}\"")
        return
    t = time.time()
    anzahl, fehlt = lege_an(bib, eintraege, sicherung)
    wurzel = next(k for k in bib.meta["folders"] if k["name"] == WURZEL)
    print(f"{anzahl} Aufnahmen einsortiert, {zaehle(wurzel) - 1} Ordner, {len(fehlt)} fehlen, {time.time() - t:.0f} s")
    if fehlt:
        print("fehlend:", ", ".join(fehlt[:20]))


if __name__ == "__main__":
    main()
