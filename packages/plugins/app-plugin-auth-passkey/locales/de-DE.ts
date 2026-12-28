import type { PasskeyServerLocaleResource } from './en-US.js';

const deDE: PasskeyServerLocaleResource = {
  type: 'Passkey',
  signIn: 'Mit einem Passkey anmelden',
  fields: {
    rpName: 'Im Browser angezeigter Name',
    rpNameHint:
      'Diesen Namen sehen Personen beim Hinzufügen und Verwenden eines Passkeys. Wenn leer, der Name der Anwendung.',
    rpID: 'Domain',
    rpIDHint:
      'Die Domain, zu der Passkeys gehören, z. B. example.com. Wenn leer, die Domain der öffentlichen Adresse. Eine Änderung macht alle bereits hinzugefügten Passkeys unbrauchbar.',
    origin: 'Anmeldeadresse',
    originHint:
      'Die Adresse, unter der die Anwendung geöffnet wird, z. B. https://app.example.com. Wenn leer, die öffentliche Adresse. Passkeys benötigen HTTPS, außer auf localhost.',
  },
  problems: {
    rpID: '{{label}} muss eine Domain wie example.com sein, ohne https:// und ohne Port.',
    origin:
      '{{label}} muss eine https-Adresse ohne Pfad sein, z. B. https://app.example.com. http funktioniert nur auf localhost.',
  },
};

export default deDE;
