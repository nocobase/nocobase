import audit from '../../locales/de-DE.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API-Schlüssel warten',
      description:
        'Deaktiviert ungenutzte Schlüssel gemäß den Schlüsselregeln und erinnert an Inaktivität und Ablauf.',
    },
  },
  // The in-app notifications a key's person or owner receives, in their own language.
  reminders: {
    unnamedKey: 'API-Schlüssel',
    expiry: {
      title: 'Der API-Schlüssel „{{name}}“ läuft bald ab',
      body: '„{{name}}“ läuft am {{date}} ab. Rotieren Sie ihn vorher, damit er weiter funktioniert.',
    },
    idle: {
      title: 'Der API-Schlüssel „{{name}}“ wird bald deaktiviert',
      body: '„{{name}}“ wurde länger nicht verwendet. Bleibt er ungenutzt, wird er am {{date}} deaktiviert.',
    },
  },
};

export default resource;
