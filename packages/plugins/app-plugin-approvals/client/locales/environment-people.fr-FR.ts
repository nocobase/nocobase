import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modifié dans cet environnement',
  edit: 'Modifier les personnes',
  save: 'Enregistrer',
  restore: 'Rétablir la valeur par défaut',
  restored: '« {{step}} » utilise de nouveau ses personnes par défaut',
  restoreTitle: 'Rétablir les personnes par défaut de « {{step}} » ?',
  restoreDescription:
    'Les personnes définies dans cet environnement seront retirées et remplacées par :',
  saved: 'Personnes de « {{step}} » enregistrées',
  discardTitle: 'Abandonner vos modifications ?',
  keepEditing: 'Continuer la modification',
  discard: 'Abandonner',
  liveHint:
    'Cette version est en cours d’utilisation. Les modifications s’appliquent aux nouvelles demandes dès l’enregistrement.',
  everyoneLocked:
    'Seule la définition du flux peut autoriser tout le monde à lancer cette approbation.',
  applicantReplaced:
    'Le flux attribue cette étape au demandeur. Les personnes choisies ici le remplacent.',
  applicantNote: 'La personne qui a envoyé la demande.',
  needPeople: 'Ajoutez au moins une condition.',
  incomplete: 'Complétez ou retirez les conditions inachevées.',
  defaultsChanged:
    'Les personnes par défaut du flux ont changé. Cet environnement utilise toujours les siennes.',
  newDefault: 'Nouvelle valeur par défaut',
  keep: 'Conserver les personnes actuelles',
  kept: '« {{step}} » conserve ses personnes actuelles',
  missingStep: 'Choisissez des personnes pour pouvoir utiliser cette version.',
  unavailableStep:
    'Un rôle, un service ou un autre élément choisi ici n’existe plus. Choisissez de nouveau les personnes.',
  adjust: 'Ajuster les personnes',
  adjusted: 'V{{no}} créée. Modifiez ses personnes, puis mettez-la en service.',
  frozenNotice:
    'Cette version a déjà servi et ne peut plus changer. Ajustez les personnes dans une nouvelle version avec le même flux. Les demandes en cours gardent les personnes de leur version.',
  frozenStep:
    'Cette version a déjà servi. Ajustez ses personnes dans une nouvelle version.',
  activeNotice:
    'Cette version est en cours d’utilisation et la modifier directement nécessite l’autorisation de publier. Ajustez les personnes dans une nouvelle version, puis demandez à une personne autorisée de l’utiliser.',
  activeStep:
    'Cette version est en cours d’utilisation. Ajustez ses personnes dans une nouvelle version.',
  missingNotice:
    'Choisissez des personnes pour ces étapes avant d’utiliser cette version.',
  defaultsNotice:
    'Les personnes par défaut de ces étapes ont changé. Cet environnement utilise toujours les siennes.',
  finishEditing:
    'Enregistrez ou annulez d’abord vos modifications de personnes.',
  group_subject: 'Liées au demandeur',
  group_fixed: 'Personnes précises',
  group_variables: 'À partir du formulaire',
  previewFor: 'Aperçu pour le demandeur',
  on: 'Activé',
  off: 'Désactivé',
  replace: 'Remplacer des personnes',
  replaceTitle: 'Remplacer une personne',
  replaceDescription:
    'Remplace une personne par une autre dans toutes les étapes de cette version qui la nomment. Les rôles, services et autres conditions ne changent pas.',
  replaceFrom: 'Remplacer',
  replaceTo: 'Par',
  replaceSteps: '{{name}} figure dans : {{steps}}',
  replaceAction: 'Remplacer',
  replaced: '{{from}} a été remplacé par {{to}}',
  useTitle: 'Utiliser V{{no}} ?',
  useDescription:
    'Les nouvelles demandes suivront V{{no}}. Les demandes en cours gardent leur version et ses personnes.',
  samePeople: 'Seules les personnes changent, même flux que V{{no}}',
};

export default environmentPeople;
