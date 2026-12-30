import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modifié dans cet environnement',
  saving: 'Enregistrement…',
  autoSaved: 'Enregistré automatiquement',
  unsaved: 'Modifications non enregistrées',
  saveFailed: 'La modification n’a pas été enregistrée.',
  restore: 'Rétablir la valeur par défaut',
  restored: '« {{step}} » utilise de nouveau ses personnes par défaut',
  restoreTitle: 'Rétablir les personnes par défaut de « {{step}} » ?',
  restoreDescription:
    'Les personnes définies dans cet environnement seront retirées et remplacées par :',
  discard: 'Abandonner',
  everyoneLocked:
    'Seule la définition du flux peut autoriser tout le monde à lancer cette approbation.',
  applicantNote: 'La personne qui a envoyé la demande.',
  needPeople: 'Ajoutez au moins une condition.',
  defaultsChanged:
    'Les personnes par défaut du flux ont changé. Cet environnement utilise toujours les siennes.',
  newDefault: 'Nouvelle valeur par défaut',
  keep: 'Conserver les personnes actuelles',
  kept: '« {{step}} » conserve ses personnes actuelles',
  missingStep: 'Choisissez des personnes pour pouvoir utiliser cette version.',
  unavailableStep:
    'Un rôle, un service ou un autre élément choisi ici n’existe plus. Choisissez de nouveau les personnes.',
  copy: 'Copier dans une nouvelle version',
  copied: 'Copiée dans V{{no}}, qui n’est pas encore en service.',
  frozenNotice:
    'Cette version a déjà servi : son flux et ses personnes ne peuvent plus changer. Dans une nouvelle version, seules les personnes peuvent changer ; elles s’appliquent aux nouvelles demandes dès sa mise en service.',
  activeNotice:
    'Cette version est en cours d’utilisation et la modifier directement nécessite l’autorisation de publier. Dans une nouvelle version, seules les personnes peuvent changer ; elles s’appliquent aux nouvelles demandes dès qu’une personne autorisée la met en service.',
  missingNotice:
    'Choisissez des personnes pour ces étapes avant d’utiliser cette version.',
  defaultsNotice:
    'Les personnes par défaut de ces étapes ont changé. Cet environnement utilise toujours les siennes.',
  finishEditing: 'Terminez d’abord vos modifications de personnes.',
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
