---
pkg: '@nocobase/plugin-auth-dingtalk'
---

# Authentifizierung: DingTalk

## Einführung

Das Authentifizierung: DingTalk Plugin ermöglicht Benutzern, sich mit ihren DingTalk-Konten bei NocoBase anzumelden.

## Plugin aktivieren

![](https://static-docs.nocobase.com/20260513231045.png)

## API-Berechtigungen im DingTalk Developer Console beantragen

Beachten Sie <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">DingTalk Offene Plattform – Anmeldung bei Drittanbieter-Websites implementieren</a>, um eine Anwendung zu erstellen.

Navigieren Sie zum Anwendungs-Management-Backend und aktivieren Sie „Informationen zur persönlichen Telefonnummer“ und „Leseberechtigung für persönliche Adressbuchinformationen“.

![](https://static-docs.nocobase.com/202406120006620.png)

## Anmeldeinformationen aus dem DingTalk Developer Console abrufen

Kopieren Sie die Client ID und das Client Secret.

![](https://static-docs.nocobase.com/202406120000595.png)

## DingTalk-Authentifizierung in NocoBase hinzufügen

Gehen Sie zur Verwaltungsseite der Benutzerauthentifizierungs-Plugins.

![](https://static-docs.nocobase.com/202406112348051.png)

Hinzufügen - DingTalk

![](https://static-docs.nocobase.com/202406112349664.png)

### Konfiguration

![](https://static-docs.nocobase.com/20260513231225.png)

- Automatisch registrieren, wenn der Benutzer nicht existiert – Erstellt ein Konto, wenn weder die Kontoverknüpfung noch der Benutzername oder die Telefonnummer zu einem vorhandenen Konto passen.
- Client ID und Client Secret – Tragen Sie die im vorherigen Schritt kopierten Informationen ein.
- Redirect URL – Callback-URL, kopieren Sie diese und fahren Sie mit dem nächsten Schritt fort.

### Automatische Anmeldung

Aktivieren Sie im DingTalk-Authentifikator die automatische Anmeldung, wählen Sie den Modus und speichern Sie die Einstellungen. Damit wird die automatische Anmeldung bei allen anderen DingTalk-Authentifikatoren deaktiviert. Beim Öffnen eines Anwendungslinks in DingTalk versucht NocoBase, den Benutzer automatisch anzumelden. Im normalen Browser wählen Benutzer auf der Anmeldeseite DingTalk aus.

- **OAuth** — Wählen Sie die OAuth-Weiterleitung und konfigurieren Sie im nächsten Schritt die Callback-URL. Nach der Autorisierung öffnet sich wieder die ursprüngliche Seite. Eine Startseite für die Mikro-App ist nicht erforderlich.
- **DingTalk-Mikro-App** — Geben Sie die `Corp ID` Ihrer Organisation ein und legen Sie eine über DingTalk erreichbare NocoBase-URL als Startseite der Mikro-App fest. Beim Öffnen ruft NocoBase über die DingTalk-JSAPI einen `authCode` für die Anmeldung ab.

## Callback-URL im DingTalk Developer Console konfigurieren

Fügen Sie die kopierte Callback-URL in das Backend für DingTalk-Entwickler ein.

![](https://static-docs.nocobase.com/202406120012221.png)

## Anmeldung

Besuchen Sie die Anmeldeseite und klicken Sie auf die Schaltfläche unter dem Anmeldeformular, um die Anmeldung über einen Drittanbieter zu starten.

![](https://static-docs.nocobase.com/202406120014539.png)
