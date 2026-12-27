# Proletegames

Alle Spiele des MST (Hose abe, Tschigg, Molotow, Schieber) mit Gesamtstatistik, unabhängig von einem Trip.
Adresse: https://jnhbr.github.io/proletegames/?c=CODE · Repo `jnhbr/proletegames` (GitHub Pages, Branch `main`)

## Aufbau
- `index.html` + `app.js`: Rahmen, Namen, Datenbank. Die Spiele selbst liegen nur einmal in `../proleteferie/` (`games.js`, `reise.css`, `config.js`, Jasssymbole) und werden von dort geladen. **Änderungen an Spielen immer in Proleteferie machen**, danach in beiden `sw.js` die Version erhöhen. Unterschiede steuert `window.GAMES_APP`.
- Zugang nur mit Link: der Code (20 Zeichen) steht nie im Repo, sondern in `privat/echt.json` (gitignored). Er bleibt in der Adresse, damit ihn das iPhone beim «Zum Home-Bildschirm» behält (darum auf iPhones auch kein Manifest).
- Daten: Firestore meine-r, `proletegames/<code>/personen/<id>` (`vor`, `nach`; Mitglieder `m<Nr>`, selbst Hinzugefügte `g…`) und `/spiele/<id>`. Regeln in `../pflanzis/firestore.rules`.
- Beim ersten Öffnen: «Wie heisst du?». Angezeigt wird der Vorname, bei gleichen Vornamen mit so vielen Buchstaben des Nachnamens wie nötig (`namenSetzen`).

- Laufende Spiele sehen alle. Rangliste, Statistik und «Gespielt» zeigen nur Spiele, bei denen man selbst dabei war (`dabei`/`gewertet` in games.js); in Proleteferie zählt alles.
- Favoriten: `personen/<ich>.fav` + `favZeit`, nur diese Namen stehen beim Spielstart, Rest über «Alle anzeigen». Wer nichts gespeichert hat, bekommt den Standard `personen/<id>.std` (Liste `std` in der Datendatei, gesetzt mit `anlegen.mjs`).
- «Teilen» oben rechts: QR-Code (auf dem Gerät gezeichnet, auch offline) und Link. Menü (Name ändern usw.) über den Titel.

## Abgleich mit Proleteferie (`../proleteferie/abgleich.js`)
- Trip-Feld `info.games = {code, key}`. Jedes Spiel des Trips wird als Kopie `spiele/f_<id>` mit `trip` (Name) und `tripKey` geschrieben, Personen übersetzt über `info.gamesZu` oder einen eindeutigen Namen. Der Trip-Code steht nie in Proletegames (dort hängen Abrechnung und Buchungen dran).
- Kopien sind in Proletegames nur zum Ansehen, ändern geht im Trip. Laufende Runden werden erst nach dem Speichern kopiert.
- Wer tippt, schreibt sofort; andere Handys nur, wenn die Kopie nach 20–50 s noch fehlt.
- Unklare Namen: gelbe Zeile auf der Games-Seite, sonst Trip-Menü → «Namen in Proletegames».
- Neue Trips werden automatisch verbunden, wenn das Handy den Code schon kennt.
- Proleteferie zeigt nur die Statistik der Ferien, Proletegames alles zusammen.

## Personen und Trip anlegen
`node anlegen.mjs privat/echt.json` (überschreibt keine bestehenden Personen).

## Testen
Lokale Datenbank: `/opt/homebrew/opt/openjdk@17/bin/java -jar ~/.cache/firebase/emulators/cloud-firestore-emulator-*.jar --host 127.0.0.1 --port 8085 --rules ../pflanzis/firestore.rules`, dann `node anlegen.mjs privat/test.json --emu` und in `Projekte/` `python3 -m http.server 8792 --bind 127.0.0.1`. Beide Apps mit `?emu` öffnen.

## Icon
Bild von ChatGPT (`design/ober-chatgpt.png`, Vorlage: echte Karte «Schellen-Ober» und Schelle der Schellen-Ass), das MST-Logo setzt `design/_bauen/icon.py` unverändert ein und erzeugt alle Grössen (`/usr/bin/python3 icon.py`). `beni.py` stellt die Figur frei für unten auf der Startseite (`beni.webp`; bei Änderung `?2` in app.js und sw.js erhöhen; in games.js und beiden sw.js). Gemini lehnt Bilder nach Vorlage ab.

## Sicherung
Der Worker von Proleteferie sichert auch diese Sammlung stündlich: `node ../proleteferie/worker/sicherung.mjs liste CODE`.
