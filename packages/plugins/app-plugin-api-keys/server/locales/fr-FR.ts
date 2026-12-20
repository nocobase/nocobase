import audit from '../../locales/fr-FR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Gérer les clés API',
      description:
        'Désactiver les clés inactives selon les règles et envoyer des rappels d’inactivité et d’expiration.',
    },
  },
};

export default resource;
