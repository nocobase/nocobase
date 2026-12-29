---
pkg: "@nocobase/plugin-ai"
title: "KI-Mitarbeiter mit MCP verbinden"
description: "Verbinden Sie KI-Mitarbeiter mit MCP-Diensten, testen Sie die Verfügbarkeit von MCP-Diensten und verwalten Sie Berechtigungen für MCP-Tool-Aufrufe."
keywords: "KI-Mitarbeiter Skills,MCP,Model Context Protocol,tools"
---

# MCP-Anbindung

KI-Mitarbeiter können MCP-Dienste anbinden, die dem Model Context Protocol (MCP) entsprechen. Nach der Anbindung eines MCP-Dienstes können KI-Mitarbeiter die vom MCP-Dienst bereitgestellten Tools nutzen, um Aufgaben zu erledigen.


## MCP-Konfiguration

Im MCP-Konfigurationsmodul können Sie neue MCP-Dienste hinzufügen und bereits angebundene MCP-Dienste verwalten.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Einen entfernten MCP-Dienst hinzufügen

Klicken Sie in den MCP-Einstellungen auf **Hinzufügen**. Geben Sie einen eindeutigen Namen, einen Anzeigetitel und bei Bedarf eine Beschreibung ein. Wählen Sie HTTP (Streamable) oder SSE, geben Sie die URL des Dienstes ein und ergänzen Sie die erforderlichen Header. Die Oberfläche und die API akzeptieren für `transport` nur die festen Werte `http` und `sse`.

Nur die URL und die Header-Werte unterstützen Variablen. Sie können Umgebungsvariablen verwenden. Wenn Sie die Abhängigkeit vom aktuellen Benutzer aktivieren, stehen auch Variablen des aktuellen Benutzers und der NocoBase-Anfrage zur Verfügung. Header-Namen und Transportart müssen fest vorgegeben sein.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Verfügbarkeitstest

Prüfen Sie die Verbindung mit dem Verfügbarkeitstest. Bei benutzerabhängigen Diensten verwendet der Test Ihr Konto und die aktuelle Anfrage.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Stdio-Dienste bereitstellen und migrieren

:::warning Migration erforderlich

Beim Upgrade werden ältere Stdio-Dienste mit der Kennzeichnung **Migration required** deaktiviert. Bis zur Migration sind nur **View configuration** und **View tools** verfügbar. Die Werkzeugliste zeigt ohne Verbindung zum Dienst nur Werkzeuge mit gespeicherten Berechtigungen. Sie kann deshalb leer oder unvollständig sein. Sie können den Dienst weder testen, aktivieren, bearbeiten noch löschen und auch keine Berechtigungen ändern. KI-Mitarbeiter können die Werkzeuge nicht aufrufen.

:::

Bitten Sie den für die Bereitstellung zuständigen Administrator, Befehl, Argumente und Umgebungsvariablen zu prüfen und den Dienst in `storage/ai/mcp/servers.json` einzutragen. Ist `STORAGE_PATH` gesetzt, gilt der Pfad `$STORAGE_PATH/ai/mcp/servers.json`. Die Datei enthält ein JSON-Array. Setzen Sie für dieses Beispiel die NocoBase-Umgebungsvariable `CATALOG_PATH` auf den Installationspfad des Dienstes, etwa `/opt/mcp/catalog`.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "{{ $env.CATALOG_PATH }}"
  }
]
```

Jeder Dienst braucht einen eindeutigen `name`. Behalten Sie bei der Migration den ursprünglichen `name` bei. `command` ist erforderlich, `args` und `env` sind optional. Lassen Sie `enabled` und `fromFile` weg.

Beim Testen und Herstellen einer Verbindung ersetzt NocoBase `$env`-Variablen nur in `command`, in den einzelnen Einträgen von `args` und in den Werten von `env`. Die Schlüssel von `env` und der Wert von `transport` bleiben unverändert. Stdio unterstützt keine Variablen des aktuellen Benutzers oder der Anfrage. Fehlt eine Variable ohne Standardwert, wird die Verbindung zu diesem Dienst nicht hergestellt.

Speichern Sie die Datei und starten Sie NocoBase neu. Beim Aktualisieren der Seite oder beim Neuaufbau der Verbindungen wird die Datei nicht erneut eingelesen. Prüfen Sie, ob **Migration required** in den MCP-Einstellungen verschwunden ist. Der migrierte Dienst bleibt deaktiviert. Aktivieren Sie ihn manuell, um alle Werkzeuge zu sehen. Bereits über die Datei verwaltete Dienste behalten ihren Aktivierungsstatus.

Sie können diese Dienste in der Oberfläche testen, aktivieren und deaktivieren. Für Änderungen an der Verbindung bearbeiten Sie die Datei und starten NocoBase neu. Wenn Sie einen Eintrag aus der Datei entfernen, bleibt der gespeicherte Dienst erhalten. Deaktivieren Sie ihn daher zuerst in der Oberfläche, wenn Sie ihn außer Betrieb nehmen möchten.

## MCP-Dienst anzeigen

Klicken Sie in der MCP-Dienstliste auf die Schaltfläche `Anzeigen`, um die Liste der vom MCP-Dienst bereitgestellten Tools einzusehen.

In der Tool-Liste des MCP-Dienstes können Sie auch die Berechtigungskonfiguration für die Nutzung dieses Tools durch KI-Mitarbeiter festlegen. Wenn die Tool-Berechtigung auf `Ask` gesetzt ist, wird vor jedem Aufruf nachgefragt, ob der Aufruf erlaubt ist; bei `Allow` wird das Tool bei Bedarf direkt aufgerufen.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## MCP-Dienst nutzen

Nachdem Sie im MCP-Konfigurationsmodul den gewünschten MCP-Dienst aktiviert haben, nutzen die KI-Mitarbeiter im Gespräch automatisch die vom MCP-Dienst bereitgestellten Tools, um Aufgaben zu erledigen.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
