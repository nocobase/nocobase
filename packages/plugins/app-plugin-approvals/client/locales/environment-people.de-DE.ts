import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'In dieser Umgebung geändert',
  saving: 'Wird gespeichert…',
  autoSaved: 'Automatisch gespeichert',
  unsaved: 'Nicht gespeicherte Änderungen',
  saveFailed: 'Die Änderung wurde nicht gespeichert.',
  restore: 'Standard wiederherstellen',
  restored: '„{{step}}“ verwendet wieder die Standardpersonen',
  restoreTitle: 'Standardpersonen von „{{step}}“ wiederherstellen?',
  restoreDescription:
    'Die in dieser Umgebung festgelegten Personen werden entfernt. Danach gelten wieder:',
  discard: 'Verwerfen',
  everyoneLocked:
    'Nur die Ablaufdefinition kann allen Benutzern das Starten erlauben.',
  applicantNote: 'Die Person, die den Antrag eingereicht hat.',
  needPeople: 'Fügen Sie mindestens eine Bedingung hinzu.',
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
  activeNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. In einer neuen Version lassen sich nur die Personen ändern. Sie gelten für neue Anträge, sobald eine berechtigte Person die Version verwendet.',
  frozenDraftNotice:
    'Diese Version wurde bereits verwendet, daher können Ablauf und Personen nicht mehr geändert werden. Der Entwurf V{{no}} ist bereits vorhanden. Dort können Sie die Personen weiter anpassen.',
  frozenImportedNotice:
    'Diese Version wurde bereits verwendet, daher können Ablauf und Personen nicht mehr geändert werden. Die importierte Version V{{no}} wartet bereits auf ihre Verwendung. Dort können Sie die Personen anpassen.',
  frozenDraftsNotice:
    'Diese Version wurde bereits verwendet, daher können Ablauf und Personen nicht mehr geändert werden. Es gibt bereits {{total}} unveröffentlichte Entwürfe, der neueste ist V{{no}}.',
  activeDraftNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. Der Entwurf V{{no}} ist bereits vorhanden. Dort können Sie die Personen weiter anpassen.',
  activeImportedNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. Die importierte Version V{{no}} wartet bereits auf ihre Verwendung. Dort können Sie die Personen anpassen.',
  activeDraftsNotice:
    'Diese Version wird verwendet. Direkte Änderungen erfordern die Berechtigung zum Veröffentlichen. Es gibt bereits {{total}} unveröffentlichte Entwürfe, der neueste ist V{{no}}.',
  openVersion: 'V{{no}} öffnen',
  missingNotice:
    'Wählen Sie Personen für diese Schritte aus, bevor Sie diese Version verwenden.',
  defaultsNotice:
    'Die Standardpersonen dieser Schritte wurden geändert. Diese Umgebung verwendet weiterhin ihre eigenen.',
  finishEditing: 'Schließen Sie zuerst Ihre Änderungen an den Personen ab.',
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
