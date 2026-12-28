import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  fileUsage: 'Dateien der Wissensdatenbank',
  indexing: {
    failedDocumentCount: 'Fehlgeschlagene Dokumente: {{count}}',
    enabled: 'Indexierung aktivieren',
    enabledHint:
      'Deaktivieren, um nur die Textsuche zu verwenden. Änderungen werden nach dem Speichern wirksam.',
    chooseInstance: 'Indexinstanz auswählen',
    documentProgress: 'Indexierte Dokumente',
    pendingDocuments: 'Ausstehende Dokumente',
    failedDocuments: 'Fehlgeschlagene Dokumente',
    preparedChunks: 'Vorbereitete Abschnitte',
    committedChunks: 'Übernommene Abschnitte',
    agentPrompt:
      'Hilf mir, die Indexierung der Wissensdatenbank dieser NocoBase-3-Anwendung einzurichten.\n\nLies die AGENTS.md und prüfe die tatsächlich verfügbaren Indextypen (type). Zur Auswahl stehen zwei Vektordatenbanken: SQLite mit sqlite-vec (type sqlite-vec, lokale Datei) und PostgreSQL mit pgvector (type pgvector, Erweiterung vector erforderlich). Erkläre geeignete Optionen und Voraussetzungen für diese Bereitstellung und lass mich vor dem Fortfahren wählen.\n\nFrage danach die nötigen Angaben ab: bei SQLite den Indexdateipfad, bei PostgreSQL die Verbindung und den Status der Erweiterung vector. Zeige keine Passwörter oder API-Schlüssel.\n\nZeige die geplante Konfiguration und hole meine Bestätigung ein, bevor du knowledge.indexing in der config.yaml änderst. Erhalte andere Einstellungen. Wird bereits config.yml verwendet, bearbeite diese Datei statt eine weitere anzulegen.\n\nPrüfe die Konfiguration sicher und erkläre den Neustart. Starte die Anwendung nicht ohne Zustimmung neu und installiere keine Abhängigkeiten ohne Bestätigung. Führe mich danach durch das erneute Öffnen der Indexeinstellungen, Aktivieren, Auswählen von Instanz und Embedding-Modell und Speichern. Frage vor kostenpflichtigen Modellaufrufen oder dem Neuaufbau des Index nach.',
    databases: {
      sqlite: {
        name: 'SQLite-Vektordatenbank',
        description:
          'Speichert den Index mit der Vektorerweiterung sqlite-vec in einer lokalen SQLite-Datei auf dem Anwendungsserver. Kein separater Datenbankdienst erforderlich; für einen einzelnen Host geeignet.',
      },
      pgvector: {
        name: 'PostgreSQL-Vektordatenbank',
        description:
          'Speichert und durchsucht Vektoren mit pgvector in PostgreSQL. Benötigt eine Datenbankverbindung und die Erweiterung vector. Geeignet für vorhandene PostgreSQL-Dienste oder mehrere Anwendungsserver mit gemeinsamem Index.',
      },
    },
    setupTitle: 'Konfigurationsschritte',
    setup: {
      instance:
        'Öffnen Sie die config.yaml und ergänzen Sie unter knowledge.indexing eine Instanz mit Name, Typ und lokalem Dateipfad oder Datenbankverbindung.',
      restart:
        'Speichern Sie die Datei und starten Sie die Anwendung neu, um die Konfiguration zu laden.',
      enable:
        'Öffnen Sie die Indexeinstellungen erneut, aktivieren Sie die Indexierung, wählen Sie die neue Instanz und ein Embedding-Modell und speichern Sie.',
    },
    agentHandoff:
      'Wenn Sie mit Konfigurationsdateien nicht vertraut sind, kopieren Sie den folgenden Prompt und bitten Sie einen Entwicklungs-Agent um Hilfe.',
    global: 'Alle Wissensbereiche',
    back: 'Zurück zum Wissen',
    configuration: 'Indexkonfiguration',
    typeHint:
      'Instanzen sind nach type gruppiert. Jeder Typ bestimmt sein Formular und ob ein Embedding-Modell nötig ist.',
    typeForm: 'Dynamisches Formular dieses Typs',
    openPage: 'Separate Einstellungsseite öffnen',
    emptyTitle: 'Zuerst eine Vektordatenbank konfigurieren',
    emptyDescription:
      'Der Wissensindex benötigt eine Vektordatenbank, um Dokumentvektoren zu speichern und zu durchsuchen. Wähle eine der folgenden Möglichkeiten und ergänze die config.yaml der Anwendung:',
    agentTitle: 'Konfigurationsprompt',
    copyPrompt: 'Konfigurationsprompt kopieren',
    promptCopied: 'Prompt kopiert. Es wurde nichts ausgeführt.',
    promptCopyFallback:
      'Automatisches Kopieren nicht möglich. Der Prompt ist zum manuellen Kopieren markiert.',
    promptLabel: 'Konfigurationsprompt für Ihren Entwicklungs-Agent',
    rebuildHint: 'Änderungen erfordern einen Neuaufbau',
    editHint: 'Zum Speichern die Konfiguration ändern',
    confirmRetryEmbedding:
      'Nur fehlgeschlagene Dokumente aller Wissensbereiche erneut verarbeiten. Abgeschlossene Arbeit bleibt erhalten; Embedding-Kosten können anfallen.',
    confirmRetry:
      'Nur fehlgeschlagene Dokumente aller Wissensbereiche erneut verarbeiten. Abgeschlossene Arbeit bleibt erhalten; Dienstressourcen werden genutzt.',
    confirmResources:
      'Alle Wissensbereiche werden neu indexiert. Dieser Typ benötigt keine Embedding-Aufrufe, verbraucht aber Speicher und Dienstressourcen. Der veröffentlichte Index bleibt bis zum Austausch verfügbar.',
    deploymentPg:
      'Verbindung, Schema und Tabellenpräfix werden in der Bereitstellung konfiguriert.',
    deploymentFile:
      'Der Indexdateipfad wird in der Bereitstellung konfiguriert.',
    errors: {
      configurationChanged:
        'Index- oder Modelleinstellungen wurden geändert. Die alte Generation kann damit nicht erneut ausgeführt werden. Einstellungen prüfen und bei Bedarf alle Bereiche neu aufbauen (Embedding-Kosten möglich).',
      modelAuth:
        'Embedding-Authentifizierung fehlgeschlagen. API-Schlüssel, Zugriffsrechte und Endpunktregion prüfen.',
      modelQuota:
        'Embedding-Kontingent oder Guthaben aufgebraucht. Modellkonto vor dem Wiederholen prüfen.',
      modelRateLimit:
        'Der Embedding-Dienst begrenzt Anfragen. Vor dem Wiederholen warten.',
      modelConfig:
        'Das gespeicherte Embedding-Modell ist nicht verfügbar, geändert oder nicht unterstützt. Dienstauswahl und Modell prüfen.',
      modelInput:
        'Die Embedding-Eingabe ist zu lang. Größe der Dokumentabschnitte prüfen.',
      modelPolicy:
        'Der Embedding-Dienst hat die Eingabe wegen seiner Inhaltsrichtlinie abgelehnt. Betroffene Inhalte prüfen.',
      modelResponse:
        'Der Embedding-Dienst lieferte ungültige Vektoren. Modellkompatibilität und Dimensionen prüfen.',
      modelUnavailable:
        'Der Embedding-Dienst ist nicht erreichbar oder vorübergehend nicht verfügbar. Endpunkt und Netzwerk prüfen.',
      storageAuth:
        'Authentifizierung des Indexspeichers fehlgeschlagen. Datenbankbenutzer, Passwort und Verbindung prüfen.',
      storagePermission:
        'Der Indexspeicher verweigert den Vorgang oder ist schreibgeschützt. Schema- und Tabellenrechte prüfen.',
      storageSchema:
        'Indexdatenbank, Schema oder erforderliche Tabelle nicht verfügbar. Bereitstellung und Schema prüfen.',
      storageUnavailable:
        'Der Indexspeicher ist nicht erreichbar oder die Verbindung wurde unterbrochen. Adresse, Port und Netzwerk prüfen.',
      storageBusy:
        'Der Indexspeicher ist ausgelastet oder ein Transaktionskonflikt ist aufgetreten. Wiederholungsrichtlinie des Hosts abwarten.',
      timeout:
        'Zeitüberschreitung beim Indexieren. Speicher und Modelldienst vor dem Wiederholen prüfen.',
      vectorExtension:
        'Die PostgreSQL-Erweiterung vector fehlt. Datenbankadministration um Installation bitten.',
      ownership:
        'Eigentümer oder Struktur des Indexziels stimmen nicht überein. Instanzressource prüfen; keine fremden Tabellen löschen.',
      dependencies:
        'Indexinstanz, Erweiterung oder Host-Jobs-Konfiguration nicht verfügbar. Bereitstellung prüfen und bei Bedarf neu starten.',
    },
    invalidValue: 'Prüfen Sie diesen Wert.',
    title: 'Wissensindex-Einstellungen',
    description: 'Suchindexierung für alle Wissensbereiche konfigurieren.',
    progress: 'Indexierungsfortschritt',
    instance: 'Indexinstanz',
    off: 'Aus — nur Textsuche',
    missingForm:
      'Das Konfigurationsformular ist nicht verfügbar. Gespeicherte Optionen bleiben erhalten.',
    statusFailed: 'Der Indexstatus konnte nicht aktualisiert werden.',
    loadFailed:
      'Indexeinstellungen konnten nicht geladen werden. Prüfen Sie Ihre Berechtigungen.',
    saveFailed:
      'Die Anfrage wurde nicht angenommen. Ihr Entwurf wurde beibehalten.',
    conflict:
      'Die Einstellungen wurden anderweitig geändert. Laden Sie die aktuelle Revision, ohne Ihren Entwurf zu verwerfen, prüfen Sie ihn und speichern Sie erneut.',
    saved: 'Anfrage angenommen. Die Indexierung läuft im Hintergrund weiter.',
    workFailed:
      'Einige Indexaufgaben sind fehlgeschlagen. Prüfen Sie Instanz und Modelldienst und versuchen Sie es erneut.',
    rebuild: 'Alle Bereiche neu indexieren',
    retry: 'Fehlgeschlagene Aufgaben wiederholen',
    confirmTitle: 'Globale Indexänderung bestätigen',
    confirmRebuild:
      'Dies betrifft alle Wissensbereiche und kann neue Embeddings für alle Dokumente erfordern, Modellkosten verursachen und zusätzlichen Speicher benötigen. Der bisherige Index bleibt verfügbar, bis der neue bereit ist.',
    confirmDisable:
      'Dies deaktiviert die Indexsuche für alle Wissensbereiche. Die Textsuche bleibt verfügbar. Die Bereinigung läuft im Hintergrund.',
    discardTitle: 'Ungespeicherte Änderungen verwerfen?',
    discardDescription:
      'Ihre ungespeicherten Indexeinstellungen gehen verloren.',
    discard: 'Änderungen verwerfen',
    confirm: 'Bestätigen',
    documents:
      'Dokumente: {{done}} / {{total}} · Ausstehend: {{pending}} · Fehlgeschlagen: {{failed}}',
    chunks: 'Vorbereitete Abschnitte: {{prepared}} · Übernommen: {{committed}}',
    availability: {
      disabled: 'Deaktiviert — nur Textsuche',
      unavailable: 'Index nicht verfügbar — Textsuche bleibt verfügbar',
      building: 'Index wird erstellt',
      ready: 'Index bereit',
      degraded: 'Index eingeschränkt — Textsuche bleibt verfügbar',
    },
    table: 'Tabellenname',
    modelService: 'Modelldienst',
    model: 'Embedding-Modell',
    chooseService: 'Modelldienst auswählen',
    chooseModel: 'Modell wählen oder Modellnamen eingeben',
    loadingModels: 'Embedding-Modelle werden geladen…',
    modelsUnavailable:
      'Embedding-Modelle sind nicht verfügbar. Prüfen Sie den Modelldienst und versuchen Sie es erneut.',
  },
  access: {
    businessSection: 'Wissen',
    settingsSection: 'Wissen',
    settings: {
      indexing: {
        title: 'Wissensindexierung',
        read: 'Lesen',
        configure: 'Konfigurieren',
        rebuild: 'Neu aufbauen',
      },
    },
    businesses: {
      knowledge: {
        title: 'Wissen',
        description: 'Die Dokumente jedes Wissensraums.',
        actions: {
          read: {
            title: 'Wissen lesen',
            description:
              'Systemwissen und Wissen aus den mit der Person verknüpften Räumen lesen',
            related: 'Lesen (verknüpft)',
            allDescription:
              'Wissen in allen Bereichen einschließlich Systemwissen lesen.',
            relatedLabel: 'Räume, die mit mir in Zusammenhang stehen',
            relatedHint:
              'Die Anwendung entscheidet, welche Räume sich auf wen beziehen',
            all: 'Lesen (alle)',
          },
          propose: {
            title: 'Wissen vorschlagen',
            description:
              'Änderungen vorschlagen, über die jemand mit Bearbeitungsrecht entscheidet; mehr kann Agents nicht gewährt werden',
            related: 'Vorschlagen (verknüpft)',
            allDescription:
              'In allen Bereichen Änderungen zur Prüfung vorschlagen.',
            relatedLabel: 'Räume, die mit mir in Zusammenhang stehen',
            relatedHint:
              'Die Anwendung entscheidet, welche Räume sich auf wen beziehen',
            all: 'Vorschlagen (alle)',
          },
          edit: {
            title: 'Wissen bearbeiten',
            description:
              'Bearbeiten, archivieren, als geprüft markieren und über Vorschläge entscheiden; für Systemwissen ist „alle“ erforderlich',
            related: 'Bearbeiten (verknüpft)',
            allDescription:
              'In allen Bereichen einschließlich Systemwissen bearbeiten, archivieren, verifizieren und Vorschläge prüfen.',
            relatedLabel: 'Räume, die mit mir in Zusammenhang stehen',
            relatedHint:
              'Die Anwendung entscheidet, welche Räume sich auf wen beziehen',
            all: 'Bearbeiten (alle)',
          },
          manage: {
            title: 'Wissenszugriff verwalten',
            description:
              'Festlegen, wer auf jeden Ordner und Artikel zugreifen darf, und selbst immer Zugriff auf alles behalten; für Systemwissen ist „alle“ erforderlich',
            related: 'Zugriff verwalten (verknüpft)',
            allDescription:
              'Zugriff auf Ordner und Artikel in allen Bereichen einschließlich Systemwissen verwalten.',
            relatedLabel: 'Räume, die mit mir in Zusammenhang stehen',
            relatedHint:
              'Die Anwendung entscheidet, welche Räume sich auf wen beziehen',
            all: 'Zugriff verwalten (alle)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Wissen',
      system: 'Systemwissen',
      count_one: '{{count}} Dokument',
      count_other: '{{count}} Dokumente',
      archivedCount_one: '{{count}} archiviertes Dokument',
      archivedCount_other: '{{count}} archivierte Dokumente',
      target: 'Erstellen in {{title}}',
      chooseTarget:
        'Projekt oder Systemwissen auswählen, in dem erstellt werden soll',
      expandAll: 'Alle ausklappen',
      collapseAll: 'Alle einklappen',
      retry: 'Erneut versuchen',
      allProposals: 'Alle Vorschläge',
      reviewPage: 'Seite {{page}} von {{pages}} · {{total}} insgesamt',
      previous: 'Zurück',
      next: 'Weiter',
      empty: 'Keine zugänglichen Wissensräume',
      emptyAccessHint:
        'Bitten Sie einen Administrator um Zugriff auf Projekt- oder Systemwissen.',
      noAccess:
        'Dieses Wissen ist nicht verfügbar oder Sie haben keinen Zugriff mehr.',
      emptyHint:
        'Öffnen Sie diesen Raum, um ein Dokument zu erstellen, oder bitten Sie eine Person mit Bearbeitungsrecht, eines hinzuzufügen.',
      createFailed:
        'Dieser Eintrag konnte nicht erstellt werden. Prüfen Sie den Zielort und versuchen Sie es erneut.',
      showResults: 'Top-Ergebnisse für „{{q}}“ anzeigen',
      topResults:
        'Bestplatzierte Abschnitte aus allen Projekten und dem Systemwissen.',
      welcome:
        'Klappen Sie ein Projekt oder das gemeinsame Systemwissen aus, um Dokumente zu durchsuchen. Wählen Sie einen Raum, um dort etwas zu erstellen, oder suchen Sie im gesamten Wissen, auf das Sie zugreifen dürfen.',
    },
    title: 'Wissen',
    someone: 'Jemand',
    loading: 'Wird geladen',
    index: {
      states: {
        pending: 'Wartend',
        done: 'Indexiert',
        failed: 'Fehlgeschlagen',
      },
      done: 'Indexiert',
      pending: 'Wird indexiert {{indexed}}/{{total}}',
      failed: 'Die Indexierung ist fehlgeschlagen',
      failedHint:
        'Für einige Abschnitte konnten trotz mehrerer Versuche keine Embeddings erstellt werden.',
      reason: 'Grund: {{reason}}',
      retry: 'Erneut indexieren',
      refreshFailed: 'Der Indexierungsstatus konnte nicht aktualisiert werden',
      retryRefresh: 'Aktualisierung erneut versuchen',
      queued: 'Erneut zur Indexierung eingereiht',
    },
    chunks: {
      open: 'Abschnitte anzeigen',
      title: 'Abschnitte',
      description:
        'Die aktuelle Version von „{{title}}“ ist in {{count}} Abschnitte unterteilt; Suche und Zitate arbeiten abschnittsweise. Wählen Sie einen Abschnitt, um ihn im Dokument zu finden.',
      lead: '(Vor der ersten Überschrift)',
      lines: 'Zeilen {{start}}–{{end}}',
      chars_one: '{{count}} Zeichen',
      chars_other: '{{count}} Zeichen',
      empty: 'Dieses Dokument hat noch keine Abschnitte.',
      showing: 'Zeilen {{start}}–{{end}} sind hervorgehoben.',
      clear: 'Hervorhebung aufheben',
    },
    chunking: {
      title: 'Abschnittseinstellungen',
      description:
        'Artikel und Dateien (ihr extrahierter Text) in {{space}} werden für Suche und Zitate an ihren Überschriften in Abschnitte unterteilt: Word behält seine eigenen Überschriften, jede PDF- oder Folienseite und jedes Tabellenblatt gilt als Überschrift der Ebene 2, und Text ohne Überschriften wird nach Länge unterteilt. Dieser Raum kann vom Standard abweichen.',
      own: 'Eigene Einstellung für diesen Raum',
      defaults:
        'Standard: Überschriften bis Ebene {{depth}}, Ziel {{target}} Zeichen, höchstens {{max}}.',
      depth: 'An Überschriften unterteilen',
      depths: {
        '1': 'Nur Ebene 1 (#)',
        '2': 'Bis zur Ebene 2 (##)',
        '3': 'Bis zur Ebene 3 (###)',
      },
      depthHint:
        'Tiefere Überschriften bleiben in ihrem Abschnitt. Bei „Nur Ebene 1“ werden Dateien nicht nach Seite oder Tabellenblatt unterteilt.',
      target: 'Ziellänge (Zeichen)',
      max: 'Obergrenze (Zeichen)',
      sizesHint:
        'Ein Abschnitt über der Obergrenze wird zwischen Absätzen in Teile nahe der Ziellänge zerlegt; Codeblöcke und Tabellen werden nie getrennt.',
      invalid:
        'Längen müssen zwischen {{min}} und {{max}} liegen, und die Ziellänge darf die Obergrenze nicht überschreiten.',
      effect:
        'Nach dem Speichern werden die Dokumente im Hintergrund neu unterteilt; bei aktiver semantischer Suche werden ihre Abschnitte auch neu indexiert.',
      rechunking: 'Dokumente werden im Hintergrund neu unterteilt…',
      save: 'Speichern',
      saved: 'Abschnittseinstellungen gespeichert',
    },
    loadFailed: 'Das Wissen konnte nicht geladen werden',
    kinds: {
      folder: 'Ordner',
      article: 'Artikel',
      file: 'Datei',
    },
    folder: {
      empty: 'Dieser Ordner ist leer.',
    },
    new: {
      label: 'Neu',
      article: 'Neuer Artikel',
      folder: 'Neuer Ordner',
      childArticle: 'Neuer Artikel hierin',
      childFolder: 'Neuer Ordner hierin',
    },
    files: {
      upload: 'Dateien hochladen',
      uploadHere: 'Dateien hier hochladen',
      dropHint:
        'Legen Sie Dateien hier oder auf einem Ordner ab, um sie hochzuladen.',
      uploaded_one: '{{count}} Datei hochgeladen; ihr Text wird extrahiert.',
      uploaded_other:
        '{{count}} Dateien hochgeladen; ihr Text wird extrahiert.',
      download: 'Herunterladen',
      fullscreen: 'Vollbild',
      close: 'Schließen',
      olderVersion: 'Version {{version}} (ältere Version)',
      textHint_one:
        'KI-Suche und -Antworten verwenden genau diesen Text · {{count}} Zeile',
      textHint_other:
        'KI-Suche und -Antworten verwenden genau diesen Text · {{count}} Zeilen',
      copy: 'Kopieren',
      copied: 'Kopiert.',
      copyFailed:
        'Kopieren ist hier nicht möglich; markieren Sie den Text und kopieren Sie ihn selbst.',
      version: 'Version {{version}}',
      statusHint: {
        parsing:
          'Der Text wird extrahiert; die Suche findet die Datei, sobald sie bereit ist.',
        ready: 'Der Text ist extrahiert; Suche und Agents können ihn lesen.',
        failed: 'Der Text konnte nicht extrahiert werden.',
        unsupported:
          'Aus Dateien dieses Typs wird kein Text extrahiert; sie werden unverändert gespeichert.',
      },
      replace: 'Ersetzen',
      replaced: 'Ersetzt: Version {{version}}.',
      reparse: 'Erneut extrahieren',
      file: 'Datei',
      propose: 'Vorschlagen',
      proposeNew: 'Eine Datei vorschlagen',
      proposeNewHint:
        'Jemand mit Bearbeitungsrecht entscheidet; bei Annahme wird die Datei hinzugefügt.',
      proposeReplace: 'Ersatz vorschlagen',
      proposeReplaceHint:
        'Jemand mit Bearbeitungsrecht entscheidet; bei Annahme wird Ihre Datei zur nächsten Version von „{{title}}“.',
      proposeReasonHint:
        'Warum die Datei hierher gehört – für die Person, die entscheidet.',
      proposed: 'Vorgeschlagen; jemand mit Bearbeitungsrecht entscheidet.',
      preview: 'Vorschau',
      text: 'Extrahierter Text',
      failed: 'Der Text konnte nicht extrahiert werden: {{reason}}',
      status: {
        parsing: 'Text wird extrahiert',
        ready: 'Text extrahiert',
        failed: 'Extraktion fehlgeschlagen',
        unsupported: 'Nur gespeichert',
      },
      noText: {
        parsing:
          'Der Text wird extrahiert und erscheint hier, sobald er bereit ist.',
        ready: 'Die Datei enthält keinen Text.',
        failed: 'Der Text konnte nicht extrahiert werden.',
        unsupported:
          'Aus Dateien dieses Typs wird kein Text extrahiert; die Datei wird unverändert gespeichert.',
      },
    },
    spaces: {
      actions: 'Raumaktionen',
      access: 'Raumzugriff',
      proposeOnly: 'Nur vorschlagen',
      inherited: 'Vererbt',
      inheritedHint: 'Von einem anderen Raum geerbt; hier schreibgeschützt.',
      default: 'Wissen',
      readOnly: 'Schreibgeschützt',
      empty: 'Noch keine Dokumente.',
    },
    tree: {
      actions: 'Aktionen',
      expand: 'Ausklappen',
      collapse: 'Einklappen',
      label: 'Dokumente',
      newDoc: 'Neues Dokument',
      archived: 'Archivierte anzeigen',
      archivedBadge: 'Archiviert',
      pending: '{{count}} ausstehend',
      back: 'Alle Dokumente',
      restricted:
        'Eingeschränkt: Nur die aufgeführten Personen und die Verwalter des Raums dürfen darauf zugreifen',
    },
    doc: {
      permissions: 'Berechtigungen',
      restricted: 'Eingeschränkt · {{count}}',
      restrictedHint:
        'Nur die aufgeführten Personen und die Verwalter des Raums dürfen darauf zugreifen.',
      verifiedLabel: 'Geprüft',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Änderungen vorschlagen',
      more: 'Weitere Aktionen',
      pending_one: '{{count}} ausstehend',
      pending_other: '{{count}} ausstehend',
      updatedAgo: 'Aktualisiert {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: '„{{title}}“ umbenennen',
      renamedToast: 'Umbenannt.',
      notFound:
        'Dieses Dokument existiert nicht mehr, oder Sie dürfen es nicht sehen.',
      notVerified: 'Noch nicht geprüft',
      contents: 'Inhaltsverzeichnis',
      edit: 'Bearbeiten',
      rename: 'Umbenennen',
      properties: 'Eigenschaften und Zusammenfassung',
      history: 'Verlauf',
      verify: 'Als geprüft markieren',
      verifiedToast: 'Als geprüft markiert.',
      archive: 'Archivieren',
      archiveTitle: '„{{title}}“ archivieren?',
      archiveDescription:
        'Das Dokument verschwindet aus der Struktur und ist für Agents nicht mehr lesbar. Sie können es später wiederherstellen; seine Versionen bleiben erhalten.',
      archivedToast: 'Archiviert.',
      restore: 'Wiederherstellen',
      restoredToast: 'Wiederhergestellt.',
      move: 'Verschieben',
      moveTitle: '„{{title}}“ verschieben',
      moveTo: 'Verschieben nach',
      root: 'Oberste Ebene',
      movedToast: 'Verschoben.',
      archivedNotice: 'Dieses Dokument ist archiviert und schreibgeschützt.',
      oldVersion: 'Sie lesen die Version {{version}}.',
      backToCurrent: 'Zurück zur aktuellen Version',
      proposals: 'Ausstehende Vorschläge',
      empty: 'Dieses Dokument ist leer.',
    },
    editor: {
      editing: 'Wird bearbeitet',
      proposing: 'Änderungen vorschlagen',
      properties: 'Eigenschaften',
      propertiesHint: 'Angaben, die Agents und Links zu diesem Dokument lesen.',
      nothingToPreview: 'Noch nichts für die Vorschau vorhanden.',
      reasonPlaceholder:
        'Warum das geändert werden soll – für die Person, die entscheidet',
      submitProposal: 'Vorschlag einreichen',
      proposed: 'Vorgeschlagen; jemand mit Bearbeitungsrecht entscheidet.',
      title: 'Titel',
      slug: 'Slug',
      slugHint:
        'Kleinbuchstaben, Ziffern und Bindestriche; so verweisen Agents und Links auf das Dokument. Bleibt das Feld leer, wird der Wert aus dem Titel gebildet.',
      summary: 'Zusammenfassung',
      summaryHint: 'Ein Satz, den Agents im Index lesen.',
      content: 'Inhalt',
      contentPlaceholder: 'Markdown',
      write: 'Schreiben',
      preview: 'Vorschau',
      note: 'Änderungsnotiz',
      notePlaceholder: 'Was geändert wurde, für den Verlauf (optional)',
      parent: 'Übergeordnetes Dokument',
      save: 'Speichern',
      saved: 'Als Version {{version}} gespeichert.',
      unchanged: 'Keine Änderungen.',
      create: 'Erstellen',
      created: 'Dokument erstellt.',
      cancel: 'Abbrechen',
      conflict:
        'Während Ihrer Bearbeitung wurde Version {{version}} gespeichert. Kopieren Sie Ihren Text, laden Sie die Seite neu und nehmen Sie Ihre Änderung erneut vor.',
      reload: 'Neu laden',
    },
    history: {
      by: 'von {{name}}',
      title: 'Verlauf',
      current: 'Aktuell',
      fromProposal: 'Aus einem Vorschlag',
      compare: 'Vergleichen',
      with: 'mit',
      previous: 'die Version davor',
      noChanges: 'Keine Unterschiede.',
      view: 'Anzeigen',
      unchangedLines: '{{count}} unveränderte Zeilen',
      approvedBy: 'genehmigt von {{name}}',
    },
    search: {
      description:
        'Dokumente dieses Raums und der Räume, die er erbt, durchsuchen.',
      hint: 'Tippen Sie, um Titel und Text zu durchsuchen.',
      emptyHint: 'Versuchen Sie es mit anderen oder weniger Wörtern.',
      all: 'Alle Ergebnisse für „{{q}}“ anzeigen',
      resultsFor: 'Ergebnisse für „{{q}}“',
      placeholder: 'Wissen suchen',
      label: 'Wissen suchen',
      empty: 'Für „{{q}}“ wurde nichts gefunden.',
      results: 'Ergebnisse',
      inherited: 'Vererbt',
    },
    home: {
      emptyTitle: 'Noch keine Dokumente in {{space}}',
      emptyEdit:
        'Schreiben Sie den ersten Artikel oder laden Sie Dateien hoch, um zu beginnen.',
      emptyPropose:
        'Schlagen Sie eine Datei vor; jemand mit Bearbeitungsrecht entscheidet, ob sie hinzugefügt wird.',
      emptyRead: 'Hier wurde noch nichts geschrieben.',
      count_one: '{{count}} Dokument',
      count_other: '{{count}} Dokumente',
      pending_one: 'Zur Prüfung ausstehend ({{count}})',
      pending_other: 'Zur Prüfung ausstehend ({{count}})',
      all: 'Alle anzeigen',
      recent: 'Kürzlich aktualisiert',
      updated: '{{time}} · {{name}}',
      unindexed: 'Nicht vollständig indexiert',
      unindexedFailed: '{{failed}} fehlgeschlagen · {{pending}} wartend',
      unindexedPending_one: '{{count}} Abschnitt wartet',
      unindexedPending_other: '{{count}} Abschnitte warten',
      unverified: 'In letzter Zeit nicht geprüft',
      verifiedAgo: 'Geprüft {{time}}',
    },
    diff: {
      changes_one: '{{count}} Änderung',
      changes_other: '{{count}} Änderungen',
      previous: 'Vorherige Änderung',
      next: 'Nächste Änderung',
      layout: 'Vergleichsansicht',
      inline: 'Untereinander',
      split: 'Nebeneinander',
    },
    access: {
      you: {
        manage: 'Sie können verwalten',
        edit: 'Sie können bearbeiten',
        propose: 'Sie können vorschlagen',
        read: 'Sie können lesen',
        none: 'Kein Zugriff',
      },
      title: 'Raumzugriff',
      description: 'Wer auf {{space}} zugreifen darf.',
      yours: 'Ihr Zugriff',
      actions: {
        read: 'Dokumente lesen und durchsuchen',
        propose:
          'Änderungen vorschlagen, über die jemand mit Bearbeitungsrecht entscheidet',
        edit: 'Dokumente bearbeiten, ordnen und prüfen',
        manage: 'Festlegen, wer auf jeden Ordner und Artikel zugreifen darf',
      },
      allowed: 'Erlaubt',
      notAllowed: 'Nicht erlaubt',
      matrix: 'Nach Rolle',
      role: 'Rolle',
      columns: {
        read: 'Lesen',
        propose: 'Vorschlagen',
        edit: 'Bearbeiten',
        manage: 'Verwalten',
      },
      from: 'Quelle: {{source}}',
      source: {
        space: 'Ihr Zugriff auf {{space}}',
        manager: 'Sie verwalten {{space}}',
        entry: '{{subject}}, festgelegt für „{{title}}“',
      },
      restrictedAt:
        'Eingeschränkt bei „{{title}}“: Nur die dort aufgeführten Personen und die Verwalter des Raums dürfen darauf zugreifen.',
      viewOnly: 'Nur wer ihn verwaltet, kann ändern, wer Zugriff hat.',
      mine: '(Ihre)',
      howTitle: 'So funktioniert der Zugriff hier',
      agents:
        'Agents, die für jemanden handeln, können höchstens lesen und vorschlagen; sie bearbeiten und entscheiden nie.',
      manage: 'In „Rollen“ ändern',
    },
    permissions: {
      title: 'Berechtigungen von „{{title}}“',
      description: {
        folder:
          'Wer diesen Ordner und seinen Inhalt lesen, dafür Vorschläge machen, ihn bearbeiten und verwalten darf.',
        article:
          'Wer diesen Artikel lesen, dafür Vorschläge machen, ihn bearbeiten und verwalten darf.',
        file: 'Wer diese Datei lesen, dafür Vorschläge machen, sie bearbeiten und verwalten darf.',
      },
      modeLabel: 'Zugriff',
      modes: {
        inherit: 'Vom übergeordneten Element erben',
        custom: 'Nur die aufgeführten Personen',
      },
      inheritHint:
        'Wer auf das übergeordnete Element zugreifen darf, hat auch hier Zugriff; die unten hinzugefügten Personen erhalten mindestens die angegebene Berechtigung.',
      customHint:
        'Nur die unten aufgeführten Personen haben Zugriff, unabhängig vom übergeordneten Element. Das gilt auch für alles darunter, sofern es nicht selbst eingeschränkt ist.',
      inherited: 'Vererbt',
      fromSpace: 'Jeder mit Zugriff auf {{space}}, nach seinen Rollen',
      fromDoc: 'Von „{{title}}“',
      fromRestricted:
        'Von „{{title}}“, auf das nur die aufgeführten Personen zugreifen dürfen',
      added: 'Hat auch Zugriff',
      listed: 'Aufgeführte Personen',
      add: 'Personen hinzufügen',
      addPlaceholder: 'Personen, Rollen hinzufügen…',
      noMatches: 'Keine Übereinstimmungen.',
      noneAdded: 'Niemand außer den geerbten Personen.',
      noneListed:
        'Niemand aufgeführt: Nur wer den Raum verwaltet, hat Zugriff.',
      managers:
        'Wer den Raum verwaltet, behält immer Zugriff. Agents können höchstens lesen und vorschlagen, und nur bei Inhalten, auf die sowohl sie als auch die Person, für die sie handeln, zugreifen dürfen.',
      levelOf: 'Berechtigung von {{subject}}',
      levels: {
        read: 'Kann lesen',
        propose: 'Kann vorschlagen',
        edit: 'Kann bearbeiten',
        manage: 'Kann verwalten',
      },
      remove: 'Entfernen',
      removedSubject: 'Entfernt ({{id}})',
      save: 'Speichern',
      close: 'Schließen',
      saved: 'Berechtigungen gespeichert.',
      loadFailed: 'Die Berechtigungen konnten nicht geladen werden.',
    },
    searchTest: {
      title: 'Suchtest',
      description:
        'Führt eine Suche mit Ihren Berechtigungen aus und zeigt, wie jeder Treffer eingestuft wurde: Relevanz, Rang nach Stichwörtern und nach Bedeutung, Reranking-Wert und Position im Dokument.',
      keyword: 'Schlüsselwörter',
      semantic: 'Bedeutung',
      relevance: 'Relevanz {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: nicht gefunden',
      lines: 'Zeilen {{start}}–{{end}}',
      notExplained:
        'Ranking-Details werden nur Personen angezeigt, die den Bereich oder die Sucheinstellungen verwalten.',
      query: 'Suchwörter',
      run: 'Suchen',
      fused: 'Kombiniert: {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Neu eingestuft {{score}}',
      notReranked: 'Nicht neu eingestuft',
    },
    proposals: {
      listTitle: 'Vorschläge',
      statuses: {
        pending: 'Prüfung ausstehend',
        accepted: 'Angenommen',
        rejected: 'Abgelehnt',
        withdrawn: 'Zurückgezogen',
      },
      none: {
        pending: 'Keine Vorschläge warten auf Prüfung.',
        accepted: 'Noch keine angenommenen Vorschläge.',
        rejected: 'Keine abgelehnten Vorschläge.',
      },
      about: 'Zu „{{title}}“',
      clearAbout: 'Alle Vorschläge anzeigen',
      onBehalf: '{{proposer}} im Namen von {{person}}',
      overview: 'Übersicht',
      changes: 'Änderungen',
      staleTitle: 'Das Dokument wurde seitdem geändert',
      decision: 'Entscheidung',
      commentLabel: 'Kommentar',
      pendingEntry: 'Prüfung ausstehend · {{count}}',
      kinds: {
        update: 'Änderung',
        create: 'Neues Dokument',
        verify: 'Weiterhin gültig',
      },
      by: '{{proposer}} für {{person}}',
      from: 'Von {{source}}',
      reason: 'Grund',
      summary: 'Zusammenfassung',
      stale:
        'Das Dokument wurde seit diesem Vorschlag geändert (v{{base}} → v{{current}}). Bei Annahme ersetzt der gesamte Vorschlag die aktuelle Version.',
      diffProposed: 'Vorgeschlagene Änderung (v{{base}} → Vorschlag)',
      diffCurrent:
        'Im Vergleich zur aktuellen Version (v{{current}} → Vorschlag)',
      newContent: 'Vorgeschlagener Inhalt',
      newFile: 'Vorgeschlagene Datei',
      replacementFile: 'Ersatz für Version {{base}}',
      fileNote: 'Der Text wird nach der Annahme extrahiert.',
      verifyNote:
        'Am Dokument ändert sich nichts; es wird mit dem heutigen Datum als geprüft markiert.',
      accept: 'Annehmen',
      acceptAnyway: 'Trotzdem annehmen',
      reject: 'Ablehnen',
      comment: 'Kommentar (optional)',
      accepted: 'Angenommen.',
      rejected: 'Abgelehnt.',
      decided: '{{outcome}} von {{name}}',
      open: 'Öffnen',
      readOnly:
        'Darüber entscheidet jemand, der dieses Wissen bearbeiten darf.',
    },
    breadcrumb: 'Speicherort des Dokuments',
  },
  errors: {
    DOC_NOT_FOUND: 'Das Dokument wurde nicht gefunden.',
    VERSION_NOT_FOUND: 'Die Version wurde nicht gefunden.',
    PROPOSAL_NOT_FOUND: 'Der Vorschlag wurde nicht gefunden.',
    FILE_NOT_FOUND: 'Die Datei wurde nicht gefunden.',
    SPACE_NOT_FOUND: 'Der Raum wurde nicht gefunden.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Ihr früherer Vorschlag für dieses Dokument wartet noch auf eine Entscheidung; darüber muss zuerst entschieden werden.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Dieselbe Änderung wurde bereits abgelehnt; schlagen Sie etwas anderes vor.',
    EMPTY_CONTENT: 'Der vorgeschlagene Inhalt ist leer.',
    INVALID_REASON:
      'Geben Sie an, warum es geändert werden soll (höchstens 500 Zeichen).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Inzwischen wurde eine neuere Version gespeichert; laden Sie neu und nehmen Sie Ihre Änderung erneut vor.',
    KNOWLEDGE_SLUG_TAKEN:
      'Ein anderes Dokument in diesem Raum hat bereits diesen Slug.',
    KNOWLEDGE_HAS_CHILDREN:
      'Zuerst die Unterdokumente archivieren oder verschieben.',
    KNOWLEDGE_ARCHIVED:
      'Das Dokument ist archiviert; stellen Sie es zuerst wieder her.',
    KNOWLEDGE_DEPTH_EXCEEDED:
      'Dokumente können höchstens vier Ebenen tief verschachtelt werden.',
    KNOWLEDGE_INVALID_MOVE:
      'Ein Dokument kann nicht unter sich selbst oder eines seiner Unterdokumente verschoben werden.',
    KNOWLEDGE_PROPOSAL_STALE:
      'Das Dokument wurde seit der Erstellung des Vorschlags geändert.',
    KNOWLEDGE_PROPOSAL_DECIDED:
      'Über diesen Vorschlag wurde bereits entschieden.',
    INVALID_SLUG:
      'Der Slug darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten.',
    INVALID_TITLE: 'Ein Titel ist erforderlich (höchstens 200 Zeichen).',
    FILE_TOO_LARGE: 'Die Datei ist zu groß.',
    FILES_UNAVAILABLE: 'Diese Anwendung speichert keine Dateien.',
    INVALID_FILE: 'Bitte laden Sie eine Datei hoch.',
    INVALID_PARENT: 'Einer Datei kann nichts untergeordnet werden.',
    KNOWLEDGE_NOT_FAILED:
      'Nur Dateien, deren Textextraktion fehlgeschlagen ist, können erneut extrahiert werden.',
    INVALID_CONTENT: 'Der Text ist zu lang (höchstens 200.000 Zeichen).',
    INVALID_SUMMARY: 'Die Zusammenfassung ist zu lang (höchstens 300 Zeichen).',
    INVALID_NOTE: 'Die Änderungsnotiz ist zu lang (höchstens 500 Zeichen).',
    INVALID_COMMENT: 'Der Kommentar ist zu lang (höchstens 1.000 Zeichen).',
    INVALID_CHUNKING:
      'Wählen Sie eine Überschriftentiefe von 1 bis 3 und Längen von 200 bis 8.000 Zeichen; die Ziellänge darf die Obergrenze nicht überschreiten.',
    UNSUPPORTED_CONTENT_TYPE:
      'Die Datei konnte nicht gelesen werden. Wählen Sie sie erneut aus und versuchen Sie es noch einmal.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'Die semantische Suche ist nicht verfügbar. Prüfen Sie die Indexeinstellungen.',
    INDEXING_DISABLED: 'Die Indexierung ist deaktiviert.',
    INDEXING_UNAVAILABLE:
      'Die Indexierung ist nicht verfügbar. Prüfen Sie die Indexeinstellungen.',
    INDEXING_JOBS_UNAVAILABLE:
      'Hintergrundaufgaben sind nicht verfügbar, daher kann nicht indexiert werden.',
  },
  ui: {
    nav: {
      knowledge: 'Wissen',
    },
  },
  common: {
    forbidden: 'Sie haben dazu keine Berechtigung.',
    requestFailed:
      'Die Anfrage ist fehlgeschlagen. Bitte versuchen Sie es erneut.',
  },
};

export default deDE;
