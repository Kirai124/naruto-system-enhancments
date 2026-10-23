# 0.17.2 · gezielte native Klassenabläufe

Lokale Prüfung am 23.10.2026 in test12, Foundry 14.364 / N5eB 3.1.1. Nur eigene markierte QA-Actors, Ziel-Actors, Szenen und separate Combat-Dokumente verändert. Originalsystem, Class Mod Library und Produktionswelt unverändert.

## Tatsächliche Ergebnisse

- **245/245 Unit-Tests bestanden**, darunter zwei neue Regressionen zum gespeicherten Konzentrations-Zahlungsbetrag. Syntax und statische ESM-Verknüpfung: 361 Module.
- **43/43 gezielte native Prüfungen bestanden.** Das sind Assertions in den folgenden Abläufen, keine Behauptung von 43 unterschiedlichen vollständigen Casts.
- Ninjutsu: Zwei Void Shards reduzieren 11 auf 7; Chakra Recovery halbiert auf 3; erschöpftes Extended Molding kostet separat 5: insgesamt 8 Chakra und eine Recovery-Nutzung. Shards genau verbraucht, keine zusätzliche freie Molding-Nutzung, Inventar-Jutsu unverändert; fehlendes Chakra verbraucht keine weitere Recovery.
- Motes: 2 Elemental Motes gewähren 4 Professor-Chakra zusätzlich zum nach der Zahlung verbleibenden Fremdanteil. Der nächste Cast verbraucht zuerst den Professor-Anteil; Quellen und gewöhnliches Chakra korrekt nachgeführt.
- Genjutsu: Actualization-Schaden und Save-Malus gemeinsam für genau 2 Dice bezahlt und mit bestätigtem Ziel gespeichert. Echter nativer WIS-Save würfelt mit dem gespeicherten Malus und persistiert sein Ergebnis. Chakra Disruption bezahlt einmal, speichert seine GM-Anfrage und anschließend den Zuschlag am Ziel; dieselbe Anfrage wird nicht zweimal angewendet. Abgebrochene Zielbestätigung ohne Zahlung.
- Medical: Scalpel-Abbruch ohne Charge; Aktivierung verbraucht genau eine Charge, erzeugt ein virtuelles Waffenprofil und verhindert doppelte Aktivierung. Beenden gibt keine Charge zurück. Preserve Life bezahlt einmal, heilt zwei Ziele von 10 auf 40, verhindert Wiederholung und weist Überschreiten der halben maximalen HP vor weiterer Zahlung zurück.
- Medical: echter Jutsu-Cast und nativer Heilwurf, Channeled Healing einmal im gemeinsamen Vorgang; beide Ziele erhalten denselben Gesamtbetrag von 32 und steigen von 40 auf 72. Kein zweites Anwenden derselben Anfrage.
- Taijutsu: Frenzy-Abbruch ohne Die, Aktivierung für einen Die, doppelte Aktivierung ohne Zusatzverbrauch abgewiesen. Beenden entfernt den eigenen Frenzy-Effekt und erhält einen separat angelegten fremden Testeffekt.
- Taijutsu: Fire Armor für einen Die aktiviert. Der Combat-Recovery-Hook mit realem separatem Combat/Combatant erneuert zuerst den Pool und bezahlt anschließend einen Die Unterhalt. Wiederholung desselben Zugschlüssels bezahlt nicht erneut. Gezieltes Beenden entfernt den eigenen Formeffekt.
- Vier echte native Castingdialoge über die Browseroberfläche geöffnet und geschlossen: Ninjutsu, Genjutsu, Medical und Taijutsu. Danach Ressourcen und Actor-/Item-Quelldaten unverändert.
- Vorherige Einstellungen und Szenenansicht wiederhergestellt; Foundry-Weltzeit blieb unverändert.

## Gefundener und behobener Codefehler

Der kombinierte Ninjutsu-Cast bezahlte korrekt 8 und zeigte 8 auf seiner Chatkarte. Die anschließend angelegte Konzentration speicherte aber 10, weil die Shards zu diesem Zeitpunkt bereits verbraucht waren und der Preis erneut ermittelt wurde. Der Adapter übernimmt jetzt den bereits bestätigten Preis aus dem aktiven Castingvorgang; er zieht keine Ressourcen erneut ab. Das funktioniert auch ohne speziellen Castingmodus. Unbezahlte Vorgänge und fremde Effekte bleiben unverändert.

Nativer Nachtest nach Reload: **verfügbares Chakra 200 → 192; Chatkarte 8; Konzentration 8; separate Unterhaltsbasis 7; tatsächlicher Unterhalt 3**. Zwei Unit-Regressionen sichern die Trennung von Zahlung und Unterhalt sowie nicht betroffene Effekte/Verbrauch-aus ab.

Die allgemeinen Klassenkorrekturen aus [CLASS-QA.md](CLASS-QA.md) sind ebenfalls enthalten.

## Testmethode und Grenzen

Bestätigungsdialoge in den automatisierten nativen Abläufen wurden für die ausdrücklich festgelegten QA-Ziele kontrolliert beantwortet. Diese Reihe belegt reale Foundry-Dokumente, Zahlungen, Würfe und Zielanwendungen, aber keine manuelle Sichtprüfung jeder dieser Bestätigungen. Die vier abschließenden Castingabbrüche wurden dagegen tatsächlich über die nativen Dialogfenster in der Browseroberfläche bedient.

Der Zugbeginn wurde am registrierten nativen Combat-Recovery-Hook mit echten separaten Combat-Dokumenten geprüft. Ein vollständiger aktiver Kampfrundenlauf und die verschiedenen frühzeitigen Frenzy-Enden wurden hier nicht durchgespielt. Keine echten parallelen Spieler-/GM-Clients, keine vollständige Einzelprüfung jeder Unterklasse, keine Produktionsprüfung.

Vorläufe hatten korrigierte Testkonfigurationen: fehlende Aktivitäts-ID in der direkten Molding-Vorschau, ein Genjutsu ohne Save, falscher erwarteter Preis von Extended (korrekt 5) und einen Collection-Zugriff im Diagnosemakro. Foundry meldete außerdem eigene Canvas-/Combat-Tracker-Fehler beim künstlichen Combat-Anlegen und schnellen Szenenwechsel mit laufendem Scrolling-Text. Diese werden nicht als behobene Modulfehler ausgegeben; Szenenwechsel und Combat-Erstellung wurden für den Nachtest angepasst. Der finale Kosten-Nachtest und die vier Dialogabbrüche liefen nach Reload.

Nachweise im Entwicklungsprojekt: outputs/CLASS-WORKFLOWS-0.17.2.json, outputs/class-workflows-0.17.2.png; Unit-Protokoll lokal unter work/release-0172-final-tests.tap. Manifest-Version des laufenden Servers ist vor dem nächsten Serverstart noch gecacht; kein automatischer Welt-/Serverneustart ausgeführt.

## Veröffentlichung

Version 0.17.2 ist lokal vorbereitet, nicht automatisch veröffentlicht. Im lokalen GitHub-Repository den vorbereiteten Commit pushen und einen Release **v0.17.2** auf **main** anlegen. Als Assets beide Dateien aus dist anhängen: **module.json** und **naruto5e-system-enhancements-0.17.2.zip**. Als Latest veröffentlichen. Erst danach liefert der bestehende Foundry-Manifest-Link 0.17.2. Source-code-ZIPs ersetzen das Modul-ZIP nicht.
