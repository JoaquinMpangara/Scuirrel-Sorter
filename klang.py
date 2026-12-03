"""Owl: Klangsuche für den Server. Aus einem Wort werden die Aufnahmen, die danach klingen.

Das ist der Anschluss für Motion Studio: Die Engine fragt "violin" und bekommt die
ähnlichsten Aufnahmen aus dem Hörverzeichnis einer Bibliothek (Name.owl/hoerverzeichnis,
gefüllt von einsortieren.py und hoeren.py).

Braucht numpy, torch und transformers. Die liegen in .venv, der Server muss also mit
.venv/bin/python laufen. Ohne sie meldet die Suche das, der Rest des Servers läuft weiter.
Das Modell wird erst bei der ersten Frage geladen und bleibt dann im Speicher.
"""
import io
import json
import threading
import wave
from pathlib import Path

FELDER = ("id", "name", "ordner", "merkmal", "handlung", "umgebung", "tags", "dauer", "kanaele", "gehoert")
HOECHSTENS = 100

_lock = threading.Lock()
_ohr = None
_verzeichnisse = {}   # Pfad der Bibliothek -> (Stempel, Einträge, Matrix)
_texte = {}           # Suchtext -> Fingerabdruck


class NichtBereit(ValueError):
    """Die Suche kann nicht antworten: Modell oder Hörverzeichnis fehlt."""


def _hoeren():
    try:
        import hoeren
    except ImportError as grund:
        raise NichtBereit("Die Klangsuche braucht numpy, torch und transformers. "
                          "Den Server mit .venv/bin/python starten.") from grund
    return hoeren


def lade(bibliothek):
    """Einträge und Fingerabdrücke einer Bibliothek. Neu gelesen wird nur, wenn sich die Dateien ändern."""
    hoeren = _hoeren()
    ordner = hoeren.verzeichnis(bibliothek)[1]
    dateien = [ordner / "vektoren.f32", ordner / "eintraege.jsonl"]
    if not all(d.is_file() for d in dateien):
        raise NichtBereit(f"{Path(bibliothek).name} hat kein Hörverzeichnis mit Fingerabdrücken. "
                          "Erst einsortieren.py und hoeren.py laufen lassen.")
    stempel = tuple((d.stat().st_mtime_ns, d.stat().st_size) for d in dateien)
    alt = _verzeichnisse.get(str(bibliothek))
    if alt and alt[0] == stempel:
        return alt[1], alt[2]
    eintraege, matrix = hoeren.lade_vektoren(bibliothek)
    _verzeichnisse[str(bibliothek)] = (stempel, eintraege, matrix)
    return eintraege, matrix


def _textvektor(text, ohr):
    global _ohr
    if ohr is None:
        if text in _texte:
            return _texte[text]
        if _ohr is None:
            _ohr = _hoeren().Ohr()
        ohr = _ohr
    vektor = ohr.text([text])[0]
    if ohr is _ohr:
        _texte[text] = vektor
    return vektor


def suche(bibliothek, text, anzahl=10, ordner="", ohr=None):
    """Die Aufnahmen, die am ehesten nach dem Text klingen, beste zuerst.

    text    englisch, z. B. "violin" oder "car passing by"
    ordner  nur in diesem Ordner suchen: Hauptordner ("Tiere") oder mit Unterordner ("Tiere / Vögel")
    Jeder Treffer trägt naehe (höher ist ähnlicher) und die Felder aus dem Hörverzeichnis.
    """
    text = " ".join(str(text or "").split())
    if not text:
        raise ValueError("Suchtext fehlt.")
    anzahl = max(1, min(int(anzahl or 10), HOECHSTENS))
    stufen = [teil.strip() for teil in str(ordner or "").split(" / ") if teil.strip()]
    with _lock:  # ein Modell, eine Frage zur Zeit
        eintraege, matrix = lade(bibliothek)
        if not len(eintraege):
            return []
        naehe = matrix @ _textvektor(text, ohr)
    treffer = []
    for i in (-naehe).argsort():
        e = eintraege[i]
        if not matrix[i].any() or (e.get("ordner") or [])[:len(stufen)] != stufen:
            continue  # ohne lesbaren Ton oder im falschen Ordner
        treffer.append({**{f: e[f] for f in FELDER if f in e}, "naehe": round(float(naehe[i]), 3)})
        if len(treffer) == anzahl:
            break
    return treffer


def vokabeln(bibliothek):
    """Das Klangwissen als Vokabeln für den Wissensschatz: [[Name, Erklärung, Verweise], …]."""
    datei = Path(bibliothek).with_suffix(".owl") / "hoerverzeichnis" / "vokabeln.json"
    if not datei.is_file():
        raise NichtBereit(f"{Path(bibliothek).name} hat noch keine Klang-Vokabeln. Erst vokabular.py laufen lassen.")
    return json.loads(datei.read_text(encoding="utf-8"))


STUECK_HOECHSTENS = 180.0   # Sekunden


def stueck(bibliothek, kennung, von=0.0, laenge=30.0):
    """Ein Stück einer Aufnahme als WAV-Bytes, für die Filmausgabe von Motion Studio.

    Liest nur den verlangten Abschnitt. Die Aufnahme selbst bleibt unberührt.
    """
    eintraege, _ = lade(bibliothek)
    eintrag = next((e for e in eintraege if e.get("id") == kennung), None)
    if eintrag is None:
        raise ValueError("Diese Aufnahme gibt es im Hörverzeichnis nicht.")
    von, laenge = max(0.0, float(von or 0)), max(0.05, min(float(laenge or 30), STUECK_HOECHSTENS))
    with wave.open(str(Path(bibliothek) / eintrag["datei"]), "rb") as quelle:
        takt = quelle.getframerate()
        erster = min(int(von * takt), max(0, quelle.getnframes() - 1))
        quelle.setpos(erster)
        daten = quelle.readframes(int(laenge * takt))
        puffer = io.BytesIO()
        with wave.open(puffer, "wb") as ziel:
            ziel.setnchannels(quelle.getnchannels())
            ziel.setsampwidth(quelle.getsampwidth())
            ziel.setframerate(takt)
            ziel.writeframes(daten)
    return puffer.getvalue()
