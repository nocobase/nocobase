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
              'Créer et concevoir des circuits d’approbation, écrire leur code, exécuter des tests, importer des versions et choisir la version à utiliser. Le titulaire, ou un agent agissant pour lui, peut écrire des hooks qui s’exécutent dans la transaction d’approbation avec des privilèges de base de données de niveau système et peuvent lire et écrire toute table, sauf les tables propres aux approbations. Cela équivaut à un administrateur système : n’accordez cette autorisation qu’aux administrateurs système.',
          },
          configure: {
            title: 'Configurer les participants',
          },
          delete: {
            title: 'Supprimer des circuits d’approbation',
            humanOnly: 'Supprimer un circuit d’approbation est irréversible.',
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
            humanOnly:
              'Interrompre une demande ou effectuer d’autres actions d’administration a des conséquences sur le travail d’autres utilisateurs : seule une personne peut le faire.',
          },
        },
      },
    },
  },
};

export default accessFrFR;
