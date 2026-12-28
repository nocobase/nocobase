import type { PasskeyLocaleResource } from './en-US.js';

const deDE: PasskeyLocaleResource = {
  title: 'Passkey',
  signIn: 'Mit einem Passkey anmelden',
  description:
    'Anmeldung mit Fingerabdruck, Gesicht oder Sicherheitsschlüssel. Jede Person fügt ihre Passkeys selbst unter „{{link}}“ hinzu.',
  errors: {
    cancelled:
      'Der Passkey-Vorgang wurde abgebrochen oder ist abgelaufen. Versuchen Sie es erneut.',
    notSupported:
      'Dieser Browser kann hier keine Passkeys verwenden. Öffnen Sie die Anwendung über HTTPS in einem aktuellen Browser.',
    address:
      'Passkeys funktionieren unter dieser Adresse nicht. Bitten Sie einen Administrator, die Passkey-Domain und die öffentliche Adresse der Anwendung zu prüfen.',
    alreadyAdded:
      'Auf diesem Gerät gibt es bereits einen Passkey für Ihr Konto.',
    notFound:
      'Dieser Passkey ist hier nicht registriert. Melden Sie sich auf andere Weise an und fügen Sie ihn erneut hinzu.',
    verification:
      'Der Passkey konnte nicht geprüft werden. Versuchen Sie es erneut.',
  },
  panel: {
    title: 'Passkeys',
    intro:
      'Melden Sie sich mit Fingerabdruck, Gesicht oder Sicherheitsschlüssel statt mit einem Passwort an.',
    empty: 'Sie haben noch keine Passkeys.',
    add: 'Passkey hinzufügen',
    addTitle: 'Passkey hinzufügen',
    addDescription:
      'Geben Sie einen Namen ein, an dem Sie den Passkey erkennen, und folgen Sie dann den Anweisungen des Browsers.',
    name: 'Name',
    placeholder: 'Arbeitslaptop',
    added: 'Passkey hinzugefügt',
    rename: 'Umbenennen',
    renameTitle: 'Passkey umbenennen',
    save: 'Speichern',
    renamed: 'Passkey umbenannt',
    delete: 'Löschen',
    deleteTitle: '{{name}} löschen?',
    deleteDescription:
      'Sie können sich mit diesem Passkey nicht mehr anmelden. Entfernen Sie ihn auch auf Ihrem Gerät oder im Passwortmanager, falls er dort noch vorhanden ist.',
    deleted: 'Passkey gelöscht',
    unnamed: 'Unbenannter Passkey',
    actions: 'Aktionen für {{name}}',
    single: 'Nur dieses Gerät',
    multi: 'Geräteübergreifend synchronisierbar',
    backedUp: 'Gesichert',
    notBackedUp: 'Nicht gesichert',
    addedAt: 'Hinzugefügt am {{date}}',
    cancel: 'Abbrechen',
    loadFailed: 'Ihre Passkeys konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
  },
};

export default deDE;
