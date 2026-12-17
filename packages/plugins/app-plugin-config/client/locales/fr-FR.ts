import type { ConfigClientResource } from './en-US.js';

const frFR: ConfigClientResource = {
  access: {
    settings: { appearance: 'Interface et apparence' },
    actions: { read: 'Consulter', manage: 'Modifier' },
  },
  common: { loading: 'Chargement' },
  workspace: {
    leaveTitle: 'Abandonner les modifications non enregistrées ?',
    stay: "Continuer l'édition",
  },
  page: {
    retry: 'Réessayer',
    noStore: {
      description:
        'Modifiez config.yml ou les variables d’environnement, puis redémarrez. Pour autoriser les changements pendant l’exécution, définissez config.store.type: database.',
    },
  },
  item: {
    unsaved: 'Non enregistré',
    reset: 'Rétablir la valeur par défaut',
    willReset: 'Sera rétabli à {{value}}',
  },
  settings: {
    shorthand:
      'config.yml définit {{path}} comme une valeur unique ; modifiez-la dans ce fichier.',
    leaveDescription: 'Les modifications non enregistrées seront perdues.',
    leave: 'Abandonner et quitter',
    loadFailed: 'Impossible de charger les paramètres.',
    saved: 'Enregistré.',
    savedReloading:
      'Enregistré. Rechargement de la page pour appliquer la modification…',
    savedRestart:
      'Enregistré. La modification prendra effet au redémarrage de l’application.',
    pendingRestart:
      'Certaines modifications enregistrées prendront effet au redémarrage de l’application.',
    invalid: 'Vérifiez ces valeurs : {{settings}}',
    conflict:
      'Une autre personne a modifié la configuration avant vous. Vos modifications sont conservées ; enregistrez à nouveau pour les appliquer.',
    save: 'Enregistrer',
  },
  draft: { discard: 'Abandonner' },
  save: {
    saving: 'Enregistrement…',
    failed: "Les modifications n'ont pas pu être enregistrées.",
  },
  sections: { client: { title: 'Interface et apparence' } },
  clientPanel: {
    preview: {
      label: 'Aperçu en direct',
      unsaved: 'Inclut des modifications non enregistrées',
      settings: 'Paramètres système',
      inHeader: 'Paramètres',
    },
    basics: { title: 'Informations générales' },
    brand: {
      title: 'Marque',
      appTitle: 'Titre de l’application',
      favicon: 'Icône de l’onglet',
      imagePlaceholder: '/logo.svg ou https://…',
      watermark: 'Afficher le filigrane de la marque',
      logos: {
        light: 'Logo (mode clair)',
        dark: 'Logo (mode sombre)',
        mark: 'Symbole du logo (mode clair)',
        markDark: 'Symbole du logo (mode sombre)',
      },
    },
    appearance: {
      title: 'Jeu de couleurs et thème',
      scheme: 'Jeu de couleurs par défaut',
      schemes: {
        system: { title: 'Suivre le système' },
        light: { title: 'Clair' },
        dark: { title: 'Sombre' },
      },
      theme: 'Thème par défaut',
      themes: { default: { title: 'Aéré' }, compact: { title: 'Compact' } },
    },
    layout: {
      title: 'Navigation et mise en page',
      sidebar: 'Style de la barre latérale',
      sidebars: {
        sidebar: { title: 'Contre le bord' },
        floating: { title: 'Flottante' },
        inset: { title: 'Encastrée' },
      },
      entry: 'Accès aux paramètres système',
      entries: {
        sidebar: { title: 'Barre latérale, en bas à gauche' },
        header: { title: 'En-tête, à côté de l’avatar' },
        none: {
          title: 'Masqué',
          description: 'Ouvert uniquement par son adresse',
        },
      },
      openModes: { page: 'Page', dialog: 'Boîte de dialogue' },
      footer: 'Pied de la barre latérale',
      footerTitle: 'Titre',
      footerSubtitle: 'Sous-titre',
      footerHref: 'Lien',
    },
  },
  panel: { readOnly: 'Lecture seule' },
  catalog: {
    defaultLocale: { title: 'Langue par défaut' },
    personalSettingsOpenMode: {
      title: "Mode d'ouverture des paramètres personnels",
    },
    sidebarFooterTitle: { title: 'Titre du pied de barre latérale' },
    sidebarFooterSubtitle: { title: 'Sous-titre du pied de barre latérale' },
    sidebarFooterHref: { title: 'Lien du pied de barre latérale' },
  },
};

export default frFR;
