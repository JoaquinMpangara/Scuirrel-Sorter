# WhitehouseStudioSuite

[Website gestalten](https://whitehousestudiosuite.joaquinmp.chatgpt.site/studio/editor/) · [Logo bearbeiten](https://whitehousestudiosuite.joaquinmp.chatgpt.site/studio/editor/#logo-editor) · [Flyer gestalten](https://whitehousestudiosuite.joaquinmp.chatgpt.site/studio/editor/flyer.html)

Die [öffentliche Vorschau](https://whitehousestudiosuite.joaquinmp.chatgpt.site/studio/) funktioniert ohne Anmeldung. Die Arbeit bleibt im Browser. Sichere ein bearbeitbares Projekt vor dem Schließen als Datei. Das Website-ZIP enthält die fertige Seite mit den angezeigten Bildern. Es lässt Briefing, Projektdatei und weitere Referenzfotos weg.

| Werkzeug | Umfang |
|---|---|
| Website | Vier Layouts, Fotos, Farben, Textbewegung, Vorschau, Projektimport und HTML im ZIP |
| Logo | Hintergrund freistellen, Farben reduzieren, PNG und Vektorpfade als SVG speichern, Entwurf an den Flyer übergeben |
| Flyer | Drei Vorlagen mit Ebenen, Texte und Bilder bearbeiten, Schritte rückgängig machen, Projekt laden, SVG und PNG exportieren |

Die eigenständige Ausgabe enthält das Beispiel Sonnenwende. Ältere Projekte im Format `frame-project` Version 1 übernehmen ihre Projektfelder und Bilder. Das frühere Speziallayout wird mit der neuen Vorlage dargestellt und kann optisch abweichen. Ein gemeinsames Konto, Cloud-Sync, KI-Generierung und direktes Hosting von Benutzerprojekten sind nicht aktiv.

## Lokal starten

In diesem Unterordner mit Node.js ab 22.2 ausführen. Für den Start werden keine Pakete oder Zugangsdaten benötigt.

```sh
node studio.mjs
```

Danach [die lokale Auswahl öffnen](http://127.0.0.1:8772/studio/). Der Server bindet nur die Loopback-Adresse. Strg+C beendet ihn. Für einen anderen Port die Nummer als Argument angeben.

## Prüfen und bauen

```sh
node --test tests/routes.mjs tests/logo-core.mjs tests/flyer-core.mjs
node studio.mjs build .local
node verify-live.mjs
```

Der zweite Befehl erzeugt `.local/dist/server/index.js` als Worker-Modul mit allen 16 Dateien. `routes.json` bestimmt die freigegebenen Pfade, Dateitypen und HTTP-Regeln. `response.mjs` liefert diese Dateien aus. Der letzte Befehl vergleicht die öffentliche Ausgabe mit diesem Quellstand über anonyme GET-Anfragen. Er benötigt curl ab 7.84 und Netzwerkzugriff.

Die Browserprüfungen laufen mit Playwright und Chromium.

```sh
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node --test tests/browser.mjs
```

Bei vorhandenem Chromium lässt sich der Pfad mit `CHROMIUM_PATH` angeben. Die Tests führen die Bedienabläufe ohne externe Anfragen bei 390 und 1440 Pixeln aus.

## Stand der Veröffentlichung

WSS-01 umfasst den Browsercode in `public/studio/`, die Freigabeliste, den lokalen Server, den Worker-Bau, die Bildquelle in `sun.mjs` und die Tests. Die öffentliche Anwendung hat keinen Zugriff auf die Scuirrel-Datenbank. Lokale Bearbeitungen werden nicht automatisch an andere Geräte oder GitHub übertragen.

## Scuirrel

[Importierbare Pinnwand](scuirrel/WSS-01-Public.scuirrel.json) · [Codebrücke](scuirrel/WSS-01-Public-Codebruecke.json) · [Prüfsummen und öffentlicher Stand](scuirrel/WSS-01-Public.json)

Der geprüfte Anwendungscode gehört zu [a14d33c](https://github.com/JoaquinMpangara/Scuirrel-Sorter/commit/a14d33c2c518285ce84572fb1030848715774177). Die zugehörigen Berichte folgen in einem eigenen Commit, damit der Verweis auf den Build unveränderlich bleibt. Die Pinnwand enthält sechs Karten und fünf Beziehungen. Die Codebrücke ordnet die Berichte mit SHA-256 dem jeweiligen Quelltext zu.
