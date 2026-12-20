import audit from '../../locales/de-DE.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API-Schlüssel verwalten',
      description:
        'Inaktive Schlüssel nach den Regeln deaktivieren und an Inaktivität und Ablauf erinnern.',
    },
  },
};

export default resource;
