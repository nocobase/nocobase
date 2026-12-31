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

**Mit KI entwickeln. Auf NocoBase bauen.**

NocoBase ist das Open-Source-Fundament für Unternehmenssoftware mit KI. Mit über 30 sofort nutzbaren Enterprise-Funktionen wie Authentifizierung, Berechtigungen, Organisationsstruktur und Freigaben bauen Coding-Agenten direkt auf bewährten Modulen auf – für schnellere und zuverlässigere Ergebnisse.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Website](https://www.nocobase.com/de-DE/) · [Funktionen](https://www.nocobase.com/de-DE/features/) · [Dokumentation](https://docs.nocobase.com/) · [Schnellstart](#schnellstart) · [NocoBase Studio](https://www.nocobase.com/de-DE/studio/) · [Open-Source-Apps](https://www.nocobase.com/de-DE/solutions/) · [Editionen & Preise](https://www.nocobase.com/de-DE/pricing/) · [Community](https://forum.nocobase.com/)

> Suchen Sie die No-Code-Plattform NocoBase 2? Siehe den [`2.0`-Branch](https://github.com/nocobase/nocobase/tree/2.0) und [nocode.nocobase.com](https://nocode.nocobase.com/).

## Warum NocoBase

**KI schreibt schnell Code. Warum jedes Mal das Fundament neu bauen?**

- **Komplexe Grundfunktionen sind schwer umzusetzen**

  Authentifizierung, feingranulare Berechtigungen, Freigaben und Organisationsstrukturen stecken voller Sonderfälle. Diese Module samt Admin-Oberfläche mit KI von Grund auf fehlerfrei zu bauen und abzusichern, ist aufwendig. NocoBase liefert sie als kontinuierlich gepflegtes Open-Source-Fundament mit, sodass Coding-Agenten sich auf Ihre Geschäftslogik konzentrieren.

- **Bei Team- und Modellwechseln driftet die Architektur**

  Unterschiedliche Entwickler und KI-Modelle lösen Aufgaben auf ihre eigene Weise. Nach wenigen Iterationen verliert die Codebasis ihre Linie und lässt sich kaum noch testen oder übergeben. NocoBase bringt eine klare Projektstruktur, `AGENTS.md`-Konventionen und versionssynchronisierte Skills mit, die die Architektur dauerhaft konsistent halten.

- **Provisorien wachsen selten mit**

  Wächst eine einzelne Anwendung über mehrere Abteilungen, Apps oder Kunden hinaus, stoßen improvisierte Architekturen schnell an Grenzen. NocoBase unterstützt das gezielte Übernehmen einzelner Seiten oder APIs (`eject`) sowie Multi-Portal, Multi-App, Mandantenfähigkeit und Hochverfügbarkeit – damit Systeme ohne Neuanfang mitwachsen.

Ihr Quellcode bleibt in Ihrem eigenen Git-Repository. Einmal bereitgestellt, läuft jede Anwendung eigenständig – ohne Abhängigkeit von Ihren Coding-Tools oder Studio.

## Über 30 sofort nutzbare Unternehmensfunktionen

| Bereich                       | Integrierte Funktionen                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Identität & Zugriff**       | [Authentifizierung](https://www.nocobase.com/de-DE/features/authentication/) (OIDC, Social Login, LDAP, 2FA, Passkeys, API-Schlüssel), [Berechtigungen](https://www.nocobase.com/de-DE/features/permissions/) (Seiten-, Aktions-, Zeilen- und Feldebene), [Organisation](https://www.nocobase.com/de-DE/features/organization/), [Audit-Logs](https://www.nocobase.com/de-DE/features/audit/)                                  |
| **Workflow & Zusammenarbeit** | [Freigaben](https://www.nocobase.com/de-DE/features/approvals/) (Code-Definition und visueller Designer, Abstimmungen, Vertretung, Agenten-Vorprüfung), [Datensatz-Lebenszyklen](https://www.nocobase.com/de-DE/features/lifecycles/), [Benachrichtigungen](https://www.nocobase.com/de-DE/features/notifications/) (In-App, E-Mail, SMS, Feishu, DingTalk, Web Push), [E-Mail](https://www.nocobase.com/de-DE/features/mail/) |
| **Daten & Dateien**           | [Datenbank](https://www.nocobase.com/de-DE/features/database/) (Mehrfachverbindungen, versionierte Migrationen und Rollbacks), [Dateispeicher](https://www.nocobase.com/de-DE/features/storage/) (lokal und S3/OSS, Browser-Vorschau, datensatzbezogene Rechte), [Vorlagendruck](https://www.nocobase.com/de-DE/features/printing/) (Word / Excel / PowerPoint)                                                                |
| **KI**                        | [Fach-Agenten](https://www.nocobase.com/de-DE/features/agents/) (Cloud- und lokale Modelle, vererbte Berechtigungen, menschliche Freigabe), [Wissensdatenbank](https://www.nocobase.com/de-DE/features/knowledge/) (Versionen, Reviews, Volltext- und semantische Suche, Quellenangaben)                                                                                                                                       |
| **Entwicklung & Erweiterung** | [Agentenfreundliche Codebasis](https://www.nocobase.com/de-DE/features/agent-ready/) (einheitliche Struktur, Konventionen, Skills und CLI), [Plugins & Eject](https://www.nocobase.com/de-DE/features/plugins/) (`eject` pro Seite oder API), [Jobs & Messaging](https://www.nocobase.com/de-DE/features/jobs/) (Zeitpläne, persistente Queues, transaktionales Messaging)                                                     |
| **Multi-App & Betrieb**       | [Deployment & Upgrades](https://www.nocobase.com/de-DE/features/deployment/) (standardisierte Upgrades und Auto-Rollback), [Multi-Portal & Multi-App](https://www.nocobase.com/de-DE/features/multi-app/), [Mandantenfähigkeit](https://www.nocobase.com/de-DE/features/multi-tenant/), [Hochverfügbarkeit](https://www.nocobase.com/de-DE/features/high-availability/)                                                        |

**Keine Bindung an Coding-Tools, Modelle oder Datenbanken:**

- **Coding-Agenten**: Claude Code, Codex, OpenCode, Cursor und über 20 weitere
- **Modelle**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (lokal) sowie jede OpenAI-kompatible API
- **Datenbanken**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite sowie Dameng, KingbaseES und OceanBase

## Schnellstart

Erfordert **Node.js 24+**, **pnpm 11.11+** und Git. Unter Windows empfehlen wir WSL (Ubuntu). Die folgenden Schritte nutzen standardmäßig SQLite – ein separater Datenbankserver ist nicht nötig.

### 1. App erstellen und starten

**Mit einem Coding-Agenten (empfohlen):** Öffnen Sie Claude Code, Codex, Cursor, OpenCode oder einen anderen Coding-Agenten in einem leeren Verzeichnis und senden Sie:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Oder manuell im Terminal erstellen</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Anmelden und die erste Fachfunktion bauen

Öffnen Sie die vom Agenten oder `pnpm dev` ausgegebene URL (z. B. `http://127.0.0.1:13000/main/`, inklusive `/main/` am Ende) und melden Sie sich mit dem Standard-Admin-Konto an: Benutzername `nocobase`, Passwort `admin123`.

Senden Sie anschließend im Projektverzeichnis eine Fachanforderung an Ihren Coding-Agenten:

```text
Erstelle eine Kundenverwaltung. Kunden haben Name, Kontaktdaten, Notizen, zuständigen Vertriebsmitarbeiter, nächstes Follow-up-Datum und Status (Lead, In Bearbeitung, Gewonnen).
Nutzer sollen Kunden anlegen, ansehen, bearbeiten und löschen sowie nach Name suchen und nach Status filtern können.
Vertriebsleiter verwalten alle Kunden; Vertriebsmitarbeiter sehen nur eigene Kunden und dürfen deren Status aktualisieren; Nutzer mit Lesezugriff sehen alle Kunden ohne Bearbeitungsrechte.
```

Beschreiben Sie einfach die fachlichen Regeln. Ihr Coding-Agent nutzt die integrierten Skills, um Migrationen, API-Routen, Berechtigungen, Oberflächen und Tests in einer einheitlichen Architektur umzusetzen. Weitere Datenbanken und Produktiv-Deployments (Docker / PM2) finden Sie im [Schnellstart-Leitfaden](https://docs.nocobase.com/manual/start/create-and-start/).

## Tech-Stack und Projektstruktur

NocoBase setzt auf einen gängigen Full-Stack-TypeScript-Stack ohne proprietäre Sprachen oder Konfigurations-Metadaten:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (Knex-basierte Datenschicht und versionierte Migrationen)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualität & Deployment**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Jede generierte App startet mit einer klaren Struktur, in der sich Mensch und Coding-Agent sofort zurechtfinden:

```text
my-app/
├── AGENTS.md                 # Architektur- und Entwicklungsregeln für Coding-Agenten
├── .agents/skills/           # Versionssynchronisierte Skills für Entwicklung, Plugins, Upgrades und Deployment
├── client/                   # React-Seiten, Komponenten, Übersetzungen und Theme
├── server/                   # Hono-API-Routen, Geschäftslogik und Plugins
├── database/                 # Schema-Migrationen und Seeds (unveränderliche Historie)
├── cli/                      # App-eigene CLI-Befehle
└── tests/                    # Unit-, API-Berechtigungs- und Playwright-Browsertests
```

Bei einem Update aktualisiert `pnpm nocobase skills sync` die mitgelieferten Skills und führt Template-Änderungen zusammen, ohne Ihren eigenen Code oder ausgeführte Migrationen zu überschreiben.

<details>
<summary>Repository-Struktur erkunden</summary>

| Verzeichnis           | Inhalt                                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Anwendungs-Runtime (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                          |
| `packages/plugins/`   | Funktions-Plugins (Authentifizierung, Berechtigungen, Organisation, Freigaben, Dateien, Benachrichtigungen, E-Mail, Scheduler, Agenten, Wissen, Releases u. a.)                                |
| `packages/libs/`      | Eigenständige Bibliotheken (`db` und SQL-Dialekte, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` u. a.) |
| `packages/templates/` | Starter-Vorlage für `create-app` (`app-template-default`)                                                                                                                                      |
| `packages/examples/`  | Referenz-Plugins zur Demonstration einzelner Grundfunktionen                                                                                                                                   |
| `packages/tools/`     | Scaffolding-, Test-, Installations- und Build-Tools (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                              |
| `ui-library/`         | Gemeinsame React-UI-Komponentenbibliothek auf Basis von Tailwind CSS und Base UI / shadcn                                                                                                      |
| `skills/`             | Globale Agenten-Skills (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                    |

</details>

## NocoBase Studio und Open-Source-Apps

Sie können Geschäftssysteme allein mit NocoBase entwickeln, bereitstellen und langfristig betreiben. Bei Bedarf lässt es sich nahtlos ergänzen:

- **[NocoBase Studio](https://www.nocobase.com/de-DE/studio/)** – Eine zentral bereitgestellte KI-Entwicklungs- und Auslieferungsplattform für Unternehmen (vollständig optional). Die IT konfiguriert Umgebungen, Rechte, Qualitätsstandards und Release-Regeln einmalig, sodass Fachabteilungen Anforderungen am Desktop oder Mobilgerät in Alltagssprache formulieren, Live-Vorschauen abnehmen und automatisch ausrollen können. Coding-Tools arbeiten rund um die Uhr parallel mit automatisierten Tests und modellübergreifenden Reviews. Selbst wenn Sie Studio abschalten, laufen alle bereitgestellten Apps eigenständig weiter. Siehe [Studio installieren](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/de-DE/solutions/)** – Offene Geschäftsanwendungen auf Basis von NocoBase, KI-gestützt, sofort einsatzbereit und mit Coding-Tools oder Studio anpassbar:
  - [NocoCRM](https://www.nocobase.com/de-DE/solution-crm/) (Vertrieb & Kundenverwaltung)
  - [NocoITAM](https://www.nocobase.com/de-DE/solution-itam/) (IT-Asset-Management)
  - [NocoSupport](https://www.nocobase.com/de-DE/solution-support/) (Kundensupport & Tickets)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (Content & Wachstum)

## Editionen, Community und Lizenz

NocoBase Community steht unter der [NocoBase-Lizenzvereinbarung](./LICENSE.txt) kostenlos und als Open Source bereit – ohne Nutzer- oder App-Limits, direkt einsatzbereit für interne Produktivsysteme und Kundenprojekte. Für visuelle Freigaben, Enterprise-Anmeldung, Mandantenfähigkeit, Hochverfügbarkeit oder offiziellen Support bieten Professional und Enterprise unbefristete Einmallizenzen. Details finden Sie unter [Editionen & Preise](https://www.nocobase.com/de-DE/pricing/) und [Lizenz](https://www.nocobase.com/license/).

- **Dokumentation**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Community-Forum**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Fehler & Funktionswünsche**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Mitwirken**: Bitte lesen Sie vor Änderungen in diesem Repository die [AGENTS.md](./AGENTS.md)
