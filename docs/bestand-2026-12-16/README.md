# Scuirrel und Mission Control · Bestandsaufnahme vom 16.12.2026

**Status: Mockup mit lokalen Teilfunktionen. Die Produktionssteuerung ist nicht abgenommen.**

[Importierbares Scuirrel-Board](Bestand.scuirrel.json) · [Separates Arbeitspaket #4](https://github.com/JoaquinMpangara/Scuirrel-Sorter/issues/4)

## Mockup · keine Produktionsfreigabe

Die Vorschau zeigt Karten und öffnet Werkzeuge. Eine zentrale Steuerung ist nicht belegt.

**Abnahme offen** — Einen Auftrag anlegen, ausführen und sein Ergebnis nach Neuladen unter derselben ID wiederfinden.

## Pinnwand · lokal

Karten, Medien, Unterboards, Verbindungen und JSON-Import sind im Code vorhanden. Änderungen liegen in IndexedDB. Externe Medien fehlen teilweise.

**Abnahme offen** — Karte verschieben, verbinden, neu laden und auf einem zweiten Gerät mit Medien wiederherstellen.

## Codebrücke · Import

Berichte, Prüfsummen und Modulbezüge stammen aus Exporten. Fünf Importtests bestanden. Ein Rückkanal zum Repository fehlt.

**Abnahme offen** — Einen Befund an eine echte Revision binden und den zugehörigen Prüfstatus erneut aus der Quelle lesen.

## Quellarchiv · ab 22.10.2026

Die Vorschau verlinkt GitHub und zeigt vier ausgewählte Stände. Für 22.–31. Oktober ergab die Suche in beiden Repositories keine Treffer. Die Vollständigkeit ist offen.

**Abnahme offen** — Quellen und Datumsgrenzen je Projekt abgleichen. Eine ältere Revision öffnen und den Inhalt verifizieren.

## Terminkalender · Verweis

Das Office öffnet Google Kalender. Die Wochenansicht aus dem Entwicklungszweig ist hier nicht eingebunden.

**Abnahme offen** — Einen autorisierten Testtermin im Office anlegen und die identische Termin-ID nach Neuladen prüfen.

## Veröffentlichung · extern

Der Vorschau-Build lief über GitHub und Vercel. Scuirrel selbst startet und überwacht keine Veröffentlichung.

**Abnahme offen** — Aus einem Board eine Vorschau starten. Commit, URL und Fehlerstatus zur Karte zurückmelden.

## Forschung · Belege

Die Codebrücke zeigt vorhandene Befunde. Automatische Versuche und die Rückmeldung von Messbrücke und Professor sind offen.

**Abnahme offen** — Eine Hypothese samt Gegenprobe ausführen und Messwerte mit Quelle an die Karte hängen.

## Falcon · Übergabe offen

Ein geräteübergreifender Zugriff der Web-App auf die Ablage ist nicht nachgewiesen. Issue #4 behandelt separat den Fall FR-I999-AP1.

**Abnahme offen** — Dasselbe Objekt am Zielgerät anhand von Fall-ID, Revision und Prüfsumme wiederfinden.

## Motion Studio · Not-Aus inaktiv

Werkstattlinks öffnen Ziele. Der Entwurf für eine Sperre neuer Anfragen belegt keinen Stopp laufender Prozesse.

**Abnahme offen** — In einer isolierten Testumgebung Start, Stopp laufender Arbeit, Sperre neuer Aufträge und kontrollierten Wiederanlauf prüfen.

## Prüfbasis

Quellprüfung der Vorschau am 16.12.2026 und fünf bestandene Tests mit Node.js im Motiontime-Arbeitszweig. Die Bedienung der veröffentlichten Oberfläche und die Ende-zu-Ende-Steuerung sind ungeprüft.

```sh
node --test tests/motiontime-scuirrel.mjs
```

Priorität hat ein durchgängiger Auftrag mit nachprüfbarer Revision und Rückmeldung. Dieses Dokument verändert weder Produktionsfreigaben noch den Status von Issue #4.
