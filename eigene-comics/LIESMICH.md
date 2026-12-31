# Eigene Comics am Flohmarkt

Der Stand zeigt vier Alben und vier Taschenbücher mit George. Alle Cover zeichnet das Spiel selbst.

So tauschst du ein Heft:

1. Lege dein Coverbild in diesen Ordner, zum Beispiel `heft-1.jpg`.
2. Trage es in `liste.json` in der gewünschten Zeile ein:

   ```json
   { "titel": "Mein Heft", "bild": "heft-1.jpg", "format": "album" }
   ```

3. Speichern. Läuft `npm run dev`, lädt das Spiel neu. Sonst neu bauen.

| Feld     | Bedeutung                                                      |
| -------- | -------------------------------------------------------------- |
| `titel`  | Name, der unten im Hinweis steht                               |
| `bild`   | Dateiname mit Endung                   |
| `format` | `album` für flache große Hefte, `taschenbuch` für dicke kleine |

- 1 bis 8 Zeilen, von links nach rechts auf dem Tisch. Dieselben Cover stecken in den Kisten und hängen an der Leine.
- Bildformate: JPG, PNG, WebP. Am besten hochkant, gerade zugeschnitten, ab 640 × 850 Pixel. Überstehende Ränder werden gleichmäßig abgeschnitten.
- Ohne Bild erscheint eine George-Zeichnung.
- Fehlt eine Datei, bleibt die Ersatzzeichnung oder der Reihentitel liegen und die Browserkonsole nennt den Namen.
- Git ignoriert die Bilder in `eigene-comics/`. Sie liegen nur bei dir, also selbst sichern. `liste.json` ist dagegen versioniert, die Titel landen bei einem Commit im Repo.
- Ein fertiger Build enthält die Bilder. Wer den Build bekommt, bekommt auch sie.
