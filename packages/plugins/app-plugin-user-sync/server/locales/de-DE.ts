import type { UserSyncServerResource } from './en-US.js';

const deDE: UserSyncServerResource = {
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
    departmentNameTaken:
      'Unter der übergeordneten Abteilung gibt es bereits eine Abteilung mit diesem Namen. Geben Sie einen anderen Namen ein.',
    departmentToCreateTaken:
      'Unter der übergeordneten Abteilung heißt bereits eine andere Abteilung so wie die, die für diese Quelle erstellt werden soll. Benennen Sie diese um oder ändern Sie den Namen in den Einstellungen der Quelle, und synchronisieren Sie dann erneut.',
    fieldRequired: 'Geben Sie {{label}} ein.',
    fieldInvalid: '{{label}} ist ungültig.',
    fieldUnknown: 'Der Quelltyp hat keine Einstellung „{{field}}“.',
    runSuperseded: 'Diese Synchronisierung ist nicht mehr gültig.',
    runSourceChanged:
      'Die Quelle wurde geändert, daher ist diese Synchronisierung nicht mehr gültig.',
    planOutdated:
      'Die Vorschau wurde in einem anderen Tab aktualisiert. Prüfen Sie sie erneut.',
    runNotFound: 'Diese Synchronisierung ist nicht mehr vorhanden.',
    sourceUnavailable:
      'Diese Quelle hat ein Problem und kann nicht synchronisiert werden. Überprüfen Sie ihre Einstellungen.',
    configBusy:
      'Andere Einstellungen werden gerade gespeichert. Versuchen Sie es erneut.',
    choiceInvalid:
      'Einige Auswahlen sind nicht mehr möglich. Wählen Sie erneut.',
  },
  connection: {
    tooManyUsers:
      'Die Quelle hat mehr als 10.000 Benutzer. Teilen Sie sie in mehrere Quellen auf.',
    tooManyDepartments:
      'Die Quelle hat mehr als 2.500 Abteilungen. Teilen Sie sie in mehrere Quellen auf.',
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
  review: {
    renamed: ' (alt)',
    renamedAgain: ' (alt {{number}})',
  },
};

export default deDE;
