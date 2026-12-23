import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Diagramme du circuit',
    zoom: 'Zoom',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    zoomReset: 'Réinitialiser le zoom',
    fit: 'Ajuster',
    applicant: 'Demandeur',
    initiators: 'Qui peut la lancer :',
    ccTo: 'Envoyé à',
    approvers: 'Approbateurs',
    handlers: 'Personnes chargées',
    end: 'Fin',
    emptyBranch: 'Rien à faire sur cette branche',
    priority: 'Priorité {{n}}',
    fallback: 'Branche par défaut',
    fallbackSummary: 'Aucune autre condition remplie',
  },
  nodeTypes: {
    start: 'Lancement',
    approve: 'Approuver',
    handle: 'Traiter',
    branch: 'Condition',
    cc: 'Copie',
  },
  people: {
    allUsers: 'Tous les utilisateurs',
    missing: 'Personne pour l’instant',
    roleEmpty: 'Le rôle n’a aucun membre',
    rolesCount_one: '{{count}} rôle',
    rolesCount_many: '{{count}} rôles',
    rolesCount_other: '{{count}} rôles',
    usersCount_one: '{{count}} utilisateur',
    usersCount_many: '{{count}} utilisateurs',
    usersCount_other: '{{count}} utilisateurs',
    role: 'Rôle « {{role}} »',
    specific: 'Choisis : {{names}}',
    applicant: 'Demandeur',
    subject: 'la personne demandeuse',
    andMore_one: '{{names}} et {{count}} autre',
    andMore_many: '{{names}} et {{count}} autres',
    andMore_other: '{{names}} et {{count}} autres',
    separator: ', ',
  },
  modes: {
    any: 'Une personne',
    all: 'Tous',
    seq: 'À l’unanimité, dans l’ordre',
  },
  tags: {
    draft: 'Brouillons autorisés',
    return: 'Renvoi possible',
  },
  details: {
    branches: 'Branches',
    condition: 'Condition',
    steps_one: '{{count}} étape',
    steps_many: '{{count}} étapes',
    steps_other: '{{count}} étapes',
    noSteps: 'Aucune étape',
  },
  fields: {
    empty: 'Cette version n’a aucun champ de formulaire.',
  },
  notifications: {
    title: 'Notifications',
    description:
      'Qui est averti de quoi, et les canaux utilisés quand l’application les a configurés.',
    event: 'Événement',
    recipients: 'Destinataires',
    channels: 'Canaux',
    customized:
      'Cette version définit ses propres canaux dans notifications.json ou sur ses étapes. Ils s’appliquent avec Approvals Pro ; d’ici là, les canaux ci-dessous sont utilisés.',
    events: {
      todo: 'Une tâche attend',
      cc: 'Une approbation est envoyée en copie',
      approved: 'Approuvée',
      rejected: 'Refusée',
      returned: 'Renvoyée',
    },
    eventRecipients: {
      todo: 'Les personnes chargées de l’étape',
      cc: 'Les personnes en copie',
      approved: 'Le demandeur',
      rejected: 'Le demandeur',
      returned: 'Le demandeur',
    },
    channelNames: {
      'in-app': 'Message dans l’application',
      email: 'E-mail',
      'web-push': 'Notification web',
    },
  },
};

export default flowView;
