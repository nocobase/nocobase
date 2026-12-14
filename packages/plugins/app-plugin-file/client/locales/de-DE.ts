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
    empty: 'Noch keine Daten',
    noResults: 'Keine Ergebnisse',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
    failed: 'Liste konnte nicht geladen werden',
  },
  pendingFeedback: {
    longWait: 'Das dauert länger als üblich. Sie können weiter warten.',
    working: 'Wird bearbeitet…',
  },
  status: {
    loading: 'Wird geladen',
    refreshing: 'Wird aktualisiert',
  },
  storage: {
    title: 'Dateispeicher',
    navDescription:
      'Wo hochgeladene Dateien gespeichert werden und welche Funktionen Dateien speichern',
    description:
      'Speichereinstellungen und die Funktionen ansehen, die den jeweiligen Speicher nutzen.',
    checkAction: 'Speicher prüfen',
    refresh: 'Aktualisieren',
    refreshing: 'Wird aktualisiert…',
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
    emptyDisks:
      'Es ist kein Datenträger konfiguriert. Fügen Sie unter `drive.disks` in `config.yml` einen hinzu und deployen Sie erneut.',
    tabs: { disks: 'Speicher', usages: 'Funktionen' },
    hints: {
      title_one: '{{count}} Hinweis',
      title_other: '{{count}} Hinweise',
      incomplete:
        'Datenträger {{disk}} ist nicht vollständig konfiguriert ({{problems}}): Solange er nicht verwendet wird, schadet das nicht; wird er gewählt, schlägt es fehl.',
    },
    columns: {
      name: 'Name',
      type: 'Typ · Ort',
      visibility: 'Sichtbarkeit',
      maxFileSize: 'Max. Dateigröße',
      usages: 'Funktionen',
      status: 'Status',
      feature: 'Funktion',
      collection: 'Dateitabelle',
      disk: 'Gespeichert auf',
      download: 'Download',
      files: 'Dateien',
      setting: 'Einstellung',
      value: 'Aktueller Wert',
      source: 'Quelle',
      actions: 'Aktionen',
    },
    default: 'Standard',
    usageCount_one: '{{count}} Funktion',
    usageCount_other: '{{count}} Funktionen',
    drivers: {
      fs: 'Lokaler Datenträger',
      s3: 'S3-kompatibler Speicher',
      oss: 'Alibaba Cloud OSS',
      custom: 'Benutzerdefinierter Treiber',
    },
    location: {
      inApp: '{{path}} (im Anwendungsverzeichnis)',
      outsideApp: 'Außerhalb des Anwendungsverzeichnisses',
      bucketMissing: 'bucket nicht festgelegt',
      endpoint: 'Endpunkt {{host}}',
      domain: 'Domain {{host}}',
      unknown: 'Im Code festgelegt',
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
    },
    sources: { code: 'Code', config: 'Konfiguration', default: 'Standardwert' },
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
    howToChange: 'So ändern Sie es',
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
      title: 'Prüfung',
      run: 'Prüfen',
      rerun: 'Erneut prüfen',
      all: 'Alle Datenträger prüfen',
      allRunning: 'Datenträger werden geprüft…',
      runDisk: '{{disk}} prüfen',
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
      },
      details: {
        bytes: '{{bytes}} Bytes stimmen überein',
        APPLICATION: 'Über die Anwendung ausgeliefert',
        PUBLIC: 'Öffentliche URL erstellt',
        SIGNED: 'Signierte URL erstellt',
        deleted: 'Gelöscht',
        skipped: 'Übersprungen',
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
    filesValue_one: '{{files}} Datei · {{size}}',
    filesValue_other: '{{files}} Dateien · {{size}}',
    filesUnavailable: 'Konnte nicht gezählt werden',
    empty: {
      title: 'Noch keine Funktion speichert Dateien',
      description:
        'Dateitabellen werden von Plugins oder vom Anwendungscode angelegt. Sobald ein Plugin mit Anhängen installiert ist (etwa Projekte, Wissensdatenbanken oder Agenten), erscheint es hier ohne weitere Einrichtung.',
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
  configForms: {
    section: {
      title: 'Dateispeicher',
      description:
        'Datenträger, auf denen Dateien liegen, und der Standarddatenträger für neue Uploads',
      disks: 'Speicherdatenträger',
    },
    links: {
      configure: 'Datenträger konfigurieren',
    },
    setDefault: 'Als Standard festlegen',
    check: {
      run: 'Verbindung testen',
      pending:
        'Dieser Datenträger läuft noch nicht. Testen Sie ihn nach dem Neustart, der ihn übernimmt.',
      pendingNote:
        'Datenträger, die auf einen Neustart warten, lassen sich testen, sobald der Neustart sie übernommen hat.',
    },
    variants: {
      fs: {
        title: 'Lokaler Datenträger',
        description: 'Ein Verzeichnis auf dem Anwendungsserver',
        hint: 'Ein hier hinzugefügter Datenträger speichert Dateien unter storage/uploads/: Geben Sie den Ort als relativen Pfad an, etwa storage/uploads/archive. Andere Verzeichnisse lassen sich nur in config.yml festlegen.',
      },
      s3: {
        title: 'Amazon S3 oder kompatibel',
        description:
          'Amazon S3, MinIO, Cloudflare R2 und andere S3-kompatible Dienste',
        hint: 'Lassen Sie die Zugriffsschlüssel leer, um die Standard-Anmeldekette des AWS SDK zu nutzen, etwa die IAM-Rolle des Servers. Den Endpoint nur für einen S3-kompatiblen Dienst setzen.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Der Objektspeicherdienst von Alibaba Cloud',
        hint: 'Verwenden Sie ein AccessKey-Paar oder setzen Sie den Anmeldeanbieter auf aliyun-ecs-ram-role, um die RAM-Rolle der ECS-Instanz zu nutzen, nie beides. Die Region hat immer die Form oss-<region>, etwa oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Standarddatenträger',
        description:
          'Wo neue Uploads gespeichert werden; vorhandene Dateien werden nicht verschoben.',
      },
      visibility: {
        title: 'Sichtbarkeit',
        description:
          'private: Herunterladen erfordert Anmeldung und Berechtigung. public: Dateien erhalten öffentliche Links.',
      },
      maxFileSizeMb: {
        title: 'Maximale Dateigröße (MB)',
        description: 'Die größte Datei, die dieser Datenträger annimmt.',
      },
      location: {
        title: 'Ort',
        description:
          'Ein relativer Pfad unter storage/uploads/, etwa storage/uploads/archive.',
      },
      url: {
        title: 'Öffentliche URL',
        description:
          'Von wo öffentliche Dateien ausgeliefert werden, wenn ein Webserver dieses Verzeichnis bereitstellt.',
      },
      bucket: {
        title: 'Bucket',
      },
      region: {
        title: 'Region',
        description: 'Etwa us-east-1.',
      },
      ossRegion: {
        title: 'Region',
        description: 'Immer oss-<region>, etwa oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'Zugriffsschlüssel-ID',
      },
      secretAccessKey: {
        title: 'Geheimer Zugriffsschlüssel',
        description:
          'Wird verschlüsselt gespeichert. Lassen Sie beide Schlüssel leer, um eine IAM-Rolle zu verwenden.',
      },
      accessKeySecret: {
        title: 'AccessKey-Secret',
        description:
          'Wird verschlüsselt gespeichert. Bei einer ECS-RAM-Rolle beide Schlüssel leer lassen.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Nur für einen S3-kompatiblen Dienst, etwa https://minio.example.com.',
      },
      cdnUrl: {
        title: 'CDN-URL',
        description: 'Ein CDN vor dem Bucket, für öffentliche Links.',
      },
      forcePathStyle: {
        title: 'URLs im Pfadstil',
        description: 'Für manche S3-kompatiblen Dienste wie MinIO nötig.',
      },
      domain: {
        title: 'Eigene Domain',
        description: 'Eine optionale eigene HTTPS-Domain für den Bucket.',
      },
      internal: {
        title: 'Internes Netzwerk',
        description:
          'OSS von ECS in derselben Region über das interne Netzwerk von Alibaba Cloud erreichen.',
      },
      credentialsProvider: {
        title: 'Anmeldeanbieter',
        description:
          'aliyun-ecs-ram-role verwendet die RAM-Rolle der ECS-Instanz statt eines AccessKey.',
      },
      roleName: {
        title: 'Name der RAM-Rolle',
        description:
          'Die zu verwendende ECS-RAM-Rolle; leer nutzt die der Instanz zugewiesene Rolle.',
      },
    },
  },
};

export default deDE;
