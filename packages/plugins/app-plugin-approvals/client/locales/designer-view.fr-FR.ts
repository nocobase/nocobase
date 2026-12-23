import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const designerView: LocaleResource<(typeof admin)['designerView']> = {
  errors: 'Erreurs',
  listFilterAll: 'Toutes ({{count}})',
  listFilterMissing: 'Personnes manquantes ({{count}})',
  listModeCol: 'Mode de traitement',
  listNoMatches: 'Aucune étape ne correspond au filtre actuel.',
  listPeopleCol: 'Personnes',
  listSearch: 'Rechercher une étape, une branche, un rôle ou une personne',
  unreadable:
    'Impossible de lire flow.json. Corrigez-le dans la vue flow.json.',
  close: 'Fermer',
  done: 'Terminé',
  changed: 'Différent de la version en service',
  access: {
    hide: 'Masqué',
    read: 'Lecture',
    edit: 'Modification',
    req: 'Obligatoire',
  },
  accessHint: {
    hide: 'Non affiché à cette étape',
    read: 'Affiché, non modifiable',
    edit: 'Peut être rempli ou modifié',
    req: 'Doit être rempli pour continuer',
  },
  state_missing: 'Personnes manquantes',
  state_roleEmpty: 'Le rôle n’a aucun membre',
  versionActive: 'Active',
  versionCurrent: 'Version actuelle',
  versionFrozen: 'Déjà utilisée',
  versionDraft: 'Brouillon',
  revision: 'Révision interne {{revision}}',
  tabSettings: 'Réglages',
  tabFields: 'Champs',
  missing: 'Cette étape n’existe plus',
  missingHint: 'Elle a été supprimée du brouillon. Choisissez une autre étape.',
  graph: 'Diagramme',
  list: 'Liste des étapes',
  listHint:
    'Voir ensemble les personnes et les autorisations des champs de chaque étape',
  counts: '{{handling}} étapes de traitement, {{branches}} conditions',
  systemSteps:
    'Renvoyée au demandeur, une demande passe à « Réviser » et repart du début une fois soumise à nouveau ; refusée, elle se termine immédiatement. Les étapes système ont leurs propres autorisations des champs.',
  settings: {
    rules: 'Règles de l’approbation entière',
    withdraw: 'Retrait',
    withdraw_beforeFirstAction: 'Avant que la première étape la traite',
    withdraw_beforeEnd: 'Avant la fin du circuit',
    withdraw_never: 'Non autorisé',
    onEmpty: 'Quand personne n’est trouvé',
    onEmpty_fail: 'Arrêter et signaler une erreur de configuration',
    onEmpty_admin: 'Un administrateur choisit',
    onEmpty_autoApprove: 'Approuver automatiquement',
    onApplicant: 'Quand la personne chargée est le demandeur',
    onApplicant_normal: 'Traiter normalement',
    onApplicant_autoApprove: 'Approuver automatiquement',
    mode: 'Mode d’approbation',
    handlingMode: 'Mode de traitement',
    method_any: 'Une personne',
    method_all: 'Tous',
    methodHint_any: 'La première réponse détermine le résultat',
    methodHint_all:
      'Tous doivent répondre ; un seul refus met fin à la demande',
    actions: 'Ce qu’ils peuvent faire',
    reject: 'Autoriser le refus',
    rejectHint: 'Une approbation refusée se termine.',
    return: 'Autoriser le renvoi',
    returnHint: 'Renvoyer pour modification',
    return_applicant: 'Au demandeur',
    return_previous: 'À l’étape de traitement précédente',
    return_visited: 'À toute étape déjà franchie',
    comments: 'Commentaires',
    approveNeedsComment: 'Commentaire requis pour approuver',
    rejectNeedsComment: 'Commentaire requis pour refuser',
    doneNeedsComment: 'Note requise pour terminer',
    ccTo: 'Envoyer à',
    ccApplicant: 'Mettre aussi le demandeur en copie',
    ccHint:
      'Les copies partent quand la demande atteint cette étape : en fin de circuit, seulement après l’approbation ; en cours de circuit, dès que les étapes précédentes sont terminées, même si la demande est refusée ensuite. Les destinataires peuvent la consulter et la commenter sous « En copie », sans influer sur le résultat.',
    fallbackHint:
      'Les conditions sont testées par priorité ; la branche par défaut s’applique quand aucune ne correspond. Une branche peut n’avoir aucune étape.',
  },
};

export default designerView;
