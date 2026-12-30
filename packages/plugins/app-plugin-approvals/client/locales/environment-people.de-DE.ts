import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'In dieser Umgebung geändert',
  edit: 'Personen ändern',
  save: 'Speichern',
  restore: 'Standard wiederherstellen',
  restored: '„{{step}}“ verwendet wieder die Standardpersonen',
  restoreTitle: 'Standardpersonen von „{{step}}“ wiederherstellen?',
  restoreDescription:
    'Die in dieser Umgebung festgelegten Personen werden entfernt. Danach gelten wieder:',
  saved: 'Personen von „{{step}}“ gespeichert',
  discardTitle: 'Änderungen verwerfen?',
  keepEditing: 'Weiter bearbeiten',
  discard: 'Verwerfen',
  liveHint:
    'Diese Version wird verwendet. Änderungen gelten nach dem Speichern sofort für neue Anträge.',
  everyoneLocked:
    'Nur die Ablaufdefinition kann allen Benutzern das Starten erlauben.',
  applicantNote: 'Die Person, die den Antrag eingereicht hat.',
  needPeople: 'Fügen Sie mindestens eine Bedingung hinzu.',
  incomplete:
    'Vervollständigen oder entfernen Sie die unvollständigen Bedingungen.',
  defaultsChanged:
    'Die Standardpersonen des Ablaufs wurden geändert. Diese Umgebung verwendet weiterhin ihre eigenen.',
  newDefault: 'Neuer Standard',
  keep: 'Aktuelle Personen beibehalten',
  kept: '„{{step}}“ behält die aktuellen Personen',
  missingStep:
    'Wählen Sie Personen aus, bevor diese Version verwendet werden kann.',
  unavailableStep:
    'Eine hier gewählte Rolle, Abteilung oder andere Angabe existiert nicht mehr. Wählen Sie die Personen neu aus.',
  copy: 'Als neue Version kopieren',
  copied: 'Als V{{no}} kopiert. Die Version wird noch nicht verwendet.',
  frozenNotice:
    'Diese Version wurde bereits verwendet, daher können Ablauf und Personen nicht mehr geändert werden. In einer neuen Version lassen sich nur die Personen ändern. Sie gelten für neue Anträge, sobald die Version verwendet wird.',
  frozenStep:
    'Diese Version wurde bereits verwendet. Kopieren Sie sie als neue Version, um Änderungen vorzunehmen.',
  activeNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. In einer neuen Version lassen sich nur die Personen ändern. Sie gelten für neue Anträge, sobald eine berechtigte Person die Version verwendet.',
  activeStep:
    'Diese Version wird verwendet. Kopieren Sie sie als neue Version, um Änderungen vorzunehmen.',
  missingNotice:
    'Wählen Sie Personen für diese Schritte aus, bevor Sie diese Version verwenden.',
  defaultsNotice:
    'Die Standardpersonen dieser Schritte wurden geändert. Diese Umgebung verwendet weiterhin ihre eigenen.',
  finishEditing:
    'Speichern oder verwerfen Sie zuerst Ihre Änderungen an den Personen.',
  group_subject: 'Bezogen auf den Antragsteller',
  group_fixed: 'Bestimmte Personen',
  group_variables: 'Aus dem Formular',
  previewFor: 'Vorschau für Antragsteller',
  on: 'Ein',
  off: 'Aus',
  replace: 'Personen ersetzen',
  replaceTitle: 'Person ersetzen',
  replaceDescription:
    'Ersetzt eine Person in allen Schritten dieser Version, die sie nennen, durch eine andere. Rollen, Abteilungen und andere Bedingungen bleiben unverändert.',
  replaceFrom: 'Ersetzen',
  replaceTo: 'Durch',
  replaceSteps: '{{name}} wird genannt in: {{steps}}',
  replaceAction: 'Ersetzen',
  replaced: '{{from}} wurde durch {{to}} ersetzt',
  useTitle: 'V{{no}} verwenden?',
  useDescription:
    'Neue Anträge verwenden V{{no}}. Laufende Anträge behalten ihre Version und deren Personen.',
  samePeople: 'Nur Personen geändert, gleicher Ablauf wie V{{no}}',
};

export default environmentPeople;
