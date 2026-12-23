import accessFrFR from '../../shared/locales/access.fr-FR.js';
import notificationsFrFR from '../../shared/locales/notifications.fr-FR.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.fr-FR.js';
import flowView from './flow-view.fr-FR.js';
import versionPage from './version-page.fr-FR.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { withManyForms } from './plural-fallback.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.fr-FR.js';

const frFR: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessFrFR,
  ...notificationsFrFR,
  delivery: {
    pending: 'En attente de première activation',
    unpublished: 'V{{no}} non publiée',
  },
  nav: {
    center: 'Approbations',
    groupApprovals: 'Approbations',
    admin: 'Approbations',
    administration: 'Administration des approbations',
    adminDescription:
      'Consultez les approbations soumises et gérez les circuits d’approbation.',
  },
  center: {
    ...withManyForms(center),
    filters: { ...center.filters, searchApprovals: 'Filtrer les approbations' },
    statusTabs: { ...center.statusTabs, draft: 'Brouillons' },
    list: { ...center.list, retry: 'Réessayer' },
    dialog: { ...center.dialog, cancel: 'Annuler' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Cette version a déjà servi à des demandes et ne peut pas être modifiée. Modifiez l’approbation dans le dépôt de l’application et livrez-la à nouveau.',
      rebuildApproval:
        'Restaurez ce flux d’approbation dans le dépôt et recompilez l’application avant d’utiliser cette version.',
      ENV_MISSING:
        'Des responsables obligatoires manquent. Désignez-les avant d’utiliser cette version.',
      VERSION_ACTIVE:
        'L’agent ne peut pas modifier la version active. Copiez-la, changez de version ou désactivez l’approbation.',
      refreshForm: 'Actualiser le formulaire',
      fieldsInvalid: 'Corrigez les champs signalés, puis réessayez.',
    },
    steps: { ...center.steps, branch: 'Branche' },
    copy: {
      markRead: 'Marquer comme lu',
      markUnread: 'Marquer comme non lu',
      round: 'Envoi {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'l’a transférée à {{name}}',
      transferFromTo: 'a transféré la tâche de {{from}} à {{to}}',
      moreSeats_one: 'Il vous reste {{count}} tâche sur cette approbation.',
      moreSeats_other: 'Il vous reste {{count}} tâches sur cette approbation.',
      moreSeats_many: 'Il vous reste {{count}} tâches sur cette approbation.',

      read: 'a marqué comme lu',
      unread: 'a marqué comme non lu',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Vérifiez la demande actuelle. Les valeurs initiales n’ont pas pu être vérifiées.',
      uncertain:
        'La demande a peut-être abouti. Vérifiez le résultat ou réessayez avec les valeurs initiales.',
      check: 'Vérifier',
      retrySubmit: 'Renvoyer la demande initiale',
      retrySave: 'Réessayer la sauvegarde initiale',
      noReceipt:
        'Aucun résultat pour le moment. Vérifiez à nouveau avant une autre demande.',
      restore: 'Rétablissez les valeurs initiales ou vérifiez le résultat.',
      reviewDraft:
        'Vérifiez le brouillon avant de sauvegarder vos modifications.',
      confirmed:
        'Demande #{{id}} ({{status}}). Les dernières modifications restent sur cette page.',
      dropped:
        'L’approbation a changé. Ces champs ne seront pas envoyés : {{fields}}',
      restoreRow: 'Restaurer la ligne',
      rowState: {
        added: 'Ajoutée',
        modified: 'Modifiée',
        removed: 'Retirée',
      },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Une autre personne active s’appelle aussi {{name}}. Vérifiez que vous avez choisi la bonne personne avant de continuer.',
      namesakeTag: 'Homonyme',
      typeToSearch: 'Saisissez un nom pour rechercher',
      withUsername: '{{name}} ({{username}})',
      userId: 'ID utilisateur {{id}}',
      selectAll: 'Ajouter tous les enregistrements',
      scopeChanged:
        'Le périmètre de sélection a changé. Vérifiez les enregistrements du périmètre précédent avant l’envoi.',
      removeEarlierSelection: 'Retirer les sélections précédentes',
      chooseDependency: 'Sélectionnez d’abord la valeur dont dépend ce champ.',
      replaceRecord: 'Remplacer l’enregistrement sélectionné ?',
      replaceHint:
        'Conservez vos modifications ou utilisez les valeurs du nouvel enregistrement.',
      keepEdits: 'Conserver les modifications',
      useNewValues: 'Utiliser les valeurs du nouvel enregistrement',
      recordsFailed: 'Impossible de charger les enregistrements.',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Vous ne pouvez encore rien voir ici',
      deniedHint:
        'Demandez à un administrateur l’autorisation « Voir les circuits d’approbation » ou « Voir toutes les demandes ».',
    },
    designer: {
      ...admin.designer,
      back: 'Retour aux approbations',
      notFound: 'Cette approbation n’existe pas',
      failed: 'Impossible de charger l’approbation',
    },
    people: {
      ...admin.people,
      none: 'Personne n’est choisi',
    },
    versionPage,
    flowView,
    designerView,
    list: {
      ...admin.list,
      open: 'Ouvrir',
      denied: 'Vous ne pouvez pas voir les circuits d’approbation',
      deniedHint:
        'Cette page nécessite l’autorisation « Voir les circuits d’approbation ».',
    },
    documents: {
      ...admin.documents,
      denied: 'Vous ne pouvez pas voir les demandes d’approbation',
      deniedHint:
        'Voir toutes les demandes nécessite l’autorisation « Voir toutes les demandes ».',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'Choisir un fichier',
      personPicker: 'Sélecteur de personnes',
      kind: {
        text: 'Texte sur une ligne',
        textarea: 'Texte multiligne',
        phone: 'Numéro de téléphone',
        email: 'E-mail',
        url: 'URL',
        integer: 'Nombre entier',
        decimal: 'Nombre décimal',
        money: 'Montant',
        percent: 'Pourcentage',
        select: 'Choix unique',
        multiSelect: 'Choix multiples',
        boolean: 'Oui / non',
        date: 'Date',
        datetime: 'Date et heure',
        time: 'Heure',
        user: 'Personne',
        record: 'Enregistrement lié',
        subtable: 'Sous-table',
        file: 'Fichier',
        json: 'JSON',
      },
    },
    events: {
      ...admin.events,
      refKey: 'Définir la clé de référence',
    },
  },
  timeControl: { hour: 'Heure', minute: 'Minute' },
  actions: { close: 'Fermer', done: 'Terminé' },
  status: { loading: 'Chargement' },
};

// French plural forms are derived once the version page's translations are merged in.
const resource: ApprovalFlowsResource = {
  ...frFR,
  admin: withManyForms(mergeMessages(frFR.admin, versionDetail)),
};

export default resource;
