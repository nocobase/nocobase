import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  authorization: {
    title: 'Données de démonstration',
    read: 'Afficher',
    manage: 'Générer et effacer',
    configuration: 'Configuration de démonstration',
    configure: 'Configurer',
  },
  menu: {
    label: 'Mode démo',
    shortLabel: 'Démo',
    switchAccount: 'Changer de compte',
    title: 'Ceci est un environnement de démonstration',
    description:
      'Les données sont réinitialisées automatiquement chaque jour. Les modifications ne sont pas conservées.',
    accountsDescription:
      'Passez à un compte ci-dessous pour voir ce qui est accessible à chaque rôle.',
    loading: 'Chargement des comptes…',
  },
  accounts: {
    title: 'Comptes',
    description:
      'Entrez dans la démo avec l’un de ces comptes pour voir ce que voit chacun.',
    enter: 'Entrer',
    current: 'Actuel',
    entering: 'Connexion…',
    failed: 'Impossible d’accéder à ce compte.',
    unavailable: 'Aucun compte n’est disponible pour le moment.',
    password: 'Se connecter avec un mot de passe',
  },
  refused: {
    title:
      'Ceci est une démonstration. Les modifications ne peuvent pas être enregistrées.',
    description: 'Le reste fonctionne normalement.',
  },
  settings: {
    title: 'Environnement de démonstration',
    refresh: 'Actualiser',
    retry: 'Réessayer',
    busy: 'Les données de démonstration sont en cours de génération ou d’effacement',
    busyHelp: 'Veuillez attendre la fin de l’opération de données en cours.',
    disabled: {
      title: 'Cette application n’est pas une démonstration',
      help: 'Le mode démonstration est désactivé. Le déploiement l’active avec NOCOBASE_DEMO_MODE=true.',
    },
    errors: {
      failed: 'La requête n’a pas abouti. Réessayez.',
      demoModeRequired:
        'Possible uniquement lorsque le mode démonstration est activé.',
      signedOut: 'Votre session a expiré. Reconnectez-vous.',
      denied:
        'Vous n’avez pas l’autorisation de consulter les paramètres de démonstration.',
    },
    data: {
      reset: 'Réinitialiser les données de démo',
      warning:
        'Toutes les données de démo seront remplacées par les données initiales.',
      passphrase: 'Phrase secrète',
      passphraseRequired: 'Saisissez la phrase secrète.',
      confirm: 'Confirmer la réinitialisation',
      cancel: 'Annuler',
      invalid: 'Phrase secrète incorrecte.',
      locked:
        'Trop de tentatives. La réinitialisation par phrase secrète est bloquée sur tout le site pendant 15 minutes.',
      viewOnly: 'Lecture seule',
      title: 'Données de démonstration',
      state: {
        importing: 'Génération',
        clearing: 'Effacement',
        resetting: 'Réinitialisation',
        failed: 'Échec',
        ready: 'Prêtes',
        none: 'Non générées',
      },
      presentSummary: 'Générées en {{language}} · {{time}}',
      resettingSummary:
        'Effacement des données actuelles, puis nouvelle génération en {{language}}.',
      phase: {
        clearing: 'Effacement',
        generating: 'Nouvelle génération',
      },
      absentSummary: 'Aucune donnée de démonstration n’a encore été générée.',
      failed: 'La dernière exécution n’a pas abouti',
      unavailable: 'Aucune donnée de démonstration',
      unavailableHelp:
        'Cette application n’enregistre pas de jeu de données de démonstration.',
      failures: {
        DEMO_DATA_INTERRUPTED: 'L’opération a été interrompue. Relancez-la.',
        DEMO_DATA_CLEAR_FAILED:
          'Les données de démonstration n’ont pas été entièrement effacées. Réessayez pour terminer.',
      },
    },
    visitors: {
      unavailable: 'Aucun compte n’est disponible pour le moment.',
      title: 'Comptes',
      username: 'Identifiant {{username}}',
      copyLink: 'Copier le lien',
      copyLinkFor: 'Copier le lien d’accès de {{name}}',
      openFor: 'Ouvrir la démonstration en tant que {{name}}',
      copied: 'Copié',
      copyFailed: 'Copie impossible. Copiez le lien depuis la barre d’adresse.',
    },
    schedule: {
      title: 'Réinitialisation quotidienne',
      description:
        'Les données de démonstration sont réinitialisées automatiquement chaque jour. La planification est configurée via les variables d’environnement.',
      time: 'Heure',
      language: 'Langue',
      timezone: 'Fuseau horaire',
      next: 'Prochaine réinitialisation : {{time}}',
    },
  },
};
export default resource;
