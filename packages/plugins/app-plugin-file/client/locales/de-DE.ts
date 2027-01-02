import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Filter zurücksetzen',
    loading: 'Wird geladen',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; frühere Daten werden angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Erneuter Versuch…',
    signIn: 'Anmelden',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
  },
  pendingFeedback: {
    longWait: 'Das dauert länger als üblich. Sie können weiter warten.',
    working: 'Wird bearbeitet…',
  },
  status: { loading: 'Wird geladen', refreshing: 'Wird aktualisiert' },
  storage: {
    title: 'Dateispeicher',
    navDescription:
      'Wo hochgeladene Dateien gespeichert werden und welche Funktionen Dateien speichern',
    description:
      'Verwalten Sie, wo Dateien gespeichert werden, und sehen Sie, welche Funktionen den jeweiligen Speicher nutzen.',
    checkAction: 'Speicher prüfen',
    configureAction: 'Speicher konfigurieren',
    separator: ', ',
    refresh: 'Aktualisieren',
    refreshErrors: {
      failed:
        'Aktualisierung fehlgeschlagen. Die zuletzt geladenen Daten werden angezeigt.',
      forbidden:
        'Sie haben keine Berechtigung mehr, den Dateispeicher anzusehen. Die zuletzt geladenen Daten werden angezeigt.',
      unauthenticated:
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um zu aktualisieren. Die zuletzt geladenen Daten werden angezeigt.',
    },
    justNow: 'gerade eben',
    back: 'Zurück zum Dateispeicher',
    tabs: { disks: 'Speicher', usages: 'Funktionen' },
    hints: {
      title_one: '{{count}} Hinweis',
      title_other: '{{count}} Hinweise',
      incomplete:
        'Datenträger {{disk}} ist nicht vollständig konfiguriert ({{problems}}): Solange er nicht verwendet wird, schadet das nicht; wird er gewählt, schlägt es fehl.',
    },
    columns: {
      name: 'Name',
      type: 'Typ und Ort',
      visibility: 'Sichtbarkeit',
      maxFileSize: 'Max. Dateigröße',
      usages: 'Funktionen',
      status: 'Status',
      feature: 'Funktion',
      collection: 'Dateitabelle',
      disk: 'Gespeichert auf',
      download: 'Download',
      files: 'Dateien',
      actions: 'Aktionen',
    },
    default: 'Standard',
    builtin: 'Integriert',
    builtinHelp:
      'Integrierter Systemspeicher. Er ist geschützt und kann nicht gelöscht werden.',
    usageCount_one: '{{count}} Funktion',
    usageCount_other: '{{count}} Funktionen',
    drivers: { custom: 'Benutzerdefinierter Treiber' },
    location: {
      inApp: '{{path}} (im Anwendungsverzeichnis)',
      outsideApp: 'Außerhalb des Anwendungsverzeichnisses',
      bucketMissing: 'bucket nicht festgelegt',
      endpoint: 'Endpunkt {{host}}',
      domain: 'Domain {{host}}',
      unknown: 'Im Code festgelegt',
      notDescribed: 'Vom Plugin nicht beschrieben',
    },
    visibility: {
      private: 'Privat',
      public: 'Öffentlich',
      privateLong: 'Privat: nur über die Anwendung herunterladbar',
      publicLong: 'Öffentlich: Jeder mit der URL kann herunterladen',
      unknown: 'Vom Treiber bestimmt',
    },
    urls: {
      application: 'Von der Anwendung ausgeliefert (stream)',
      public: 'Öffentliche URL',
      signed: 'Signierte URL mit Ablaufzeit',
    },
    status: {
      ok: 'Lesen und Schreiben OK',
      failed: 'Prüfung fehlgeschlagen',
      incomplete: 'Nicht vollständig konfiguriert',
      unchecked: 'Nicht geprüft',
      checkedAgo: 'Geprüft {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location ist leer',
      BUCKET_MISSING: 'bucket ist leer',
      REGION_MISSING: 'region ist leer',
      CREDENTIALS_MISSING: 'Zugangsdaten fehlen',
      REGION_INVALID: 'region muss die Form oss-<region> haben',
      CREDENTIALS_INVALID:
        'Zugangsdaten mischen zwei Quellen oder sind ungültig',
      SETTINGS_INVALID: 'timeout oder domain ist ungültig',
      NOT_LOADED: 'von der Anwendung nicht geladen',
      DRIVER_NOT_REGISTERED:
        'das Plugin für diesen Speichertyp ist nicht installiert oder nicht aktiviert',
    },
    sources: {
      code: 'Code',
      config: 'Konfiguration',
      default: 'Standardwert',
      store: 'Einstellungsseite',
    },
    settings: {
      driver: 'Typ',
      location: 'Ort',
      visibility: 'Sichtbarkeit',
      maxFileSize: 'Max. Dateigröße',
      urls: 'Download-Links',
    },
    backToList: 'Dateispeicher',
    defaultSubtitle: 'Neue Uploads werden standardmäßig hier gespeichert.',
    notDefaultSubtitle:
      'Wird nur von den Funktionen verwendet, die ihn angeben.',
    notFound: 'Datenträger {{disk}} ist nicht konfiguriert.',
    configuration: 'Grundkonfiguration',
    rowActions: 'Aktionen für {{disk}}',
    viewDetails: 'Konfiguration und Diagnose anzeigen',
    unavailableActions: 'Nicht verfügbare Aktionen',
    howToChange: 'So ändern Sie es',
    howToChangeIntro:
      'Legen Sie `drive.disks.{{disk}}` in `config.yml` fest und deployen Sie die Anwendung erneut.',
    howToChangeNote:
      'Alibaba Cloud OSS (`oss`) und benutzerdefinierte Treiber werden ebenfalls unterstützt. Deployen Sie nach der Änderung erneut und erhöhen Sie das Limit für den Anfragekörper des Reverse-Proxys mindestens auf die max. Dateigröße.',
    snippet: {
      copy: 'Kopieren',
      copied: 'Kopiert',
      copyFailed: 'Kopieren nicht möglich',
      default:
        'neue Uploads landen hier; vorhandene Dateien werden nicht verschoben',
      location: 'ein Verzeichnis, relativ zum Anwendungsverzeichnis',
      endpoint: 'nur für einen S3-kompatiblen Dienst',
      ossRegion: 'immer in der Form oss-<region>',
      ossDomain: 'optionale eigene HTTPS-Domain',
      custom: 'der Treiber dieses Datenträgers ist im Code definiert',
      maxFileSize: 'maximale Größe einer Datei, in MB',
      s3Credentials:
        'weglassen, um die Standardkette des AWS SDK zu nutzen, etwa eine IAM-Rolle',
      ossCredentials:
        'oder provider: aliyun-ecs-ram-role statt der Schlüssel, nie beides',
    },
    check: {
      title: 'Lese- und Schreibprüfung',
      run: 'Datenträger prüfen',
      all: 'Alle Datenträger prüfen',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Alle Datenträger geprüft. OK: {{ok}}. Fehlgeschlagen oder nicht ausgeführt: {{failed}}.',
      leftBehind:
        'Die temporäre Datei {{key}} liegt noch auf dem Datenträger. Löschen Sie sie manuell.',
      stepStatus: {
        passed: 'Bestanden',
        failed: 'Fehlgeschlagen',
        skipped: 'Übersprungen',
      },
      running: 'Wird geprüft…',
      failed: 'Die Prüfung konnte nicht ausgeführt werden.',
      never:
        'Dieser Datenträger wurde auf dieser Instanz seit ihrem Start noch nicht geprüft.',
      scope:
        'Es wird nur eine temporäre Datei im Verzeichnis `nocobase-check/` des Datenträgers geschrieben, gelesen und gelöscht; Geschäftsdateien werden nicht berührt. Bei mehreren Instanzen wird nur diese Instanz geprüft.',
      steps: {
        write: 'Temporäre Datei schreiben',
        read: 'Zurücklesen und vergleichen',
        url: 'Download-Link erstellen',
        delete: 'Temporäre Datei löschen',
        existing: 'Eine vorhandene Datei lesen',
      },
      details: {
        bytes: '{{bytes}} Bytes stimmen überein',
        APPLICATION: 'Über die Anwendung ausgeliefert',
        PUBLIC: 'Öffentliche URL erstellt',
        SIGNED: 'Signierte URL erstellt',
        deleted: 'Gelöscht',
        skipped: 'Übersprungen',
        existing: 'Vorhandene Dateien sind lesbar',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Konfiguration unvollständig: {{detail}}',
        DISK_UNAVAILABLE: 'Der Datenträger konnte nicht geöffnet werden',
        WRITE_FAILED: 'Schreiben fehlgeschlagen',
        READ_FAILED: 'Lesen fehlgeschlagen',
        CONTENT_MISMATCH: 'Der zurückgelesene Inhalt weicht ab',
        URL_FAILED: 'Es konnte kein Link erstellt werden',
        DELETE_FAILED: 'Löschen fehlgeschlagen',
        unknown: 'Fehlgeschlagen',
        EXISTING_FILE_UNREADABLE:
          'Eine vorhandene Datei konnte mit diesen Einstellungen nicht gelesen werden',
        EXISTING_FILES_UNKNOWN:
          'Die bereits vorhandenen Dateien auf diesem Datenträger konnten nicht aufgelistet werden',
      },
    },
    usedBy: 'Funktionen, die diesen Datenträger verwenden',
    noUsagesOnDisk: 'Keine Funktion speichert Dateien auf diesem Datenträger.',
    download: {
      authenticated: 'Anmeldung und Berechtigung',
      public: 'Öffentlicher Link',
    },
    diskDefault: 'Standard ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Standard ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Anwendung',
    filesValue_one: '{{files}} Datei ({{size}})',
    filesValue_other: '{{files}} Dateien ({{size}})',
    filesUnavailable: 'Konnte nicht gezählt werden',
    empty: {
      title: 'Noch keine Funktion speichert Dateien',
      defaultDisk:
        'Die Speichereinstellungen gelten weiterhin: Später hinzugefügte Dateitabellen speichern Dateien standardmäßig auf {{disk}}.',
    },
    notes: {
      changeDefault:
        'Eine Änderung des Standardspeichers betrifft nur neue Uploads.',
      deleteRecords:
        'Das Löschen eines Datensatzes löscht seine Datei nicht vom Datenträger.',
      publicLinks:
        'Ein öffentlicher Link kann von jedem geöffnet werden, der ihn kennt, ohne Anmeldung. Sensible Dateien sollten über die eigenen authentifizierten Routen des Plugins ausgeliefert werden.',
      noBrowser:
        'Es gibt keinen globalen Dateibrowser: Dateien gehören zu ihren Funktionen und werden mit den Berechtigungen der jeweiligen Funktion angezeigt.',
      readOnly:
        'Funktionen werden vom Plugin- oder Anwendungscode deklariert (Dateitabelle, Datenträger, Download-Methode). Diese Liste ist schreibgeschützt; hier können keine Dateitabellen angelegt werden.',
    },
    loadFailed: 'Der Dateispeicher konnte nicht geladen werden',
    noDisks: {
      title: 'Es ist kein Datenträger konfiguriert',
      description:
        'Fügen Sie unter `drive.disks` in `config.yml` einen hinzu und deployen Sie erneut.',
    },
    filesOnDisk: 'Auf {{disk}}: {{files}}',
    actions: {
      add: 'Speicher hinzufügen',
      edit: 'Bearbeiten',
      default: 'Als Standard festlegen',
      restore: 'Einstellungen der Bereitstellung wiederherstellen',
      delete: 'Löschen',
    },
    readonly: {
      storeDisabled:
        'Der Speicher kann hier nicht geändert werden, weil das Speichern von Einstellungen im laufenden Betrieb für diese Anwendung ausgeschaltet ist. Ändern Sie stattdessen `config.yml` und deployen Sie die Anwendung erneut.',
      locked:
        'Der Speicher kann hier nicht geändert werden, weil die Bereitstellung diese Einstellungen sperrt.',
      notWritable:
        'Der Speicher kann hier nicht geändert werden, weil die Bereitstellung das Speichern dieser Einstellungen nicht zulässt.',
    },
    reasons: {
      builtin: 'Dieser Datenträger ist in die Anwendung eingebaut.',
      code: 'Dieser Datenträger ist im Code der Anwendung definiert.',
      incomplete:
        'Vervollständigen Sie zuerst die Einstellungen in der Bereitstellung.',
      driver:
        'Das Plugin für diesen Speichertyp ist nicht installiert oder nicht aktiviert.',
      locked: 'Die Bereitstellung sperrt diese Einstellungen.',
      storeDisabled:
        'Das Speichern von Einstellungen im laufenden Betrieb ist ausgeschaltet.',
      notWritable: 'Diese Einstellungen können hier nicht gespeichert werden.',
      deployment:
        'Die Bereitstellung definiert diesen Datenträger. Entfernen Sie ihn dort.',
      readonly: 'Dieser Datenträger kann hier nicht geändert werden.',
      default:
        'Dies ist der Standarddatenträger. Wählen Sie zuerst einen anderen Standard.',
      referenced:
        'Wird von den Einstellungen {{settings}} verwendet. Ändern Sie diese zuerst.',
      written:
        'Eine Funktion speichert ihre neuen Dateien auf diesem Datenträger.',
      hasFiles: 'Auf diesem Datenträger sind noch Dateien gespeichert.',
      unknown:
        'Die Dateien auf diesem Datenträger konnten nicht gezählt werden.',
      notPrivate: 'Nur ein privater Datenträger kann der Standard sein.',
      notConfigured: 'Vervollständigen Sie zuerst die Einstellungen.',
      checkFailed:
        'Die letzte Prüfung ist fehlgeschlagen. Prüfen Sie den Datenträger zuerst erneut.',
      restorePublic:
        'Dies ist der Standarddatenträger, und die Wiederherstellung würde ihn öffentlich machen. Wählen Sie zuerst einen anderen Standard.',
    },
    failures: {
      network:
        'Der Server ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
      conflict:
        'Jemand anderes hat die Einstellungen geändert. Der neueste Stand ist geladen. Prüfen Sie ihn und versuchen Sie es erneut.',
      check: 'Nicht gespeichert: Der Speicher hat die Prüfung nicht bestanden.',
      overlap:
        'Dieses Verzeichnis überschneidet sich mit dem des Datenträgers {{disk}}. Wählen Sie einen anderen Namen.',
      notDeletable: 'Der Datenträger wurde nicht gelöscht. {{reason}}',
      notFound: 'Dieser Datenträger existiert nicht mehr.',
      notPrivate: 'Nur ein privater Datenträger kann der Standard sein.',
      readonly: 'Dieser Datenträger kann hier nicht geändert werden.',
      busy: 'Eine andere Änderung wird gerade gespeichert. Versuchen Sie es gleich noch einmal.',
      unsealed:
        'Zugangsdaten können nicht gespeichert werden, weil diese Anwendung keinen Schlüssel zum Verschlüsseln hat. Bitten Sie den Administrator des Servers, einen festzulegen.',
      forbidden: 'Sie sind nicht berechtigt, den Dateispeicher zu ändern.',
      unauthenticated:
        'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.',
      failed: 'Etwas ist schiefgelaufen. Es wurde nichts gespeichert.',
    },
    form: {
      addTitle: 'Speicher hinzufügen',
      editTitle: 'Speicher bearbeiten',
      addDescription:
        'Vor dem Speichern werden die Einstellungen direkt am Speicher geprüft.',
      type: 'Speichertyp',
      name: 'Name',
      namePlaceholder: 'name',
      nameHelp:
        'Buchstaben, Ziffern, Bindestriche und Unterstriche, beginnend mit einem Buchstaben. Der Name kann später nicht geändert werden.',
      advanced: 'Erweiterte Einstellungen',
      choose: 'Auswählen',
      fixed:
        'Dies kann nicht mehr geändert werden, sobald der Datenträger existiert.',
      setByDeployment: 'Die Bereitstellung legt diesen Wert fest.',
      builtin:
        'Dieser Speicher ist integriert, daher kann nur die maximale Dateigröße geändert werden.',
      defaultPrivate:
        'Der Standardspeicher muss privat sein. Um diesen öffentlich zu machen, legen Sie zuerst einen anderen Speicher als Standard fest.',
      addressChanged:
        'Die Adresse wurde geändert. Geben Sie diesen Wert erneut ein.',
      secretSet: 'Festgelegt. Leer lassen, um den Wert beizubehalten.',
      secretRemoved: 'Wird beim Speichern entfernt',
      removeSecret: 'Entfernen',
      removeSecretOf: '{{field}} entfernen',
      keepSecret: 'Beibehalten',
      keepSecretOf: '{{field}} beibehalten',
      test: 'Verbindung testen',
      testOk: 'Die Verbindung funktioniert.',
      testFailed: 'Der Verbindungstest ist fehlgeschlagen.',
      close: 'Schließen',
      cancel: 'Abbrechen',
      add: 'Hinzufügen',
      save: 'Speichern',
      discardTitle: 'Ungespeicherte Änderungen verwerfen?',
      discardDescription:
        'Ihre Änderungen sind nicht gespeichert und gehen verloren.',
      discard: 'Änderungen verwerfen',
      keepEditing: 'Weiter bearbeiten',
      errors: {
        required: 'Geben Sie einen Wert ein.',
        name: 'Beginnen Sie mit einem Buchstaben und verwenden Sie nur Buchstaben, Ziffern, Bindestriche und Unterstriche, höchstens 100 Zeichen.',
        nameTaken: 'Ein Datenträger mit diesem Namen existiert bereits.',
        number: 'Geben Sie eine Zahl ein.',
        min: 'Geben Sie {{min}} oder mehr ein.',
        max: 'Geben Sie {{max}} oder weniger ein.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: 'Sichtbarkeit auf öffentlich ändern?',
          description:
            'Das Ändern der Sichtbarkeit passt die Berechtigungen der bereits in diesem Speicher vorhandenen Dateien nicht automatisch an. Nach der Umstellung auf öffentlich sind alte private Dateien offen zugänglich, und neu hochgeladene Dateien sind ebenfalls öffentlich.',
          confirm: 'Öffentlich machen',
        },
        private: {
          title: 'Sichtbarkeit auf privat ändern?',
          description:
            'Das Ändern der Sichtbarkeit passt die Berechtigungen der bereits in diesem Speicher vorhandenen Dateien nicht automatisch an. Nach der Umstellung auf privat funktionieren alte öffentliche Direktlinks nicht mehr.',
          confirm: 'Privat machen',
        },
      },
      default: {
        title: '{{disk}} als Standard festlegen?',
        description:
          'Neue Uploads, die dem Standard folgen, werden auf {{disk}} statt auf {{current}} gespeichert. Vorhandene Dateien werden nicht verschoben. Der Datenträger wird zuerst geprüft.',
      },
      restore: {
        title:
          'Einstellungen der Bereitstellung für {{disk}} wiederherstellen?',
        description:
          'Die auf dieser Seite gespeicherten Änderungen werden verworfen, und die Einstellungen der Bereitstellung gelten wieder. Der Datenträger wird zuerst geprüft.',
      },
      delete: {
        title: '{{disk}} löschen?',
        description:
          'Nur die Einstellungen werden gelöscht. Der Inhalt des Speichers selbst bleibt erhalten.',
      },
    },
    saved: {
      added: 'Speicher {{disk}} hinzugefügt',
      updated: 'Speicher {{disk}} aktualisiert',
      default: '{{disk}} ist jetzt der Standarddatenträger',
      restore:
        'Einstellungen der Bereitstellung für {{disk}} wiederhergestellt',
      delete: 'Speicher {{disk}} gelöscht',
      later: 'Wird nach einem Neustart der Anwendung wirksam.',
      shadowed:
        'Die Bereitstellung legt einen anderen Wert fest, der weiterhin gilt.',
    },
  },
  'files.ooxmlLoadFailed':
    'Diese Office Open XML-Datei kann nicht gerendert werden.',
  'files.ooxmlLoadTimedOut':
    'Die Vorschau wurde nicht innerhalb von {{minutes}} Minuten vollständig geladen.',
  'files.previewRequestFailed':
    'Vorschauanforderung fehlgeschlagen ({{status}}).',
  uploadFailed: 'Datei-Upload fehlgeschlagen.',
  fileLimitReached: 'Die maximale Anzahl an Dateien wurde erreicht.',
  fileTooLarge: 'Datei überschreitet die maximale Größe.',
  fileTypeNotAllowed: 'Dateityp ist nicht zulässig.',
  removalFailed: 'Das Entfernen der Datei ist fehlgeschlagen.',
  urlNotAllowed: 'Datei-URL ist nicht zulässig.',
  downloadFailed: 'Datei-Download fehlgeschlagen.',
  invalidUrl: 'Datei-URL fehlt oder ist nicht zulässig.',
  pdfPreviewFailed: 'Die PDF-Vorschau kann nicht geladen werden.',
  pdfPreviewMarkup:
    'Die Datei-URL lieferte HTML oder XML statt einer PDF-Datei.',
  previewFailed: 'Die Dateivorschau konnte nicht geladen werden.',
  'files.empty': 'Keine Dateien.',
  'files.preview': 'Vorschau',
  'files.download': 'Herunterladen',
  'files.remove': 'Entfernen',
  'files.chooseMany': 'Dateien auswählen',
  'files.chooseOne': 'Datei auswählen',
  'files.retry': 'Erneut versuchen',
  'files.done': 'Erledigt',
  'files.uploading': 'Hochladen',
  'files.failed': 'Fehlgeschlagen',
  'files.pending': 'Ausstehend',
  'files.previous': 'Vorherige Datei',
  'files.next': 'Nächste Datei',
  'files.loadingPreview': 'Vorschau wird geladen...',
  'files.downloadFile': 'Datei herunterladen',
  'files.previewUnavailable':
    'Die Vorschau ist für diesen Dateityp nicht verfügbar.',
  'files.imageFailed':
    'Dieses Bild konnte nicht angezeigt werden. Möglicherweise ist es beschädigt oder liegt in einem nicht unterstützten Format vor.',
  'files.officeFailed': 'Office Online konnte diese Datei nicht laden.',
  'files.officeUrl':
    'Office Online erfordert eine über das Internet erreichbare absolute Datei-URL.',
  'files.cancelFile': '{{filename}} abbrechen',
  'files.status.uploading': 'Hochladen',
  'files.status.pending': 'Ausstehend',
  'files.status.error': 'Fehlgeschlagen',
};

export default deDE;
