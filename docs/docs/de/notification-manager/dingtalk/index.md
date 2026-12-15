---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "DingTalk-Benachrichtigungen"
description: "Mit NocoBase können Sie über DingTalk Benachrichtigungen versenden, etwa um Antragsteller über die Genehmigung einer Bestellung zu informieren."
keywords: "DingTalk,DingTalk-Benachrichtigungen,NocoBase,ActionCard,Markdown"
---

# DingTalk-Benachrichtigungen

Mit NocoBase können Sie über DingTalk Benachrichtigungen versenden, etwa um Antragsteller über die Genehmigung einer Bestellung zu informieren.

## Kanal konfigurieren

1. Aktivieren Sie die Plugins für DingTalk und die Benachrichtigungsverwaltung. Richten Sie den Authentifikator gemäß [DingTalk-Authentifizierung](../../auth-verification/auth-dingtalk/index.md) ein und aktivieren Sie ihn. Geben Sie Client ID, Client Secret und Agent ID derselben DingTalk-Anwendung ein.
2. Fügen Sie in der Benachrichtigungsverwaltung einen DingTalk-Kanal hinzu, wählen Sie den Authentifikator und speichern Sie die Einstellungen.

NocoBase verwendet vorrangig das mit dem Authentifikator verknüpfte Konto. Ohne Verknüpfung prüft es das konfigurierte Kennungsfeld und den Benutzernamen, bei `mobile` auch die Telefonnummer. Kann NocoBase die DingTalk-`userid` ermitteln, müssen sich Empfänger vorher nicht über DingTalk anmelden.

## Benachrichtigung im Workflow senden

Wählen Sie im Benachrichtigungsknoten den DingTalk-Kanal, fügen Sie Empfänger hinzu und wählen Sie eine Vorlage.

- **Text** — Senden Sie bis zu 500 Zeichen als reinen Text.
- **Markdown** — Geben Sie Titel und Markdown-Text ein. Bilder und Links sind optional.
- **ActionCard** — Verlinken Sie die gesamte Karte oder legen Sie für jede Schaltfläche eine eigene URL fest.
- **Form (OA)** — Zeigen Sie Schlüssel-Wert-Paare wie Bestellnummer und Betrag an. Für Mobilgeräte und Desktop können Sie separate Links festlegen.

![Benachrichtigung im Workflow senden — Text](https://static-docs.nocobase.com/20260513232435.png)

![Benachrichtigung im Workflow senden — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Weiterführende Links

- [DingTalk-Authentifizierung](../../auth-verification/auth-dingtalk/index.md)
- [Benutzerdaten aus DingTalk synchronisieren](../../users-permissions/sync/sources/dingtalk.md)
