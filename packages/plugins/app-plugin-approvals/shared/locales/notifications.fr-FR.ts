import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsFrFR: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Approbations',
    category: 'Approbations',
    todo: {
      name: 'Tâches d’approbation',
      trigger:
        'Une demande d’approbation vous attend ou une tâche n’a pas de personne chargée.',
    },
    cc: {
      name: 'Copies d’approbation',
      trigger: 'Vous êtes mis en copie d’une demande d’approbation.',
    },
    result: {
      name: 'Résultats d’approbation',
      trigger: 'Votre demande est approuvée, refusée, renvoyée ou interrompue.',
    },
    recipients:
      'Les personnes chargées, les personnes en copie ou le demandeur ; les administrateurs pour une tâche sans personne chargée.',
    businessRule:
      'Chaque tâche ou résultat est notifié une seule fois sur les canaux choisis par l’administrateur des approbations.',
    languagePolicy:
      'Chaque destinataire reçoit le message dans sa langue préférée.',
    variables: {
      title: 'Résumé de l’événement',
      body: 'Texte de la notification',
    },
  },
  audit: {
    operations: {
      executeAction: 'Exécuter une action personnalisée',
      terminate: 'Interrompre une demande d’approbation',
      handover: 'Transférer des tâches d’approbation',
      publish: 'Publier un circuit d’approbation',
      createVersion: 'Créer une version d’approbation',
      editVersion: 'Modifier une version d’approbation',
      deleteVersion: 'Supprimer une version d’approbation',
      activate: 'Utiliser une version d’approbation',
      rollback: 'Restaurer un circuit d’approbation',
      deleteFlow: 'Supprimer un circuit d’approbation',
      settings: 'Modifier les paramètres d’un circuit d’approbation',
      copyVersion: 'Copier une version d’approbation',
      versionEnv: 'Définir les personnes d’une version d’approbation',
      importPackages: 'Importer des paquets d’approbation',
      retryExternalSync: 'Relancer une synchronisation externe d’approbation',
    },
  },
};

export default notificationsFrFR;
