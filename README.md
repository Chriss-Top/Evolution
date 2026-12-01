# Evolution – erste einfache Version

Ein browserbasiertes Evolutionsspiel ohne Fitnessfunktion: Kreaturen fressen, teilen sich ab einer Energieschwelle, vererben ihre (leicht mutierten) Gene und sterben bei 0 Energie oder im Alter.

## Starten
- `index.html` per Doppelklick im Browser öffnen. Kein Server, kein Build nötig.
- Welt wählen, Startarten einstellen (oder Vorlagen anklicken), „Simulation starten“.
- In der Spielansicht: Pause, Tempo 1×–20×, Neustart, Zurück zum Start. Klick auf eine Kreatur zeigt ihre Werte (und ihre Sichtweite als gestrichelten Kreis).
- Balancing-Check headless: `node balance.js` (optional Rundenzahl, Standard 10000).

## Dateien
| Datei | Inhalt |
|---|---|
| `config.js` | alle Parameter, Welten, Vorlagen, Standard-Setup |
| `sim.js` | Simulation ohne DOM (läuft auch in Node) |
| `render.js` | Canvas-Zeichnung von Welt und Diagramm |
| `ui.js` | Startbildschirm, Knöpfe, Seitenleiste, Spielschleife |
| `balance.js` | Headless-Balancing-Check für alle vier Welten |

## Wichtigste Entscheidungen
- **Weltgröße fest 1000×700** Simulationseinheiten; der Canvas skaliert nur die Darstellung.
- **Gitter (50 px)** für Kreaturen und Pflanzen wird jede Runde neu aufgebaut – einfach und schnell genug für 600 Kreaturen.
- **Energie:** Speicher = 60·Größe³. Grundverbrauch = 0,03·Größe³·(1 + 0,6·Kraft + 0,5·Jagd). Bewegung = 0,035·Größe³·Geschwindigkeit². Beim Umherwandern bewegt sich eine Kreatur nur mit 40 % Tempo (spart Energie).
- **Teilung** ab 80 % Energie; kostet fest 4 Energie plus Tarnung·35 % der max. Energie; das Kind bekommt die Hälfte der Restenergie.
- **Mutation:** jedes Gen += Normalverteilung · Mutationsrate · Wertebereich, begrenzt auf den Bereich (Farbe läuft im Kreis).
- **Sichtweite** = 70·(0,6 + Jagd)·(0,7 + 0,3·Größe)·Welt-Faktor. **Entdeckung** getarnter Beute mit Wahrscheinlichkeit 1 − Tarnung·(1 − 0,7·Jagd).
- **Kampfkraft** = (0,2 + Kraft)·Größe; Siegchance des Jägers = eigene Kraft / Summe. Jäger greifen nur Kreaturen bis 110 % der eigenen Kraft an.
  - Jäger gewinnt: Beute stirbt, Jäger erhält (Energie + 0,8·Max-Energie + 15)·0,9·Ernährung und verdaut danach 80 Runden (keine neue Jagd).
  - Beute gewinnt: Jäger verliert 25 % seiner Energie, die Beute erhält die Hälfte davon, Jäger 60 Runden Pause.
- **Verdauungspause** war die wichtigste Stellschraube: ohne sie haben die Räuber die Beute überjagt und sind danach verhungert.
- **Flucht:** Jede Kreatur flieht vor Fleischfressern in Sichtweite, die stärker sind als sie selbst.
- **Populationsgrenze 600:** darüber findet keine Teilung statt.
- **Welten** sind reine Parameterobjekte (Pflanzenwachstum, max. Pflanzen, Verbrauchsfaktor, Sichtfaktor, Oasen, Jahreszeiten). Tundra: Sinus-Jahreszeiten mit 2000 Runden Periode, im Winter 5 % Wachstum (Canvas wird heller).

## Ergebnis des Balancing-Checks (Standard: 60 Grasfresser + 8 Räuber, 10.000 Runden)
Keine Welt stirbt aus, keine klebt am Maximum (in allen Läufen 0 % der Zeit an der Grenze 600). Die Zahlen schwanken zufällig zwischen Läufen.

| Welt | Population (Pflanzen-/Fleischfresser) | Räuber | Durchgesetzte Gene |
|---|---|---|---|
| Grasland | stabil ~250–300 | halten sich meist 4.000–8.500 Runden, sterben dann oft aus | klein (Größe ~0,65), sehr schnell (~1,9), wenig Kraft/Tarnung |
| Dschungel | stabil ~350–400, anfangs großer Räuber-Boom (bis ~100) und Absturz | überleben oft 4.000 bis über 10.000 Runden | klein, schnell, auffällig **hohe Jagd (~0,6)** – bessere Sicht lohnt sich bei kurzer Sichtweite |
| Wüste | ~100–190, knapp an den Oasen | sterben meist früh (1.000–3.000 Runden) | klein, schnell, kaum teure Extras |
| Tundra | starke Jahreszyklen: ~300–400 im Sommer, ~30–80 nach dem Winter | meist 2.500–3.500 Runden, in einem Lauf dauerhaft (Räuber-Beute-Zyklen) | klein, schnell, wenig Kraft |

Allgemein: **kleine Größe und hohe Geschwindigkeit setzen sich fast überall durch**, weil kleine Kreaturen sich mit wenig Futter teilen können. Tarnung setzt sich nicht durch, solange es kaum Räuber gibt (sie verteuert die Vermehrung).

## 5 Vorschläge für Version 2
1. **Sinnesorgane/Gehirn als Gene:** einfache Gewichte statt fester Regeln (z. B. kleines neuronales Netz), damit sich Verhalten mitentwickelt.
2. **Sexuelle Fortpflanzung** mit Partnerwahl und Rekombination; Artbildung über genetischen Abstand erkennen und Arten farbig im Diagramm zeigen.
3. **Gelände:** Wasser, Hindernisse, Höhenzüge und Klimazonen in einer Welt, damit sich lokal verschiedene Arten entwickeln.
4. **Stammbaum-Ansicht** und Export der Gen-Verläufe (CSV), plus Diagramm der Durchschnittsgene über die Zeit.
5. **Bessere Balance für Räuber:** Rudeljagd, Aas (tote Kreaturen bleiben als Fleisch liegen) und Sättigung, damit Fleischfresser nicht so oft aussterben und Größe/Kraft gegen Kleinheit konkurrieren können.
