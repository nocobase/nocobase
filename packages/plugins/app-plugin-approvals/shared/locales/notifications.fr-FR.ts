import type notificationsEnUS from './notifications.en-US.js';

const notificationsFrFR: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Approbations',
    category: 'Approbations',
    todo: {
      name: 'Tâches d’approbation',
      trigger:
        'Une demande d’approbation vous attend, quelqu’un vous relance ou une tâche a besoin d’un responsable.',
    },
    cc: {
      name: 'Copies d’approbation',
      trigger: 'Une demande d’approbation vous est mise en copie.',
    },
    result: {
      name: 'Résultats d’approbation',
      trigger: 'Votre demande est approuvée, refusée, renvoyée ou arrêtée.',
    },
    recipients:
      'Les responsables, les personnes en copie ou le demandeur ; les administrateurs pour une tâche sans responsable.',
    businessRule:
      'Chaque tâche ou résultat est notifié une seule fois sur les canaux choisis par l’administrateur des approbations.',
    languagePolicy:
      'Chaque destinataire reçoit le message dans sa langue préférée.',
    variables: {
      title: 'Ce qui s’est passé',
      body: 'Texte de la notification',
    },
  },
  audit: {
    operations: {
      retryExternalSync: 'Relancer une synchronisation externe d’approbation',
      executeAction: 'Exécuter une action personnalisée',
      terminate: 'Mettre fin à une demande d’approbation',
      handover: 'Transférer des tâches d’approbation',
      publish: 'Publier un circuit d’approbation',
      createVersion: 'Créer une version d’approbation',
      editVersion: 'Modifier une version d’approbation',
      deleteVersion: 'Supprimer une version d’approbation',
      activate: 'Utiliser une version d’approbation',
      rollback: 'Restaurer un circuit d’approbation',
      deleteFlow: 'Supprimer un circuit d’approbation',
      settings: 'Modifier les paramètres d’un circuit d’approbation',
      versionEnv: 'Définir les personnes d’une version d’approbation',
      importPackages: 'Importer des paquets d’approbation',
    },
  },
};

export default notificationsFrFR;
