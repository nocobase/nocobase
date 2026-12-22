import directory from '../../shared/directory-locales/de-DE.js';
import type { DepartmentServerResource } from './en-US.js';

const deDE: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'Der Datensatz wurde nicht gefunden.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Ein verknüpfter Datensatz fehlt.',
    INVALID_INPUT: 'Prüfen Sie die übermittelten Felder.',
    DEPARTMENT_NAME_TAKEN:
      'Unter derselben übergeordneten Abteilung gibt es bereits eine Abteilung mit diesem Namen.',
    DEPARTMENT_NAME_INVALID: 'Der Abteilungsname darf kein „/“ enthalten.',
    DEPARTMENT_HAS_CHILDREN:
      'Verschieben oder löschen Sie zuerst die Unterabteilungen.',
    DEPARTMENT_PARENT_INVALID:
      'Eine Abteilung kann weder sich selbst noch einer ihrer Unterabteilungen unterstellt sein.',
    ASSIGNMENT_DUPLICATED: 'Diese Person gehört bereits zu dieser Abteilung.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Wählen Sie genau eine Hauptabteilung aus.',
    JOB_TITLE_NAME_TAKEN: 'Diese Position gibt es bereits.',
    JOB_TITLE_DISABLED: 'Wählen Sie eine aktivierte Position aus.',
    JOB_TITLE_IN_USE:
      'Diese Position wurde bereits verwendet. Sie können sie nur deaktivieren.',
    USER_NOT_ELIGIBLE: 'Dieses Konto kann keiner Abteilung hinzugefügt werden.',
    MEMBER_DISPOSITION_REQUIRED: 'Wählen Sie für jedes Mitglied ein Ziel aus.',
    MEMBERS_CHANGED:
      'Die Mitglieder haben sich geändert. Aktualisieren Sie, bevor Sie fortfahren.',
    REPORTING_CYCLE:
      'Durch diese Änderung würde eine Schleife in der Berichtslinie entstehen.',
    BODY_TOO_LARGE: 'Die Anfrage ist größer als 4 MB.',
    LOCK_TIMEOUT:
      'Eine andere Person ändert gerade die Abteilungen. Versuchen Sie es gleich noch einmal.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Mehr als 2.000 Abteilungen stimmen überein. Grenzen Sie die Suche ein und versuchen Sie es erneut.',
  },
};

export default deDE;
