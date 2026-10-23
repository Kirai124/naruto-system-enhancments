# Allgemeine Klassenprüfung · 23.10.2026

Umfang: gemeinsame Infrastruktur von Ninjutsu Specialist, Genjutsu Specialist, Medical-Nin und Taijutsu Specialist. Arbeitsstand nach veröffentlichtem 0.17.1; die hier beschriebenen Korrekturen sind noch kein neuer veröffentlichter Release. Keine Produktionswelt, kein Originalsystem und keine Class Mod Library verändert.

## Ergebnis

- Vollständige vorhandene Unit-Reihe plus fünf neue Regressionen: **243/243 bestanden**.
- Ausgangsstand: 204/238, 34 Fehler. Diese waren eine Mischung aus defensiven API-Problemen und veralteten Testfixtures, keine Liste von 34 nachgewiesenen Spielfehlern.
- Lokale Welt test12: alle vier Klassenfenster tatsächlich gerendert und geschlossen; keine Abschnittsfehler.
- Je Klasse fünf Wirkkosten-/Unterhaltsvorschauen (D/C/B/A/S): 20 Wirkkostenvergleiche mit der nativen Berechnung sowie 20 nichtnegative Unterhaltsvorschauen. Kein neuer Cast ausgeführt und keine Regelprogression aus diesen generischen Test-Jutsu abgeleitet.
- Actor-/Item-Quelldaten und verfügbares Chakra während Vorschau und Fensterprüfung unverändert. Nur das Ergebnisjournal wurde anschließend auf dem markierten Medical-QA-Actor gespeichert.
- Vorherige Klassen-Einstellungen im finally-Block wiederhergestellt und erfolgreich geprüft.
- Nach Reload und Prüfungen keine Browser-Konsolenfehler. Foundry 14.364 / N5eB 3.1.1. Der bereits laufende Server meldet im geladenen Manifest noch 0.17.0; neue lokale Quelldateien wurden durch Browser-Reload geladen. Kein Server-/Welt-Neustart durchgeführt.

## Korrigierte Codeprobleme

1. Kosten-API: optionale Taijutsu-Erweiterungen dürfen ohne globale Foundry-Umgebung nicht abbrechen. Inaktive Stancer-Prüfungen lesen nicht vorzeitig Item-Flags.
2. Ninjutsu-Folgecasts: erst ein tatsächlich vorhandenes Ticket prüfen; kein Zugriff auf ein fehlendes Ticket bei ebenfalls fehlender Actor-UUID.
3. Castingdialoge: optionale Klassenfelder nur mit zugehörigem Actor/Activity einfügen. Ein fremder Dialog ohne diese Daten behält die native Kostenanzeige.
4. Ninjutsu-Schadensvorbereitung: Effekte als iterable Sammlung lesen; leere oder noch nicht angebundene Effektsammlungen erzeugen keinen Zusatzschaden/Abbruch.
5. Öffentliche Feature-Auswahl und CM-Sperrprüfung verwenden die übergebene Umgebung statt eines ungebundenen globalen game.
6. API-Versionsauskunft folgt den von Foundry geladenen Moduldaten, statt dauerhaft 0.17.0 zu behaupten; Offline-Fallback 0.17.1.

## Korrigierte Testfixtures

- Refined- und Molding-Mocks unterscheiden angefragte Flag-Namen. Ein Molding-Cast ist dadurch nicht fälschlich zugleich ein Shatter-Unterbrechungsmarker oder eine anders geformte Cast-Verstärkung.
- Zielmock hat Flag-Zugriff, Spielmock eine Actor-Sammlung.
- Der Test zur manuellen Aktionsökonomie erlaubt den bereits vorgesehenen Force-of-Rage-Zustandsmarker und prüft weiterhin das unveränderte native consume.action. Keine Automatisierung zusätzlicher Aktionen.
- Lifecycle-Unit prüft init, elf eindeutige Einstellungen und registrierten ready-Handler. Ein vollständiger Foundry-ready-Ablauf wird nicht länger mit einem Fake ohne Actor-Klassen/Combats ausgeführt; der echte Modulstart ist separat lokal geprüft.

Zusätzliche Regressionen: API-Umgebung und Versionsauskunft; fehlendes Folgecast-Ticket; iterable Effektsammlung; Genjutsu-Save-Grenzen mit Greater Mastery/Higher Understanding; gemeinsamer Actualization-Batch und Überziehungsschutz ohne Actor-Mutation.

## Grenzen

Keine vollständige Einzelprüfung jeder Unterklassenfähigkeit. Keine neuen bestätigten Schadens-/Heilungsanwendungen, Rasten, echten Mehrclient-/Spielerrechte oder Kampfzugwechsel in dieser Prüfserie. Frühere vier native Cast-Prüfungen bleiben historische Nachweise für den damaligen Stand. Der ältere Online-Castfehler wurde nicht online reproduziert. Die 243 bestandenen Tests sind kein Beweis für vollständige Fehlerfreiheit.

Nachweise: GENERAL-CLASS-NATIVE-RESULTS.json und general-class-audit-foundry.png im übergeordneten outputs-Ordner; vollständiger Testlauf lokal unter work/general-class-audit-final.tap.
