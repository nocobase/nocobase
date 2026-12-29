import type { UserSyncServerResource } from './en-US.js';

const deDE: UserSyncServerResource = {
  permission: {
    title: 'Benutzersynchronisierung',
    manage: 'Benutzersynchronisierung verwalten',
    manageDescription:
      'Kann Konten erstellen und verknüpfen und alle Abteilungen ändern.',
  },
  errors: {
    sourceNotFound: 'Diese Synchronisierungsquelle ist nicht mehr vorhanden.',
    nameTaken: 'Eine andere Quelle hat bereits diesen Namen.',
    authenticatorTaken:
      'Eine andere Quelle verwendet diese Anmeldemethode bereits.',
    sourceChanged:
      'Die Einstellungen wurden von jemand anderem geändert. Öffnen Sie sie erneut und versuchen Sie es noch einmal.',
    writing:
      '„{{name}}“ wird gerade geschrieben. Versuchen Sie es danach erneut.',
    identityLocked:
      'Es wurden bereits Daten geschrieben. Verbindungsart, Anmeldemethode und Einstellungen der externen ID können nicht geändert werden.',
    secretRequired:
      'Die Serveradresse wurde geändert. Geben Sie das Passwort erneut ein.',
    readOnly: 'Diese Anwendung kann keine Einstellungen speichern.',
    inDeployment:
      'Diese Quelle ist in der Bereitstellung definiert und kann nur dort entfernt werden.',
    testLimit:
      'Zu viele Verbindungstests. Versuchen Sie es in einer Minute erneut.',
    testUnsupported: 'Dieser Quelltyp unterstützt keinen Verbindungstest.',
    typeUnknown: 'Das Plugin dieses Quelltyps ist nicht aktiviert.',
    modeUnsupported: 'Dieser Quelltyp unterstützt diese Verbindungsart nicht.',
    authenticatorRequired: 'Wählen Sie eine Anmeldemethode.',
    authenticatorMissing: 'Diese Anmeldemethode ist nicht mehr vorhanden.',
    nothingToSync:
      'Aktivieren Sie „Benutzer synchronisieren“ oder „Abteilungen synchronisieren“.',
    createAccountsRequired:
      '„Konten für neue Benutzer erstellen“ muss aktiviert sein, solange beide Verknüpfungsarten deaktiviert sind.',
    departmentsUnavailable:
      'Abteilungen können nicht synchronisiert werden, weil das Abteilungs-Plugin nicht aktiviert ist.',
    parentMissing:
      'Die übergeordnete Abteilung wurde gelöscht. Wählen Sie eine andere.',
    parentOwn:
      'Die übergeordnete Abteilung darf keine von dieser Quelle synchronisierte Abteilung und keine darunter sein.',
    parentRequired:
      'Wählen Sie eine übergeordnete Abteilung, um eine Abteilung zu erstellen.',
    departmentNameInvalid:
      'Geben Sie einen Abteilungsnamen mit höchstens 100 Zeichen ohne „/“ ein.',
    fieldRequired: 'Geben Sie {{label}} ein.',
    fieldInvalid: '{{label}} ist ungültig.',
    fieldUnknown: 'Der Quelltyp hat keine Einstellung „{{field}}“.',
  },
  connection: {
    CONFIG_INVALID:
      'Die Quelleinstellungen sind unvollständig oder unbrauchbar. Überprüfen Sie sie.',
    UNREACHABLE:
      'Die Quelle ist nicht erreichbar. Überprüfen Sie Adresse und Netzwerk.',
    ACCESS_DENIED:
      'Die Zugangsdaten sind falsch oder haben keine Leseberechtigung.',
    INCOMPLETE:
      'Die Daten konnten nicht vollständig gelesen werden. Versuchen Sie es später erneut oder schränken Sie den Umfang ein.',
    INVALID_DATA:
      'Die Quelle hat ungültige Daten geliefert. Wenden Sie sich an den Anbieter des Quell-Plugins.',
    UNKNOWN:
      'Die Verbindung ist fehlgeschlagen. Sehen Sie im Dienstprotokoll nach.',
  },
};

export default deDE;
