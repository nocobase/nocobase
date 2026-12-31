import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Réinitialiser les données de démo',
      description:
        'Vérifier l’heure de réinitialisation quotidienne et restaurer les données à l’heure prévue.',
    },
  },
  authorization: {
    title: 'Données de démonstration',
    read: 'Afficher',
    manage: 'Générer et effacer',
    configuration: 'Configuration de démonstration',
    configure: 'Configurer',
  },
  errors: {
    readOnly:
      'Ceci est une démonstration. Les modifications ne peuvent pas être enregistrées.',
  },
};
export default resource;
