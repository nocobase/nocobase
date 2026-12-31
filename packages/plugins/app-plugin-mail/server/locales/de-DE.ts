import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesDeDE from '../../shared/locales/pages.de-DE.js';

const deDE: LocaleResource<typeof enUS> = {
  access: pagesDeDE.access,
  errors: {
    originalNotFound:
      'Die Originalnachricht ist beim E-Mail-Anbieter nicht mehr verfügbar.',
    originalTooLarge:
      'Die Originalnachricht überschreitet das Downloadlimit von 40 MiB.',
    operationUnsupported: 'Diese E-Mail-Aktion ist nicht verfügbar.',
    connectionAuthenticationFailed:
      '{{protocol}}-Authentifizierung fehlgeschlagen. Prüfen Sie den Anmeldenamen und das Passwort oder App-Passwort.',
    connectionHostNotFound:
      '{{protocol}}-Host konnte nicht aufgelöst werden. Prüfen Sie den Servernamen.',
    connectionConnectionRefused:
      '{{protocol}}-Verbindung abgelehnt. Prüfen Sie Host, Port und Serververfügbarkeit.',
    connectionConnectionTimeout:
      'Zeitüberschreitung bei {{protocol}}. Prüfen Sie Server und Netzwerkeinstellungen.',
    connectionCertificateInvalid:
      '{{protocol}}-Zertifikatsprüfung fehlgeschlagen. Prüfen Sie Zertifikat und Hostnamen.',
    connectionTlsFailed:
      '{{protocol}}-TLS-Aushandlung fehlgeschlagen. Prüfen Sie SSL/STARTTLS und den Port.',
    connectionConnectionFailed:
      '{{protocol}}-Verbindung fehlgeschlagen. Prüfen Sie Server und Netzwerkeinstellungen.',
    connectionHostNotAllowed:
      'Die {{protocol}}-Serveradresse ist nicht zulässig. Verwenden Sie die öffentliche Serveradresse des Mailanbieters.',
    connectionConnectionLost:
      '{{protocol}}-Verbindung unterbrochen. Versuchen Sie es erneut.',

    imapMoveLocationChanged:
      'Der ausgewählte Ordner oder die Kopie wurde geändert. Synchronisieren Sie das Postfach und öffnen Sie den Quellordner erneut.',
    imapMoveNotWritable:
      'Der ausgewählte Ordner erlaubt diesen Vorgang nicht. Prüfen Sie die Postfachberechtigungen.',
    imapMoveSourceRequired:
      'Öffnen Sie den Quellordner, bevor Sie diese Nachricht verschieben oder löschen.',
    imapMoveUnsupported:
      'Dieser Server kann Nachrichten nicht sicher verschieben. Verwenden Sie Ihren E-Mail-Client.',
    imapTrashNotFound:
      'Dieses Konto hat keinen Papierkorb. Verwenden Sie Ihren E-Mail-Client.',
    imapMoveOutcomeUnknown:
      'Der Verschiebevorgang ist unvollständig oder das Ergebnis ist unbekannt. Prüfen Sie das Postfach vor einem erneuten Versuch.',
    invalidRecipient:
      'Korrigieren Sie vor dem Senden die E-Mail-Adressen und Anzeigenamen der Empfänger.',
    accessDenied: 'E-Mail-Zugriff ist erforderlich.',
    idempotencyConflict:
      'Der Idempotenzschlüssel ist bereits einer anderen Anfrage zugeordnet.',
    invalidRequest: 'Die E-Mail-Anfrage ist ungültig.',
    accountCredentialsInvalid:
      'Postfachauthentifizierung fehlgeschlagen. Überprüfen Sie Ihren Anmeldenamen und Ihr Passwort oder Ihren Autorisierungscode und bestätigen Sie, dass IMAP/SMTP aktiviert ist. Für Gmail und andere Dienste ist möglicherweise ein App-Passwort erforderlich.',
    requestFailed: 'Die E-Mail-Anfrage konnte nicht abgeschlossen werden.',
    providerRateLimited:
      'Der E-Mail-Dienst erhält zu viele Anfragen. Versuchen Sie es später noch einmal.',
    providerUnavailable:
      'Der Maildienst konnte nicht erreicht werden. Versuchen Sie es später noch einmal.',
    reauthorizationRequired:
      'Dieses E-Mail-Konto muss erneut verbunden werden, bevor es verwendet werden kann.',
    syncRunNotFound: 'Der Mail-Synchronisierungslauf wurde nicht gefunden.',
    forwardAttachmentUnavailable:
      'Ein Anhang konnte nicht heruntergeladen werden. Prüfen Sie die ursprüngliche Nachricht und versuchen Sie es erneut.',
    attachmentsTooLarge: 'Anhänge dürfen insgesamt höchstens 25 MB groß sein.',
    messageNotFound: 'E-Mail-Nachricht wurde nicht gefunden.',
    authorizationStateRequired: 'E-Mail-Autorisierungsstatus ist erforderlich.',
    settingsChanged:
      'Die Konfiguration wurde gerade von jemand anderem geändert. Laden Sie neu und versuchen Sie es erneut.',
    settingsStoreDisabled:
      'Diese Anwendung hat keinen Konfigurationsspeicher, daher können Einstellungen nur in config.yml geändert werden.',
    settingsSecretKeys:
      'Legen Sie secrets.keys in config.yml fest, bevor Sie hier ein Geheimnis speichern.',
    settingsRejected:
      'Die Konfiguration hat diese Einstellungen nicht angenommen. Prüfen Sie die Werte und versuchen Sie es erneut.',
    providerNameTaken: 'Dieser Name wird bereits verwendet.',
    providerInUse: 'Über diesen Anbieter sind noch Konten verbunden.',
    providerNotDeletable:
      'Dieser Anbieter gehört zur Bereitstellung und kann nur deaktiviert werden.',
    providerNotFound: 'Dieser Anbieter existiert nicht mehr.',
  },
};

export default deDE;
