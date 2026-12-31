import type { ConfigClientResource } from './en-US.js';

const frFR: ConfigClientResource = {
  fileUsage: 'Images de marque',
  access: {
    settings: { appearance: 'Apparence' },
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
    reset: 'Rétablir la valeur par défaut',
    willReset: 'Sera rétabli à {{value}}',
  },
  settings: {
    shorthand:
      'config.yml définit {{setting}} sur {{value}}. Supprimez-le là-bas pour le modifier ici.',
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
    valueRefused: 'Cette valeur n’a pas été acceptée.',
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
  sections: {
    client: {
      title: 'Apparence',
      description:
        'Définissez le nom de l’application, les images de marque, l’apparence par défaut et la disposition de la navigation.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Jeu de couleurs de l’aperçu',
      sidebar: 'Barre latérale de l’aperçu',
      expanded: 'Dépliée',
      collapsed: 'Repliée',
      label: 'Aperçu en direct',
      unsaved: 'Inclut des modifications non enregistrées',
      settings: 'Paramètres système',
      inHeader: 'Paramètres',
    },
    basics: { title: 'Informations générales' },
    brand: {
      hint: 'Importez une image, ou saisissez un chemin commençant par / sous public/ ou un lien https://',
      hintNoUploads:
        'Saisissez un chemin commençant par / sous public/ ou un lien https://. L’import d’images nécessite un disque de stockage par défaut.',
      darkPreview: 'Aperçu sombre',
      watermarkBuiltin: 'Par défaut : NocoBase',
      watermarkNone: 'Vide : aucun filigrane',
      watermarkHide: 'Masquer le filigrane',
      fallbacks: {
        dark: 'Logo du mode clair',
        mark: 'Logo du mode clair',
        markDark: 'Symbole du mode clair',
      },
      image: {
        upload: 'Importer',
        invalid:
          'Un chemin local commence par /, comme /logo.svg, ou utilisez un lien https://',
        failed: 'L’image n’a pas pu être chargée. Vérifiez l’adresse.',
        type: 'Utilisez une image PNG, JPEG, WebP, SVG ou ICO.',
        size: 'L’image ne doit pas dépasser 2 Mo.',
        uploadFailed: 'L’image n’a pas pu être importée. Réessayez.',
      },
      title: 'Marque',
      logo: 'Logo',
      appTitle: 'Titre de l’application',
      favicon: 'Icône de l’onglet',
      imagePlaceholder: '/logo.svg ou https://…',
      watermark: 'Filigrane de la marque',
      logos: {
        light: 'Logo (mode clair)',
        dark: 'Logo (mode sombre)',
        mark: 'Symbole du logo (mode clair)',
        markDark: 'Symbole du logo (mode sombre)',
      },
    },
    appearance: {
      hint: 'Les préférences personnelles priment sur ces valeurs par défaut.',
      preferences: 'Ouvrir les préférences',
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
      openModeHint:
        'Comment les paramètres personnels s’ouvrent depuis le menu du compte',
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
          description:
            'Enregistrez l’adresse des paramètres système avant de masquer l’accès.',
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
