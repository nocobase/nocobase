import type { UserSyncServerResource } from './en-US.js';

const frFR: UserSyncServerResource = {
  errors: {
    sourceNotFound: 'Cette source de synchronisation n’existe plus.',
    nameTaken: 'Une autre source porte déjà ce nom.',
    authenticatorTaken:
      'Une autre source utilise déjà cette méthode de connexion.',
    sourceChanged:
      'Les paramètres ont été modifiés par quelqu’un d’autre. Rouvrez-les et réessayez.',
    writing:
      '« {{name}} » est en cours d’écriture. Réessayez une fois l’opération terminée.',
    identityLocked:
      'Des données ont été écrites : le mode de connexion, la méthode de connexion et les paramètres d’ID externe ne peuvent plus être modifiés.',
    secretRequired:
      'L’adresse du serveur a changé. Saisissez à nouveau le mot de passe.',
    readOnly: 'Cette application ne peut pas enregistrer de paramètres.',
    inDeployment:
      'Cette source est définie par le déploiement et ne peut être supprimée que là.',
    testLimit: 'Trop de tests de connexion. Réessayez dans une minute.',
    testUnsupported: 'Ce type de source ne permet pas de tester la connexion.',
    typeUnknown: 'Le plugin de ce type de source n’est pas activé.',
    modeUnsupported:
      'Ce type de source ne prend pas en charge ce mode de connexion.',
    authenticatorRequired: 'Choisissez une méthode de connexion.',
    authenticatorMissing: 'Cette méthode de connexion n’existe plus.',
    nothingToSync:
      'Activez « Synchroniser les utilisateurs » ou « Synchroniser les services ».',
    createAccountsRequired:
      '« Créer des comptes pour les nouveaux utilisateurs » doit être activé tant que les deux modes d’association sont désactivés.',
    departmentsUnavailable:
      'Les services ne peuvent pas être synchronisés, car le plugin des services n’est pas activé.',
    parentMissing: 'Le service parent a été supprimé. Choisissez-en un autre.',
    parentOwn:
      'Le service parent ne peut pas être un service synchronisé par cette source, ni un service situé en dessous.',
    parentRequired: 'Choisissez un service parent pour créer un service.',
    departmentNameInvalid:
      'Saisissez un nom de service de 100 caractères au maximum, sans « / ».',
    departmentNameTaken:
      'Le service parent contient déjà un service de ce nom. Saisissez un autre nom.',
    departmentToCreateTaken:
      'Le service parent contient déjà un autre service portant le nom de celui à créer pour cette source. Renommez ce service ou modifiez le nom dans les paramètres de la source, puis relancez la synchronisation.',
    fieldRequired: 'Renseignez {{label}}.',
    fieldInvalid: '{{label}} n’est pas valide.',
    fieldUnknown: 'Ce type de source n’a pas de paramètre « {{field}} ».',
    runSuperseded: 'Cette synchronisation n’est plus valide.',
    runSourceChanged:
      'La source a changé, cette synchronisation n’est donc plus valide.',
    planOutdated:
      'L’aperçu a été mis à jour dans un autre onglet. Vérifiez-le à nouveau.',
    runNotFound: 'Cette synchronisation n’existe plus.',
    sourceUnavailable:
      'Cette source présente un problème et ne peut pas être synchronisée. Vérifiez ses paramètres.',
    configBusy:
      'D’autres paramètres sont en cours d’enregistrement. Réessayez.',
    choiceInvalid:
      'Certains choix ne sont plus possibles. Choisissez à nouveau.',
  },
  connection: {
    tooManyUsers:
      'La source contient plus de 10 000 utilisateurs. Répartissez-la en plusieurs sources.',
    tooManyDepartments:
      'La source contient plus de 2 500 services. Répartissez-la en plusieurs sources.',
    CONFIG_INVALID:
      'Les paramètres de la source sont incomplets ou inutilisables. Vérifiez-les.',
    UNREACHABLE:
      'Impossible de joindre la source. Vérifiez l’adresse et le réseau.',
    ACCESS_DENIED:
      'Les identifiants sont incorrects ou n’ont pas le droit de lecture.',
    INCOMPLETE:
      'Les données n’ont pas pu être lues entièrement. Réessayez plus tard ou réduisez le périmètre.',
    INVALID_DATA:
      'La source a renvoyé des données non valides. Contactez le fournisseur du plugin de la source.',
    UNKNOWN: 'La connexion a échoué. Consultez le journal du service.',
  },
  review: {
    renamed: ' (ancien)',
    renamedAgain: ' (ancien {{number}})',
  },
};

export default frFR;
