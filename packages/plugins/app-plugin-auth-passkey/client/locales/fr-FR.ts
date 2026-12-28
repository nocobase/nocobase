import type { PasskeyLocaleResource } from './en-US.js';

const frFR: PasskeyLocaleResource = {
  title: "Clé d'accès",
  signIn: "Se connecter avec une clé d'accès",
  description:
    "Connecte avec une empreinte digitale, le visage ou une clé de sécurité. Chacun ajoute ses clés d'accès dans {{link}}.",
  errors: {
    cancelled:
      "La demande de clé d'accès a été annulée ou a expiré. Réessayez.",
    notSupported:
      "Ce navigateur ne peut pas utiliser de clé d'accès ici. Ouvrez l'application en HTTPS dans un navigateur récent.",
    address:
      "Les clés d'accès ne fonctionnent pas à cette adresse. Demandez à un administrateur de vérifier leur domaine et l'adresse publique de l'application.",
    alreadyAdded:
      "Cet appareil possède déjà une clé d'accès pour votre compte.",
    notFound:
      "Cette clé d'accès n'est pas enregistrée ici. Connectez-vous autrement, puis ajoutez-la de nouveau.",
    verification: "La clé d'accès n'a pas pu être vérifiée. Réessayez.",
  },
  panel: {
    title: "Clés d'accès",
    intro:
      'Connectez-vous avec votre empreinte digitale, votre visage ou une clé de sécurité plutôt qu’avec un mot de passe.',
    empty: "Vous n'avez pas encore de clé d'accès.",
    add: "Ajouter une clé d'accès",
    addTitle: "Ajouter une clé d'accès",
    addDescription:
      'Donnez-lui un nom qui vous permette de la reconnaître, puis suivez les instructions du navigateur.',
    name: 'Nom',
    placeholder: 'Portable du bureau',
    added: "Clé d'accès ajoutée",
    rename: 'Renommer',
    renameTitle: "Renommer la clé d'accès",
    save: 'Enregistrer',
    renamed: "Clé d'accès renommée",
    delete: 'Supprimer',
    deleteTitle: 'Supprimer {{name}} ?',
    deleteDescription:
      "Vous ne pourrez plus vous connecter avec cette clé d'accès. Si elle figure encore sur votre appareil ou dans votre gestionnaire de mots de passe, supprimez-la aussi à cet endroit.",
    deleted: "Clé d'accès supprimée",
    unnamed: "Clé d'accès sans nom",
    actions: 'Actions pour {{name}}',
    single: 'Cet appareil uniquement',
    multi: 'Synchronisable entre appareils',
    backedUp: 'Sauvegardée',
    notBackedUp: 'Non sauvegardée',
    addedAt: 'Ajoutée le {{date}}',
    cancel: 'Annuler',
    loadFailed: "Impossible de charger vos clés d'accès.",
    retry: 'Réessayer',
  },
};

export default frFR;
