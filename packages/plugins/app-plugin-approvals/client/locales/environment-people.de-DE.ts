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
  applicantReplaced:
    'Der Ablauf weist diesen Schritt dem Antragsteller zu. Die hier gewählten Personen ersetzen den Antragsteller.',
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
  adjust: 'Personen anpassen',
  adjusted:
    'V{{no}} erstellt. Ändern Sie die Personen und verwenden Sie dann die Version.',
  frozenNotice:
    'Diese Version wurde bereits verwendet und kann nicht mehr geändert werden. Passen Sie Personen in einer neuen Version mit demselben Ablauf an. Laufende Anträge behalten die Personen ihrer Version.',
  frozenStep:
    'Diese Version wurde bereits verwendet. Passen Sie die Personen in einer neuen Version an.',
  activeNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. Passen Sie Personen in einer neuen Version an und bitten Sie eine berechtigte Person, sie zu verwenden.',
  activeStep:
    'Diese Version wird verwendet. Passen Sie die Personen in einer neuen Version an.',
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
