import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  providerDescription:
    'Cette page utilise un fournisseur fourni par le même plugin client.',
  loadError: 'Impossible de charger la route du serveur.',
  clientExample: 'Exemple de route client',
  title: "Exemple d'itinéraires",
  pageDescription:
    'Il a été chargé paresseux et lit une réponse depuis la route du serveur du même plugin.',
  loading: 'Chargement des données du serveur…',
  retry: 'Réessayer la requête',
  plugin: 'Plugin',
  scope: 'Périmètre',
  message: 'Message',
  settingsTitle: 'Paramètres de l’exemple de routes',
  settingsDescription:
    'Déclaré par le plugin d’exemple de routes avec defineSystemSettingsRoutes().',
  settingsBody:
    'Cette page de paramètres provient d’un plugin. Elle est déclarée avec defineSystemSettingsRoutes(), rejoint la catégorie Système et est montée sous /settings.',
  workspaceTitle: 'Bureau des demandes',
  workspaceSections: 'Sections du bureau des demandes',
  workspaceGroup: 'Demandes',
  workspaceInbox: 'Boîte de réception',
  workspaceMine: 'Les miennes',
  workspaceDone: 'Terminées',
  workspaceListDescription:
    "Demandes d'exemple de cette boîte. Ouvrez-en une : la boîte reste sélectionnée dans la barre latérale.",
  workspaceRequest: 'Demande n° {{id}}',
  workspaceRequestTitle: 'Demande',
  workspaceRequestDescription:
    "Cette page de détail n'a pas d'entrée de menu propre ; elle garde sélectionnée la boîte d'où elle a été ouverte.",
  workspaceRequestMissing: "Cette demande n'existe pas.",
  workspaceNew: 'Nouvelle demande',
  workspaceNewDescription:
    "L'action principale de la barre latérale du bureau des demandes ouvre cette page.",
  libraryTitle: 'Bibliothèque de documents',
  libraryNavigation: 'Dossiers et étiquettes de la bibliothèque',
  libraryFolders: 'Dossiers',
  libraryLabels: 'Étiquettes',
  libraryFolderProjects: 'Projets',
  libraryFolderWebsite: 'Site web',
  libraryFolderMobile: 'Application mobile',
  libraryFolderContracts: 'Contrats',
  libraryFolderArchive: 'Archives',
  libraryLabelUrgent: 'Urgent',
  libraryLabelReview: 'En relecture',
  libraryLabelFinance: 'Finances',
  libraryFolder: 'Dossier',
  libraryLabel: 'Étiquette',
  libraryDescription:
    'Documents d’exemple. Les dossiers et étiquettes de la barre latérale proviennent des données de la bibliothèque, pas des routes.',
  libraryDocument: 'Document n° {{id}}',
  libraryEmpty: 'Aucun document ici pour le moment.',
  libraryMissing: 'Ce dossier ou cette étiquette n’existe pas.',
  libraryNew: 'Nouveau document',
  libraryNewDescription:
    'L’action principale de la barre latérale de la bibliothèque de documents ouvre cette page.',
};

export default frFR;
