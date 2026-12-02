<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Lizenz"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Dokumentation"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Community-Forum"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | Deutsch | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**KI + NocoBase. Zuverlässige Geschäftssysteme bauen.**

NocoBase ist die Open-Source-Plattform, mit der Unternehmen Geschäftssysteme mit KI entwickeln und betreiben. Menschen definieren Anforderungen und treffen Entscheidungen; Agenten schreiben Code und führen Aufgaben aus; NocoBase sorgt für zuverlässige Systeme und hält den Prozess unter Kontrolle.

Dieses Repository enthält den Quellcode für **NocoBase Core**, das Open-Source-Anwendungsfundament für die KI-gestützte Entwicklung. Jede neue Anwendung startet mit über 30 sofort einsatzbereiten Bausteinen, einer einheitlichen Architektur und integrierten KI-Funktionen, sodass sich Coding-Agenten auf Ihre Geschäftslogik konzentrieren und fertige Systeme eigenständig laufen.

https://github.com/user-attachments/assets/ae78f0c7-60a7-4eda-a013-d8a6425fc8e8

[Website](https://www.nocobase.com/de-DE/) · [Core-Übersicht](https://www.nocobase.com/de-DE/core/) · [Dokumentation](https://docs.nocobase.com/) · [Schnellstart](#schnellstart) · [Studio](https://www.nocobase.com/de-DE/studio/) · [Open-Source-Apps](https://www.nocobase.com/de-DE/solutions/) · [Community](https://forum.nocobase.com/)

> Sie suchen die No-Code-Plattform NocoBase 2? Siehe den [Branch `2.0`](https://github.com/nocobase/nocobase/tree/2.0) und [nocode.nocobase.com](https://nocode.nocobase.com/).

## Warum NocoBase Core

**KI schreibt Code schnell. Zuverlässige Geschäftssysteme zu bauen, bleibt schwer.**

Selbst wenn Ihr Team bereits mit Claude Code, Codex, Cursor, OpenCode oder Antigravity entwickelt, stößt der Weg von schneller Codegenerierung zu produktiven Geschäftssystemen immer wieder auf drei technische Probleme:

- **Grundlegende Module jedes Mal neu bauen**

  Berechtigungen, Authentifizierung, Workflow-Engines, Freigaben und Dateispeicher sind komplex, voller Sonderfälle und teuer zu prüfen, wenn KI sie für jedes Projekt von Grund auf neu erzeugt. **NocoBase Core** liefert und pflegt über 30 bewährte Bausteine ab Werk, sodass Coding-Agenten nur Ihre Geschäftslogik schreiben und Tests auf Ihre eigenen Funktionen konzentriert bleiben.

- **Die Architektur gerät außer Kontrolle**

  Wechseln Entwickler, Modell oder auch nur die Sitzung, improvisiert KI jedes Mal anders, wodurch die Codebasis mit der Zeit immer schwerer wartbar wird. **NocoBase Core** liefert eine einheitliche Projektstruktur, `AGENTS.md`-Architekturregeln und versionierte Entwicklungs-Skills, die mit jedem Upgrade synchronisiert werden und Ihr System über Jahre konsistent halten.

- **Allgemeine KI-Assistenten stehen außerhalb der Geschäftssysteme**

  Eigenständige KI-Assistenten können keine Live-Geschäftsdaten sicher lesen, haben keine Berechtigungsgrenzen oder Audit-Protokolle und können nur Fragen beantworten, statt operative Arbeit zu erledigen. **NocoBase Core** enthält Modelldienste, die Orchestrierung von Geschäftsagenten und eine versionierte KI-Wissensdatenbank, sodass Geschäftsagenten rund um die Uhr innerhalb Ihrer Anwendung mit den Berechtigungen ihrer Eigentümer arbeiten und bei wichtigen Aktionen eine menschliche Bestätigung einholen.

Ihr Geschäfts-Quellcode bleibt in Ihrem eigenen Git-Repository, und veröffentlichte Anwendungen laufen eigenständig ohne Plattformbindung.

## Schnellstart

Erfordert Node.js 24+ und pnpm 11. Windows-Nutzer sollten WSL verwenden. Die folgenden Schritte nutzen standardmäßig SQLite, sodass kein separater Datenbankserver nötig ist.

### 1. Anwendung erstellen und starten

**Mit einem Coding-Agenten (empfohlen):** Öffnen Sie Claude Code, Codex, Cursor, OpenCode, Antigravity oder einen anderen Coding-Agenten in einem leeren Verzeichnis und senden Sie:

```text
Lies https://docs.nocobase.com/getting-started/develop-your-first-app/ und erstelle in diesem leeren Verzeichnis eine lokale NocoBase-3-Anwendung mit der Standardvorlage und SQLite. Starte sie und teile die lokale URL sowie die ersten Anmeldedaten mit.
```

<details>
<summary>Oder manuell im Terminal erstellen</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Anmelden

Öffnen Sie die von Ihrem Coding-Agenten zurückgegebene oder von `pnpm dev` ausgegebene `Local:`-URL (zum Beispiel `http://127.0.0.1:13000/main/`) und melden Sie sich mit dem Standard-Administratorkonto an: Benutzername `nocobase`, Passwort `admin123`.

Nach der Anmeldung zeigt die Startseite die integrierten Bausteine von Core zusammen mit kopierbaren Starter-Prompts:

![Startseite von NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Öffnen Sie **System settings** in der Seitenleiste unten links, um die sofort einsatzbereiten Funktionen zu erkunden, darunter Benutzer und Rollenberechtigungen, Anmeldemethoden, Workflows, Benachrichtigungen, KI-Modelldienste, Dateispeicher, Datenbank-Explorer und Plugins:

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Rollen und Berechtigungen"><br>
      <sub><b>Rollen &amp; Berechtigungen</b>: Zugriffsregeln für Seiten, Aktionen und Daten</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Authentifizierung"><br>
      <sub><b>Authentifizierung</b>: Passwort, CLI-Anmeldung, API-Schlüssel, OIDC-SSO, 2FA, Passkeys</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Modelldienste"><br>
      <sub><b>Modelldienste</b>: Cloud- und lokal gehostete Modelle unter einer Oberfläche</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugins"><br>
      <sub><b>Plugins</b>: modulare Funktionen, die per CLI aktiviert und verwaltet werden</sub>
    </td>
  </tr>
</table>

### 3. Erste Geschäftsfunktion entwickeln

Senden Sie im Stammverzeichnis der Anwendung eine Geschäftsanforderung an Ihren Coding-Agenten:

```text
Erstelle eine Kundenverwaltung. Kunden haben einen Namen, Kontaktdaten, Notizen, einen zuständigen Vertriebsmitarbeiter, ein nächstes Nachfassdatum und einen Status (Lead, In Bearbeitung oder Gewonnen).
Benutzer können Kunden erstellen, ansehen, bearbeiten und löschen, nach Namen suchen und nach Status filtern.
Vertriebsleiter verwalten alle Kunden; Vertriebsmitarbeiter können nur die ihnen zugewiesenen Kunden einsehen und deren Status aktualisieren; Nur-Lese-Benutzer können alle Kunden ansehen, ohne sie zu ändern.
```

Beschreiben Sie nur die Geschäftsregeln. Ihr Coding-Agent nutzt die synchronisierten Skills von Core, um Datenbankmigrationen, API-Routen, rollenbasierte Berechtigungen, UI-Seiten, Lokalisierung und Tests auf einer einheitlichen Architektur zu erstellen.

Weitere Informationen zu PostgreSQL, MySQL, SQL Server, Oracle sowie zum Produktivbetrieb mit Docker oder PM2 finden Sie im [Schnellstart-Leitfaden](https://docs.nocobase.com/getting-started/develop-your-first-app/).

## NocoBase Core im Vergleich

| Kriterium                     | Coding-Tools allein (Vibe Coding)                                                                      | Traditionelle Low-Code-Plattformen                                                       | NocoBase Core + Coding-Tools                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Grundlegende Module**       | KI baut Berechtigungen, Authentifizierung, Workflows und Freigaben für jedes Projekt von Grund auf neu | Vorgefertigte Module, gebunden an proprietäre Laufzeitkonfiguration                      | Über 30 bewährte Open-Source-Bausteine sofort einsatzbereit und laufend gepflegt                        |
| **Architektur über die Zeit** | Struktur driftet ab, wenn Entwickler, Modelle oder Sitzungen wechseln                                  | Eingeschränkt durch vorgegebene Schemata und Erweiterungsgrenzen                         | Eine Projektstruktur, `AGENTS.md`-Standards und versionierte Skills direkt aus Core                     |
| **Funktionsgrenzen**          | Hoch, aber der Entwicklungsaufwand wächst bei komplexen Systemen stark an                              | Stößt bei eigenen Geschäftsregeln, Oberflächen oder tiefen Integrationen auf Workarounds | Standard-TypeScript-Quellcode ohne proprietäre Grenzen                                                  |
| **Code-Eigentum und Betrieb** | Der Quellcode gehört Ihnen                                                                             | Abhängig von proprietären Metadaten und Plattform-Laufzeit                               | Geschäfts-Quellcode bleibt in Ihrem eigenen Git-Repository und läuft nach Release eigenständig          |
| **KI im Tagesbetrieb**        | Modellintegration, Agentenberechtigungen und Audit-Protokolle müssen von Hand gebaut werden            | Erzeugt herkömmliche Software, die manuell von Menschen bedient wird                     | Integrierte Modelldienste, Geschäftsagenten unter Eigentümerberechtigungen und eine KI-Wissensdatenbank |

## Was in Core enthalten ist

Jede initialisierte Anwendung enthält sofort nutzbare Bausteine, die auf modularen Paketen und Plugins in diesem Repository aufbauen:

| Bereich                           | Enthaltene Bausteine                                                                                                                                                                                                                                                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Benutzer und Zugriff**          | Anmeldung und Sitzungen (Passwort, Zurücksetzen, OIDC, Enterprise-SSO, 2FA, Passkeys, CLI-Geräteanmeldung über Better Auth), Benutzerverwaltung, RBAC für Seiten und Aktionen, Datenzugriffsregeln (Standardbereich, Freigaberegeln, Einschränkungsregeln), API-Schlüssel und Einmal-Bestätigungscodes                                  |
| **Daten und Dateien**             | Datenmodelle und Migrationen (`@nocobase/db`) für SQLite, PostgreSQL, MySQL, SQL Server und Oracle, schreibgeschützter Datenbank-Explorer, Dateispeicher mit Upload/Vorschau/ACLs, Druck über Office-Vorlagen, lokale Dokument-Textextraktion sowie Sicherung und Wiederherstellung von Datenbanken und Dateien                         |
| **Workflows und Automatisierung** | Deklarative Datensatz-Lebenszyklen und mehrstufige Freigaben mit vollständiger Audit-Historie, geplante Jobs, persistente Warteschlangen und wiederkehrende Jobs (In-Process oder BullMQ), transaktionaler Message Broker (Outbox/Inbox) und Nebenläufigkeitssperren                                                                    |
| **Nachrichten und Echtzeit**      | Benachrichtigungslaufzeit mit Zustellungsprotokollen, authentifizierter In-App-Posteingang, integrierte Kanäle (SMTP, Resend, Feishu, DingTalk), Browser Web Push, fortsetzbare Postfach-Synchronisierung und -Versand sowie autorisierte WebSocket-Echtzeit-Topics                                                                     |
| **Integrierte KI**                | Einheitliche Modelldienste für Cloud- oder lokal gehostete Modelle, Orchestrierung von Geschäftsagenten und Ausführungsverlauf unter Eigentümerberechtigungen, versionierte Markdown-KI-Wissensdatenbank mit Suche und Vorschlägen sowie Agent-Client-Protocol-(ACP)-Sitzungen                                                          |
| **UI, Betrieb und DevEx**         | Wiederverwendbares Seiten-Framework und UI-Komponentenbibliothek (Datentabellen, Flussdiagramme, Rich Text, Diagramme, Hell-/Dunkel-Themes), Mehrsprachigkeit (i18n), versionierte AES-256-GCM-Geheimnisverschlüsselung und -Rotation, Request-Audit-Protokollierung, Caching, Demo-Modus sowie CLI-Builds, -Deployments und -Rollbacks |

<details>
<summary>Repository-Struktur erkunden</summary>

| Verzeichnis           | Inhalt                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Anwendungslaufzeit (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                             |
| `packages/plugins/`   | Funktions-Plugins (Authentifizierung, Autorisierung, Benutzer, Dateien, Benachrichtigungen, Mail, Scheduler, Agenten, Wissen, Releases und mehr)                                                  |
| `packages/libs/`      | Eigenständige Bibliotheken (`db` + 5 SQL-Dialekte, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` und mehr) |
| `packages/templates/` | Lauffähige Starter-Vorlagen, die von `create-app` erzeugt werden (`app-template-default`, `app-template-examples`)                                                                                |
| `packages/examples/`  | Lesbare Referenz-Plugins, die einzelne Core-Bausteine demonstrieren                                                                                                                               |
| `packages/tools/`     | Werkzeuge für Scaffolding, Tests, Deployment und Builds (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                             |
| `ui-library/`         | Gemeinsame React-UI-Komponentenbibliothek auf Basis von Tailwind CSS und Base UI / shadcn                                                                                                         |
| `skills/`             | Globale Agenten-Skills (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                       |

</details>

## Architektur und Tech-Stack

Core basiert auf einem verbreiteten Standard-TypeScript-Stack ohne proprietäre Sprache oder Metadaten-Bindung:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (Knex-basierte Abfrage- und Migrationsschicht für SQLite, PostgreSQL, MySQL, SQL Server und Oracle)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table und Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualität und Deployment**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2 und `@nocobase/app-installer`

Jede generierte Anwendung startet mit einer klaren Struktur, in der sich sowohl Menschen als auch Coding-Agenten sofort zurechtfinden:

```text
my-app/
├── AGENTS.md                 # Projekt-Architekturregeln, die von Coding-Agenten geladen werden
├── .agents/skills/           # Versionierte Core-Skills für Entwicklung, Plugins, Upgrades und Deployment
├── client/                   # React-Seiten, Komponenten, Sprachdateien und Theme
├── server/                   # Hono-API-Routen, Geschäftslogik und Plugins
├── database/                 # Schema-Migrationen und Seeds (unveränderliche Historie)
├── cli/                      # Anwendungseigene CLI-Befehle
└── tests/                    # Unit-, API-Berechtigungs- und Playwright-Browsertests
```

Wenn eine neue Version von Core erscheint, aktualisiert `pnpm nocobase skills sync` die mitgelieferten Skills, und der Skill `nocobase-app-upgrade` führt Vorlagenänderungen zusammen, ohne Ihren Geschäftscode oder bereits ausgeführte Migrationen zu überschreiben.

## Weitergehen mit NocoBase

Sie können direkt mit Core starten und Ihre Geschäftsanwendungen eigenständig produktiv betreiben. Wenn Sie über Teams hinweg skalieren oder mit einer fertigen Anwendung starten möchten, fügt sich der Rest der NocoBase-Plattform nahtlos an:

- **[NocoBase Studio](https://www.nocobase.com/de-DE/studio/)** (Entwicklungsumgebung für Teams)

  Wenn Projekte wachsen und Sie Teamzusammenarbeit, Governance und automatisierte Qualitätsprüfungen brauchen, verbindet Studio Claude Code, Codex, OpenCode und andere Coding-Tools auf persönlichen Rechnern und Team-Servern zu einem Agenten-Team im 24/7-Betrieb. Fachbereiche und Tech Leads reichen Anforderungen ein, prüfen Live-Testumgebungen und geben Releases am Desktop oder mobil frei. Die Studio Community Edition ist kostenlos nutzbar, und veröffentlichte Core-Anwendungen laufen eigenständig ohne Studio im Request-Pfad.

- **[NocoBase Solution](https://www.nocobase.com/de-DE/solutions/)** (Open-Source-Geschäftsanwendungen)

  Eine Reihe kostenloser Open-Source-Unternehmensanwendungen auf Basis von Core, darunter NocoCRM, NocoITAM und NocoReach. Geschäftsagenten übernehmen Routineaufgaben, und Menschen treffen die wichtigen Entscheidungen. Installieren und nutzen Sie sie sofort oder passen Sie sie mit Ihren eigenen Coding-Tools oder in Studio an.

## Community, Beiträge und Lizenz

- Stellen Sie Fragen und teilen Sie Muster im [Community-Forum](https://forum.nocobase.com/).
- Melden Sie reproduzierbare Fehler und schlagen Sie Verbesserungen in [GitHub Issues](https://github.com/nocobase/nocobase/issues) vor.
- Lesen Sie die [Dokumentation](https://docs.nocobase.com/) für Einrichtungsanleitungen, Funktionsreferenzen und Tutorials.

Beiträge sind willkommen. Lesen Sie vor Änderungen an diesem Repository [AGENTS.md](./AGENTS.md) und die für Ihre Änderung relevanten Entwicklungsanweisungen.

NocoBase Core ist kostenlos und Open Source unter der [NocoBase-Lizenzvereinbarung](./LICENSE.txt), bereit für den Produktivbetrieb und Kundenprojekte. Einzelheiten zu den Editionen Community, Professional und Enterprise finden Sie unter [Editionen & Preise](https://www.nocobase.com/de-DE/pricing/) und [Lizenz](https://www.nocobase.com/de-DE/license/).
