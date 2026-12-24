import directory from '../../shared/directory-locales/fr-FR.js';
import type { DepartmentServerResource } from './en-US.js';

const frFR: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'L’enregistrement est introuvable.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Un enregistrement associé est introuvable.',
    INVALID_INPUT: 'Vérifiez les champs envoyés.',
    DEPARTMENT_NAME_TAKEN:
      'Un autre service rattaché au même service parent porte déjà ce nom.',
    DEPARTMENT_NAME_INVALID: 'Le nom du service ne peut pas contenir « / ».',
    DEPARTMENT_HAS_CHILDREN: 'Déplacez ou supprimez d’abord les sous-services.',
    DEPARTMENT_PARENT_INVALID:
      'Un service ne peut pas dépendre de lui-même ni de l’un de ses sous-services.',
    ASSIGNMENT_DUPLICATED: 'Cette personne appartient déjà à ce service.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Choisissez un seul service principal.',
    JOB_TITLE_NAME_TAKEN: 'Ce poste existe déjà.',
    JOB_TITLE_DISABLED: 'Choisissez un poste activé.',
    JOB_TITLE_IN_USE:
      'Ce poste a déjà été utilisé. Vous pouvez seulement le désactiver.',
    USER_NOT_ELIGIBLE: 'Ce compte ne peut pas être ajouté à un service.',
    MEMBER_DISPOSITION_REQUIRED:
      'Choisissez une destination pour chaque membre.',
    MEMBERS_CHANGED: 'Les membres ont changé. Actualisez avant de continuer.',
    REPORTING_CYCLE: 'Cette modification créerait une boucle hiérarchique.',
    BODY_TOO_LARGE: 'La requête dépasse 4 Mo.',
    LOCK_TIMEOUT:
      'Une autre personne modifie les services. Réessayez dans un instant.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Plus de 2 000 services correspondent. Affinez votre recherche et réessayez.',
  },
};

export default frFR;
