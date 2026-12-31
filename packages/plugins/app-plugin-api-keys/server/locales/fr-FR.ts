import audit from '../../locales/fr-FR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Maintenance des clés API',
      description:
        'Désactive les clés inutilisées selon les règles des clés et envoie des rappels d’inactivité et d’expiration.',
    },
  },
  // The in-app notifications a key's person or owner receives, in their own language.
  reminders: {
    unnamedKey: 'Clé API',
    expiry: {
      title: 'La clé API « {{name}} » expire bientôt',
      body: '« {{name}} » expire le {{date}}. Renouvelez-la avant cette date pour qu’elle continue de fonctionner.',
    },
    idle: {
      title: 'La clé API « {{name}} » va être désactivée',
      body: '« {{name}} » n’a pas été utilisée depuis longtemps. Sans utilisation d’ici là, elle sera désactivée le {{date}}.',
    },
  },
};

export default resource;
