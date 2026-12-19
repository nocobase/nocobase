import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const deDE: OrganizationClientResource = {
  recordAccess: accessLabels['de-DE'],
  permissions: {
    organization: 'Organisation',
    actions: {
      read: 'Abteilungen und Mitglieder anzeigen',
      manage: 'Abteilungen und Mitglieder verwalten',
    },
  },
  navigation: {
    organization: 'Organisation',
    departments: 'Abteilungen',
    members: 'Mitglieder',
  },
  actions: {
    loading: 'Wird geladen',
    close: 'Schließen',
    cancel: 'Abbrechen',
    retry: 'Erneut versuchen',
    create: 'Erstellen',
    save: 'Speichern',
    delete: 'Löschen',
    rename: 'Umbenennen',
    createRoot: 'Stammabteilung erstellen',
    createChild: 'Unterabteilung hinzufügen',
  },
  tree: {
    check: '{{name}} auswählen',
    title: 'Abteilungen',
    expand: '{{name}} aufklappen',
    collapse: '{{name}} zuklappen',
    dropHint: 'Loslassen, um {{name}} unter {{target}} zu verschieben.',
    dragHint:
      'Ziehen Sie eine Abteilung auf eine andere, um sie dorthin zu verschieben.',
  },
  departments: {
    title: 'Abteilungen',
    description:
      'Bauen Sie den Abteilungsbaum auf. Personen werden auf der Seite Mitglieder Abteilungen zugeordnet.',
    search: 'Abteilungen durchsuchen',
    empty: {
      title: 'Beginnen Sie mit dem Aufbau Ihrer Organisation',
      description:
        'Erstellen Sie die Stammabteilung. Danach können Sie Unterabteilungen anlegen, Mitglieder zuordnen und Leitungen festlegen.',
      readOnly:
        'Die Organisation ist noch nicht eingerichtet. Bitten Sie eine Administration mit Organisationsrechten, sie anzulegen.',
    },
    createChild: 'Unterabteilung hinzufügen',
    createChildDescription:
      'Die neue Abteilung wird unter {{parent}} angelegt.',
    rename: 'Abteilung umbenennen',
    deleteTitle: '{{name}} löschen?',
    deleteDescription: 'Die Abteilung wird endgültig gelöscht.',
  },
  setup: {
    label: 'Einrichtung der Organisation',
    members:
      'Die Organisation ist noch nicht eingerichtet. Legen Sie Abteilungen an, um Mitglieder zuzuordnen.',
    action: 'Zu den Abteilungen',
  },
  details: {
    title: 'Abteilungsdetails',
    memberCount:
      '{{direct}} in dieser Abteilung · {{total}} einschließlich Unterabteilungen',
    separator: ', ',
    viewMembers: 'Mitglieder anzeigen',
    viewMembersOf: 'Mitglieder von {{name}} anzeigen',
  },
  fields: {
    name: 'Name',
    parent: 'Übergeordnete Abteilung',
    head: 'Abteilungsleitung',
    members: 'Mitglieder',
    children: 'Unterabteilungen',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'Die Stammabteilung steht für die gesamte Organisation und kann nicht gelöscht werden.',
      HAS_CHILDREN:
        'Diese Abteilung hat Unterabteilungen. Verschieben oder löschen Sie diese, bevor Sie die Abteilung löschen.',
      HAS_MEMBERS:
        'Diese Abteilung hat Mitglieder. Entfernen Sie diese auf der Seite Mitglieder, bevor Sie die Abteilung löschen.',
      HAS_DELETED_ACCOUNTS:
        'In dieser Abteilung bestehen noch Zuordnungen gelöschter Konten, daher kann sie nicht gelöscht werden.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'Die Stammabteilung kann nicht verschoben werden.',
      INVALID_PARENT:
        'Eine Abteilung kann nicht unter sich selbst oder eine ihrer Unterabteilungen verschoben werden.',
      DEPARTMENT_NAME_TAKEN:
        'Das Ziel hat bereits eine Unterabteilung mit diesem Namen.',
      SAME_PARENT: 'Die Abteilung befindet sich bereits dort.',
    },
  },
  toasts: {
    created: '{{name}} erstellt',
    renamed: 'In {{name}} umbenannt',
    moved: '{{name}} unter {{parent}} verschoben',
    deleted: '{{name}} gelöscht',
    added: '{{added}} zu {{department}} hinzugefügt',
    addedSkipped:
      '{{added}} zu {{department}} hinzugefügt; {{skipped}} gehörte bereits dazu',
    departmentsSaved: 'Abteilungen von {{name}} gespeichert',
    transferred:
      'Hauptabteilung von {{count}} Personen geändert; {{skipped}} übersprungen',
    versioned: '{{title}} · Organisationsversion {{version}}',
  },
  search: {
    noDepartments: 'Keine passenden Abteilungen.',
    empty: 'Keine passenden Abteilungen oder Personen.',
    departments: 'Abteilungen',
    people: 'Personen',
    noDepartment: 'Keiner Abteilung zugeordnet',
  },
  members: {
    title: 'Mitglieder',
    description:
      'Alle Personen sehen, für jede Person Abteilungen, Hauptabteilung und Abteilungsleitung festlegen und Personen zu einer Abteilung hinzufügen.',
    search: 'Abteilungen, Namen oder Benutzernamen suchen',
    personTitle: '{{name}} in der Organisation',
    clearPerson: 'Zurücksetzen',
    refreshing:
      'Die Liste wird nach dem Speichern aktualisiert. Auswählen und Ändern von Abteilungen ist danach wieder möglich.',
    refreshFailed:
      'Die gespeicherten Abteilungen konnten nicht neu geladen werden. Versuchen Sie es erneut, bevor Sie sie ändern.',
    add: 'Mitglieder hinzufügen',
    addTitle: 'Mitglieder zu „{{name}}“ hinzufügen',
    addDescription:
      'Wählen Sie Personen aus, die zu {{name}} hinzugefügt werden sollen. Personen, die bereits dazugehören, werden übersprungen.',
    searchPeople: 'Nach Name, Benutzername oder E-Mail suchen',
    people: 'Personen',
    chosen: 'Ausgewählte Personen',
    unchoose: '{{name}} aus der Auswahl entfernen',
    noPeople: 'Keine passenden Personen.',
    alreadyMember: 'Bereits in dieser Abteilung',
    addSubmit: 'Hinzufügen ({{count}})',
    empty: {
      title: 'Keine Mitglieder',
      description: 'Hier ist noch niemand.',
      readOnly: 'Dieser Abteilung gehört niemand an.',
    },
    includeDescendants: 'Unterabteilungen einbeziehen',
    headBadge: 'Leitung',
    total: 'Gesamt: {{count}}',
    allPeople: 'Alle Personen',
    unassigned: 'Ohne Abteilung',
    tabs: {
      all: 'Alle',
      own: 'Nur diese Abteilung',
    },
    scope: 'Anzeigen',
    searchTitle: 'Suche „{{q}}“',
    picked: '{{count}} ausgewählt',
    clearPicked: 'Leeren',
    pick: '{{name}} auswählen',
    pickPage: 'Alle auf dieser Seite auswählen',
    moreHint:
      'Die ersten {{count}} von {{total}} Personen werden angezeigt. Suchen Sie, um die Liste einzugrenzen.',
    joinsMain: '{{name}}: tritt als Hauptabteilung bei',
    joinsOther:
      '{{name}}: tritt als weitere Abteilung bei; Hauptabteilung bleibt',
  },
  columns: {
    name: 'Name',
    username: 'Benutzername',
    actions: 'Aktionen',
    mainDepartment: 'Hauptabteilung',
    otherDepartments: 'Weitere Abteilungen',
  },
  pagination: {
    previous: 'Vorherige Seite',
    next: 'Nächste Seite',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
    AUTHORIZATION_DENIED: 'Sie sind dazu nicht berechtigt.',
    DEPARTMENT_NOT_FOUND:
      'Die Abteilung existiert nicht mehr. Aktualisieren Sie, um die aktuellen Abteilungen zu sehen.',
    ROOT_DEPARTMENT_EXISTS: 'Die Organisation hat bereits eine Stammabteilung.',
    ROOT_DEPARTMENT_LOCKED:
      'Die Stammabteilung kann weder verschoben noch gelöscht werden.',
    DEPARTMENT_NAME_TAKEN:
      'Eine andere Abteilung unter derselben übergeordneten Abteilung trägt bereits diesen Namen.',
    INVALID_PARENT:
      'Eine Abteilung kann nicht unter sich selbst oder eine ihrer Unterabteilungen verschoben werden.',
    INVALID_DEPARTMENT_NAME: 'Geben Sie einen Namen mit 1 bis 100 Zeichen ein.',
    DEPARTMENT_NOT_EMPTY:
      'Entfernen Sie die Mitglieder und Unterabteilungen, bevor Sie diese Abteilung löschen.',
    HEAD_POSITION_MISSING:
      'Diese Abteilung kann keine Abteilungsleitung haben.',
    MEMBER_POSITION_MISSING:
      'Zu dieser Abteilung können keine Personen hinzugefügt werden.',
    NOT_A_MEMBER: 'Diese Person gehört der Abteilung nicht mehr an.',
    USER_NOT_FOUND:
      'Ein ausgewähltes Konto existiert nicht mehr oder kann keinen Abteilungen beitreten.',
    ORGANIZATION_BUSY:
      'Die Organisation wird gerade von jemand anderem geändert. Versuchen Sie es gleich noch einmal.',
    PRIMARY_REQUIRED: 'Wählen Sie genau eine Hauptabteilung.',
    VALIDATION_FAILED: 'Die Änderung verletzt eine Organisationsregel:',
  },
  changes: {
    after: 'Nach dem Speichern:',
    chooseDepartment: 'Abteilung wählen…',
    noDepartmentMatches: 'Keine passende Abteilung',
    edit: 'Abteilungen ändern',
    editFor: 'Abteilungen von {{name}} ändern',
    editTitle: 'Abteilungen von {{name}}',
    editAccount: 'Konto: {{account}}',
    editDescription:
      'Eine Person kann mehreren Abteilungen angehören, von denen eine ihre Hauptabteilung sein muss. Das Entfernen einer Abteilung löscht nicht das Konto der Person.',
    departmentRow: 'Abteilung {{index}}',
    head: 'Abteilungsleitung',
    main: 'Hauptabteilung',
    remove: 'Entfernen',
    removeRow: 'Abteilung {{index}} entfernen',
    addRow: 'Abteilung hinzufügen',
    noRows:
      'Keine Abteilungen. Beim Speichern verlässt die Person alle Abteilungen.',
    missingDepartment: 'In einer Zeile ist noch keine Abteilung gewählt.',
    missingMain:
      'Noch keine Hauptabteilung: Wählen Sie eine in der Spalte Hauptabteilung.',
    nothing: 'Noch keine Änderungen.',
    batchTitle: 'Abteilungen gesammelt ändern',
    batchDescription:
      'Die Hauptabteilung der {{count}} ausgewählten Personen in dieselbe Abteilung ändern.',
    newMain: 'Neue Hauptabteilung',
    previousMain: 'Bisherige Hauptabteilung',
    previous: {
      end: 'Entfernen',
      keep: 'Als weitere Abteilung behalten',
    },
  },
  business: {
    departments: 'Abteilungen',
    allDepartments: 'Alle Abteilungen',
    search: 'Abteilungen suchen',
    expand: '{{name}} aufklappen',
    collapse: '{{name}} zuklappen',
    expandAll: 'Alle aufklappen',
    collapseAll: 'Alle zuklappen',
    includeDescendants: 'Unterabteilungen einbeziehen',
    clear: 'Zurücksetzen',
    clearSelection: 'Auswahl zurücksetzen',
    selectedCount: 'Ausgewählt: {{n}}',
    loading: 'Abteilungen werden geladen…',
    empty: 'Keine Abteilungen verfügbar',
    noMatches: 'Keine passenden Abteilungen',
    failed: 'Abteilungen konnten nicht geladen werden.',
    busy: 'Die Organisation wird gerade geändert. Versuchen Sie es erneut.',
    forbidden: 'Sie haben keinen Zugriff auf diese Abteilungen.',
    signedOut: 'Melden Sie sich erneut an, um Abteilungen zu laden.',
    retry: 'Erneut versuchen',
    loadMore: 'Mehr laden ({{shown}} von {{total}})',
    placeholder: 'Abteilung auswählen',
    placeholderMultiple: 'Abteilungen auswählen',
    primary: 'Primär',
    revoked: 'Aufgelöst',
    unavailable: 'Nicht verfügbare Abteilung',
  },
};

export default deDE;
