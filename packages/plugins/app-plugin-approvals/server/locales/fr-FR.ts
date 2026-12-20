import accessFrFR from '../../shared/locales/access.fr-FR.js';
import notificationsFrFR from '../../shared/locales/notifications.fr-FR.js';
import type { ApprovalFlowsResource } from './en-US.js';

const frFR: ApprovalFlowsResource = {
  ...accessFrFR,
  ...notificationsFrFR,
  validation: {
    MAX_LENGTH: 'Saisissez au plus {{limit}} caractères.',
    MIN_LENGTH: 'Saisissez au moins {{limit}} caractères.',
    MAXIMUM: 'Saisissez une valeur inférieure ou égale à {{limit}}.',
    MINIMUM: 'Saisissez une valeur supérieure ou égale à {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Saisissez une valeur inférieure à {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Saisissez une valeur supérieure à {{limit}}.',
    MAX_ITEMS: 'Choisissez au plus {{limit}} éléments.',
    MIN_ITEMS: 'Choisissez au moins {{limit}} éléments.',
    PATTERN: 'La valeur n’a pas le format attendu.',
    ENUM: 'Choisissez une des options disponibles.',
    TYPE: 'La valeur n’est pas du type attendu.',
    REQUIRED: 'Ce champ est obligatoire.',
    INVALID: 'Saisissez une valeur valide.',
    FIELD_OUT_OF_SCOPE:
      'Sélectionnez une personne active dans le périmètre autorisé.',
    UNAVAILABLE:
      'L’enregistrement associé n’est pas disponible ou vous ne pouvez pas le consulter.',
    NOT_WRITABLE: 'Ce champ ne peut pas être modifié ici.',
    COLUMNS_UNREADABLE:
      'Vous ne pouvez pas lire toutes les colonnes dont ce champ a besoin.',
  },
};

export default frFR;
