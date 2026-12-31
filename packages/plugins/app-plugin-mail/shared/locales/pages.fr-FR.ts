import type { MailPagesResource } from './pages.en-US.js';

const pagesFrFR: MailPagesResource = {
  navigation: {
    mail: 'Boîtes mail',
    mailTeam: "Boîtes mail de l'équipe",
    mailAccounts: 'Paramètres de messagerie',
    mailAccountsDescription:
      'Connectez vos boîtes aux lettres et gérez signatures, modèles et étiquettes.',
    mailSettings: 'Boîtes mail',
    mailAdministration: 'Administration de la messagerie',
    mailSettingsDescription:
      "Fournisseurs de messagerie, état de chaque compte, journaux de synchronisation et d'envoi.",
  },
  access: {
    denied: 'Vous ne pouvez pas consulter ces données de messagerie.',
    workspace: {
      title: 'Boîtes mail',
      actions: { use: 'Utiliser la boîte mail', send: 'Envoyer des messages' },
    },
    section: 'Boîtes mail',
    team: {
      title: "Boîtes mail de l'équipe",
      description:
        'Messages synchronisés des membres, hors brouillons non envoyés.',
      actions: {
        view: 'Afficher',
        process: 'Traiter',
        processDescription:
          'Marquer comme lu ou non lu, suivre, archiver ; déplacer ou supprimer via l’API',
      },
    },
    settings: {
      title: 'Boîtes mail',
      actions: {
        read: 'Afficher',
        manage: 'Gérer',
        manageDescription:
          'Relancer et annuler les synchronisations et envois des membres',
      },
    },
    configuration: {
      title: 'Configuration des boîtes mail',
      actions: {
        manage: 'Modifier les paramètres',
        manageDescription:
          "Modifier les fournisseurs et les paramètres d'exécution",
      },
    },
  },
  pages: {
    loading: 'Chargement…',
    empty: 'Rien à afficher.',
    member: 'Membre',
    allMembers: 'Tous les membres',
    workspace: {
      reauthorizationNotice:
        "{{addresses}} doit être reconnecté : d'ici là, aucune synchronisation ni aucun envoi n'a lieu.",
      reauthorize: 'Reconnecter dans Paramètres de messagerie',
      needsReauthorization: 'Réautorisation requise',
    },
    accounts: {
      title: 'Paramètres de messagerie',
      description:
        'Connectez vos boîtes mail pour envoyer et recevoir des messages. Les membres autorisés à afficher les Boîtes mail de l’équipe peuvent lire vos messages synchronisés, hors brouillons non envoyés. Ceux qui peuvent les traiter peuvent aussi modifier leur statut de lecture et leur suivi, les archiver et, via l’API, les déplacer ou les supprimer.',
      reauthorizationNotice:
        "L'autorisation de {{addresses}} n'est plus acceptée : aucune synchronisation ni aucun envoi n'a lieu tant que vous ne le reconnectez pas avec le même fournisseur.",
      reauthorize: 'Reconnecter',
      tabs: {
        accounts: 'Comptes',
        signatures: 'Signatures',
        templates: 'Modèles',
        labels: 'Étiquettes',
        activity: 'Activité',
      },
    },
    activity: {
      sends: 'Envois',
      syncs: 'Synchronisations',
      emptySends: 'Aucun envoi pour le moment',
      emptySendsHint:
        'Les messages envoyés depuis cette application apparaissent ici avec leur résultat.',
      emptySyncs: 'Aucune synchronisation pour le moment',
      emptySyncsHint:
        'Chaque synchronisation de vos comptes apparaît ici avec son résultat.',
    },
    logs: {
      started: 'Début',
      time: 'Heure',
      account: 'Compte',
      accountMember: 'Compte · membre',
      mode: 'Mode',
      initial: 'Première synchronisation',
      incremental: 'Incrémentielle',
      result: 'Résultat',
      allResults: 'Tous les résultats',
      detail: 'Détail',
      reason: 'Raison',
      processed_one: '{{count}} message',
      processed_other: '{{count}} messages',
      processed_many: '{{count}} messages',
      subject: 'Objet',
      recipients: 'Destinataires',
      recipientCount: 'Destinataires',
      bulk: 'Envoi groupé',
      bulkCount: '{{count}} (groupé)',
      showRecipients: 'Afficher les destinataires',
      hideRecipients: 'Masquer les destinataires',
      scheduled: 'Programmé',
      retry: 'Relancer',
      cancel: 'Annuler',
      window: 'Période',
      windows: {
        day: 'Dernières 24 heures',
        week: '7 derniers jours',
        month: '30 derniers jours',
        all: 'Toute la période',
      },
    },
    team: {
      anyFolder: 'Tous les dossiers',
      anyReadState: 'Lus et non lus',
      attachments: 'Pièces jointes ({{count}})',
      batchActions: 'Actions sur les messages sélectionnés',
      cancel: 'Annuler',
      cc: 'Cc',
      clearSelection: 'Effacer la sélection',
      confirmArchive_one: 'Archiver {{count}} message ?',
      confirmArchive_other: 'Archiver {{count}} messages ?',
      confirmArchive_many: 'Archiver {{count}} messages ?',
      confirmDescription:
        'Cela modifie les boîtes mail des membres. Les changements sont envoyés immédiatement à leurs fournisseurs de messagerie.',
      confirmMarkRead_one: 'Marquer {{count}} message comme lu ?',
      confirmMarkRead_other: 'Marquer {{count}} messages comme lus ?',
      confirmMarkRead_many: 'Marquer {{count}} messages comme lus ?',
      download: 'Télécharger {{name}}',
      folder: 'Dossier',
      from: 'De',
      hasAttachments: 'Contient des pièces jointes',
      nextMessage: 'Message suivant',
      participantInvalid:
        'Saisissez une adresse e-mail complète ou @domaine. La liste n’est pas filtrée tant qu’elle n’est pas valide.',
      position: '{{index}} sur {{total}}',
      previousMessage: 'Message précédent',
      read: 'Lus',
      readState: 'État de lecture',
      received: 'Reçu',
      resetFilters: 'Réinitialiser les filtres',
      filter: 'Filtrer',
      removeFilter: 'Retirer le filtre {{value}}',
      selectedCount: '{{count}} sélectionnés',
      sent: 'Envoyé',
      starredOnly: 'Suivis uniquement',
      to: 'À',
      unread: 'Non lus',
      title: "Boîtes mail de l'équipe",
      description:
        'Lisez le courrier synchronisé par les membres, pour les passations et les contrôles de conformité. Ouvrir un message ne le marque pas comme lu et vous ne pouvez pas répondre.',
      account: 'Compte',
      allAccounts: 'Tous les comptes',
      participant: 'Adresse ou @domaine',
      keyword: "Mot-clé de l'objet",
      memberAccount: 'Membre · compte',
      counterpart: 'Avec',
      selectAll: 'Tout sélectionner sur cette page',
      empty: 'Aucun courrier synchronisé ne correspond',
      readOnly: "Lecture seule. L'ouvrir ne le marque pas comme lu.",
      applied: '{{succeeded}} mis à jour, {{failed}} en échec.',
      actions: {
        markUnread: 'Marquer comme non lu',
        unstar: 'Retirer le suivi',
        markRead: 'Marquer comme lu',
        star: 'Suivre',
        archive: 'Archiver',
      },
    },
    settings: {
      title: 'Boîtes mail',
      description:
        "Les fournisseurs de messagerie que les membres peuvent connecter, et l'état de connexion, de synchronisation et d'envoi de chaque compte. Aucun contenu de message n'est affiché ici.",
      refresh: 'Actualiser',
      retry: 'Réessayer',
      close: 'Fermer',
      copy: 'Copier',
      copied: 'Copié',
      copyItem: 'Copier {{item}}',
      callbackUrl: 'URL de redirection OAuth',
      copyCallbackUrl: "Copier l'URL de redirection OAuth",
      howToChange: 'Comment le modifier',
      set: 'Défini',
      notSet: 'Non défini',
      on: 'Activée',
      off: 'Désactivée',
      clearSearch: 'Effacer la recherche',
      clearFilters: 'Effacer les filtres',
      locked:
        'Défini par le déploiement : modifiable uniquement dans sa configuration.',
      noMatches: 'Aucun résultat',
      tabs: {
        providers: 'Fournisseurs',
        accounts: 'Comptes',
        syncRuns: 'Journaux de synchronisation',
        submissions: "Journaux d'envoi",
        runtime: "Configuration d'exécution",
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com et Hotmail n’acceptent plus les mots de passe via IMAP/SMTP. Pour les connecter, choisissez le type Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          "{{count}} compte doit être réautorisé et ne se synchronisera ni n'enverra tant que son membre ne l'aura pas reconnecté",
        reauthorization_other:
          "{{count}} comptes doivent être réautorisés et ne se synchroniseront ni n'enverront tant que leurs membres ne les auront pas reconnectés",
        reauthorization_many:
          "{{count}} comptes doivent être réautorisés et ne se synchroniseront ni n'enverront tant que leurs membres ne les auront pas reconnectés",
        syncFailures_one:
          '{{count}} synchronisation a échoué au cours des dernières 24 heures',
        syncFailures_other:
          '{{count}} synchronisations ont échoué au cours des dernières 24 heures',
        syncFailures_many:
          '{{count}} synchronisations ont échoué au cours des dernières 24 heures',
        sendFailures_one:
          '{{count}} envoi a échoué au cours des dernières 24 heures',
        sendFailures_other:
          '{{count}} envois ont échoué au cours des dernières 24 heures',
        sendFailures_many:
          '{{count}} envois ont échoué au cours des dernières 24 heures',
        separator: ' ; ',
        join: '{{items}}.',
        showAccounts: 'Voir les comptes',
        showSyncFailures: 'Voir les synchronisations échouées',
        showSendFailures: 'Voir les envois échoués',
        dismiss: 'Masquer les échecs',
      },
      notes: {
        certificateCheckOff:
          "La vérification des certificats TLS est désactivée (rejectUnauthorized: false). À n'utiliser qu'avec des certificats auto-signés sur un réseau interne ; sinon, les connexions peuvent être interceptées.",
        reauthorization_one:
          '{{count}} compte doit être réautorisé par son membre.',
        reauthorization_other:
          '{{count}} comptes doivent être réautorisés par leurs membres.',
        reauthorization_many:
          '{{count}} comptes doivent être réautorisés par leurs membres.',
        disabledWithAccounts_one:
          "Désactivé ; {{count}} compte connecté ne synchronise plus et n'envoie plus.",
        disabledWithAccounts_other:
          "Désactivé ; {{count}} comptes connectés ne synchronisent plus et n'envoient plus.",
        disabledWithAccounts_many:
          "Désactivé ; {{count}} comptes connectés ne synchronisent plus et n'envoient plus.",
        secretMissing:
          "{{secret}} n'est pas défini : les membres ne peuvent pas se connecter.",
        noPushTopic:
          'Pas de pushTopicName : les nouveaux messages sont vérifiés à l’intervalle de synchronisation.',
      },
      providers: {
        disabled: 'Désactivé',
        accountCount_one: '{{count}} compte',
        accountCount_other: '{{count}} comptes',
        accountCount_many: '{{count}} comptes',
        view: 'Voir',
        howToAdd: 'Ajouter un fournisseur',
        emptyTitle: 'Aucun fournisseur de messagerie',
        add: 'Ajouter un fournisseur',
        search: 'Rechercher un fournisseur',
        allTypes: 'Tous les types',
        allStatuses: 'Tous les états',
        actionsFor: 'Actions pour {{name}}',
        edit: 'Modifier',
        enable: 'Activer',
        disable: 'Désactiver',
        delete: 'Supprimer',
        saved: '{{name}} enregistré',
        enabledDone: '{{name}} activé',
        disabledDone: '{{name}} désactivé',
        deleted: '{{name}} supprimé',
        disableTitle: 'Désactiver {{name}} ?',
        deleteTitle: 'Supprimer {{name}} ?',
        deleteDescription:
          'Les membres ne pourront plus connecter de boîtes mail avec ce fournisseur.',
        inUseTitle: '{{name}} est utilisé',
        disableDescription_one:
          "{{count}} compte connecté cesse de synchroniser et d'envoyer jusqu'à la réactivation.",
        disableDescription_many:
          "{{count}} comptes connectés cessent de synchroniser et d'envoyer jusqu'à la réactivation.",
        disableDescription_other:
          "{{count}} comptes connectés cessent de synchroniser et d'envoyer jusqu'à la réactivation.",
        inUseDescription_one:
          "{{count}} compte est encore connecté. Son membre doit d'abord le supprimer.",
        inUseDescription_many:
          "{{count}} comptes sont encore connectés. Leurs membres doivent d'abord les supprimer.",
        inUseDescription_other:
          "{{count}} comptes sont encore connectés. Leurs membres doivent d'abord les supprimer.",
        emptyHint:
          'Les membres pourront connecter leur boîte mail dès qu’un fournisseur sera ajouté.',
      },
      provider: {
        title: 'Configuration du fournisseur',
        name: 'Nom',
        type: 'Type',
        status: 'État',
        enabled: 'Activé',
        accounts: 'Comptes connectés',
        settings: 'Paramètres',
        capabilities: 'Fonctionnalités',
        key: 'Clé de configuration',
        copyKey: 'Copier la clé de configuration',
        sentCopyServer: 'Enregistrées par le serveur de messagerie',
        sentCopyClient: "Enregistrées par l'application dans {{folder}}",
        noPushTopic:
          'Non défini ; les nouveaux messages sont vérifiés à l’intervalle de synchronisation',
        quotaPerUser_one: '{{count}} unité par utilisateur et par minute',
        quotaPerUser_other: '{{count}} unités par utilisateur et par minute',
        quotaPerUser_many: '{{count}} unités par utilisateur et par minute',
        quotaPerProject_one: '{{count}} unité par projet et par minute',
        quotaPerProject_other: '{{count}} unités par projet et par minute',
        quotaPerProject_many: '{{count}} unités par projet et par minute',
        defaultQuota: 'Valeurs par défaut de Gmail',
        noSettings: "Ce fournisseur n'a aucun paramètre à afficher.",
        fields: {
          imap: 'Serveur IMAP',
          smtp: 'Serveur SMTP',
          certificateCheck: 'Vérification des certificats',
          sentCopy: 'Copies envoyées',
          clientId: 'ID client',
          clientSecret: 'Secret client',
          pushTopic: 'Sujet push',
          quota: 'Quota',
          tenant: 'Locataire',
          password: 'Mot de passe',
          apiKey: "Clé d'API",
          secret: 'Secret',
        },
      },
      guide: {
        title: 'Configurer dans config.yml',
        description:
          "Les paramètres écrits dans config.yml s'appliquent après le redémarrage de l'application.",
        configYml: 'config.yml',
        environment: "Variables d'environnement",
        prompt: 'Consigne pour un agent de développement',
        'imap-smtp': {
          step1:
            'Relevez les adresses, ports et chiffrement des serveurs IMAP et SMTP de votre service de messagerie.',
          step2:
            "Ajoutez une instance sous mail.providers dans config.yml comme ci-dessous, puis redémarrez l'application.",
          step3:
            "Les membres se connectent avec leur propre adresse et mot de passe dans Boîtes mail › Paramètres de messagerie ; aucun secret partagé n'est stocké ici.",
          prompt:
            'Ajoute un fournisseur de messagerie IMAP / SMTP à cette application NocoBase 3 :\n- Ajoute une instance sous mail.providers dans config.yml avec type: imap-smtp\n- Renseigne host, port et secure pour imap et smtp selon notre service de messagerie, et laisse la vérification des certificats activée\n- Si le serveur SMTP ne conserve pas les messages envoyés, définis sentCopyMode: client et sentFolder\nVérifie ensuite que la configuration passe la validation au démarrage.',
        },
        gmail: {
          step1:
            'Dans Google Cloud Console, activez l’API Gmail et créez un client OAuth de type « Application Web ».',
          step2:
            'Enregistrez l’URL de redirection OAuth ci-dessous comme URI de redirection autorisé.',
          step3:
            "Écrivez le Client ID et le Client Secret directement dans config.yml comme ci-dessous, puis redémarrez l'application. config.yml est un fichier privé du serveur : ne le versionnez pas dans le dépôt.",
          prompt:
            "Ajoute Gmail comme fournisseur de messagerie à cette application NocoBase 3 :\n- Ajoute une instance gmail sous mail.providers dans config.yml avec type: gmail\n- Écris les valeurs de clientId et clientSecret directement dans config.yml ; c'est un fichier privé du serveur, ne le versionne donc jamais dans le dépôt. Si cette application gère ses paramètres serveur autrement, associe les valeurs par ce mécanisme\n- Indique-moi l'URL de redirection OAuth à enregistrer dans Google Cloud Console : {{callbackUrl}}\n- Pour la notification en temps réel, explique comment définir pushTopicName et mail.pushWebhookUrl\nVérifie ensuite que la configuration passe la validation au démarrage.",
        },
        microsoft: {
          step1:
            "Dans le centre d'administration Microsoft Entra, inscrivez une application et ajoutez une plateforme Web.",
          step2:
            'Enregistrez l’URL de redirection OAuth ci-dessous comme URI de redirection, puis créez un secret client.',
          step3:
            "Écrivez l'ID d'application (client) et le secret directement dans config.yml comme ci-dessous, puis redémarrez l'application. config.yml est un fichier privé du serveur : ne le versionnez pas dans le dépôt.",
          prompt:
            "Ajoute Microsoft 365 comme fournisseur de messagerie à cette application NocoBase 3 :\n- Ajoute une instance microsoft sous mail.providers dans config.yml avec type: microsoft\n- Écris les valeurs de clientId et clientSecret directement dans config.yml ; c'est un fichier privé du serveur, ne le versionne donc jamais dans le dépôt. Si cette application gère ses paramètres serveur autrement, associe les valeurs par ce mécanisme\n- Définis tenant sur common, organizations ou l'ID de notre annuaire (locataire)\n- Indique-moi l'URL de redirection OAuth à enregistrer dans Microsoft Entra : {{callbackUrl}}\nVérifie ensuite que la configuration passe la validation au démarrage.",
        },
        runtime: {
          step1:
            "Définissez la configuration d'exécution directement sous mail dans config.yml, ou avec les variables d'environnement MAIL_* ci-dessous ; une variable d'environnement l'emporte sur config.yml.",
          step2:
            "Gardez le secret push uniquement dans une variable d'environnement.",
          step3: "Redémarrez l'application pour appliquer la modification.",
          prompt:
            "Ajuste la configuration d'exécution de la messagerie de cette application NocoBase 3 :\n- Modifie les paramètres sous mail dans config.yml, ou les variables d'environnement MAIL_* correspondantes\n- Garde les secrets comme MAIL_PUSH_WEBHOOK_SECRET uniquement dans des variables d'environnement\nVérifie ensuite que la configuration passe la validation au démarrage et liste ce qui a changé.",
        },
        custom: {
          step1:
            '{{title}} est enregistré par un plugin de cette application. Consultez la documentation de ce plugin pour ses paramètres.',
          step2:
            "Ajoutez une instance sous mail.providers dans config.yml avec type: {{type}}, puis redémarrez l'application.",
          step3: '',
          prompt:
            "Ajoute un fournisseur de messagerie de type {{type}} ({{title}}) à cette application NocoBase 3 :\n- Ajoute une instance sous mail.providers dans config.yml avec type: {{type}}\n- Renseigne les paramètres exigés par le plugin qui l'enregistre ; config.yml est un fichier privé du serveur, ne le versionne donc jamais dans le dépôt\nVérifie ensuite que la configuration passe la validation au démarrage.",
        },
      },
      accounts: {
        filter: {
          all: 'Tous',
        },
        statuses: {
          active: 'Actif',
          reauthorizationRequired: 'Réautorisation requise',
          connecting: 'Connexion en cours',
          suspended: 'Désactivé',
          revoked: 'Autorisation révoquée',
          removing: 'Suppression en cours',
          removalFailed: 'Échec de la suppression',
        },
        provider: 'Fournisseur',
        allProviders: 'Tous les fournisseurs',
        search: 'Membre ou adresse',
        lastSynced: 'Dernière synchronisation',
        status: 'État',
        showRuns: 'Journaux de synchronisation',
        showRunsOf: 'Journaux de synchronisation de {{address}}',
        empty: "Aucun membre n'a encore connecté de compte",
        note: 'Les administrateurs ne peuvent ni autoriser ni supprimer les comptes des membres. Chaque membre reconnecte son compte dans Boîtes mail › Paramètres de messagerie.',
        emptyHint:
          'Les comptes apparaissent ici dès que les membres connectent leur boîte mail.',
      },
      logs: {
        accountFilter: 'Compte : {{address}}',
        removeAccountFilter: 'Retirer le filtre de compte',
        asOf: 'Au {{time}} ; inchangé en changeant de page',
        empty: 'Aucun enregistrement sur cette période',
        keep: 'Retour',
        retrySyncTitle: 'Relancer cette synchronisation ?',
        retrySyncDescription:
          'Une nouvelle synchronisation démarre pour le compte de ce membre.',
        retrySyncDone: 'Synchronisation relancée.',
        cancelSyncTitle: 'Annuler cette synchronisation ?',
        cancelSyncDescription:
          "L'exécution s'arrête. Les messages déjà importés sont conservés et la prochaine synchronisation automatique reprend à partir de là.",
        cancelSync: 'Annuler la synchronisation',
        cancelSyncDone: 'Synchronisation annulée.',
        retrySendTitle: 'Renvoyer ce message ?',
        retrySendDescription:
          'Le message est à nouveau transmis au fournisseur depuis le compte de ce membre.',
        retryUnknownDescription:
          'On ne sait pas si le fournisseur a accepté la première tentative : les destinataires pourraient recevoir ce message deux fois.',
        retrySend: 'Renvoyer',
        retrySendDone: "Le message a été remis en file d'envoi.",
        cancelSendTitle: 'Annuler cet envoi ?',
        cancelSendDescription:
          "Le message n'est pas envoyé. Le membre le retrouve toujours dans son historique d'envoi.",
        cancelSend: "Annuler l'envoi",
        cancelSendDone: 'Envoi annulé.',
        emptyHint:
          'Choisissez une période plus longue pour voir les enregistrements antérieurs.',
      },
      runtime: {
        groups: {
          sync: 'Synchronisation et journaux',
          oauth: 'Connexion de Gmail et Microsoft 365',
          push: 'Réception instantanée',
        },
        automaticSyncInterval: 'Intervalle de synchronisation automatique',
        automaticSyncIntervalEffect:
          'À quelle fréquence chaque boîte est vérifiée.',
        syncBatchSize: 'Messages par lot de synchronisation',
        syncBatchSizeEffect:
          'Nombre de messages récupérés à la fois. Réduisez-le si un fournisseur limite vos requêtes.',
        logRetention: 'Conservation des journaux',
        logRetentionEffect:
          'Durée de conservation des journaux ; 0 les conserve indéfiniment. Les e-mails ne sont jamais supprimés.',
        oauthCallbackUrl: 'URL de redirection OAuth',
        oauthCallbackUrlEffect:
          "À saisir dans la console Google ou Microsoft lors de l'ajout d'un fournisseur Gmail ou Microsoft 365.",
        oauthReturnUrl: 'Page après la connexion',
        oauthReturnUrlEffect:
          'Page affichée aux membres une fois leur boîte connectée.',
        minutes_one: '{{count}} minute',
        minutes_other: '{{count}} minutes',
        minutes_many: '{{count}} minutes',
        days_one: '{{count}} jour',
        days_other: '{{count}} jours',
        days_many: '{{count}} jours',
        keepForever: 'Conservés indéfiniment',
        minutesUnit: 'minutes',
        messagesUnit: 'messages',
        daysUnit: 'jours',
        saved: 'Paramètres enregistrés',
        push: 'Recevoir les nouveaux e-mails instantanément',
        pushEffect:
          'Gmail et Microsoft 365 signalent les nouveaux e-mails sans attendre la prochaine vérification. Nécessite une adresse HTTPS publique.',
        pushAddress: 'Adresse qui reçoit les notifications',
        pushGmailAddress: 'Adresse à saisir dans Google Cloud',
        pushGmailTokenHint:
          "Utilisez-la comme point de terminaison d'un abonnement push Pub/Sub authentifié qui signe avec le compte de service configuré.",
        pushGmailHint:
          "Copiez-la dans votre abonnement push Pub/Sub avant d'enregistrer ; elle ne sera plus affichée.",
        pushGmailTopic:
          '{{name}} nécessite aussi un sujet push, sous Avancé lors de sa modification.',
        pushRegenerate: 'Générer une nouvelle adresse',
        pushGmailNeedsAddress:
          "Saisissez une adresse valide ci-dessus pour obtenir l'adresse à saisir dans Google Cloud.",
        copyPushGmailAddress: "Copier l'adresse de {{name}}",
        copyPushAddress: "Copier l'adresse qui reçoit les notifications",
        setByEnvironment: "Défini par la variable d'environnement {{name}}",
      },
      change: {
        reverted:
          'Les champs vidés reprennent la valeur définie lors du déploiement.',
        shadowed:
          "Pas encore appliqué : la variable d'environnement {{name}} est prioritaire.",
        overridden:
          'Pas encore appliqué : la configuration du déploiement est prioritaire.',
        restart: "Prendra effet après le redémarrage de l'application.",
      },
      form: {
        addTitle: 'Ajouter un fournisseur',
        editTitle: 'Modifier le fournisseur',
        save: 'Enregistrer',
        discard: 'Abandonner les modifications',
        unsaved: 'Modifications non enregistrées',
        cancel: 'Annuler',
        keepSecret: 'Inchangé',
        conflict:
          "Quelqu'un d'autre a modifié la configuration avant vous. Elle a été rechargée ; enregistrez de nouveau pour appliquer vos modifications.",
        preset: 'Modèle',
        presetCustom: 'Personnalisé',
        presetHints: {
          'gmail-imap':
            'Les membres activent la validation en deux étapes et se connectent avec un mot de passe d’application. Pour une équipe ou Google Workspace, préférez le type Gmail (OAuth).',
          'yahoo-mail':
            'Les membres se connectent avec un mot de passe d’application généré dans les paramètres de sécurité de leur compte Yahoo.',
          'icloud-mail':
            'SMTP fonctionne uniquement sur le port 587 avec STARTTLS, déjà renseigné. Les membres se connectent avec un mot de passe pour application Apple.',
          'zoho-mail':
            'Ce sont les serveurs des comptes américains (.com). Pour les comptes de l’UE, d’Inde ou de Chine, remplacez le suffixe de l’hôte par .eu, .in ou .com.cn.',
          fastmail:
            'Les membres se connectent avec un mot de passe d’application créé pour les applications tierces dans les paramètres Fastmail.',
          'tencent-exmail':
            'Les membres activent d’abord IMAP/SMTP dans leur webmail, puis se connectent avec un code d’autorisation ou un mot de passe propre au client.',
          'aliyun-qiye':
            'Les membres activent d’abord IMAP/SMTP dans leur webmail, puis se connectent avec un code d’autorisation ou un mot de passe propre au client.',
          'qq-mail':
            'Les membres activent d’abord IMAP/SMTP dans leur webmail, puis se connectent avec un code d’autorisation ou un mot de passe propre au client.',
          custom:
            'Saisissez les adresses, les ports et le chiffrement indiqués par votre service de messagerie.',
        },
        typeFixed: "Le type ne peut plus être modifié après l'ajout.",
        advanced: 'Avancé',
        port: 'Port',
        encryption: 'Chiffrement',
        sentCopyServer: 'Enregistrées par le serveur',
        sentCopyClient: "Enregistrées par l'application",
        sentFolder: 'Dossier Envoyés',
        verifyCertificate: 'Vérifier le certificat du serveur',
        quotaProject: 'Projet de quota',
        quotaPerUser: 'Unités par utilisateur et par minute',
        quotaPerProject: 'Unités par projet et par minute',
        errors: {
          required: 'Ce champ est obligatoire.',
          nameTaken: 'Ce nom est déjà utilisé.',
          port: 'Saisissez un port de 1 à 65535.',
          positiveInteger: 'Saisissez un nombre entier supérieur à 0.',
          range: 'Saisissez un nombre entier de {{min}} à {{max}}.',
          https: 'Saisissez une adresse publique commençant par https://.',
          returnPage:
            'Saisissez un chemin tel que /main/mailboxes/accounts ou une adresse complète.',
          tooLong: 'Saisissez au plus {{max}} caractères.',
          secretMissing:
            "Aucun secret client n'est enregistré : les membres ne peuvent pas se connecter. Saisissez-en un.",
        },
      },
    },
  },
};

export default pagesFrFR;
