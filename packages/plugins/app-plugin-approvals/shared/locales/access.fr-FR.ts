import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessFrFR: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Ne prend effet qu’avec Approvals Pro. Elle est conservée pour que les rôles qui l’ont reçue pendant qu’Approvals Pro était installé se chargent encore ; désactivez-la si vous ne réinstallez pas Approvals Pro.',
    businesses: {
      flows: {
        title: 'Circuits d’approbation',
        description:
          'Définitions des circuits d’approbation, leurs brouillons, versions et réglages.',
        actions: {
          view: {
            title: 'Voir les circuits d’approbation',
          },
          manage: {
            title: 'Gérer les circuits d’approbation',
            description:
              'Créer et concevoir des flux, lancer des tests et importer des versions candidates sans code.',
          },
          code: {
            title: 'Modifier le code d’approbation',
            description:
              'Écrire ou importer des pages personnalisées et des hooks avec accès à la base de données au niveau système.',
          },
          publish: {
            title: 'Publier les flux d’approbation',
            description:
              'Changer de version, activer ou désactiver les flux et permettre la modification directe de la version active.',
          },
          configure: {
            title: 'Configurer les participants',
          },
          delete: {
            title: 'Supprimer des circuits d’approbation',
          },
        },
      },
      documents: {
        title: 'Demandes d’approbation',
        description:
          'Toutes les demandes soumises dans tous les circuits et les actions d’administration sur elles.',
        actions: {
          view: {
            title: 'Voir toutes les demandes',
          },
          manage: {
            title: 'Gérer les demandes',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Transférer des tâches d’approbation' },
        },
      },
    },
  },
};

export default accessFrFR;
