import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Agenteneinstellungen öffnen',
  actionEditor: {
    title: 'Agentenaktionen',
    scopeTitle: 'Berechtigungsumfang',
    hint: 'Der Agent darf nur ausgewählte Aktionen ausführen, die auch der ausführenden Person erlaubt sind.',
    app: 'Geschäftsaktionen',
    portals: 'Portale',
    settings: 'Systemeinstellungen',
    optIn:
      'Standardmäßig ist kein Zugriff erlaubt. Die Vorlage ersetzt diese Auswahl durch Lesezugriffe.',
    preset: 'Diagnose mit Lesezugriff',
    clear: 'Auswahl löschen',
    all: 'Alle',
    granted: 'Erlaubt',
    risk: 'Risiko',
    search: 'Aktionen suchen',
    default: 'Standard',
    empty: 'Keine passenden Aktionen',
    scopes: {
      callerBusiness: {
        title: 'Aktuellem Benutzer folgen (nur Geschäftsaktionen)',
        description:
          'Übernimmt automatisch die Berechtigungen des aktiven Benutzers für Geschäftsaktionen (ohne Systemeinstellungen und Aktionen mit hohem Risiko). Neue Geschäftsmodule funktionieren automatisch.',
      },
      custom: {
        title: 'Benutzerdefinierter Umfang',
        description:
          'Wählen Sie genau die Aktionen aus, die dieser Agent ausführen darf (immer als Schnittmenge mit den Rechten des Benutzers). Systemeinstellungen können hier aktiviert werden.',
      },
    },
    templates: {
      businessReadOnly: 'Nur-Lese-Geschäftsaktionen',
      opsReadOnly: 'Nur-Lese-Fehlerbehebung (Systemeinstellungen)',
    },
    hidden: 'Ausgeblendete Aktionen nur für Personen',
  },
  myConversations: 'Meine Unterhaltungen',
  fileUsage: 'Chat-Anhänge',
  skillFileUsage: 'Skill-Dateien',
  modelSuggestions: {
    design:
      'Stärkstes Schlussfolgern: Vorschläge, Architektur, schwierige Untersuchungen und Prüfung wichtiger Änderungen; auch Routineumsetzung, paketübergreifende Änderungen und Vorschläge.',
    large:
      'Größere Umsetzungen, paketübergreifende Änderungen, Refactoring und Routineumsetzung; auch Vorschläge, Codeprüfung und kleine Änderungen.',
    review:
      'Codeprüfung und Analyse von CI-Fehlern; auch Vorschläge und schwierige Untersuchungen.',
    routine:
      'Routineumsetzung, kleine Korrekturen, Tests und Formulierungen; auch Analyse von CI-Fehlern.',
    small:
      'Kleine Änderungen, mechanische Bearbeitung und Tests, günstig und schnell; auch Analyse von CI-Fehlern.',
    explanation:
      'Anforderungen verstehen, Erklärungen und Vorschläge verfassen.',
  },
  goodAtTemplates: {
    fill: 'Aus Vorlage ausfüllen',
    design: 'Entwurf und Prüfung',
    large: 'Größere Umsetzung',
    review: 'Codeprüfung und CI',
    routine: 'Routineumsetzung',
    small: 'Kleine Änderungen',
    explanation: 'Erklärung und Vorschläge',
    undo: 'Rückgängig',
  },
  actions: {
    back: 'Zurück',
    cancel: 'Abbrechen',
    close: 'Schließen',
    done: 'Fertig',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    save: 'Speichern',
  },
  common: {
    filters: 'Filter',
    refresh: 'Aktualisieren',
    cancel: 'Abbrechen',
    copy: 'Kopieren',
    copied: 'Kopiert',
    save: 'Speichern',
    close: 'Schließen',
    create: 'Erstellen',
    createNamed: 'Erstellen Sie „{{name}}“',
    creating: 'Erstellen…',
    noOptions: 'Keine Optionen',
    forbidden: 'Das ist Ihnen nicht gestattet.',
    loading: 'Wird geladen',
    notFound: 'Es existiert nicht mehr.',
    requestFailed: 'Die Anfrage ist fehlgeschlagen. Versuchen Sie es erneut.',
    retry: 'Erneut versuchen',
    secretKept: 'Festlegen – leer lassen, um es zu behalten',
  },
  status: { loading: 'Wird geladen' },
  unsavedChanges: {
    description: 'Ihre Eingaben wurden nicht übermittelt und gehen verloren.',
    discard: 'Verwerfen',
    keepEditing: 'Bearbeiten Sie weiter',
    title: 'Nicht gespeicherte Änderungen verwerfen?',
  },
  errors: {
    boundRunnerIncompatible:
      'Diese Laufzeitumgebung kann den ausgewählten Agent nicht ausführen. Wechseln Sie die Laufzeitumgebung, um fortzufahren.',
    CONFLICT:
      'Das hat sich inzwischen geändert. Laden Sie es neu und versuchen Sie es erneut.',
    REVISION_CONFLICT:
      'Das hat sich inzwischen geändert. Laden Sie es neu und versuchen Sie es erneut.',
    FORBIDDEN: 'Das ist Ihnen nicht gestattet.',
    AGENT_NOT_FOUND: 'Es existiert nicht mehr.',
    RUN_NOT_FOUND: 'Es existiert nicht mehr.',
    SKILL_NOT_FOUND: 'Es existiert nicht mehr.',
    SKILL_VERSION_NOT_FOUND: 'Es existiert nicht mehr.',
    CONVERSATION_NOT_FOUND: 'Es existiert nicht mehr.',
    RUNNER_NOT_FOUND: 'Es existiert nicht mehr.',
    VARIABLE_NOT_FOUND: 'Es existiert nicht mehr.',
    MODEL_SERVICE_NOT_FOUND: 'Es existiert nicht mehr.',
    SCOPE_NOT_FOUND: 'Es existiert nicht mehr.',
    INVALID_INPUT: 'Einige Werte sind ungültig.',
    SECRETS_KEY_MISSING:
      'Variablen können nicht gespeichert oder angezeigt werden: Der Server verfügt über keinen geheimen Schlüssel. Bitten Sie einen Administrator, „secrets.keys“ in der Anwendungskonfiguration festzulegen.',
    details: {
      AGENT_EXISTS: 'Für dieses Modell gibt es bereits einen Agenten.',
      AGENT_CHAT_LIMITED:
        'Der Standard-Agent des Teams muss für alle zugänglich sein.',
      AGENT_MANAGED: 'Diese Aktion ist für diesen Agenten nicht verfügbar.',
      CHAT_AGENT_UNAVAILABLE: 'Dieser Chat Agent ist nicht verfügbar.',
      EFFORT_UNSUPPORTED:
        'Dieser Agent unterstützt den gewählten Denkaufwand nicht. Wählen Sie einen anderen.',
      MODEL_KEY_REQUIRED:
        'Geben Sie den API-Schlüssel nach einer Änderung von Anbieter, Protokoll, Host oder Port erneut ein.',
      MODEL_UNAVAILABLE: 'Dieses Modell ist nicht verfügbar.',
      NO_CHAT_AGENT: 'Es gibt keinen Chat Agent, den Sie verwenden dürfen.',
      SERVICE_UNAVAILABLE:
        'Dieser Modelldienst existiert nicht oder ist deaktiviert.',
      NO_CHAT_MODEL: 'Es ist kein aktives Chatmodell eingerichtet.',
      SKILL_ARCHIVE_INVALID: 'Diese Datei ist kein lesbares ZIP-Archiv.',
      SKILL_FILE_MISSING:
        'Das Archiv enthält weder im Stammverzeichnis noch im einzigen obersten Ordner eine SKILL.md.',
      SKILL_TOO_LARGE: 'Der Skill überschreitet die zulässige Gesamtgröße.',
      SKILL_TOO_MANY_FILES: 'Der Skill enthält zu viele Dateien.',
      tooLarge: 'Eine Datei im Skill überschreitet die zulässige Größe.',
    },
    AGENT_TEAM_DEFAULT:
      'Dieser Agent ist der Team-Standard-Agent. Wählen Sie zuerst oben einen anderen Team-Standard.',
  },
  modelChecks: {
    timeout: 'Zeitüberschreitung bei der Anfrage',
    unreachable: 'Der Anbieter ist nicht erreichbar',
    httpStatus: 'Der Anbieter hat mit HTTP {{status}} geantwortet',
    noApiKey: 'Für den Dienst ist kein API-Schlüssel festgelegt',
    baseUrlRequired: 'Der Anbieter benötigt eine Basis-URL',
    invalidModelList: 'Die Modellliste des Anbieters ist kein gültiges JSON',
    badResponse: 'Die Antwort des Anbieters konnte nicht gelesen werden',
    noVector: 'Das Modell hat keinen Vektor zurückgegeben',
    wrongDimensions:
      'Das Modell hat Vektoren mit {{size}} statt {{dimensions}} Dimensionen zurückgegeben',
    providerUnavailable:
      'Der Anbieter „{{provider}}“ ist nicht verfügbar: Sein Plugin ist nicht installiert oder nicht aktiviert',
    kindUnsupported: '{{provider}} bietet keine Modelle dieser Art an',
    unexpected: 'Unbekannter Grund',
  },
  command: {
    copy: 'Kopierbefehl',
    copied: 'Kopiert',
    copyFailed:
      'Kopieren nicht möglich. Wählen Sie den Befehl aus und kopieren Sie ihn selbst.',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    unavailableNow: 'Derzeit nicht verfügbar',
    title: 'Agenten',
    display: {
      search: 'Suchmodelle oder Anbieter',
      select: 'Wählen Sie {{name}}',
      showDisabled: 'Deaktivierte anzeigen',
      hideDisabled: 'Deaktivierte ausblenden',
    },
    filterLabel: 'Agents anzeigen',
    filters: {
      all: 'Alle {{count}}',
      enabled: 'Aktiviert {{count}}',
      unreported: 'Kein Runner {{count}}',
      disabled: 'Deaktiviert',
      enabledOnly: 'Aktiviert',
    },
    loadFailed: 'Die Agents konnten nicht geladen werden',
    loadMore: 'Mehr laden',
    emptyTitle: 'Noch keine Agents',
    noneEnabled: 'Keine aktivierten Agents',
    noneEnabledHint:
      'Alle Agents sind deaktiviert. Wechseln Sie den Statusfilter, um sie zu sehen.',
    columns: {
      agent: 'Agent',
      goodAt: 'Gut darin',
      where: 'Wo es läuft',
      effort: 'Denkaufwand',
      state: 'Status',
      chatRoles: 'Wer darf chatten?',
    },
    where: {
      none: 'Kein Runner',
      team_one: '{{count}} Teamläufer',
      team_other: '{{count}} Teamläufer',
      personal_one: '{{count}} persönlicher Runner online',
      personal_other: '{{count}} persönliche Runner online',
      both: '{{team}} Team · {{personal}} persönlich',
      names: '{{names}}',
      noneOnline: 'Derzeit ist kein Runner online',
      personalOnly: 'Nur für Privatläufer',
      lastReported: 'Zuletzt gemeldet {{when}}',
    },
    state: {
      enabled: 'Aktiviert',
      disabled: 'Deaktiviert',
      unreported: 'Kein Runner',
    },
    effort: {
      default: 'Standardeinstellung des Tools',
      off: 'Aus',
      none: 'Aus',
      minimal: 'Minimal',
      low: 'Niedrig',
      medium: 'Mittel',
      high: 'Hoch',
      xhigh: 'Extra hoch',
      max: 'Max',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one: 'Online-Runner mit diesem Modell ({{count}}): {{names}}.',
      reportedBy_other:
        'Online-Runner mit diesem Modell ({{count}}): {{names}}.',
      noRunnerNow: 'Kein Runner, der es hat, ist jetzt online.',
      effortHint: 'Die Stufe, mit der der Agent Arbeit ausführt.',
      personalOnly:
        'Nur persönliche Laufzeitumgebungen haben ihn: Er übernimmt nur Arbeit, die ihre Besitzer starten.',
    },
    edit: {
      title: '{{name}} bearbeiten',
      enabled: 'Aktiviert',
      done: '{{name}} gespeichert',
      model: 'Modell',
    },
    available: {
      open: 'Agent hinzufügen',
      status: {
        available: 'Verfügbar',
        needsSetup: 'Einrichtung erforderlich',
        versionTooOld: 'Version zu alt',
        failed: 'Erkennung fehlgeschlagen',
      },
      setupUnknown:
        'Dieses Tool muss eingerichtet werden, aber wir kennen den Befehl dafür nicht.',
      upgradeAdvice:
        'Aktualisieren Sie das Tool und seinen ACP-Adapter auf der Laufzeitumgebung auf die neuesten Versionen und starten Sie die Erkennung erneut.',
      noDetail: 'Das Tool hat keine weiteren Details angegeben.',
      runners_one: '{{count}} Laufzeitumgebung',
      runners_other: '{{count}} Laufzeitumgebungen',
    },
    chatRoles: {
      label: 'Wer darf chatten?',
      everyone: 'Alle Mitglieder',
      roles: 'Bestimmte Rollen',
      placeholder: 'Rollen auswählen',
      hint: 'Mitglieder ohne eine dieser Rollen sehen diesen Agenten im Chatfenster nicht und können kein Gespräch mit ihm beginnen. Die Berechtigung zur Agentenverwaltung ändert daran nichts. Nur root kann mit allen Agenten chatten.',
      required: 'Wählen Sie mindestens eine Rolle aus.',
    },
    detail: {
      view: 'Ansehen',
      viewFor: '{{name}} anzeigen',
      readOnly:
        'Sie können diesen Agenten ansehen. Nur Personen mit Verwaltungsrechten für Agenten können ihn ändern.',
      unsaved: 'Ungespeicherte Änderungen',
      unsavedRisky:
        'Ungespeicherte Änderungen, einschließlich risikoreicher oder Systemaktionen',
      discard: 'Änderungen verwerfen',
      tabs: {
        basic: 'Grundeinstellungen',
        permissions: 'Aktionsberechtigungen',
        settings: 'Einstellungen',
        actions: 'Geschäftsaktionen',
        skills: 'Standardfähigkeiten',
        runs: 'Ausführungen',
      },
      actionsHint:
        'Alle Agenten haben dieselben Aktionen, die die Plugins der Anwendung festlegen. Ein Agent handelt nur, wo auch die Person, die ihn gestartet hat, handeln darf. Damit jemand etwas über einen Agenten tun kann, gewähren Sie es seiner Rolle unter',
      actionsRoles: 'Rollen und Berechtigungen',
      actionsHumanOnly: 'Nur Personen',
      actionsNone: 'Dieser Agent hat keine Geschäftsaktionen.',
      reachTitle: 'Vorschau für eine Person',
      reachPick: 'Person auswählen',
      reachHint:
        'Wählen Sie eine Person, um zu sehen, welche dieser Aktionen sie über diesen Agenten ausführen könnte.',
      reachUnavailable: 'Die Vorschau ist nicht verfügbar.',
      reachAll: '{{name}} könnte all dies über diesen Agenten tun.',
      reachNone:
        'Die Rollen von {{name}} gewähren keine dieser Aktionen; dieser Agent kann nichts für diese Person tun.',
      reachSome:
        'Durchgestrichen: den Rollen von {{name}} nicht gewährt. Gewähren unter',
      skillsHint:
        'Diese Standardfähigkeiten des Teams gelten für jeden Lauf aller Agenten. Sie können sie auf der Seite „Fähigkeiten“ ändern.',
      skillsNone: 'Noch keine Standardfähigkeiten für das Team.',
      skillsUnavailable:
        'Zum Anzeigen benötigen Sie Leserechte für Fähigkeiten.',
    },
    kinds: {
      all: 'Alle',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: 'Nach Typ filtern',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        'Beantwortet Fragen, fragt Daten ab und erledigt Geschäftsvorgänge im Rahmen Ihrer Berechtigungen. Keine Laufzeitumgebung nötig.',
      codingHint:
        'Liest und schreibt Projektdateien mit einem Coding-Tool, führt Befehle und Tests aus. Zuerst eine Laufzeitumgebung verbinden.',
    },
    search: 'Agents suchen',
    pageDescription:
      'Ein Chat Agent verbindet sich über den API-Schlüssel eines Modellanbieters; er beantwortet Fragen, fragt Daten ab und führt im Rahmen der Berechtigungen des Benutzers Geschäftsaktionen aus. Ein Coding Agent nutzt ein Coding-Tool auf einer Laufzeitumgebung; er liest und schreibt Dateien und führt Befehle und Tests im Projektverzeichnis aus.',
    goodAtHint:
      'Beschreiben Sie, wofür sich dieser Agent eignet und wofür nicht: Das wird bei der Auswahl eines Agents gelesen.',
    unusable: {
      modelUnavailable:
        'Im Modelldienst „{{service}}“ ist {{model}} nicht als Chatmodell ausgewählt. Wählen Sie es unter Modelldienste aus.',
      serviceOff:
        'Der Modelldienst „{{service}}“ ist deaktiviert. Aktivieren Sie ihn unter Modelldienste.',
      serviceNoKey:
        'Für den Modelldienst „{{service}}“ ist noch kein API-Schlüssel festgelegt.',
      serviceGone:
        'Der Modelldienst wurde gelöscht. Löschen Sie diesen Agent oder fügen Sie einen mit einem anderen Modell hinzu.',
    },
    source: {
      label: 'Quelle',
      gone: 'Modelldienst entfernt',
      serviceUnavailable: '{{service}} · nicht verfügbar',
      serviceOff: '{{service}} · deaktiviert',
      serviceNoKey: '{{service}} · kein API-Schlüssel',
      modelUnavailable: '{{service}} · nicht als Chatmodell ausgewählt',
      coding: '{{tool}} · {{where}}',
      service: 'Anbieter',
      tool: 'Coding-Tool',
      keySet: 'API-Schlüssel gesetzt',
      keyMissing: 'Kein API-Schlüssel',
      test: 'Verbindung testen',
      testOk: 'Verbindung funktioniert',
      testFailed: 'Verbindung fehlgeschlagen: {{message}}',
      readOnly:
        'Die Quelle kann nicht geändert werden: Für ein anderes Modell fügen Sie einen neuen Agent hinzu.',
      runners: 'Laufzeitumgebungen',
      chatSubtitle: 'Nutzt die {{service}}-API; braucht keine Laufzeitumgebung',
      codingSubtitle: 'Bereitgestellt von {{tool}} auf Laufzeitumgebungen',
    },
    effortModelDefault: 'Modellstandard',
    add: {
      title: 'Agent hinzufügen',
      type: 'Typ',
      models: 'Modelle',
      search: '{{count}} hinzufügbare Modelle durchsuchen',
      clearSearch: 'Suche leeren',
      noMatch: 'Kein Modell passt zu „{{query}}“.',
      connected: 'Verbunden',
      ready: 'Verfügbar',
      new: 'Neu',
      chosen: '{{count}} ausgewählt',
      total_one: '{{count}} insgesamt',
      total_other: '{{count}} insgesamt',
      addedCount_one: '{{count}} hinzugefügt',
      addedCount_other: '{{count}} hinzugefügt',
      allAdded: 'Alle hinzugefügt',
      allAddedService:
        'Alle Modelle dieses Dienstes haben einen aktivierten Agenten',
      allAddedTool: 'Alle Modelle dieses Tools haben einen aktivierten Agenten',
      addedAs: 'Hinzugefügt als',
      addedTag: 'Hinzugefügt',
      addedCountDisabled: '{{count}} hinzugefügt ({{disabled}} deaktiviert)',
      disabledTag: 'Deaktiviert',
      existingAgent: 'Vorhandener Agent:',
      existingDisabled: ' (deaktiviert)',
      willEnable: 'Wird aktiviert:',
      keepSettings: ', Einstellungen bleiben erhalten',
      autoAdded: 'Automatisch hinzugefügt',
      lockedHint: 'Bereits hinzugefügt; kann hier nicht entfernt werden.',
      matches_one: '{{count}} Treffer',
      matches_other: '{{count}} Treffer',
      fromService: 'Modelle aus diesem Dienst',
      fromTool: 'Modelle aus diesem Tool, wie Laufzeitumgebungen sie erkennen',
      testConnection: 'Verbindung testen',
      connectionOk: 'Die Verbindung funktioniert.',
      connectionFailed: 'Verbindung fehlgeschlagen: {{message}}',
      editService: 'In Modelldienste bearbeiten',
      viewRuntimes: 'Laufzeitumgebungen anzeigen',
      selectAll: 'Alle hinzufügbaren auswählen',
      selectNone: 'Auswahl aufheben',
      goodAt: 'Stark in: {{text}}',
      tags: { webSearch: 'Websuche' },
      showMore: '{{count}} weitere anzeigen',
      orSearch: 'oder oben suchen',
      notOfferedNow:
        'Keine Laufzeitumgebung bietet es mehr an, daher blieb es unverändert.',
      noMatchAsk:
        'Kein Modell passt zu „{{query}}“. Für ein Modell, das in der Liste fehlt, bitten Sie einen Administrator, es unter Modelldienste hinzuzufügen.',
      noModels:
        'Keine Modelle abgerufen: Dieser Anbieter listet seine Modelle eventuell nicht auf. Fügen Sie sie per Modell-ID hinzu.',
      byId: {
        open: '+ Per Modell-ID hinzufügen',
        openHint:
          'Für ein Modell, das in der Liste fehlt: ein neues oder eines auf einem Proxy oder einer privaten Bereitstellung',
        title: 'Per Modell-ID zu {{title}} hinzufügen',
        placeholder: 'Etwa deepseek-r2-preview',
        add: 'Hinzufügen',
        hint: 'Die Modell-ID aus der API des Anbieters, Groß- und Kleinschreibung beachten. Ausgewählt wird sie beim Hinzufügen zu den Modellen dieses Dienstes.',
        empty: 'Geben Sie eine Modell-ID ein.',
        added:
          '{{title}} hat dieses Modell bereits, hinzugefügt als {{agent}}.',
        listed:
          '{{title}} hat dieses Modell bereits; es ist in der Liste ausgewählt.',
        done: '{{id}} für {{title}} ausgewählt. Das Modell wird dem Dienst hinzugefügt, sobald Sie den Agenten hinzufügen.',
        tag: 'Per ID hinzugefügt',
        remove: 'Entfernen',
        onSubmit:
          'Kommt beim Hinzufügen zu den Modellen von {{title}}, mit einem Agent',
        off: 'Ohne Auswahl wird es diesem Dienst nicht hinzugefügt',
        noMatch: 'Kein Modell passt zu „{{query}}“. Per Modell-ID hinzufügen:',
        addTo: '+ {{id}} zu {{title}} hinzufügen',
        count: ' ({{n}} per ID)',
      },
      unavailable: {
        keyMissing: 'Kein API-Schlüssel',
        disabled: 'Deaktiviert',
      },
      why: {
        keyMissing:
          'Kein API-Schlüssel: verbinden Sie ihn, um die Modelle unten hinzuzufügen.',
        disabled:
          'Dieser Dienst ist deaktiviert. Aktivieren Sie ihn, um die Modelle unten hinzuzufügen.',
        signIn:
          'Dieses Tool ist noch nicht angemeldet: melden Sie sich an, um die Modelle unten hinzuzufügen.',
        setup:
          'Dieses Tool ist noch nicht eingerichtet: richten Sie es ein, um die Modelle unten hinzuzufügen.',
        tooOld:
          'Die Version dieses Tools ist zu alt: aktualisieren Sie es, um die Modelle unten hinzuzufügen.',
        failed:
          'Dieses Tool konnte nicht geprüft werden: beheben Sie das Problem unten und prüfen Sie erneut.',
      },
      fix: {
        checkingOn: 'Erneute Erkennung auf {{names}} …',
        detected: '{{title}} wurde erneut erkannt.',
        stillUnavailable: '{{title}} ist noch nicht nutzbar: {{reason}}.',
        askOwner:
          'Bitten Sie den Eigentümer der Laufzeitumgebung, erneut zu erkennen.',
        keyPlaceholder: 'API-Schlüssel von {{title}} einfügen',
        saveKey: 'Speichern und verbinden',
        connectFailed:
          'Verbindung fehlgeschlagen: {{message}}. Es wurde nichts gespeichert.',
        enable: 'Einschalten',
        runOnRuntime:
          'Führen Sie dies auf der Laufzeitumgebung aus und prüfen Sie dann erneut:',
        recheck: 'Erneut prüfen',
      },
      fixed: {
        ready: '{{title}} ist jetzt verfügbar.',
        connected: '{{title}} ist verbunden: {{count}} Chat-Modelle gefunden.',
        enabled: '{{title}} ist aktiviert.',
      },
      askAdminFix: 'Bitten Sie einen Administrator, dies zu beheben.',
      addService: '+ Modelldienst hinzufügen',
      addServiceHint: 'Nicht das gewünschte Modell?',
      addRuntime: '+ Laufzeitumgebung hinzufügen',
      addRuntimeHint: 'Ein anderes Coding-Tool oder ein anderer Rechner?',
      firstStep: 'Hier beginnen',
      askAdminService:
        'Noch kein nutzbarer Modelldienst. Bitten Sie einen Administrator, einen hinzuzufügen.',
      askAdminRuntime:
        'Noch keine nutzbare Laufzeitumgebung. Bitten Sie einen Administrator, eine hinzuzufügen.',
      unreachable: {
        title: '„{{title}}“ ist nicht erreichbar',
        hint: 'Der Anwendungsserver hat keine Antwort erhalten, der API-Schlüssel wurde daher nicht geprüft. Prüfen Sie Netzwerk oder Proxy des Servers oder die Base URL und versuchen Sie es erneut. Es wurde nichts gespeichert.',
        detail: 'Details: {{message}}',
      },
      serviceForm: {
        addedById:
          'Modelldienst {{title}} über {{id}} hinzugefügt; es ist unten ausgewählt.',
        byIdLabel:
          'Listet der Anbieter keine Modelle? Mit einer Modell-ID verbinden',
        connectById: 'Mit diesem Modell verbinden',
        byIdHint:
          'Das Modell bekommt mit diesem Schlüssel eine kurze Frage; gespeichert wird nur, wenn es antwortet.',
        addedNoModels:
          'Modelldienst {{title}} hinzugefügt. Es wurden keine Chatmodelle gefunden. Fügen Sie ein Chatmodell per ID hinzu.',
        intro:
          'Noch kein Modelldienst. Ein Chat Agent antwortet über die API eines Modelldienstes: Wählen Sie einen Anbieter und fügen Sie seinen API-Schlüssel ein; sobald die Verbindung steht, erscheinen seine Chat-Modelle in dieser Liste.',
        provider: 'Anbieter',
        apiKey: 'API-Schlüssel',
        keyPlaceholder: 'API-Schlüssel einfügen',
        baseUrl: 'Base URL',
        baseUrlHint:
          'Leer lassen, um {{url}} zu verwenden. Für einen Proxy oder eine private Bereitstellung.',
        baseUrlRequired:
          'Die API-Adresse des Anbieters, beginnend mit http:// oder https://.',
        customUrl: 'Eigene Base URL (Proxy oder private Bereitstellung)',
        connect: 'Verbinden und Modelle abrufen',
        connecting: 'Verbindung wird hergestellt und Modelle werden abgerufen…',
        savedAs:
          'Der Dienst wird als „{{title}}“ gespeichert und aktiviert. Namen und weitere Einstellungen ändern Sie unter „Modelldienste“.',
        failed:
          'Verbindung fehlgeschlagen: {{message}}. Es wurde nichts gespeichert.',
        added:
          'Modelldienst {{title}} hinzugefügt: {{count}} Chat-Modelle gefunden.',
      },
      runtime: {
        fixHint: 'Sobald das behoben ist, erscheinen die Modelle in der Liste.',
        joinedNoneFix:
          '{{name}} verbunden · beheben Sie {{needs}}, um die Modelle hinzuzufügen',
        signIn: 'Anmeldung nötig',
        intro:
          'Noch keine Laufzeitumgebung. Eine Laufzeitumgebung ist ein Computer oder Server mit installierten Coding-Tools, auf dem Coding Agents Dateien lesen und schreiben und Befehle ausführen.',
        chooseTitle: 'Coding-Tools und Nutzungsbereich',
        slotsSummary: 'bis zu {{slots}} gleichzeitig',
        moreTools: '{{count}} weitere…',
        change: 'Ändern',
        installTitle: 'Auf diesem Rechner installieren',
        installLocked: 'Wird angezeigt, sobald der Befehl erzeugt ist',
        installDone: 'Installationsbefehl ausgeführt',
        orRun: 'Oder führen Sie dies auf diesem Rechner aus:',
        waitTitle: 'Warten auf die Verbindung',
        resultTitle: 'Verbindungsergebnis',
        waiting: 'Warten, bis sich die Laufzeitumgebung verbindet…',
        checking: '{{name}} ist verbunden; Coding-Tools werden geprüft…',
        closeHint:
          'Sie können dieses Fenster schließen: Sobald sich die Laufzeitumgebung verbindet, erscheint sie auf der Seite Laufzeitumgebungen, und ihre Modelle stehen beim nächsten Öffnen in dieser Liste.',
        found_one: '{{name}} ist verbunden: {{count}} Coding-Tool gefunden.',
        found_other: '{{name}} ist verbunden: {{count}} Coding-Tools gefunden.',
        newTool_one: 'Neues Tool · {{count}} Modell',
        newTool_other: 'Neues Tool · {{count}} Modelle',
        known: 'Bereits aufgeführt · Laufzeitumgebungen {{from}} → {{to}}',
        othersWork: 'Andere Laufzeitumgebungen funktionieren weiterhin',
        runOn: 'Führen Sie dies auf {{name}} aus:',
        readyHint: 'Ihre Modelle können jetzt hinzugefügt werden.',
        loginHint: 'Nach der Anmeldung erscheinen seine Modelle in der Liste.',
        goToModels: 'Modelle wählen →',
        later: 'Später',
        noneFound:
          '{{name}} ist verbunden, aber keines von {{tools}} wurde gefunden.',
        noneHint:
          'Stellen Sie auf diesem Rechner sicher, dass die Tools installiert sind und sich direkt in einem Terminal ausführen lassen (im PATH), und prüfen Sie dann erneut. Oder gehen Sie zurück und wählen Sie andere Tools.',
        chooseAgain: 'Andere Tools wählen',
        joined: '{{name}} beigetreten · {{ready}} hinzufügbar',
        joinedSome:
          '{{name}} verbunden · {{ready}} kann hinzugefügt werden, {{needs}} braucht Aufmerksamkeit',
        joinedNone:
          '{{name}} beigetreten · melden Sie sich an, um seine Modelle hinzuzufügen',
      },
      defaults: {
        title: 'Mit Standardeinstellungen hinzufügen',
        later: 'Später in den Einstellungen des Agents änderbar',
        labels: {
          name: 'Name',
          goodAt: 'Stärken',
          effort: 'Denkaufwand',
          audience: 'Wer chatten darf',
          actionScope: 'Aktionsberechtigungen',
          webSearch: 'Websuche',
          permission: 'Berechtigungen',
          where: 'Wo er läuft',
          state: 'Status',
        },
        chat: {
          name: '„Dienst · Modell“, z. B. DeepSeek · DeepSeek V4 Pro',
          goodAt: 'Der Vorschlag oder leer, wenn es keinen gibt',
          effort: 'Modellstandard',
          audience: 'Alle Mitglieder',
          actionScope: 'Aktuellem Benutzer folgen (nur Geschäftsaktionen)',
          webSearch: 'Ein für Modelle, die im Web suchen können',
          state: 'Sofort aktiviert',
        },
        coding: {
          name: '„Tool · Modell“, z. B. Claude · Sonnet 5.5',
          goodAt: 'Der Vorschlag oder leer, wenn es keinen gibt',
          permission: 'Code bearbeiten',
          effort: 'Modellstandard',
          where: 'Beliebige verfügbare Laufzeitumgebung',
          audience: 'Alle Mitglieder',
          actionScope: 'Aktuellem Benutzer folgen (nur Geschäftsaktionen)',
          state: 'Sofort aktiviert',
        },
      },
      hint: 'Modelle ankreuzen: Aus jedem wird ein Agent.',
      hintNoService: 'Zuerst einen Modelldienst hinzufügen',
      hintNoRuntime: 'Zuerst eine Laufzeitumgebung verbinden',
      selected_one: '{{count}} ausgewählt',
      selected_other: '{{count}} ausgewählt',
      submit: 'Hinzufügen',
      submitCount_one: '{{count}} hinzufügen',
      submitCount_other: '{{count}} hinzufügen',
      done_one: '{{count}} Agent hinzugefügt.',
      done_other: '{{count}} Agents hinzugefügt.',
      goChat: 'Jetzt chatten',
      partial:
        '{{succeeded}} hinzugefügt, {{failed}} konnten nicht hinzugefügt werden.',
      selectedEnable:
        '{{count}} ausgewählt: {{enable}} deaktivierte aktivieren',
      selectedMixed:
        '{{count}} ausgewählt: {{create}} neu, {{enable}} deaktivierte aktivieren',
      submitEnable: '{{count}} aktivieren',
      submitMixed: '{{create}} hinzufügen, {{enable}} aktivieren',
      doneEnable_one: '{{count}} Agent aktiviert.',
      doneEnable_other: '{{count}} Agents aktiviert.',
      doneMixed: '{{create}} hinzugefügt und {{enable}} Agents aktiviert.',
      serviceManageRequired:
        'Für ein Modell, das der Dienst noch nicht anbietet, ist die Berechtigung zum Verwalten von Modelldiensten nötig.',
    },
    menu: {
      label: 'Aktionen',
      actionsFor: 'Aktionen für {{name}}',
      enable: 'Aktivieren',
      disable: 'Deaktivieren',
      enabled: '{{name}} wurde aktiviert',
      disabled: '{{name}} wurde deaktiviert',
      statusHint:
        'Sie können diesen Agenten auch über sein Menü in der Liste aktivieren oder deaktivieren.',
    },
    settings: {
      name: 'Name',
      capabilities: 'Fähigkeiten',
      webSearch: 'Websuche',
      webSearchHint: 'Darf beim Antworten im Web suchen',
      webSearchUnsupported: 'Dieses Modell kann nicht im Web suchen',
      sandbox: 'Sandbox',
      sandboxHint:
        'Immer an: führt Skripte aus und verarbeitet Dateien in einer isolierten Umgebung, mit den Standard-Skills.',
      permission: 'Berechtigungen',
      permissions: {
        plan: 'Lesen und planen',
        acceptEdits: 'Code ändern',
        bypass: 'Uneingeschränkt',
      },
      permissionHints: {
        plan: '„Lesen und planen“: liest den Code und plant; ändert keine Datei.',
        acceptEdits:
          '„Code ändern“: ändert Dateien im Arbeitsverzeichnis; Befehle folgen der lokalen Richtlinie der Laufzeitumgebung.',
        bypass:
          '„Uneingeschränkt“: führt jeden Befehl ohne Nachfrage aus, innerhalb der lokalen Richtlinie der Laufzeitumgebung.',
      },
      actionsNote:
        'Geschäftsaktionen richten sich nach den Berechtigungen der chattenden Person unter',
      rolesLink: 'Rollen & Berechtigungen',
      skillsNote: '; Skills sind die globalen',
      skillsLink: 'Standard-Skills',
      delete: 'Löschen',
      deleteTitle: '{{name}} löschen?',
      deleteDescription:
        'Diese Aktion kann nicht rückgängig gemacht werden. Das Modell kann über „Agent hinzufügen“ erneut hinzugefügt werden. Wenn Sie den Agenten nur vorübergehend nicht nutzen möchten, deaktivieren Sie ihn.',
      deleted: '{{name}} gelöscht',
      nameRequired: 'Geben Sie einen Namen ein.',
    },
    teamDefault: {
      label: 'Standardagent des Teams',
      none: 'Keiner (der erste verfügbare Chat Agent)',
      hint: 'Neue Gespräche nutzen diesen Agenten, wenn weder eine aktuelle oder gemerkte Auswahl noch ein persönlicher Standard vorliegt. Als Teamstandard sind nur aktive Agenten zulässig, mit denen alle Mitglieder chatten dürfen.',
      saved: 'Standardagent des Teams gespeichert',
      badge: 'Team-Standard',
      stale: 'Nicht mehr zulässig',
      loadFailed: 'Der Team-Standard-Agent konnte nicht geladen werden',
    },
    clearFilters: 'Filter zurücksetzen',
    emptyDescription:
      'Fügen Sie einen Chat Agent aus einem Modelldienst oder einen Coding Agent aus einem von einer Laufzeitumgebung gemeldeten Coding-Werkzeug hinzu.',
    emptyReadOnly:
      'Es wurde noch kein Agent hinzugefügt. Bitten Sie einen Administrator darum.',
    noMatch: 'Kein Agent entspricht der Suche oder den Filtern.',
  },
  agentSkills: {
    title: 'Skills',
    description:
      'Handbücher, die der Agent liest, wenn eine Aufgabe mit ihrer Beschreibung übereinstimmt. Wird vor jedem Lauf in seinem Arbeitsverzeichnis abgelegt.',
    manage: 'Fähigkeiten verwalten',
    placeholder: 'Fertigkeiten auswählen',
    empty: 'Noch keine Fähigkeiten.',
    save: 'Fähigkeiten speichern',
    descriptionOnline:
      'Handbücher, die der Agent liest, wenn eine Aufgabe mit ihrer Beschreibung übereinstimmt, in einer schreibgeschützten Sandbox auf dem Server.',
  },
  brief: {
    preview: 'Vorschau der vollständigen Eingabeaufforderung',
    previewTitle: 'Vorschau der vollständigen Eingabeaufforderung',
    previewDescription:
      'Was für ein Lauf dieses Agent würde jetzt zu einem erfundenen Thema geschickt werden. Es steht nichts in der Warteschlange.',
    scenario: 'Szenario',
    sample:
      'Zu einem erfundenen Thema: {{subject}}. Mit [Beispiel] gekennzeichnete Werte sind erfunden.',
    previewFailed:
      'Die vollständige Eingabeaufforderung konnte nicht gerendert werden.',
    system: 'Systemaufforderung',
    showAs: 'Anzeigen als',
    rendered: 'Gerendert',
    raw: 'Roh',
    platform: 'Plattformregeln und Aufgabe · ca. {{size}} Zeichen (Englisch)',
    platformNote:
      'Plattformregeln werden auf Englisch gesendet; Der Agent antwortet weiterhin in Ihrer Sprache.',
    agentPrompt: 'Agentenaufforderung (von Ihnen geschrieben)',
    noAgentPrompt:
      'Dieser Agent verfügt über keine eigene Eingabeaufforderung.',
    firstMessage: 'Erste Nachricht',
    empty: 'Leer',
    previewPlaceholders:
      'Die Anmerkungen in Klammern zur Laufzeitumgebung werden von der Laufzeitumgebung ausgefüllt, die sie ausführt: ihre Arbeitsverzeichnisse und die Initialisierungsaufforderungen der gerade vorbereiteten Verzeichnisse.',
    placeholders:
      'Die {{runner.…}}-Platzhalter werden von der Laufzeitumgebung ausgefüllt, die sie ausführt: ihre Arbeitsverzeichnisse und die Initialisierungsaufforderungen der gerade vorbereiteten Verzeichnisse.',
    layers: {
      system: 'Regeln',
      task: 'Aufgabe',
      context: 'Kontext',
      agent: 'Agent-Eingabeaufforderung',
      turn: 'Erste Runde',
    },
  },
  envVars: {
    title: 'Umgebungsvariablen',
    description:
      'Wird bei jedem Lauf an das Codierungstool übergeben und in Laufaufzeichnungen maskiert; Werte werden nach dem Speichern nicht mehr angezeigt. Jeder, der einen Shared Agent nutzt, kann diese Werte auf seinem eigenen Computer erhalten; Markieren Sie Geheimnisse mit hohem Risiko als „Nur Team-Laufzeitumgebungen“.',
    add: 'Variable hinzufügen',
    addTitle: 'Umgebungsvariable hinzufügen',
    editTitle: '{{name}} ersetzen',
    writeOnly:
      'Der Wert wird verschlüsselt gespeichert und ersetzt den vorherigen Wert.',
    name: 'Name',
    nameHint: 'Großbuchstaben, Ziffern und Unterstriche.',
    value: 'Wert',
    valueTooLong: 'Der Wert ist größer als 8 KB.',
    keepValueHint: 'Lassen Sie es leer, um den aktuellen Wert beizubehalten.',
    teamRunnersOnly: 'Nur Teamlaufzeiten',
    teamRunnersOnlyHint:
      'Ohne sie sendet ein Lauf den Wert an die Laufzeitumgebung, die ihn annimmt, einschließlich der persönlichen Laufzeitumgebung aller Personen, die den Agent verwenden. Damit benötigt nur eine Teamlaufzeit Läufe, die diese Variable erhalten.',
    teamRunnersOnlyBadge: 'Nur Teamlaufzeiten',
    fromRunner: 'Aus der Laufzeitumgebung übernehmen',
    fromRunnerHint:
      'Hier wird kein Wert gespeichert: Die Laufzeitumgebung, die einen Lauf durchführt, stellt ihn von ihrer eigenen Maschine bereit, wird dort mit {{command}} gesetzt oder mit `--pass-env` übergeben. Eine Laufzeitumgebung, die dies nicht bereitstellt, schlägt die Ausführung fehl, bevor sie gestartet wird.',
    fromRunnerBadge: 'Aus der Laufzeitumgebung',
    valueRequired:
      'Geben Sie einen Wert ein oder übernehmen Sie ihn weiterhin aus der Laufzeitumgebung.',
    empty: 'Keine Umgebungsvariablen.',
    scope: 'Geltungsbereich',
    updated: 'Aktualisiert',
    actionsHead: 'Aktionen',
    edit: 'Wert ersetzen',
    actions: 'Aktionen für {{name}}',
    accessLog: 'Zugriffsprotokoll',
    accessLogAll: 'Sehen Sie sich das vollständige Zugriffsprotokoll an',
    accessLogOf: 'Zugriffsprotokoll von {{name}}',
    accessLogDescription:
      'Wer hat die Variablen wann angesehen, gesetzt oder gelöscht und welche Läufe haben sie erhalten?',
    delete: 'Löschen',
    deleteTitle: '{{name}} löschen?',
    deleteDescription: 'Läufe danach empfangen die Variable nicht mehr.',
    deleteConfirm: 'Löschen',
    deleted: '{{name}} gelöscht.',
    saved: '{{name}} gespeichert.',
    updatedBy: '{{name}} · {{time}}',
    reveal: 'Werte offenbaren',
    revealTitle: 'Werte verraten?',
    revealAudit:
      'Die Offenlegung wird im Zugriffsprotokoll mit Ihrem Namen und der Uhrzeit protokolliert.',
    revealedTitle: 'Variablenwerte',
    revealedNote:
      'Diese Offenbarung wurde aufgezeichnet. Schließen Sie es, wenn Sie fertig sind.',
    runner: 'Laufzeitumgebung {{id}}',
    auditsEmpty: 'Noch nichts aufgezeichnet.',
    auditAction: {
      reveal: 'enthüllt',
      set: 'eingestellt',
      delete: 'gelöscht',
      deliver: 'für einen Lauf erhalten',
    },
    nameProblems: {
      required: 'Geben Sie einen Namen ein.',
      pattern:
        'Verwenden Sie nur Großbuchstaben, Ziffern und Unterstriche und beginnen Sie nicht mit einer Ziffer.',
      reserved: 'Dieser Name ist reserviert.',
      duplicate:
        'Eine Variable mit diesem Namen existiert bereits; bearbeiten Sie stattdessen diese.',
    },
  },
  scopeVariables: {
    title: 'Variablen und Geheimnisse',
    description:
      'Wird jedem hier tätigen Agent gegeben. Spezifischere Variablen (die eines Arbeitsverzeichnisses, dann die des Agent) überzeugen diese.',
  },
  scopes: { workdir: 'Arbeitsverzeichnis' },
  subjects: { conversation: 'Gespräch', consultation: 'Konsultation' },
  usage: {
    refreshFailed:
      'Die Nutzung konnte nicht aktualisiert werden. Die Zahlen unten stammen vom letzten erfolgreichen Laden.',
    legacyChat: {
      title: 'Chat-Unterhaltungen vor dem Upgrade',
      description:
        'Erfasst, bevor Unterhaltungen von Chat Agents mit den Läufen oben gezählt wurden; sie lassen sich daher nur nach Datum und Modell lesen, ohne Agent, Person oder Unterhaltung.',
      turns: 'Runden',
      origins: {
        panel: 'Chat-Bereich',
        scope: 'Assistent der Anwendung',
        entry: 'Anderer Einstieg',
      },
    },
    export: {
      label: 'Exportieren',
      csv: 'CSV',
      json: 'JSON',
      durationMs: 'Dauer (ms)',
      reasoning: 'Reasoning',
    },
    kpi: {
      label: 'Kennzahlen',
      cost: 'Geschätzte Kosten',
      coverage: '{{priced}} von {{total}} Läufen mit Preis',
      runs: 'Läufe und Runden',
      duration: 'Arbeitszeit {{duration}}',
      tokens: 'Tokens',
      cacheHit: 'Cache-Trefferquote {{rate}}',
      other: 'Sonstige Modellnutzung',
      calls: 'Aufrufe: {{count}}',
    },
    agentDeleted: 'Gelöscht',
    builtinChat: 'Chat ohne Agent',
    otherUse: {
      refreshFailed:
        'Die sonstige Modellnutzung konnte nicht aktualisiert werden. Die Zahlen unten stammen vom letzten erfolgreichen Laden.',
      sources: {
        knowledgeIndexing: 'Indexierung der Wissensdatenbank',
        knowledgeSearch: 'Suche in der Wissensdatenbank',
        webSearch: 'Websuche',
      },
      unpricedNote:
        'Einige dieser Modelle haben noch keinen Preis, daher stehen ihre Kosten auf „—“.',
      loadFailed: 'Die sonstige Modellnutzung konnte nicht geladen werden',
      title: 'Andere Modellverwendung',
      description:
        'Modellaufrufe der Anwendung selbst außerhalb der Agenten, etwa zum Indexieren und Durchsuchen der Wissensdatenbank.',
      purpose: 'Verwendung',
      source: 'Gefragt von',
      model: 'Modell',
      calls: 'Anrufe',
      units: 'Artikel',
      purposes: {
        embedding: 'Embeddings',
        rerank: 'Neue Rangfolge',
        text: 'Texterzeugung',
      },
    },
    title: 'Verwendung',
    description:
      'Was Unterhaltungen von Chat Agents und Läufe von Coding Agents verbraucht haben und was sie zu den aktuellen Modellpreisen kosten.',
    loadFailed: 'Die Nutzung konnte nicht geladen werden',
    groupBy: 'Gruppieren nach',
    groupByValue: 'Gruppierung nach {{group}}',
    empty: 'Keine Nutzung in diesem Zeitraum',
    emptyHint:
      'Wählen Sie einen längeren Zeitraum, um die frühere Nutzung zu sehen.',
    noMatch: 'In diesem Zeitraum entspricht keine Nutzung den Filtern.',
    total: 'Insgesamt',
    noGroup: 'Keine',
    unknown: 'Unbekannt',
    onlineTool: 'Chat Agent (Modelldienst)',
    setPrices: 'Preise festlegen',
    chart: {
      title: 'Tagestrend',
      loadFailed: 'Das Diagramm konnte nicht geladen werden',
      metric: 'Anzeigen',
      cost: 'Kosten',
      tokens: 'Token',
      total: 'Insgesamt',
      other: 'Sonstiges',
    },
    pricedNote:
      'Die Kosten decken {{priced}} von {{total}} Läufen; für diese Modelle gibt es noch keinen Preis: {{models}}.',
    filters: {
      reset: 'Filter zurücksetzen',
      allTypes: 'Alle Agententypen',
      agentType: 'Agententyp',
      allGroups: 'Alle: {{group}}',
      agent: 'Agent',
      allAgents: 'Alle Agents',
      person: 'Geweckt von',
      allPeople: 'Alle',
      range: 'Datumsbereich',
      presets: 'Schnelle Reichweiten',
    },
    presets: {
      last7: 'Letzte 7 Tage',
      last30: 'Letzte 30 Tage',
      thisMonth: 'Diesen Monat',
      lastMonth: 'Letzten Monat',
      last90: 'Letzte 90 Tage',
    },
    groups: {
      agent: 'Agent',
      person: 'Geweckt von',
      group: 'Gruppe',
      subject: 'Betreff',
      day: 'Tag',
      model: 'Modell',
      tool: 'Quelle',
      type: 'Agententyp',
    },
    columns: {
      runs: 'Ausführungen',
      duration: 'Dauer',
      input: 'Eingabe',
      output: 'Ausgabe',
      cacheRead: 'Cache gelesen',
      cacheWrite: 'Cache-Schreiben',
      cost: 'Geschätzte Kosten',
    },
    tabs: { usage: 'Nutzung', prices: 'Preise' },
  },
  defaultSkills: {
    title: 'Standardfähigkeiten',
    description:
      'Jeder hier tätige Agent verfügt ebenfalls über diese Fähigkeiten.',
    save: 'Fähigkeiten speichern',
    saved: 'Standardfähigkeiten gespeichert.',
  },
  runs: {
    title: 'Ausführungsprotokoll',
    empty: 'Noch keine Läufe.',
    loadFailed: 'Das Ausführungsprotokoll konnte nicht geladen werden',
    unknownAgent: 'Agent',
    attempt: 'Versuch {{attempt}} von {{max}}',
    viewTranscript: 'Transkript anzeigen',
    transcriptTitle: 'Protokoll der Ausführung',
    viewAll: 'Alle anzeigen {{count}}',
    allTitle: 'Alle Läufe ({{count}})',
    filters: {
      agent: 'Agent',
      status: 'Status',
      allAgents: 'Alle Agents',
      allStatuses: 'Alle Status',
    },
    noMatch: 'Keine Läufe entsprechen diesen Filtern.',
    cancel: 'Stoppen',
    stopping: 'Anhalten…',
    cancelTitle: 'Diesen Lauf stoppen?',
    cancelDescription:
      '{{name}} wird gestoppt. Was es bereits verändert hat, bleibt bestehen.',
    cancelRequested: 'Stopp angefordert',
    retry: 'Erneut versuchen',
    retried: 'Ausführung erneut in der Warteschlange',
    viewBrief: 'Vollständige Eingabeaufforderung anzeigen',
    briefTitle: 'Vollständige Eingabeaufforderung',
    briefDescription:
      'Die Anweisungen, die der Agent bei der letzten Übernahme dieses Laufs erhalten hat.',
    briefOf: 'Versuch {{attempt}}, beanspruchte {{time}}',
    briefUnavailable:
      'Für diesen Lauf ist keine vollständige Eingabeaufforderung verfügbar.',
    processDataCleared:
      'Laufprozessdaten wurden gemäß der Aufbewahrungsrichtlinie gelöscht.',
    briefFailed:
      'Die vollständige Eingabeaufforderung konnte nicht geladen werden',
    workspaceReset: {
      button: 'Arbeitsverzeichnis bereinigen',
      title: 'Arbeitsverzeichnis bereinigen?',
      description:
        'Der nächste Lauf beginnt mit einem neuen Checkout und erhält erneut die Initialisierungsaufforderungen. Änderungen, die nicht gepusht wurden, gehen in dieser Laufzeitumgebung verloren. Ein vor Ort verwendetes Verzeichnis wird niemals gelöscht.',
      confirm: 'Sauber',
      done: 'Der nächste Lauf beginnt mit einer neuen Kasse.',
    },
    stateChanged:
      'Der Lauf hat seinen Status geändert. Das Protokoll wurde aktualisiert.',
    status: {
      queued: 'In der Warteschlange',
      dispatched: 'Abgeschickt',
      running: 'Wird ausgeführt',
      completed: 'Runde beendet',
      failed: 'Fehlgeschlagen',
      cancelled: 'Abgebrochen',
      cancelling: 'Anhalten',
    },
    trigger: {
      retry: 'Erneut versuchen',
      message: 'Nachricht',
      consultation: 'Konsultation',
    },
    activity: {
      queued: '{{name}} wurde in die Warteschlange gestellt',
      dispatched: '{{name}} startet',
      running: '{{name}} hat begonnen zu arbeiten',
      completed: '{{name}} beendete seinen Zug',
      failed: '{{name}} ist fehlgeschlagen',
      cancelled: '{{name}} wurde gestoppt',
    },
    live: {
      working: '{{name}} funktioniert',
      workingFor: '{{name}} funktioniert · {{minutes}} min',
      queued: '{{name}} steht in der Warteschlange',
    },
  },
  transcript: {
    title: 'Protokoll der Ausführung',
    notFound: 'Dieser Lauf existiert nicht.',
    waiting: 'Warten auf den Start des Agent…',
    empty: 'Bei diesem Lauf wurden keine Ereignisse aufgezeichnet.',
    fetchFailed:
      'Neue Ereignisse können nicht abgerufen werden. Erneuter Versuch…',
    expand: 'Alle anzeigen',
    truncated:
      'Kurzfassung: Der vollständige Text war zu lang, um ihn aufzubewahren.',
    summary_one: 'Erstellt {{created}} · {{count}} Ereignis',
    summary_other: 'Erstellt {{created}} · {{count}} Ereignisse',
    took: 'nahm {{duration}}',
    pendingInputs_one: '{{count}} Kommentar wartet auf den Agent',
    pendingInputs_other: '{{count}} Kommentare warten auf den Agent',
    inputDelivered_one: 'An den Agent geliefert',
    inputDelivered_other: '{{count}} Eingaben an den Agent übermittelt',
    tokens: '{{input}} Tokens ein, {{output}} aus',
    kinds: {
      text: 'Agent',
      thinking: 'Denken',
      toolUse: 'Werkzeug',
      toolResult: 'Ergebnis',
      allowed: 'Erlaubt',
      denied: 'Abgelehnt',
      input: 'Eingabe',
      checkout: 'Checkout',
      status: 'Status',
      error: 'Fehler',
      usage: 'Verwendung',
    },
  },
  failures: {
    runnerUpgrade:
      'Unterbrochen wegen einer Aktualisierung der Ausführungsmaschine; Der Lauf wird fortgesetzt.',
    runnerDiskFull:
      'Auf dem Ausführungscomputer war nicht mehr genügend Speicherplatz vorhanden.',
    runnerOfflineBeforeStart:
      'Die Laufzeitumgebung ging offline, bevor der Lauf gestartet wurde.',
    runnerOffline: 'Die Laufzeitumgebung ging offline.',
    leaseExpired: 'Die Laufzeitumgebung hat die Meldung gestoppt.',
    startTimeout: 'Die Laufzeitumgebung startete den Lauf nicht rechtzeitig.',
    cancelled: 'Abgesagt.',
    idleTimeout: 'Der Agent macht keine Fortschritte mehr.',
    setupFailed: 'Der Lauf konnte nicht vorbereitet werden.',
    cliUnavailable:
      'Die Laufzeitumgebung konnte die Anwendungs-CLI nicht installieren.',
    workspaceBusy:
      'Das Arbeitsverzeichnis ist ausgelastet; warte auf einen weiteren Versuch.',
    checkoutFailed: 'Das Auschecken des Repositorys ist fehlgeschlagen.',
    toolAuth:
      'Das Codierungstool ist bei der Laufzeitumgebung nicht angemeldet.',
    toolQuota: 'Das Kontingent des Codierungstools ist erschöpft.',
    sessionUnavailable:
      'Die ursprüngliche Sitzung des Programmierwerkzeugs konnte nicht fortgesetzt werden.',
    toolRateLimit: 'Das Codierungstool war geschwindigkeitsbegrenzt.',
    toolNetwork: 'Das Codierungstool konnte seinen Dienst nicht erreichen.',
    toolProcess: 'Das Codierungstool wurde unerwartet beendet.',
    contextOverflow:
      'Die Unterhaltung überschreitet das Kontextlimit des Modells.',
    delegatedQueueTimeout:
      'Zeitüberschreitung in der Delegationswarteschlange; zurückgezogen',
    queuedExpired: 'Keine Laufzeitumgebung hat den Lauf rechtzeitig geschafft.',
    modelUnavailable: 'Das Modell des Agent ist nicht verfügbar.',
    stepLimit: 'Der Agent rief Tools zu oft an, ohne zu antworten.',
    policyRefused: 'Keine Laufzeitumgebungrichtlinie lässt diese Arbeit zu.',
    prepareNetwork:
      'Die Laufzeitumgebung konnte den Repository-Host während der Vorbereitung der Ausführung nicht erreichen.',
    repoAccessUnavailable:
      'Der Repository-Zugriff ist vorübergehend nicht verfügbar.',
    repoAccessDenied:
      'Die Anwendung stellt keine Anmeldeinformationen für eines der Repositorys des Laufs aus.',
    unknown: 'Der Lauf ist fehlgeschlagen.',
  },
  runtimes: {
    pathHint:
      'Der Runner findet Coding-Tools über seinen eigenen PATH. Führen Sie in einem Terminal, in dem which codex / which claude funktioniert, nocobase-runner service install erneut aus und starten Sie den Dienst neu (oder führen Sie nocobase-runner start erneut aus), damit er den richtigen PATH erhält.',
    quota: {
      ceilingReached: 'Quotenschwelle erreicht',
      ceilingLabel: 'Pausieren bei',
      ceilingInput: 'Neue {{tool}}-Aufträge ab Prozent Verbrauch pausieren',
      ceilingSave: 'Anwenden',
      ceilingInvalid:
        'Eine ganze Prozentzahl von 1 bis 100 eingeben oder leer lassen.',
      ceilingPaused:
        'Ein Quotenfenster hat das Limit erreicht; betroffene neue Arbeit wartet auf die Rücksetzung oder eine Limitänderung.',
      workspaceStatus: {
        active: 'Die Arbeiten gehen weiter',
        ended: 'Beendet · Bereinigung erlaubt',
        checks: 'Beendet · Schecks ausstehend',
        inUse: 'Behalten: in Verwendung',
        changed: 'Behalten: wiederverwendet',
        trackedChanges: 'Behalten: nicht festgeschriebene Dateien',
        unpushed: 'Behalten: ungepushte Arbeit',
        missingEvidence: 'Behalten: Überprüfung erforderlich',
        gitFailed: 'Behalten: Git-Prüfung fehlgeschlagen',
        runNotFound: 'Behalten: Lauf nicht gefunden',
        ownershipUnknown: 'Behalten: Eigentümer nicht bestätigt',
        ambiguousSubject: 'Behalten: mehrdeutige Aufgabe',
        bindingUnavailable: 'Behalten: Bindung nicht verfügbar',
        subjectUnknown: 'Behalten: Aufgabe unbekannt',
        unknown: 'Behalten: nicht bestätigt',
      },
      usageLimit: 'Nutzungsbeschränkung',
      shortReset: 'setzt {{time}} zurück',
      shortUnknown: 'Zurücksetzen unbekannt',
      automatic: 'Löscht sich beim Zurücksetzen von selbst.',
      since: 'seit {{time}}',
      marks_one: '{{count}} Quotenzeichen',
      marks_other: '{{count}} Quotenzeichen',
      queueHint:
        'Ein Agent mit Kontingent kann weiterhin ausgewählt werden. Die Arbeit wird mit der bestehenden Wartefrist in die Warteschlange gestellt.',
      partial: 'Läuft auf {{available}} · {{blocked}} mit Kontingent',
      workspaceSize: 'Arbeitsbereichsgröße: {{value}}',
      providers_one: '{{count}} Anbieter mit ausgeschöpftem Kontingent',
      providers_other: '{{count}} Anbieter mit ausgeschöpftem Kontingent',
      models_one: '{{count}} Modell mit Kontingent',
      models_other: '{{count}} Modelle mit Kontingent',
      percent: '{{percent}}%',
      runColumns: {
        issue: 'Aufgabe / Unterhaltung',
        agent: 'Agent',
        status: 'Status',
        started: 'Gestartet',
        duration: 'Dauer',
      },
      filter: {
        all: 'Alle',
        active: 'Aktiv',
        retained: 'Behalten',
        ended: 'Beendet',
      },
      columns: {
        directory: 'Verzeichnis / Aufgabe',
        type: 'Typ',
        size: 'Größe',
        push: 'Push-Status',
        status: 'Status',
        lastUsed: 'Zuletzt verwendet',
      },
      previous: 'Zurück',
      next: 'Weiter',
      working: 'Arbeiten',
      readOnly: 'Schreibgeschützte Kopie',
      clean: 'Sauber',
      unpushed: 'Ungepusht',
      overview: 'Übersicht',
      workspaces: 'Arbeitsbereiche',
      runs: 'Ausführungen',
      title: 'Kontingent',
      reached: 'Kontingent erreicht',
      unknown: 'Reset-Zeit unbekannt',
      resets: 'Setzt {{time}} zurück',
      near: 'Nahe an der Grenze',
      clear: 'Leeren',
      clearMark: 'Einträge löschen',
      confirmTitle: 'Alte Kontingentdaten für {{target}} löschen?',
      confirm:
        'Löschen Sie sie erst, wenn das Kontingent wiederhergestellt ist. {{target}} bekommt sofort wieder Arbeit, und der nächste Lauf meldet den tatsächlichen Verbrauch erneut.',
      observed: 'Zuletzt gemeldet {{time}}',
      usedPercent: '{{percent}}% verwendet',
      noUsage: 'Noch keine Kontingentdaten',
      hint: 'Eine Markierung verschwindet zur bekannten Reset-Zeit oder sobald das Tool wieder verfügbares Kontingent meldet. Löschen Sie sie manuell erst, wenn das Kontingent wiederhergestellt ist. Nur der Laufzeitumgebungbesitzer und Administratoren können Markierungen löschen.',
      ceilingSaved:
        '{{tool}} pausiert neue Läufe jetzt bei {{value}} % Nutzung',
      ceilingRemoved: '{{tool}} pausiert neue Läufe nicht mehr nach Nutzung',
    },
    workspaces: {
      paused:
        'Neue Arbeiten werden angehalten, bis der Speicherplatz wiederhergestellt ist. Bestehende Läufe werden fortgesetzt.',
      working: 'Typ: Arbeitsverzeichnis',
      readOnly: 'Typ: Schreibgeschützte Kopie',
      size: 'Größe: {{value}}',
      pushed: 'Push-Status: Sauber, keine ungepushte Arbeit',
      unpushed:
        'Push-Status: Nicht festgeschriebene, nicht gepushte oder nicht überprüfte Arbeit',
      notApplicable: 'Push-Status: Nicht anwendbar',
      title: 'Arbeitsbereichsdiagnose',
      low: 'Wenig Speicherplatz',
      previousLow: 'Letzter Bericht: Wenig Speicherplatz',
      notReported: 'Noch kein Arbeitsbereichsbericht erhalten',
      diskUnknown: 'Der Speicherplatz konnte nicht gemessen werden',
      thresholdOff:
        'Keine Warnung für minimalen freien Speicherplatz konfiguriert',
      free: 'Freier Speicherplatz: {{value}}',
      threshold: 'Mindestfreier Speicherplatz: {{value}}',
      reportedAt: 'Zuletzt gemeldet: {{time}}',
      stale:
        'Dies sind frühere Lesungen; Der aktuelle Speicherplatz wird nicht bestätigt.',
      empty: 'Keine Arbeitsverzeichnisse im neuesten Bericht',
      ended: 'Beendet',
      active: 'Die Arbeiten gehen weiter',
      unknown: 'Es kann nicht bestätigt werden, ob die Arbeit beendet wurde',
      oldRunner: 'Dieser Runner hat keine Diagnosegründe angegeben',
      noCleanup: 'Lokales Bereinigungsergebnis wurde nicht empfangen',
      discardsUntracked:
        'Bei der Bereinigung werden nicht verfolgte Dateien verworfen',
      decision: {
        settled:
          'Arbeit beendet; Lokale Bereinigungsprüfungen sind erforderlich',
        active: 'Die Arbeiten gehen weiter',
        runNotFound: 'Kann nicht bestätigt werden: Ausführung nicht gefunden',
        ownershipUnknown:
          'Kann nicht bestätigt werden: Der Besitz des Runners konnte nicht überprüft werden',
        ambiguousSubject:
          'Kann nicht bestätigt werden: Betreffschlüssel ist nicht eindeutig',
        bindingUnavailable:
          'Kann nicht bestätigt werden: Die Anwendung verfügt über keine Arbeitsbereichsbindung',
        subjectUnknown:
          'Kann nicht bestätigt werden: Die Anwendung konnte das Problem nicht lösen',
      },
      cleanup: {
        allowed: 'Beendet; Aufräumen erlaubt',
        inUse: 'Behalten: Verzeichnis wird verwendet',
        changed: 'Behalten: Verzeichnis wurde wiederverwendet',
        trackedChanges:
          'Behalten: Verfolgte Dateien weisen nicht festgeschriebene Änderungen auf',
        unpushed:
          'Behalten: ungepushte Commits oder unzureichende lokale Commit-Objekte',
        missingEvidence: 'Behalten: unzureichende Commit-Beweise',
        gitFailed: 'Behalten: Git-Prüfung fehlgeschlagen',
      },
    },
    title: 'Laufzeitumgebungen',
    description:
      'Die Laufzeitumgebungen, die Agents ausführen, und die jeweils gemeldeten Codierungstools.',
    add: 'Laufzeitumgebung hinzufügen',
    loadFailed: 'Die Laufzeitumgebungen konnten nicht geladen werden',
    emptyTitle: 'Noch keine Laufzeitumgebungen verbunden',
    emptyDescription:
      'Sobald eine Laufzeitumgebung verbunden ist, übernehmen Runner-Agents dort mit ihren Codierungstools die Arbeit.',
    noneConnected: 'Es ist keine Laufzeitumgebung angeschlossen.',
    revokedList_one: '{{count}} hat die Laufzeitumgebung widerrufen',
    revokedList_other: '{{count}} hat Laufzeitumgebungen widerrufen',
    lastSeen: 'Zuletzt gesehen {{time}}',
    activity: {
      online: 'Online {{active}}/{{slots}}',
      busy: 'Besetzt {{active}}/{{slots}}',
      low_disk: 'Wenig Speicherplatz {{active}}/{{slots}}',
      offline: 'Offline · {{time}}',
      offlineNever: 'Offline',
    },
    toolUsage: {
      short: 'Läufe {{used}}/{{limit}}',
      hint: 'Höchstens {{limit}} {{tool}}-Läufe gleichzeitig; {{used}} laufen gerade',
    },
    toolSlots: {
      label: 'Beschränkungen pro Codierungstool',
      hint: 'Wie viele Ausführungen jedes Codierungstools gleichzeitig erforderlich sind, z. B. weniger für ein Tool, dessen Abonnement weniger Sitzungen zulässt. Lassen Sie eines leer, um es nur an die gleichzeitigen Ausführungen zu binden.',
      none: 'Keine',
      invalid:
        'Geben Sie ganze Zahlen von 1 bis 64 ein oder lassen Sie sie leer.',
      inputLabel: 'Läuft {{tool}} auf einmal',
      overTotal:
        'Der Grenzwert von {{tools}} liegt über der maximalen Anzahl gleichzeitiger Ausführungen ({{slots}}): Höchstens werden {{slots}} gleichzeitig ausgeführt.',
      noneChecked:
        'Überprüfen Sie oben ein Codierungstool, um es einzuschränken.',
    },
    modelDetection: {
      failed: 'Modellerkennung fehlgeschlagen',
      timedOut: 'Zeitüberschreitung bei der Modellerkennung',
      commandFailed: 'Befehl zum Auflisten der Modelle fehlgeschlagen',
      invalidResponse: 'Ungültige Antwort beim Auflisten der Modelle',
    },
    toolTable: {
      tool: 'Werkzeug',
      enabled: 'An',
      state: 'Status',
      limit: 'Sofort',
      active: 'Wird ausgeführt',
    },
    policy: {
      title: 'Lokale Politik',
      description:
        'Was der Besitzer der Laufzeitumgebung zulässt, wie berichtet. Es wird an der Maschine geändert, nicht hier.',
      none: 'Keine lokalen Richtlinien: Es werden alle Arbeiten angenommen, für die es registriert ist.',
      any: 'Irgendwelche',
      nothing: 'Keine',
      agents: 'Agenten',
      subjects: 'Themen',
      repos: 'Repositorys',
    },
    variables: {
      title: 'Variablen von dieser Maschine',
      description:
        'Die Variablen, die es für Läufe bereitstellt, die sie aus der Laufzeitumgebung übernehmen, nach Namen; Die Werte bleiben auf der Maschine. Setzen Sie dort eins mit `nocobase-runner env set NAME`, oder übergeben Sie es mit `--pass-env NAME`.',
      none: 'Keine: Ein Lauf, der eine Variable aus der Laufzeitumgebung übernimmt, schlägt hier fehl, bevor er gestartet wird.',
      unknown:
        'Nicht gemeldet: Sein Runner ist älter als diese Funktion. Aktualisieren Sie den Runner, um sie zu sehen.',
    },
    jobs: {
      allow: 'Build-Jobs zulassen',
      hint: 'Builds und andere Schritte, die diese Anwendung konfiguriert, werden ohne Modell ausgeführt. Diese Laufzeitumgebung meldet: {{kinds}}.',
      unsupported:
        'Der Runner dieser Laufzeitumgebung nimmt keine Jobs an. Aktualisieren Sie den Runner, um dies zu aktivieren.',
    },
    noTools: 'Kein Codierungstool gefunden',
    actionsFor: 'Aktionen für {{name}}',
    columns: {
      name: 'Name',
      status: 'Status',
      tools: 'Werkzeuge',
      sharing: 'Teilen',
      version: 'Runner',
      lastSeen: 'Zuletzt gesehen',
      slots: 'Max. gleichzeitige Ausführungen',
    },
    detail: {
      general: 'Allgemein',
      tools: 'Werkzeuge',
      toolsDescription:
        'Die Codierungstools wurden gemeldet. Arbeiten für ein Werkzeug, das ausgeschaltet ist oder dessen Kontingent erschöpft ist, werden hier nicht gesendet. Mit „Speichern“ werden Schalter und Grenzwerte gespeichert.',
      version: 'Runner {{version}}',
      runs: 'Letzte Läufe',
      runsEmpty: 'Noch keine Läufe.',
      runsTotal: '{{count}} Ausführungen',
      runsPagination: 'Seitennavigation des Ausführungsverlaufs',
      runsPrevious: 'Zurück',
      runsNext: 'Weiter',
      runsPage: 'Seite {{page}} von {{pageCount}}',
      runsFailed: 'Die Läufe konnten nicht geladen werden.',
      readOnly: 'Nur sein Besitzer kann es ändern.',
      owner: 'Besitzer {{name}}',
    },
    status: {
      updatePending: 'Runner wartet auf Update',
      pruning: 'Runner reinigt den gemeinsamen Laden',
      online: 'Online',
      offline: 'Offline',
      revoked: 'Widerrufen',
      upgrade_required: 'Upgrade erforderlich',
    },
    upgradeRequired: {
      title: 'Diese Laufzeitumgebung benötigt ein Upgrade',
      older:
        'Sein Runner {{version}} spricht das Agentenprotokoll {{protocol}}; Diese Anwendung benötigt das Protokoll {{required}}. Es bleibt verbunden, führt jedoch nichts aus, bis es aktualisiert wird.',
      newer:
        'Sein Runner {{version}} spricht das Agentenprotokoll {{protocol}}, neuer als diese Anwendung (Protokoll {{required}}). Die Verbindung bleibt bestehen, es wird jedoch nichts ausgeführt, bis ein Runner ausgeführt wird, den diese Anwendung bedient.',
      latest:
        'Diese Anwendung dient dem Runner {{latest}}. Führen Sie dies auf seinem Host aus, um es zu aktualisieren:',
      noLatest:
        'Installieren Sie einen Runner, der das Protokoll {{required}} spricht, oder führen Sie diesen auf seinem Host aus, um ihn zu aktualisieren:',
      reinstall:
        'Sein Runner sagt nicht, wie er installiert wurde. Installieren Sie es erneut auf seinem Host mit dem Befehl „Laufzeitumgebung hinzufügen“.',
    },
    tool: {
      checking: 'Warten auf Erkennung',
      failed: 'Erkennung fehlgeschlagen',
      redetect: 'Erneut erkennen',
      notProvided: 'Nicht bereitgestellt',
      signedIn: 'Angemeldet',
      signedOut: 'Nicht angemeldet',
      notInstalled: 'Nicht installiert',
      off: 'Aus',
      offHint:
        'Aus: Arbeit für dieses Tool wird nicht an diese Laufzeitumgebung gesendet.',
      enableLabel: 'Führen Sie {{tool}} auf {{name}} aus',
      version: 'Version {{version}}',
      redetectRequested:
        '{{name}} wurde gebeten, seine Coding-Werkzeuge erneut zu erkennen',
    },
    trust: {
      isolationHint:
        'Führen Sie den Runner sowohl für persönliche als auch für gemeinsame Laufzeitumgebungen in einer VM oder isolierten Umgebung aus: Agents haben vollen Zugriff, und der Runner ist keine Sandbox.',
      label: 'Für wen es funktioniert',
      team: 'Mannschaft',
      teamHint:
        'Jeder im Team startet Läufe mit seinen Variablen und Geheimnissen. Für gemeinsam genutzte Server und VMs.',
      ownerOnly: 'Persönlich',
      ownerOnlyHint:
        'Führt nur die von Ihnen gestartete Arbeit aus. Der Standardwert für eine Laufzeitumgebung, die Sie hinzufügen.',
      personalOnly:
        'Diese Laufzeitumgebung ist persönlich: Sie führt nur die Arbeit aus, die Sie starten. Sie können es später mit dem Team teilen.',
    },
    share: {
      title: '{{name}} mit dem Team teilen?',
      description:
        'Die Läufe anderer Leute laufen auf dieser Laufzeitumgebung mit ihren Variablen und Geheimnissen und können lesen, was sich darauf befindet. Teilen Sie es nur, wenn das in Ordnung ist.',
      confirm: 'Mit dem Team teilen',
    },
    edit: {
      button: 'Bearbeiten',
      title: '{{name}} bearbeiten',
      name: 'Name',
      nameRequired: 'Geben Sie einen Namen ein.',
      slotsHint: 'Wie viele Läufe die Laufzeitumgebung gleichzeitig benötigt.',
      slotsInvalid: 'Geben Sie eine ganze Zahl von 1 bis 64 ein.',
      saved: '{{name}} gespeichert',
    },
    upgrade: {
      show: 'Version {{version}}: Ein neuerer Runner ist verfügbar',
      available: 'Update verfügbar',
      badge: 'Aktualisierbar',
      latest: 'Aktuell',
      installed: 'Version {{version}}',
      title: 'Ein neuerer Runner für {{name}}',
      description:
        '{{version}} installiert, diese Anwendung bedient {{latest}}.',
      hint: 'Es aktualisiert sich selbst, sobald kein Agent ausgeführt wird. Um es jetzt zu aktualisieren, führen Sie dies auf seinem Host aus.',
    },
    revoke: {
      title: 'Den Berechtigungsnachweis von {{name}} widerrufen?',
      description:
        'Sein Runner stoppt bei seiner nächsten Anfrage und seine Läufe kehren in die Warteschlange zurück. Um es wieder zu verbinden, fügen Sie die Laufzeitumgebung erneut hinzu.',
      confirm: 'Widerrufen',
      done: 'Die Berechtigung von {{name}} wurde widerrufen',
    },
    delete: {
      title: '{{name}} löschen?',
      description:
        'Die widerrufene Laufzeitumgebung wird aus der Liste entfernt. Seine vergangenen Läufe bleiben bestehen.',
      confirm: 'Löschen',
      done: '{{name}} gelöscht',
    },
    filters: {
      allSharing: 'Jeder Nutzungsbereich',
      allStatuses: 'Jeder Status',
      allTools: 'Jedes Coding-Werkzeug',
      clear: 'Filter zurücksetzen',
      sharing: 'Nutzungsbereich',
      status: 'Status',
      tool: 'Coding-Werkzeug',
    },
    noMatch: 'Keine Laufzeitumgebung entspricht der Suche oder den Filtern.',
    search: 'Nach Name, Rechner oder Eigentümer suchen',
  },
  connect: {
    manual: 'Oder selbst installieren',
    promptTitle: 'Von einem Agent einrichten lassen',
    promptCopy: 'Anweisung für den Agent kopieren',
    promptShow: 'Anweisung anzeigen',
    promptHide: 'Anweisung ausblenden',
    promptHint:
      'Kopieren Sie diese Anweisung an einen Agent (Claude Code, Codex usw.) auf dem Zielrechner, und er erledigt die folgenden Schritte für Sie. Sie enthält einen einmaligen Zugangsschlüssel: Geben Sie sie nur diesem Agent.',
    windowsPowerShell:
      '1. WSL installieren: In PowerShell ausführen und Windows anschließend neu starten:',
    windowsUbuntu:
      '2. Ubuntu öffnen und den Linux-Befehl unten ausführen. Node.js und die Coding-Tools innerhalb von WSL Ubuntu installieren.',
    windowsNetwork:
      'Wenn WSL keinen Internetzugang hat, aktivieren Sie in WSL das gespiegelte Netzwerk.',
    promptWindows:
      'Stelle ZUERST fest, ob du innerhalb von WSL Ubuntu läufst. Wenn du NICHT in WSL Ubuntu bist, HALTE AN: Führe keine Installations- oder Registrierungsbefehle aus. Sage dem Benutzer, er soll wsl --install in PowerShell ausführen, Windows neu starten, dann den Agent in WSL Ubuntu öffnen und diese Anweisung erneut ausführen. Fahre mit den folgenden Schritten NUR innerhalb von WSL Ubuntu fort. Installiere sowohl Node.js als auch die Coding-Tools innerhalb von WSL. Wenn WSL keinen Internetzugang hat, aktiviere das gespiegelte Netzwerk.\n\n',
    promptBody:
      'Richte diesen Rechner als NocoBase-Laufzeitumgebung ein. Verwende eine VM oder eine isolierte Umgebung: Agents haben vollen Zugriff, und der Runner ist keine Sandbox.\n\nPrüfe, ob Node.js 24 oder neuer vorhanden ist und ob diese Coding-Tools installiert und angemeldet sind: {{tools}}. Verwende ihre offiziellen Installationswege, keine snap-Pakete.\n\nFühre diesen einmaligen Registrierungsbefehl aus, um den Runner und die Anwendungs-CLI zu installieren, ihn zu registrieren und seinen Hintergrunddienst zu installieren:\n{{command}}\n\nBehebe häufige Einrichtungsprobleme: Stelle sicher, dass der PATH des Dienstes die Coding-Tools enthält (prüfe which codex / which claude im Installationsterminal, führe dann nocobase-runner service install erneut aus und starte den Dienst neu); richte einen nötigen Proxy für Downloads und den Dienst ein; löse Berechtigungsprobleme bei globalen npm-Installationen mit einem benutzereigenen Präfix oder einem Node-Versionsmanager, ohne sudo npm install.\n\nSchließe mit nocobase-runner status ab und bestätige die Verbindung und die Coding-Tools. Melde mir verbleibende Anmelde- oder Netzwerkschritte, die ich erledigen muss. Behandle den Registrierungsschlüssel als Geheimnis und nimm ihn nicht in deinen Bericht auf.',
    title: 'Laufzeitumgebung hinzufügen',
    description:
      'Führen Sie den folgenden Befehl auf einem Host aus, auf dem ein Codierungstool installiert ist: einem Server, einer VM oder Ihrem eigenen Gerät. Agenten werden dort mit vollem Zugriff ausgeführt, als der Benutzer, der den Runner ausführt, und können alles lesen und ändern, was der Benutzer tun kann, einschließlich SSH-Schlüsseln und anderen Anmeldeinformationen. Der Runner stellt keine Sicherheitsgrenze dar: Führen Sie ihn als dedizierten Benutzer, in einem Container oder in einer VM aus.',
    createCredential: 'Installationsbefehl generieren',
    advanced: 'Erweitert: Grenzen pro Codierungstool',
    run: 'Führen Sie dies auf diesem Host aus. Es lädt den Runner (nocobase-runner) und die CLI dieser Anwendung von dieser Anwendung herunter, registriert den Runner und startet ihn bei der Anmeldung:',
    nodeRequired:
      'Der Host benötigt Node.js 24 oder neuer (überprüfen Sie dies mit node --version). Der Befehl stoppt und sagt, wie er installiert werden soll, wenn er fehlt.',
    installed:
      'Ist nocobase-runner bereits installiert? Registrieren Sie es stattdessen:',
    tokenOnce:
      'Der Befehl enthält einen einmaligen Berechtigungsnachweis für eine „{{trust}}“-Laufzeitumgebung. Es funktioniert einmal, bis {{time}}.',
    after:
      'Innerhalb von Sekunden erscheint die Laufzeitumgebung mit jedem gefundenen Codierungstool in der Liste …',
    tokenTools: 'Codierungstools: {{tools}}.',
    tools: 'Codierungstools',
    toolsHint:
      'Diese Laufzeitumgebung wird nur für die überprüften Werkzeuge angeboten. Sie können es jederzeit auf der Seite „Laufzeitumgebungen“ ändern.',
    toolsRequired: 'Wählen Sie mindestens ein Codierungstool.',
    slots: 'Max. gleichzeitige Ausführungen',
    slotsHint:
      'Wie viele Läufe die Laufzeitumgebung gleichzeitig benötigt. Sie können es jederzeit auf der Seite „Laufzeitumgebungen“ ändern.',
    tokenSlots: 'Max. gleichzeitige Ausführungen: {{slots}}.',
    tokenToolSlots: 'Pro Codierungstool: {{limits}}.',
    connected: '{{name}} ist verbunden.',
    done: 'Erledigt',
    system: { macos: 'macOS', linux: 'Linux', windows: 'Windows' },
  },
  chat: {
    clamp: { more: 'Mehr anzeigen', less: 'Weniger anzeigen' },
    options: {
      title: 'Gesprächsoptionen',
      summary: 'Gesprächsoptionen: {{summary}}',
      effort: 'Denkaufwand',
      effortValue: 'Denkaufwand: {{level}}',
      providerDefault: 'Standard des Anbieters',
      agentDefault: 'Standard',
      defaultEffort: 'Standard',
      runner: 'Laufzeitumgebung',
      runnerValue: 'Laufzeitumgebung: {{name}}',
      chooseRunner: 'Laufzeitumgebung wählen',
      online: '{{n}} online',
      auto: 'Automatisch',
      autoHint: 'Nach Ihrer Einstellung',
      team: 'Team',
      personal: 'Persönlich',
      noOtherRunner: 'Keine andere Laufzeitumgebung verfügbar',
      switchTitle: 'Laufzeitumgebung zu {{name}} wechseln?',
      switchDescription:
        'Jetzt wird nichts angehalten. Ihre nächste Nachricht bindet dieses Gespräch an {{name}} und startet dort einen neuen Werkzeugkontext, ohne den lokalen Zustand von {{current}}.',
      switchConfirm: 'Wechseln',
      cancel: 'Abbrechen',
      pending:
        'Ihre nächste Nachricht wechselt zur Laufzeitumgebung {{name}} (neuer Kontext)',
      pendingShort: 'Nächste Nachricht wechselt zu {{name}}',
      pendingUnavailable:
        '{{name}} ist nicht mehr verfügbar. Machen Sie den Wechsel rückgängig oder wählen Sie eine andere Laufzeitumgebung.',
      runnerUnavailable:
        '{{name}} ist gerade nicht verfügbar. Wählen Sie eine andere Laufzeitumgebung oder Automatisch.',
      useAuto: 'Automatisch verwenden',
      undo: 'Rückgängig',
      efforts: {
        off: 'Aus',
        minimal: 'Minimal',
        low: 'Niedrig',
        medium: 'Mittel',
        high: 'Hoch',
        xhigh: 'Sehr hoch',
        max: 'Maximal',
        ultra: 'Ultra',
      },
    },
    process: {
      separator: ' · ',
      plan: 'Plan {{done}}/{{total}}',
      inProgress: 'In Arbeit…',
      thinking: 'Denkt nach…',
      failed_one: '{{count}} fehlgeschlagen',
      failed_other: '{{count}} fehlgeschlagen',
      counts: {
        think_one: '{{count}}-mal nachgedacht',
        think_other: '{{count}}-mal nachgedacht',
        execute_one: '{{count}} Befehl ausgeführt',
        execute_other: '{{count}} Befehle ausgeführt',
        read_one: '{{count}} Datei gelesen',
        read_other: '{{count}} Dateien gelesen',
        skill_one: '{{count}} Skill gelesen',
        skill_other: '{{count}} Skills gelesen',
        edit_one: '{{count}} Datei bearbeitet',
        edit_other: '{{count}} Dateien bearbeitet',
        search_one: '{{count}}-mal gesucht',
        search_other: '{{count}}-mal gesucht',
        fetch_one: '{{count}} Seite abgerufen',
        fetch_other: '{{count}} Seiten abgerufen',
        other_one: '{{count}} Werkzeug verwendet',
        other_other: '{{count}} Werkzeuge verwendet',
      },
      kinds: {
        think: 'Nachdenken',
        execute: 'Ausführen',
        read: 'Lesen',
        skill: 'Skill',
        edit: 'Bearbeiten',
        search: 'Suchen',
        fetch: 'Abrufen',
        other: 'Werkzeug',
      },
      actions: {
        write: 'Schreiben',
        create: 'Erstellen',
        delete: 'Löschen',
        move: 'Verschieben',
      },
      status: {
        running: 'Wird ausgeführt',
        stopped: 'Gestoppt',
        interrupted: 'Unterbrochen',
        noOutput: 'Keine Ausgabe',
        exitCode: 'Exitcode {{code}}',
      },
      meta: {
        lines_one: '{{count}} Zeile',
        lines_other: '{{count}} Zeilen',
        results_one: '{{count}} Ergebnis',
        results_other: '{{count}} Ergebnisse',
      },
      output: {
        full: 'Vollständige Ausgabe anzeigen',
        hideFull: 'Vollständige Ausgabe ausblenden',
        truncated: 'Die Ausgabe überschritt 64 KB und wurde gekürzt.',
        unavailable: 'Die gespeicherte Ausgabe konnte nicht gelesen werden.',
        loading: 'Gespeicherte Ausgabe wird geladen…',
        omitted: '… Ausgelassene vorherige Zeilen: {{count}}',
        tail: '{{total}} Zeilen · die letzten {{shown}} werden angezeigt',
      },
      input: 'Eingabe',
      result: 'Ergebnis',
      subAgent: {
        title: 'Unteragent · {{task}}',
        untitled: 'Unteragent',
        running: 'Arbeitet…',
        done: 'Fertig',
        failed: 'Fehlgeschlagen',
        interrupted: 'Unterbrochen',
        steps_one: '{{count}} Schritt',
        steps_other: '{{count}} Schritte',
      },
      turn: {
        cancelled: 'Gestoppt',
        failed: 'Fehlgeschlagen',
        seconds_one: 'Dauer: {{count}} Sekunde',
        seconds_other: 'Dauer: {{count}} Sekunden',
        minutes: 'Dauer: {{minutes}} Min. {{seconds}} Sek.',
        input: 'Eingabe {{count}}',
        cached: 'Cache {{count}}',
        output: 'Ausgabe {{count}}',
      },
      phase: {
        waiting: 'Wartet, bis eine Laufzeitumgebung die Aufgabe übernimmt…',
        preparing: 'Arbeitsbereich wird vorbereitet…',
        starting: 'Agent wird gestartet…',
        thinking: 'Denkt nach…',
      },
      stages: {
        waiting: 'Übernahme durch Laufzeitumgebung',
        preparing: 'Arbeitsbereich vorbereiten',
        starting: 'Agent starten',
        thinking: 'Nachdenken',
      },
    },
    review: {
      waiting: 'Wartet auf Ihre Genehmigung · {{action}}',
      actions: {
        execute: 'Befehl ausführen',
        edit: 'Datei ändern',
        read: 'Datei lesen',
        other: '{{tool}} verwenden',
      },
      approved: 'Von Ihnen genehmigt',
      denied: 'Von Ihnen abgelehnt',
      reason: 'Grund: {{reason}}',
    },
    queue: {
      queued: 'In der Warteschlange · wird nach diesem Durchlauf bearbeitet',
      withdrawn: 'Zurückgezogen',
      unanswered: 'Nicht beantwortet: Der Durchlauf endete vorher',
      withdraw: 'Zurückziehen',
      taken: 'Der Agent hat die Nachricht bereits erhalten',
    },
    code: { copy: 'Kopieren', copied: 'Kopiert' },
    failure: {
      stepLimit:
        'Dieser Durchlauf wurde beim Limit von {{limit}} Schritten pausiert. Unterhaltung und Werkzeugergebnisse bleiben erhalten.',
      detailsUnavailable:
        'Die Details des Modellfehlers konnten nicht gelesen werden.',
      detailsLoading: 'Details werden geladen…',
      providerCode: 'Fehlercode des Anbieters: {{code}}',
      providerStatus: 'HTTP-Status des Anbieters: {{status}}',
      model: {
        quota:
          'Das Kontingent des Modelldiensts ist ausgeschöpft. Prüfen Sie das Kontingent oder das Ausgabenlimit des Kontos.',
        rateLimit:
          'Der Modelldienst hat zu viele Anfragen erhalten. Versuchen Sie es später erneut.',
        authentication:
          'Die Authentifizierung beim Modelldienst ist fehlgeschlagen. Bitten Sie einen Administrator, die Konfiguration zu prüfen.',
        timeout:
          'Die Anfrage hat das Zeitlimit überschritten. Versuchen Sie es erneut.',
        contextOverflow:
          'Die Unterhaltung hat das Kontextlimit des Modells überschritten. Beginnen Sie eine neue Unterhaltung.',
        unavailable:
          'Der Modelldienst ist vorübergehend nicht verfügbar. Versuchen Sie es später erneut.',
      },
      failed: 'Antwort fehlgeschlagen',
      unknown: 'Ergebnis nicht bestätigt',
      cancelled: 'Abgebrochen',
      paused: 'Pausiert',
      continue: 'Fortsetzen',
      check:
        'Einige Aktionen wurden möglicherweise bereits ausgeführt. Prüfen Sie sie, bevor Sie erneut senden.',
      disconnected:
        'Die Verbindung wurde unterbrochen, und diese Antwort ist möglicherweise fertig. Aktualisieren Sie den Verlauf, um sie zu prüfen, bevor Sie entscheiden, ob Sie erneut senden.',
      unconfirmed:
        'Einige Aktionen wurden möglicherweise bereits ausgeführt. Aktualisieren Sie den Verlauf, um sie zu prüfen, bevor Sie entscheiden, ob Sie erneut senden.',
      resend: 'Erneut senden',
      details: 'Details anzeigen',
      hideDetails: 'Details ausblenden',
      retry: 'Erneut versuchen',
      log: 'Ausführungsprotokoll anzeigen',
      hideLog: 'Ausführungsprotokoll ausblenden',
      retryFailed:
        'Die Ausführung konnte nicht erneut gestartet werden. Aktualisieren Sie die Unterhaltung; sie wurde möglicherweise bereits wiederholt.',
      sendAgain:
        'Ein erneuter Versuch gibt dem Agenten Ihre Nachricht möglicherweise nicht noch einmal. Senden Sie sie erneut, um fortzufahren, oder prüfen Sie das Ausführungsprotokoll.',
    },
    thinking: {
      levels: {
        'provider-default': 'Standard',
        none: 'Aus',
        minimal: 'Minimal',
        low: 'Niedrig',
        medium: 'Mittel',
        high: 'Hoch',
        xhigh: 'Sehr hoch',
      },
      adjusted:
        'Dieses Modell unterstützt die Denkstufe „{{requested}}“ nicht; für diese Antwort wurde „{{used}}“ verwendet.',
      adjustedToDefault:
        'Dieses Modell unterstützt die Denkstufe „{{requested}}“ nicht; für diese Antwort wurde die Standardeinstellung des Anbieters verwendet.',
      warning:
        'Das Modell hat die Denkstufe „{{level}}“ für diese Antwort möglicherweise nicht angewendet.',
      title: 'Denkstufe',
      choose: 'Denkstufe: {{level}}',
      useDefault: 'Standard des Anbieters verwenden',
    },
    fileInputFailures: {
      imageCapability:
        'Für dieses Modell ist keine Bildeingabe konfiguriert. Wechseln Sie zu einem Modell mit bestätigter Bildunterstützung.',
      unsupportedFormat:
        'Für das gewählte Modell ist die Eingabe dieses Anhangformats nicht konfiguriert, und kein lokaler Textextraktor unterstützt es. Verwenden Sie ein unterstütztes Dokumentformat oder ein Modell mit bestätigter Dateiunterstützung.',
      formatMismatch:
        'Dateiname und Medientyp des Anhangs beschreiben unterschiedliche Dokumentformate. Prüfen Sie das Dateiformat und laden Sie die Datei erneut hoch.',
      invalidInline:
        'Die Daten der angehängten Datei sind ungültig oder zu groß. Laden Sie die Datei erneut hoch oder verwenden Sie eine kleinere Datei.',
      fileTooLarge:
        'Ein Anhang überschreitet seine Größenbegrenzung. Verwenden Sie eine kleinere Datei.',
      inputTooLarge:
        'Die Anhänge der Unterhaltung überschreiten die Eingabegrenze. Verwenden Sie kleinere Dateien oder beginnen Sie eine neue Unterhaltung.',
      documentTooLarge:
        'Der Anhang überschreitet die Grenze für extrahierten Text. Verwenden Sie eine kleinere Datei.',
      contextTooLarge:
        'Die Anhänge der Unterhaltung überschreiten die Grenze für extrahierten Text. Verwenden Sie kleinere Dateien oder beginnen Sie eine neue Unterhaltung.',
      fileCount:
        'Die Unterhaltung überschreitet die Grenze von 100 Eingabedateien. Beginnen Sie eine neue Unterhaltung.',
      nativeFileCount:
        'Die Unterhaltung überschreitet die konfigurierte Grenze für native Dateien. Verwenden Sie weniger Anhänge oder wandeln Sie sie in ein unterstütztes Textdokument um.',
      unreadable:
        'Der Anhang enthält keinen lesbaren Text. Gescannte Dokumente benötigen OCR.',
      extractionFailed:
        'Der Text des Anhangs konnte nicht extrahiert werden. Prüfen Sie, ob das Dokument lesbar ist, und laden Sie es erneut hoch.',
      extractionTimeout:
        'Die Textextraktion des Anhangs hat das Zeitlimit überschritten. Verwenden Sie eine kleinere Datei oder versuchen Sie es erneut.',
      preparationFailed:
        'Der Anhang konnte nicht vorbereitet werden. Prüfen Sie Ihren Zugriff und das Dateiformat und versuchen Sie es erneut.',
    },
    untitled: 'Gespräch ohne Titel',
    renamed: 'Umbenannt',
    archivedNamed: 'Archiviert „{{title}}“',
    unarchived: 'Gespräch wiederhergestellt',
    undo: 'Rückgängig machen',
    sendFailed: 'Die Nachricht wurde nicht gesendet. Versuchen Sie es erneut.',
    availability: {
      online: 'Online',
      agentMissing: 'Gelöscht',
      agentArchived: 'Nicht aktiviert',
      forbidden: 'Für Sie nicht verfügbar',
      noModel: 'Konfigurieren Sie zunächst ein Chat-Modell',
      noRunner: 'Kein Runner online, kann nicht ausgewählt werden',
      othersPersonal: 'Nur die persönlichen Runner anderer haben es',
      modelUnavailable: 'Modell nicht verfügbar',
    },
    offline: {
      fallbackDone: 'Diese Konversation verwendet jetzt einen anderen Agent',
      restoreDone: 'Zurückgeschaltet',
      newSession:
        'Der Agent startet eine neue Sitzung und liest dieses Gespräch.',
      agentMissing: '{{name}} existiert nicht mehr',
      agentArchived: '{{name}} ist nicht aktiviert',
      forbidden: 'Sie dürfen {{name}} nicht mehr verwenden',
      noModel: 'Konfigurieren Sie zunächst ein Chat-Modell',
      noRunner: 'Für {{name}} ist derzeit keine Laufzeitumgebung online',
      othersPersonal:
        '{{name}} ist nur in den persönlichen Laufzeitumgebungen anderer verfügbar. Verbinden Sie eine eigene.',
      modelUnavailable:
        'Das Modell von {{name}} ist nicht verfügbar. Wenden Sie sich an die Administration.',
      kept: 'Ihre Nachrichten bleiben erhalten und werden beantwortet, sobald eine Antwort möglich ist.',
      fallback: 'Hier einen anderen Agent verwenden',
      usingDefault:
        'Diese Unterhaltung verwendet vorübergehend {{name}} anstelle von {{own}}.',
      restore: 'Zurück zu {{own}} wechseln',
    },
    notice: {
      switchedToDefault:
        'Auf {{name}}, den Systemstandard, umgestellt, bis {{own}} wieder verfügbar ist.',
      switchedToOnline:
        '{{own}} hat derzeit keinen Runner für Sie, also antwortet {{name}}, bis {{own}} zurück ist.',
      onlineFallbackUnavailable:
        'Der Fallback-Chat-Agent kann nicht antworten ({{reason}}). Dieses Gespräch bleibt bei {{own}}, während es auf einen Runner wartet.',
      switchedAgent:
        'Zu {{name}} gewechselt. Der Gesprächsverlauf bleibt erhalten.',
      switchedBack: 'Zurück mit {{name}}.',
      runFailed: 'Der Agent hielt inne, bevor er antwortete.',
      runFailedReason: 'Der Agent hielt an, bevor er antwortete: {{reason}}',
      runCancelled: 'Stornierung beantragt.',
    },
    consultation: {
      unavailableTitle: 'Der konsultierte Agent ist nicht verfügbar',
      snapshotTitle: 'Damals {{name}} angefordert',
      title: 'Konsultiert {{name}}',
      question: 'Frage',
      answer: 'Antwort',
      steps: 'Seine Schritte',
      usage: '{{input}} Eingabe- und {{output}} Ausgabe-Token verwendet.',
      state: {
        running: 'Antwortet…',
        completed: 'Beantwortet',
        failed: 'Fehlgeschlagen',
        refused: 'Abgelehnt',
      },
    },
    steps: {
      thinking: 'Denken…',
      reading: 'Blick auf {{subject}}',
      working: 'Arbeit an {{subject}}',
      count_one: '{{count}} Schritt',
      count_other: '{{count}} Schritte',
      title: 'Schritte',
      waiting: 'Warten auf eine Laufzeitumgebung, die den Auftrag übernimmt …',
      starting: 'Wird gestartet…',
      started: 'Der Agent antwortet.',
      finished: 'Der Agent hat die Antwort abgeschlossen.',
    },
    agents: {
      personalOnly: 'Nur für Privatläufer',
      hint: 'Listet die aktivierten Agents auf und sagt, warum man Ihnen jetzt nicht antworten kann. Antworten laufen auf einem Runner: Die erste Antwort wartet darauf, dass jemand sie annimmt, normalerweise ein paar Sekunden.',
      chooseFor: 'Wählen Sie einen Agent',
      empty: 'Kein Agent, den Sie wählen können',
      none: 'Kein Agent',
      unknown: 'Unbekannter Agent',
      placeholder: 'Wählen Sie einen Agent',
      myDefault: 'Mein Standard',
      systemDefault: 'Systemstandard',
      models: 'Modelle',
      defaultModel: 'Standardmodell',
      runnerAgents: 'Agenten',
      modelPlaceholder: 'Modell wählen',
      modelSwitch: 'Modell: {{name}} · {{service}}; Modell oder Agent wählen',
      modelOnlySwitch: 'Modell: {{name}} · {{service}}; Modell wählen',
      modelLoadFailed:
        'Das Modell der Unterhaltung konnte nicht geladen werden',
      modelChangeFailed: 'Die Modelländerung konnte nicht bestätigt werden',
      modelHint: 'Wählen Sie ein Online-Modell zum Chatten.',
      mixedHint:
        'Wählen Sie zum Chatten ein Online-Modell oder einen Agenten in einer Laufzeitumgebung.',
      search: 'Modelle oder Agents suchen',
      noResults: 'Keine passenden Modelle oder Agents',
      switch: 'Agent: {{name}}; anderen wählen',
      withStatus: '{{name}}, {{status}}',
      chatWith: 'Chatten mit',
      startWith: 'Neue Unterhaltung beginnen mit',
      boundHint:
        'Eine Unterhaltung bleibt bei ihrem Agent; wenn Sie einen anderen wählen, beginnt eine neue Unterhaltung.',
      noneToChat: 'Kein Agent, mit dem Sie chatten dürfen',
      field: 'Agent: {{name}}',
      personal: 'Nur für Privatläufer',
      temporary: 'Vorübergehend',
      chatHint:
        'Zeigt aktive Agenten und erklärt, warum ein Agent gerade nicht antworten kann. Chat Agents antworten über einen Modelldienst; Coding Agents warten auf eine verfügbare Laufzeitumgebung.',
    },
    sharing: {
      related: 'Zugehörige Einträge',
      title: 'Snapshot teilen',
      description:
        'Empfänger sehen nur Inhalte bis zum Zeitpunkt der Freigabe. Eine nicht abgeschlossene Runde wird ausgeschlossen. Teilen Sie erneut, um den Snapshot zu aktualisieren.',
      sensitive:
        'Diese Unterhaltung kann vertrauliche Informationen enthalten. Teilen Sie sie nur mit Personen, die sie sehen sollen.',
      asOf: 'Geteilt mit Stand {{time}}',
      agentUnavailable: '{{name}} ist nicht mehr verfügbar.',
      recipient: 'Anwendungsbenutzer auswählen',
      share: 'Teilen',
      update: 'Aktualisieren',
      revoke: 'Widerrufen',
      copy: 'Link kopieren',
      copied: 'Link kopiert',
      copyFailed: 'Der Link konnte nicht kopiert werden',
      none: 'Noch keine Empfänger.',
      failed:
        'Freigabe konnte nicht geladen oder aktualisiert werden. Bitte versuchen Sie es erneut.',
      failedRecipients:
        'Teilen fehlgeschlagen mit: {{names}}. Diese Benutzer bleiben für einen erneuten Versuch ausgewählt.',
      older: 'Ältere Nachrichten laden',
      empty: 'In diesem Snapshot gibt es keine abgeschlossenen Runden.',
    },
    webSearch: {
      title: 'Websuche',
      queryCount: 'Suchanfragen · {{count}}',
      expand: 'Ausklappen',
      collapse: 'Einklappen',
      toggle: 'Im Web suchen',
      unsupported:
        'Wählen Sie ein unterstütztes Modell, um die Websuche zu aktivieren.',
      searching: 'Suche läuft…',
      completed: 'Quellen abgerufen',
      unverified: 'Suche nicht verifiziert',
      unverifiedNotice:
        'Der Anbieter hat eine Antwort ohne Suchbelege zurückgegeben. Ausführung, Aktualität und Quellen der Suche konnten nicht verifiziert werden.',
      partial: 'Einige Suchen sind fehlgeschlagen',
      failed: 'Suche nicht verfügbar',
      cancelled: 'Suche abgebrochen',
      interrupted: 'Suche unterbrochen',
      timeout: 'Zeitüberschreitung bei der Suche.',
      unavailable: 'Die Suche ist vorübergehend nicht verfügbar.',
      noEvidence:
        'Es wurden keine verifizierten Belege aus dem Web zurückgegeben.',
      sources: 'Quellen',
    },
    cancel: 'Abbrechen',
    editMessage: 'Bearbeiten',
    copyMessage: 'Kopieren',
    refreshReply: 'Neu generieren',
    copyFailed: 'Die Nachricht konnte nicht kopiert werden.',
    resend: {
      rejected:
        'Die Nachricht wurde nicht erneut gesendet. Ihre Bearbeitung wurde beibehalten.',
      unknown:
        'Das Ergebnis des erneuten Sendens ist unbekannt. Aktualisieren Sie den Verlauf und warten Sie, bevor Sie es erneut versuchen; die Nachricht wurde möglicherweise bereits angenommen.',
      needsSync:
        'Die Nachricht wurde angenommen, aber der Verlauf ist noch nicht synchronisiert. Aktualisieren Sie den Verlauf; senden Sie sie nicht erneut.',
    },
    contextFailed:
      'Der ausgewählte Kontext konnte nicht gelesen oder die Nachricht nicht gesendet werden. Prüfen Sie die aktuelle Seite und versuchen Sie es erneut.',
    approval: {
      denyReason: 'Grund (optional)',
      confirmDeny: 'Ablehnung bestätigen',
      cancelDeny: 'Abbrechen',
      request:
        'Dieses Tool benötigt Ihre Genehmigung, bevor es ausgeführt wird.',
      approve: 'Genehmigen',
      deny: 'Ablehnen',
      denied: 'Die Tool-Ausführung wurde abgelehnt.',
      failed:
        'Die Genehmigung wurde nicht bestätigt. Aktualisieren Sie die gespeicherte Nachricht, bevor Sie es erneut versuchen.',
    },
    feedback: {
      sending: 'Wird gesendet…',
      waiting: 'Warten auf den Agent…',
      thinking: 'Denkt nach…',
      stopping: 'Stopp angefordert. Warten, bis der Agent fertig ist…',
    },
    historicalReadOnly:
      'Diese frühere Unterhaltung ist schreibgeschützt. Beginnen Sie einen neuen Chat, um fortzufahren.',
    connectionUnknown:
      'Verbindung unterbrochen. Das Ergebnis ist unbekannt. Aktualisieren Sie den gespeicherten Verlauf, bevor Sie sich für ein erneutes Senden entscheiden.',
    allowAnother: 'Erneutes Senden erlauben (evtl. doppelt)',
    refreshHistory: 'Verlauf aktualisieren',
    title: 'Agent-Chat',
    ask: 'Agenten fragen',
    launcher: 'Chat öffnen',
    closeLauncher: 'Chat schließen',
    close: 'Schließen',
    expand: 'Volle Breite',
    restoreSize: 'Zurück zum Seitenpanel',
    openPage: 'Im Vollbild öffnen',
    openInPanel: 'Im Seitenpanel öffnen',
    openInPanelSending:
      'Öffnet im Seitenpanel, sobald die Nachricht gesendet ist',
    openPageSending: 'Öffnet im Vollbild, sobald die Nachricht gesendet ist',
    focusPageComposer: 'Zum Eingabefeld',
    pageReadOnly: 'Diese geteilte Unterhaltung ist schreibgeschützt',
    resizePanel: 'Breite des Bereichs ändern',
    emptyDescriptionPage:
      'Fragen Sie etwas oder beschreiben Sie die Arbeit, die organisiert werden soll.',
    more: 'Mehr',
    newConversation: 'Neue Unterhaltung',
    rename: 'Umbenennen',
    renameHint: '{{title}} (zum Umbenennen klicken)',
    archive: 'Archivieren',
    unarchive: 'Aus dem Archiv holen',
    you: 'Sie',
    agentGone: 'Gelöschter Agent',
    chatAgentGone:
      'Der Agent dieser Unterhaltung ist nicht mehr verfügbar: Sie können die Unterhaltung lesen, aber nicht fortsetzen. Beginnen Sie eine neue mit einem anderen Agent.',
    anyAgent: 'Agent',
    loadFailed: 'Die Unterhaltung konnte nicht geladen werden',
    notFound: 'Diese Unterhaltung kann nicht geöffnet werden',
    notFoundDescription:
      'Sie wurde möglicherweise entfernt oder gehört einer anderen Person.',
    emptyTitle: 'Was kann {{name}} für Sie tun?',
    emptyDescription:
      'Fragen Sie etwas oder beschreiben Sie die zu organisierende Arbeit. Was diese Seite zeigt, wird als Kontext mitgesendet.',
    noAgent:
      'Sie dürfen derzeit mit keinem Agenten chatten. Bitten Sie die Administration, einen freizuschalten, oder verbinden Sie eine Laufzeitumgebung.',
    chooseAgent:
      'Wählen Sie unten einen Gesprächspartner aus. In Ihrem Profil können Sie einen Standardagenten für neue Gespräche festlegen.',
    messages: 'Nachrichten',
    olderMessages: 'Frühere Nachrichten',
    sources: { panel: 'Chat-Panel' },
    reasoning: { title: 'Schlussfolgern', thinking: 'Denkt nach…' },
    reply: { writing: 'Schreibt…', interrupted: 'Die Antwort endete hier.' },
    pending: {
      sending: 'Wird gesendet…',
      failed: 'Nicht gesendet',
      retry: 'Erneut senden',
      discard: 'Verwerfen',
      attachmentsGone:
        'Einige Dateien sind nicht mehr verfügbar: Nicht gesendete Dateien werden einen Tag lang aufbewahrt. Kopieren Sie den benötigten Text, verwerfen Sie diese Nachricht und fügen Sie die Dateien erneut hinzu.',
    },
    composer: {
      label: 'Nachricht an den Agent',
      placeholder:
        'Fragen Sie oder beschreiben Sie die zu organisierende Arbeit…',
      hint: 'Eingabetaste zum Senden, Umschalt+Eingabetaste für eine neue Zeile',
      runningHint: 'Wird ausgeführt. Sie können die Ausführung stoppen.',
      tooLong: 'Höchstens {{max}} Zeichen.',
      send: 'Senden',
      stop: 'Stoppen',
      stopping: 'Wird gestoppt…',
    },
    attachments: {
      attach: 'Dateien anhängen',
      label: 'Dateien, die die nächste Nachricht mitsendet',
      sent: 'Mit dieser Nachricht gesendete Dateien',
      images: 'Bilder',
      files: 'Dateien',
      remove: '{{name}} entfernen',
      uploading: 'Wird hochgeladen…',
      tooLarge: 'Größer als {{max}}',
      failed: 'Hochladen fehlgeschlagen',
      tooMany: 'Höchstens {{max}} Dateien pro Nachricht.',
      blocked:
        'Entfernen Sie die Dateien, die nicht hochgeladen werden konnten, um zu senden.',
      waiting: 'Wird gesendet, sobald die Dateien hochgeladen sind…',
      drop: 'Dateien zum Anhängen hier ablegen',
      preview: 'Vorschau von {{name}}',
      download: '{{name}} herunterladen',
      previous: 'Vorheriges Bild',
      next: 'Nächstes Bild',
    },
    context: {
      label: 'Kontext, den die nächste Nachricht mitsendet',
      sent: 'Kontext, den diese Nachricht mitgesendet hat',
      filter: 'Filter: {{filter}}',
      selection: 'Ausgewählter Text: „{{text}}“',
      remove: 'Kontext entfernen: {{label}}',
      inspect: 'Kontext anzeigen: {{label}}',
      preview: 'Kontext: {{label}}',
    },
    history: {
      title: 'Gespräche',
      fold: 'Unterhaltungsliste einklappen',
      unfold: 'Unterhaltungsliste ausklappen',
      search: 'Unterhaltungen suchen',
      show: 'Anzeigen',
      active: 'Offen',
      archived: 'Archiviert',
      agent: 'Agent',
      allAgents: 'Alle Agents',
      source: 'Gestartet von',
      allSources: 'Überall',
      loadFailed: 'Unterhaltungen konnten nicht geladen werden',
      noMatch: 'Keine passenden Gespräche',
      noArchived: 'Keine archivierten Gespräche',
      empty: 'Keine Unterhaltungen',
      more: 'Mehr laden',
      unread: 'Neue Antwort',
      actions: 'Aktionen für {{title}}',
      waiting: 'Wartet auf Sie',
      running: 'In Bearbeitung',
      recent: 'Zuletzt verwendet',
      ownOnly:
        'Hier erscheinen nur Ihre Gespräche. Personen, mit denen Sie ein Gespräch teilen, können es nur lesen.',
    },
    list: {
      waiting_one: 'Brauchen mich {{count}}',
      waiting_other: 'Brauchen mich {{count}}',
      active_one: 'In Bearbeitung {{count}}',
      active_other: 'In Bearbeitung {{count}}',
      label: 'Gespräche',
      archivedTitle: 'Archiviert',
      back: 'Zurück zu den Unterhaltungen',
      all: 'Alle',
      filters: 'Anzeigen',
      today: 'Heute',
      yesterday: 'Gestern',
      week: 'Diese Woche',
      earlier: 'Früher',
      restore: 'Wiederherstellen',
      offline: 'Laufzeitumgebung offline',
      needsMe: 'Braucht mich',
      working: 'In Bearbeitung',
      failed: 'Fehlgeschlagen',
      confirm: 'Frage an Sie',
    },
    loading: 'Wird geladen',
    retry: 'Erneut versuchen',
    errors: {
      forbidden: 'Sie dürfen das nicht tun.',
      notFound: 'Das existiert nicht mehr.',
      requestFailed: 'Die Anfrage ist fehlgeschlagen. Versuchen Sie es erneut.',
    },
    transcript: {
      waiting: 'Warten, bis der Agent startet…',
      empty: 'Diese Ausführung hat keine Ereignisse aufgezeichnet.',
      fetchFailed:
        'Neue Ereignisse können nicht abgerufen werden. Neuer Versuch…',
      expand: 'Alles anzeigen',
      truncated: 'Gekürzt: Der vollständige Text war zu lang zum Speichern.',
      events: 'Ausführungsprotokoll',
      inputDelivered: 'An den Agenten übermittelte Eingaben: {{count}}',
      tokens: '{{input}} Token Eingabe, {{output}} Ausgabe',
      kinds: {
        text: 'Agent',
        thinking: 'Denkprozess',
        toolUse: 'Werkzeug',
        toolResult: 'Ergebnis',
        allowed: 'Erlaubt',
        denied: 'Verweigert',
        input: 'Eingabe',
        checkout: 'Checkout',
        status: 'Status',
        error: 'Fehler',
        usage: 'Nutzung',
      },
    },
    backToList: 'Zurück zur Liste',
    backToConversation: 'Zurück zur Unterhaltung',
    showDetails: 'Details anzeigen',
    hideDetails: 'Details ausblenden',
    detailsTitle: 'Sitzungsdetails',
    sessionDetails: 'Sitzung',
    runtime: 'Laufzeitumgebung',
    agent: 'Agent',
    started: 'Gestartet',
    usageTitle: 'Nutzung',
    relatedWork: 'Zugehörige Arbeit',
    unlink: 'Verknüpfung entfernen',
    unlinkFailed: 'Die Verknüpfung konnte nicht entfernt werden.',
    expandPanel: 'Volle Breite',
    restorePanel: 'Panel wiederherstellen',
    delete: 'Löschen',
    deleteDialog: {
      menu: 'Löschen',
      title: '„{{title}}“ löschen?',
      description:
        'Nachrichten, Dateien und Verknüpfungen werden endgültig gelöscht. Ein laufender Auftrag wird gestoppt. Verknüpfte Datensätze bleiben erhalten. Dies lässt sich nicht rückgängig machen.',
      cancel: 'Abbrechen',
      confirm: 'Löschen',
      done: '„{{title}}“ gelöscht',
      body: 'Nachrichten, Dateien und Verknüpfungen werden endgültig gelöscht. Ein laufender Auftrag wird gestoppt. Verknüpfte Datensätze bleiben erhalten. Dies lässt sich nicht rückgängig machen.',
    },
    usage: {
      title: 'Nutzung',
      context: 'Kontext {{used}} / {{size}} Token ({{percent}} %)',
      window: 'Kontextfenster',
      input: 'Eingabe',
      cached: 'Zwischengespeichert',
      output: 'Ausgabe',
      cost: 'Kosten',
    },
  },
  chatProfile: {
    loadFailed: 'Ihre Agenteneinstellungen konnten nicht geladen werden',
    defaultAgent: 'Mein Standard-Chat-Agent',
    systemDefault: 'Systemstandard',
    systemDefaultNamed: 'Systemstandard ({{name}})',
    noDefault: 'Es ist kein Systemstandard festgelegt.',
    saved: 'Standard-Chat-Agent gespeichert',
  },
  models: {
    title: 'Modelldienste',
    description:
      'Verwalten Sie Chat-, Embedding- und Rerank-Modelle sowie die Dienste, die sie bereitstellen.',
  },
  defaultModel: {
    title: 'Standard-Chat-Modell',
    description:
      'Ein Chat ohne angegebenes Modell antwortet damit: Ein neuer Chat beginnt mit seinem Chat Agent, und die KI-Funktionen der Anwendung verwenden es.',
    none: 'Es ist noch kein Chat-Modell aktiviert. Fügen Sie einen Modelldienst hinzu und aktivieren Sie ein Chat-Modell: Das erste wird zum Standard.',
    saved: 'Das Standard-Chat-Modell ist jetzt {{model}}.',
  },
  services: {
    agents: {
      option: 'Agenten für neu ausgewählte Chatmodelle hinzufügen ({{count}})',
      optionHint:
        'Jedes Modell erhält einen eigenen Chat Agent, den Sie später in der Agentenliste ändern oder deaktivieren können.',
      has: 'Hat einen Agenten',
      hasOff: 'Hat einen Agenten (aus)',
      saved_one: '{{title}} gespeichert, {{count}} Agent hinzugefügt.',
      saved_other: '{{title}} gespeichert, {{count}} Agenten hinzugefügt.',
      added_one: '{{count}} Agent hinzugefügt.',
      added_other: '{{count}} Agenten hinzugefügt.',
      failed_one: '{{count}} Agent konnte nicht hinzugefügt werden:',
      failed_other: '{{count}} Agenten konnten nicht hinzugefügt werden:',
      failedModel: '{{model}} ({{reason}})',
      retry: 'Erneut versuchen',
      view: 'Anzeigen',
      viewAgents: 'Agenten anzeigen',
      existing: 'Hatte bereits einen Agenten:',
      checking: 'Prüfe, welche bereits einen Agenten haben…',
      checkFailed:
        'Konnte nicht prüfen, welche bereits einen Agenten haben; beim Speichern werden diese übersprungen.',
    },
    list: 'Modelldienste',
    columns: { name: 'Name', provider: 'Anbietertyp', status: 'Status' },
    loadFailed: 'Die Modelldienste konnten nicht geladen werden',
    empty: {
      title: 'Noch kein Modellservice',
      description:
        'Sobald Sie einen Modelldienst hinzufügen, können Chat Agents über diesen antworten.',
      readOnly:
        'Bitten Sie einen Administrator, einen Modelldienst hinzuzufügen.',
    },
    add: {
      open: 'Dienst hinzufügen',
      title: 'Fügen Sie einen Modelldienst hinzu',
      provider: 'Anbietertyp',
      created: '{{title}} hinzugefügt.',
    },
    status: {
      on: 'Aktiviert',
      off: 'Deaktiviert',
      noKey: 'Kein API-Schlüssel',
      noModels: 'Kein Modell aktiviert',
    },
    service: {
      edit: '{{title}} bearbeiten',
      defaultHost: 'Provider-Standard',
      actions: 'Weitere Aktionen für {{title}}',
      turnOn: 'Aktivieren',
      turnOff: 'Deaktivieren',
      turnedOn: '{{title}} ist aktiviert.',
      turnedOff: '{{title}} ist deaktiviert.',
      name: 'Name',
      enabled: 'Aktiviert',
      enabledHint:
        'Chat Agents dürfen seine Modelle nur verwenden, solange er aktiv ist.',
      saved: '{{title}} gespeichert.',
      delete: 'Löschen',
      deleteTitle: '{{title}} löschen?',
      deleteDescription:
        'Agenten, die seine Modelle verwenden, antworten nicht mehr, bis ihnen ein anderes gegeben wird. Seine Nutzung und seine Modellpreise bleiben für die Berichte erhalten.',
      deleted: '{{title}} gelöscht.',
    },
    connection: {
      apiKey: 'API-Schlüssel',
      keyPlaceholder: 'Fügen Sie den API-Schlüssel ein',
      baseUrl: 'Basis-URL',
      baseUrlHint:
        'Empty verwendet die Standardeinstellung des Anbieters, {{url}}.',
      baseUrlRequired: 'Die Adresse des Anbieters API.',
      baseUrlInvalid: 'Die Basis URL beginnt mit http:// oder https://.',
      test: 'Testverbindung',
      testing: 'Testen…',
      testOk: 'Verbunden: {{model}} hat geantwortet.',
      testFailed: '{{model}} hat nicht geantwortet: {{message}}',
      testNeedsModel: 'Überprüfen Sie ein Modell, um die Verbindung zu testen.',
      openCodeHint:
        'OpenCode sendet x-opencode-session bei jeder Anfrage (eine Sitzungs-ID pro Konversation). Es bedient jede Modellfamilie über einen eigenen API: DeepSeek, GLM, Kimi und MiMo bis DeepSeek oder OpenAI-compatible, Claude, MiniMax und Qwen bis Anthropic, GPT und Grok bis OpenAI. Fügen Sie mit diesem Basisgerät URL einen Service jeder Art hinzu, den Sie benötigen.',
      baseUrlMissing: 'Geben Sie die Adresse der Anbieter-API ein.',
    },
    models: {
      title: 'Modelle',
      description:
        'Wählen Sie die Modelle aus, die dieser Dienst anbietet, und geben Sie an, wofür jedes gedacht ist: Chat-Modelle erzeugen die Antworten der Agents, Embedding-Modelle indexieren Text für die Suche, Rerank-Modelle ordnen die Suchergebnisse. Für ein Embedding-Modell ist möglicherweise die Dimension der Vektoren anzugeben.',
      fetching: 'Die Modelle des Anbieters werden abgerufen…',
      fetchFailed:
        'Der Anbieter würde seine Modelle nicht auflisten: {{message}}',
      fetch: 'Modelle abrufen',
      search: 'Modelle suchen',
      noMatch: 'Keine Modellübereinstimmungen.',
      empty:
        'Noch kein Modell. Rufen Sie sie vom Anbieter ab oder fügen Sie sie anhand ihrer ID hinzu.',
      add: 'Modell hinzufügen',
      addPlaceholder: 'Modell-ID',
      kind: 'Wofür {{model}} ist',
      kinds: {
        chat: 'Chatten',
        embedding: 'Embedding',
        rerank: 'Neu einstufen',
      },
      test: 'Test {{model}}',
      testOk: 'Beantwortet als {{kind}}.',
      testFailed: 'Nicht geantwortet: {{message}}',
      notKind: {
        chat: 'Dieses Modell sieht nicht wie ein Chat-Modell aus',
        embedding: 'Dieses Modell sieht nicht wie ein Embedding-Modell aus',
        rerank: 'Dieses Modell sieht nicht wie ein Rerank-Modell aus',
      },
      looksLike: '{{notKind}}: Es antwortet als {{kind}}.',
      kindNouns: {
        chat: 'ein Chat-Modell',
        embedding: 'ein Embedding-Modell',
        rerank: 'ein Reranking-Modell',
      },
      dimensions: 'Vektorgröße von {{model}}',
      dimensionsPlaceholder: 'Standard',
      counts: {
        chat: '{{count}} Chat',
        embedding: '{{count}} Embedding',
        rerank: '{{count}} neu eingestuft',
      },
      dimensionsInvalid:
        'Geben Sie eine ganze Zahl von 1 bis 8192 ein oder lassen Sie das Feld leer.',
    },
    filters: {
      allProviders: 'Jeder Anbieter',
      allStatuses: 'Jeder Status',
      clear: 'Filter zurücksetzen',
      provider: 'Anbieter',
      status: 'Status',
    },
    noMatch: 'Kein Modelldienst entspricht der Suche oder den Filtern.',
    search: 'Nach Name, Host oder Anbieter suchen',
  },
  prices: {
    kinds: { chat: 'Chat', embedding: 'Embedding', rerank: 'Rerank' },
    service: {
      disabled: 'Deaktiviert',
      deleted: 'Gelöscht',
      priced: '{{priced}} von {{total}} mit Preis',
    },
    loadFailed: 'Die Modellpreise konnten nicht geladen werden',
    section: {
      noModels: 'Dieser Dienst hat kein Modell zum Bepreisen.',
      inactive: 'Deaktivierte oder gelöschte Dienste',
      onlineHint:
        'Preise je Modelldienst: Chat-Modelle für Chat Agents, Embedding- und Rerank-Modelle für die Wissensdatenbank.',
      title: 'Modellpreise',
      description:
        'Pro Million Tokens. Die Berichte berechnen die Kosten daraus.',
      online: 'Modelldienste',
      noOnline:
        'Noch kein Modell zum Bepreisen. Fügen Sie zuerst einen Modelldienst und seine Modelle hinzu.',
      runner: 'Coding Agents (Codierungstools)',
    },
    price: {
      reload: 'Aktuellen Preis laden',
      changed:
        'Jemand anderes hat diesen Preis gespeichert, während Sie ihn bearbeitet haben. Laden Sie die aktuelle Fassung und nehmen Sie Ihre Änderung erneut vor.',
      changedTitle: 'Dieser Preis wurde geändert',
      conflict:
        'Jemand anderes hat die Preise inzwischen geändert. Die aktuellen Preise werden angezeigt; nehmen Sie Ihre Änderung erneut vor.',
      unpriceDescription:
        'Seine Nutzung kostet in den Berichten dann „—“, bis es wieder einen Preis hat.',
      unpriceTitle: 'Preis für {{model}} entfernen?',
      unprice: 'Preis entfernen',
      dialogDescription: 'Bei {{source}}, pro Million Tokens.',
      dialogTitle: 'Preis für {{model}}',
      modelRequired: 'Geben Sie ein Modell oder Muster ein.',
      required: 'Geben Sie einen Preis ein.',
      notePlaceholder: 'Woher der Preis stammt oder warum er sich geändert hat',
      note: 'Notiz',
      currency: 'Währung',
      edit: 'Preis für {{model}} bearbeiten',
      cacheWrite: 'Cache-Schreiben / 1M',
      cacheRead: 'Cache-Lesen / 1M',
      model: 'Modell',
      state: 'Preisquelle und Aktionen',
      input: 'Eingabe / 1M',
      output: 'Ausgabe / 1M',
      saved: 'Preis von {{model}} gespeichert.',
      remove: 'Den Preis von {{model}} entfernen',
      removed: 'Preis von {{model}} entfernt.',
      unpriced: 'Ohne Preis',
      unpricedHint:
        'Seine Kosten werden in den Berichten mit „-“ angezeigt, bis es einen Preis gibt.',
      via: 'von {{pattern}}',
      viaHint:
        'Bepreist nach der Regel {{pattern}}. Wenn Sie hier sparen, erhält dieses Modell einen eigenen Preis.',
      invalid: 'Preise sind Zahlen von 0 oder mehr.',
      readOnly: 'Nur wer Modellpreise verwaltet, darf diese ändern.',
    },
    tool: {
      description:
        'Welche Läufe von {{tool}} kosten, der Preis richtet sich nach dem Modell, das jeder Lauf meldet.',
      subscription: 'Abonnement (nicht in Rechnung gestellt)',
      subscriptionTag: 'Abonnement',
      subscriptionHint:
        'Bezahlt durch einen monatlichen Plan: Seine Läufe kosten in den Berichten nichts.',
      subscribed: '{{tool}} wird per Abonnement abgerechnet.',
      unsubscribed: '{{tool}} wird nach seinen Preisen abgerechnet.',
      seen: 'Modelle in Läufen gesehen',
      noneSeen: 'Kein Lauf von {{tool}} hat bisher ein Modell gemeldet.',
      rules: 'Preisregeln ({{count}})',
      rulesHint:
        'Eine Regel ist eine Modell-ID oder ein Muster wie claude-sonnet-4*; die genaueste Übereinstimmung gilt.',
      ruleModel: 'Modell oder Muster',
      addRule: 'Preis hinzufügen',
      ruleAdded: 'Preis von {{model}} hinzugefügt.',
    },
  },
  skills: {
    attachments: 'Anhänge',
    globalMount: 'Globale Bindung',
    globalMountDescription:
      'Speichert sofort. Alle zukünftigen Läufe erhalten diese Fähigkeit.',
    mountSaved: 'Anhangseinstellungen gespeichert.',
    mountRetry:
      'Einstellungen konnten nicht geladen werden. Versuchen Sie es noch einmal',
    unavailableTarget: 'Nicht verfügbares Ziel',
    noAttachments: 'Nirgendwo angebracht.',
    title: 'Skills',
    description:
      'Verwalten Sie Skills und legen Sie die Standard-Skills global, für ein Projekt oder ein Arbeitsverzeichnis fest.',
    new: 'Neue Fähigkeit',
    newTitle: 'Neue Fähigkeit',
    newDescription:
      'Schreiben Sie SKILL.md: Der Titeltext benennt und beschreibt die Fertigkeit. Fügen Sie Dateien jetzt oder später hinzu.',
    breadcrumb: 'Skill',
    loadFailed: 'Fertigkeiten konnten nicht geladen werden',
    backToList: 'Zurück zu den Fähigkeiten',
    emptyTitle: 'Noch keine Fähigkeiten',
    emptyDescription:
      'Sobald Sie eine Fertigkeit hinzugefügt haben, lesen Agents deren SKILL.md, wann immer eine Aufgabe sie erfordert.',
    emptyReadOnly:
      'Bitten Sie einen Administrator, eine Fertigkeit hinzuzufügen.',
    content: 'SKILL.md',
    contentHint:
      'Das Feld „name“ im YAML-Kopf (Front Matter) ist der Ordnername des Skills: Eine Änderung benennt den Skill um. Das Feld „description“ sagt den Agents, wann sie ihn lesen sollen.',
    contentTooLarge: 'SKILL.md ist größer als {{max}}.',
    emptyContent: 'Dieser Skill hat noch keinen Inhalt.',
    created: 'Fertigkeit „{{name}}“ erstellt',
    saved: 'Gespeichert als Version {{version}}.',
    saveVersion: 'Neue Version speichern',
    editing: 'Bearbeiten',
    note: 'Notiz',
    notePlaceholder: 'Was hat sich in dieser Version geändert (optional)',
    deleted: 'Fertigkeit „{{name}}“ gelöscht.',
    edit: 'Bearbeiten',
    delete: 'Fertigkeit löschen',
    deleteTitle: 'Skill „{{name}}“ löschen?',
    deleteDescription:
      'Jeder Agent und jeder Ort, der diese Fähigkeit standardmäßig verwendet, verliert sie.',
    readOnly:
      'Nur der Ersteller des Skills und Arbeitsbereichsadministratoren können diesen Skill ändern.',
    conflict:
      'Jemand anderes hat diese Fertigkeit gerade geändert. Die neueste Version wird geladen; versuchen Sie es erneut.',
    conflictTitle: 'Jemand anderes hat diese Fertigkeit gerade geändert',
    conflictDraft:
      'Jemand hat eine neue Version gespeichert, nachdem Sie mit der Bearbeitung begonnen haben, sodass Ihre Änderungen nicht gespeichert wurden. Kopieren Sie, was Sie behalten möchten, laden Sie dann die neueste Version und bearbeiten Sie sie erneut.',
    loadLatest: 'Neueste Version laden',
    mountedAgents: 'Angeschlossene Agents',
    noAgents: 'Noch keinem Agent zugeordnet.',
    defaults: 'Standardfähigkeit von: {{places}}.',
    defaultsSeparator: ', ',
    files: 'Dateien',
    usage: '{{files}}/{{maxFiles}} Dateien · {{size}}/{{maxSize}}',
    uploadTooLarge: '{{name}} ist größer als {{max}}.',
    uploadInvalidName:
      '{{name}} kann hier nicht hinzugefügt werden; benennen Sie es zuerst um.',
    skillTooLarge: 'Eine Fertigkeit hält insgesamt höchstens {{max}}.',
    tooManyFiles: 'Ein Skill enthält höchstens {{max}} Dateien.',
    filesTooLarge: 'Größer als {{max}}: {{paths}}.',
    binaryFile: 'Binärdatei, {{size}}. Es kann hier nicht bearbeitet werden.',
    executable: 'Ausführbar',
    scriptBadge: 'Skript',
    compatibility: 'Kompatibilität: {{value}}',
    fileContent: 'Inhalt von {{path}}',
    export: 'Exportieren',
    exportVersion: 'Version {{version}} als Zip exportieren',
    import: 'Importieren',
    importVersion: 'Neue Version importieren',
    imported: 'Importierter Skill „{{name}}“.',
    importInvalid:
      'Der SKILL.md des Archivs kann nicht verwendet werden: {{problem}}',
    tree: {
      label: 'Skill-Dateien',
      newFile: 'Neue Datei',
      newFolder: 'Neuer Ordner',
      upload: 'Dateien hochladen',
      actionsFor: 'Aktionen für {{name}}',
      rename: 'Umbenennen',
      delete: 'Löschen',
      download: 'Herunterladen',
      replace: 'Ersetzen',
      markExecutable: 'Als ausführbar markieren',
      unmarkExecutable: 'Als nicht ausführbar markieren',
      dropHint:
        'Legen Sie Dateien in einem Ordner ab, um sie dort hochzuladen.',
    },
    entry: {
      description:
        'Namen werden mit den bereits vorhandenen Dateien verglichen.',
      folderHint:
        'Ein leerer Ordner wird nicht gespeichert: Fügen Sie vor dem Speichern eine Datei hinzu.',
      location: 'Standort',
      root: 'Skill-Ordner (/)',
      name: 'Name',
      renameTitle: '„{{name}}“ umbenennen',
      conventional: {
        scripts: 'Code, den Agents ausführen können.',
        references: 'Dokumentationsagenten lesen, wenn sie es brauchen.',
        assets: 'Vorlagen, Bilder und andere Ressourcen.',
      },
      problems: {
        required: 'Geben Sie einen Namen ein.',
        invalid: 'Verwenden Sie einen Namen ohne „/“, außer „.“ Und "..".',
        taken:
          'Eine Datei oder ein Ordner mit diesem Namen ist bereits vorhanden.',
        reserved:
          'SKILL.md ist die Fertigkeit selbst; wähle einen anderen Namen.',
      },
      deleteFileTitle: 'Datei „{{name}}“ löschen?',
      deleteFolderTitle: 'Ordner „{{name}}“ und alles darin löschen?',
      deleteDescription:
        'Es wird aus diesem Entwurf entfernt; Gespeicherte Versionen behalten es.',
    },
    editor: {
      write: 'Schreiben',
      preview: 'Vorschau',
      nothingToPreview: 'Es gibt noch keine Vorschau.',
      noPreview: 'Keine Vorschau für diese Art von Datei.',
    },
    frontMatter: {
      title: 'Korrigieren Sie die vordere Angelegenheit von SKILL.md',
      reasons: {
        missing:
          'Beginnen Sie SKILL.md mit der Titelseite zwischen zwei „---“-Zeilen, mit Name und Beschreibung.',
        yaml: 'Die Titelseite ist kein gültiges YAML.',
        notMapping:
          'Im Vordergrund müssen Schlüssel und Werte stehen, wie zum Beispiel „Name: my-skill“.',
        required: '{{field}} hinzufügen.',
        empty: '{{field}} darf nicht leer sein.',
        type: '{{field}} hat den falschen Typ.',
        tooLong: '{{field}} ist länger als {{max}} Zeichen.',
        pattern:
          'Der Name verwendet Kleinbuchstaben, Ziffern und einzelne Bindestriche und beginnt oder endet nicht mit einem Bindestrich.',
        mismatch: 'Name muss der Name des Ordners sein, der SKILL.md enthält.',
        taken: 'Eine andere Fähigkeit hat diesen Namen; wähle einen anderen.',
      },
    },
    template: {
      description:
        'Was diese Fertigkeit bewirkt und wann ein Agent sie verwenden sollte.',
      title: 'Neue Fähigkeit',
      whenToUse: 'Wann zu verwenden',
      whenToUseHint:
        'Beschreiben Sie die Aufgaben, die diese Fähigkeit erfordern.',
      steps: 'Schritte',
      stepsHint: '1. Der erste Schritt.\n2. Der nächste Schritt.',
      examples: 'Beispiele',
      examplesHint: 'Zeigt eine Eingabe und wie ein gutes Ergebnis aussieht.',
    },
    columns: {
      name: 'Name',
      description: 'Beschreibung',
      files: 'Dateien',
      version: 'Version',
      agents: 'Agenten',
      updated: 'Aktualisiert',
      global: 'Global',
    },
    shipped: {
      tag: 'Von der App',
      available: 'Neue Version verfügbar',
      follows:
        'Gehört zu {{app}} {{version}} und wird mit der App aktualisiert.',
      changed:
        'Gehört zu {{app}}. Hier geändert und wird daher nicht mehr automatisch aktualisiert.',
      offerTitle:
        '{{app}} {{version}} enthält eine neue Version dieser Fähigkeit',
      offerDescription:
        'Diese Fähigkeit wurde hier geändert und daher nicht automatisch aktualisiert. Vergleichen Sie beide und aktualisieren Sie dann oder behalten Sie Ihre Version.',
      offerRestored:
        'Diese Fähigkeit entspricht wieder der Version aus {{app}} und wird daher beim nächsten Start von {{app}} aktualisiert. Vergleichen Sie beide, um jetzt zu aktualisieren.',
      nameTaken:
        'Eine andere Fähigkeit heißt inzwischen {{name}}, und dieses Update stellt genau diesen Namen wieder her. Benennen Sie die andere Fähigkeit um oder löschen Sie sie und aktualisieren Sie dann erneut, oder behalten Sie Ihre Version.',
      compare: 'Vergleichen',
      keep: 'Meine Version behalten',
      update: 'Auf {{version}} aktualisieren',
      compareTitle: 'Aktuelle Version → {{app}} {{version}}',
      compareDescription:
        'Entfallende Zeilen in Rot, neue Zeilen in Grün. Die aktuelle Version bleibt im Verlauf.',
      updated: 'Auf die Version aus {{app}} {{version}} aktualisiert.',
      kept: 'Ihre Version wurde behalten. Eine neuere Version aus {{app}} wird hier angezeigt.',
      stale:
        'Die Fähigkeit oder ihre neue Version wurde inzwischen geändert. Vergleichen Sie erneut.',
      added: 'Hinzugefügt mit {{app}} {{version}}',
      updatedNote: 'Aktualisiert mit {{app}} {{version}}',
      deleteHint:
        'Sie gehört zu {{app}} und wird durch spätere Updates nicht erneut hinzugefügt.',
    },
    versions: {
      title: 'Versionen',
      description:
        'Jeder Speichervorgang erstellt eine neue Version; Agents erhalten immer die neueste Version.',
      current: 'Aktuell',
      compare: 'Vergleiche',
      compareTitle: 'Version {{version}} → Version {{current}}',
      compareDescription:
        'Seitdem entfernte Zeilen in Rot, hinzugefügt in Grün.',
      unchanged: 'unverändert',
      restore: 'Wiederherstellen',
      restoreTitle: 'Version {{version}} wiederherstellen?',
      restoreDescription:
        'Es wird erneut als neueste Version gespeichert; Agents bekommen es bei ihrem nächsten Lauf. Es geht nichts verloren: Die aktuelle Version bleibt im Verlauf.',
      restored:
        'Version {{version}} als Version {{current}} wiederhergestellt.',
      binaryFile: '[binär · {{size}} · {{hash}}]',
      executableFile: '[ausführbar]',
      loadFailed: 'Die Versionen konnten nicht geladen werden',
      compareFailed: 'Diese Version konnte nicht zum Vergleich geladen werden',
    },
    filters: {
      all: 'Alle Skills',
      global: 'Global gebunden',
      notGlobal: 'Nicht global gebunden',
      label: 'Globale Bindung',
      clear: 'Filter zurücksetzen',
    },
    globalMounted: 'Global',
    newForbidden: 'Sie können keine Skills erstellen',
    newForbiddenHint:
      'Zum Erstellen eines Skills ist die Berechtigung zum Verwalten von Skills nötig. Wenden Sie sich an einen Administrator.',
    noMatch: 'Kein Skill entspricht der Suche oder den Filtern.',
    search: 'Nach Name oder Beschreibung suchen',
    globalLoadFailed: 'Global gebundene Skills konnten nicht geladen werden',
    globalUnknown: 'Unbekannt',
  },
  runWait: {
    capacity:
      'Hier verwendete Slots {{used}}/{{limit}}; {{detail}}; Als kostenlos für alle Apps gemeldet {{reportedFree}}',
    reasons: {
      updatePending: 'Runner wartet auf Update; Neue Arbeiten werden pausiert',
      pruning:
        'Runner reinigt Gemeinschaftslager; Neue Arbeiten werden pausiert',
      toolNotInstalled: 'Kein verbundener Runner hat dieses Tool installiert',
      incompatible:
        'Verbundene Runner unterstützen diese Arbeitslast nicht. Upgrade erforderlich',
      restricted:
        'Runner-Richtlinien-, Verzeichnis- oder Variablenbeschränkungen',
      unknown: 'Die Workload-Berechtigung ist nicht festgelegt',
      agentArchived: 'Der Agent ist archiviert',
      delayed: 'Geplant für {{until}}',
      noRunnerOnline: 'Keine Laufzeitumgebung online',
      runnersOffline: 'Seine Laufzeitumgebungen sind offline',
      toolQuota: 'Werkzeugkontingent aufgebraucht; Zurücksetzung: {{until}}',
      toolUnavailable:
        'Tool nicht angemeldet, deaktiviert oder angefordertes Modell nicht verfügbar ({{tool}})',
      noSharedRunner: 'Nur die persönlichen Runner anderer Leute sind online',
      missingFeatures: 'Keine Laufzeitumgebung unterstützt {{features}}',
      secretsNotAllowed:
        'Benötigt eine Teamlaufzeit: {{variables}} ist nur für Teamlaufzeiten vorgesehen',
      sameWorkActive:
        'Wartet auf das Ende des laufenden Laufs für dieselbe Aufgabe',
      concurrencyFull: 'Parallelität voll ({{active}}/{{limit}})',
      runnersBusy: 'Kompatible Runner sind voll',
      toolSlotsFull: '{{tool}}-Steckplätze voll ({{used}}/{{limit}})',
      setupRetrying: 'Die Vorbereitung schlug fehl; Wiederholung: {{detail}}',
      next: 'Weiter für eine kostenlose Laufzeitumgebung',
    },
    unknown: 'In der Warteschlange ({{reason}})',
    quotaResetUnknown: 'unbekannt',
    unknownValue: '—',
  },
  access: {
    section: 'KI',
    businessSection: 'KI',
    businesses: {
      agents: {
        title: 'Agenten und Fähigkeiten',
        description:
          'Die Agenten des Teams und die von ihnen eingesetzten Fähigkeiten.',
        actions: {
          edit: {
            title: 'Change Agents und Fähigkeiten',
            description:
              'Ändern Sie die Einstellungen, Fähigkeiten und Variablen eines Agent, archivieren, wiederherstellen und löschen Sie ihn und bearbeiten Sie Fähigkeiten. Einem Agent werden keine Befugnisse eingeräumt, die über die des Herausgebers hinausgehen',
            related: 'Verwalten (eigene)',
            relatedDescription:
              'Gilt für eigene Agents und selbst erstellte Fähigkeiten. Ändern Sie die Einstellungen, Fähigkeiten und Variablen eines Agent, archivieren, wiederherstellen und löschen Sie ihn und bearbeiten Sie Fähigkeiten. Einem Agent werden keine Befugnisse eingeräumt, die über die des Herausgebers hinausgehen.',
            relatedLabel:
              'Agenten, die ich besitze, und Fähigkeiten, die ich erstellt habe',
            relatedHint:
              'Agenten, deren Eigentümer ich bin, und von mir erstellte Fähigkeiten',
            all: 'Verwalten (alle)',
          },
        },
      },
      cli: {
        title: 'Anwendungs-CLI',
        description:
          'Anwendungs-CLI aus externen Coding-Agents installieren und verwenden.',
        actions: {
          use: {
            title: 'In externen Agents verwenden',
            description:
              'Anwendungs-CLI herunterladen und in externen Coding-Agents anmelden.',
            all: 'In externen Agents verwenden',
          },
        },
      },
      mcpClient: {
        title: 'MCP-Clients',
        description: 'Externe KI-Clients mit einem API-Schlüssel verbinden.',
        actions: {
          use: {
            title: 'MCP verwenden',
            description:
              'Externe KI-Clients über den MCP-Zugriff mit der Anwendung verbinden, beschränkt auf das, was der Aufrufer darf.',
            all: 'MCP verwenden',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agenten',
        runners: 'Laufzeitumgebungen',
        prices: 'Nutzung',
        services: 'Modelldienste',
        skills: 'Fähigkeiten',
        mcp: 'MCP-Zugriff',
        cliAccess: 'CLI-Zugriff',
      },
    },
    mcpSettings: {
      read: 'Einstellungen anzeigen',
      manage: 'Einstellungen verwalten',
    },
    cliSettings: {
      read: 'Einstellungen anzeigen',
      manage: 'Einstellungen verwalten',
    },
    actions: { read: 'Anzeigen', manage: 'Verwalten' },
    keyScopes: {
      agents: {
        title: 'Agenten',
        description:
          'Agents, Skills und Läufe ansehen; Agents und Skills ändern, Läufe abbrechen und wiederholen.',
      },
      runners: {
        title: 'Laufzeitumgebungen',
        description: 'Siehe Runner und Registrierungsmarken; Runner verwalten.',
      },
      prices: {
        title: 'Nutzung',
        description:
          'Nutzung aller Ausführungen und die Modellpreise für die Kostenschätzung anzeigen und Preise ändern.',
      },
      services: {
        title: 'Modelldienste',
        description:
          'Sehen Sie sich die Modeldienste und die von ihnen angebotenen Models an, niemals deren Schlüssel.',
      },
    },
  },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      'Ihre Agenteneinstellungen für neue Gespräche, hinzugefügte Laufzeitumgebungen und den Verbrauch Ihrer Läufe.',
    refreshFailed:
      'Aktualisierung fehlgeschlagen. Angezeigt wird der zuvor geladene Stand.',
    preferences: { title: 'Einstellungen' },
    defaultAgent: {
      title: 'Mein Standardagent',
      description: 'Neue Gespräche, die Sie beginnen, gehen an diesen Agenten.',
      none: 'Ihnen steht noch kein Agent zur Verfügung. Bitten Sie die Administration, einen Agenten hinzuzufügen oder Ihnen das Chatten mit einem zu erlauben.',
    },
    effort: {
      title: 'Denkaufwand',
      description:
        'Legt den Denkaufwand bei neuen Gesprächen fest. Sie können ihn im Gespräch ändern. Unterstützt das Programmierwerkzeug eines Agenten diese Einstellung nicht, gilt dessen Standard.',
      label: 'Mein Denkaufwand',
      default: 'Standard des jeweiligen Agenten',
      saved: 'Denkaufwand gespeichert',
    },
    runner: {
      label: 'Bevorzugte Laufzeitumgebung',
      description:
        'An welche Laufzeitumgebungen Ihre Läufe von Coding-Agenten zuerst gehen. Sind diese ausgelastet, offline oder können den Lauf nicht ausführen, übernimmt die andere Art. Gilt für ab jetzt eingereihte Läufe.',
      auto: 'Automatisch',
      personal: 'Zuerst meine Laufzeitumgebungen',
      team: 'Zuerst Team-Laufzeitumgebungen',
      saved: 'Bevorzugte Laufzeitumgebung gespeichert',
    },
    runtimes: {
      title: 'Meine hinzugefügten Laufzeitumgebungen',
      description:
        'Eine persönliche Laufzeitumgebung führt nur Ihre eigenen Aufträge aus; eine mit dem Team geteilte führt auch dessen Aufträge aus.',
      askAdmin:
        'Wenden Sie sich an die Administration, um eine Laufzeitumgebung hinzuzufügen.',
      add: 'Laufzeitumgebung hinzufügen',
      shared: 'Mit dem Team geteilt',
      none: 'Sie haben noch keine Laufzeitumgebung hinzugefügt',
      noneHint:
        'Fügen Sie eine Laufzeitumgebung hinzu, damit Agents auf Ihrem eigenen Gerät arbeiten.',
      loadFailed: 'Ihre Laufzeitumgebungen konnten nicht geladen werden',
      status: {
        online: 'Online',
        busy: 'Ausgelastet',
        low_disk: 'Wenig Speicherplatz',
        offline: 'Offline',
        revoked: 'Widerrufen',
        upgrade_required: 'Aktualisierung erforderlich',
        updatePending: 'Wartet auf Aktualisierung',
        pruning: 'Wird bereinigt',
      },
    },
    usage: {
      title: 'Mein Verbrauch',
      description: 'Verbrauch Ihrer Läufe in den letzten 30 Tagen.',
      runs: 'Ausführungen',
      tokens: 'Token',
      cost: 'Geschätzte Kosten',
      agent: 'Agent',
      unknownAgent: 'Gelöschter Agent',
      unpriced:
        'Die geschätzten Kosten umfassen {{priced}} von {{total}} Läufen; die übrigen nutzten Modelle ohne Preis.',
      none: 'Sie hatten in den letzten 30 Tagen keine Läufe',
      noneHint:
        'Hier erscheint die Nutzung Ihrer Läufe, sobald Sie mit einem Agent arbeiten.',
      loadFailed: 'Ihr Verbrauch konnte nicht geladen werden',
    },
  },
  format: {
    accountWindow: 'Konto',
    days: '{{count}} T.',
    hours: '{{count}} Std.',
    minutes: '{{count}} Min.',
    seconds: '{{count}} Sek.',
    hoursMinutes: '{{hours}} Std. {{minutes}} Min.',
    minutesSeconds: '{{minutes}} Min. {{seconds}} Sek.',
  },
  pagination: {
    previous: 'Zurück',
    next: 'Weiter',
    page: 'Seite {{page}} von {{pages}}',
    total: '{{count}} insgesamt',
  },
  cli: {
    menuLabel: '{{appName}} im Agenten verwenden',
    dialogTitle: '{{appName}} im Agenten verwenden',
    dialogDescription:
      'Installieren Sie die CLI {{bin}}, damit Ihr lokaler Coding-Agent (Claude Code, Codex, T3 Code usw.) mit Ihren Berechtigungen auf {{appName}} zugreifen kann.',
    readOnlyBadge: 'Nur Lesevorgänge',
    disabledTitle: 'Der CLI-Zugriff ist nicht aktiviert',
    disabledDescription:
      'In dieser Anwendung ist der externe CLI-Zugriff noch nicht aktiviert. Sobald er aktiviert ist, können Mitglieder die CLI in externen Coding-Agenten installieren und sich anmelden.',
    later: 'Später',
    enableNow: 'CLI-Zugriff jetzt aktivieren',
    enabledToast: 'CLI-Zugriff aktiviert',
    usePermissionHint:
      'Ihre Rolle enthält nicht die Berechtigung „In externen Agenten verwenden“, daher wird hier kein temporäres Download-Token erzeugt. Fordern Sie die Berechtigung für die Browser-Anmeldung an oder verbinden Sie sich unten mit einem API-Schlüssel.',
    unavailableDescription:
      'Auf dieser Instanz ist noch kein verteilbares CLI-Paket für {{bin}} verfügbar.',
    unavailableTitle: 'CLI-Paket der Anwendung noch nicht erstellt',
    unavailableHint:
      'Führen Sie den folgenden Build-Befehl aus, um das universelle CLI-Paket für {{bin}} in storage/runners/dist zu erzeugen (oder verknüpfen Sie es während der Entwicklung lokal). Produktions-Builds erledigen das automatisch.',
    buildUniversalLabel: 'Lokal ein verteilbares CLI-Paket erzeugen',
    linkLocalLabel: 'Oder die CLI für die Entwicklung lokal verknüpfen',
    prerequisites:
      'Erfordert Node.js 24 oder neuer. Das temporäre Download-Token ist 30 Minuten gültig (höchstens {{maxDownloads}} Downloads).',
    regenerateToken: 'Token neu erzeugen',
    mintingToken: 'Temporäres Download-Token wird erzeugt…',
    tokenError: 'Das Download-Token für die CLI konnte nicht erzeugt werden.',
    tabs: {
      agent: 'Prompt für den Agenten',
      manual: 'Manuelle Einrichtung',
      apiKey: 'API-Schlüssel-Modus',
    },
    agentTabHint:
      'Fügen Sie diesen Prompt in Claude Code, Codex oder T3 Code ein, um die CLI zu installieren, die Skills einzubinden und sich anzumelden:',
    apiKeyTabHint:
      'Für Headless-Server, CI-Pipelines oder eingeschränkte Automatisierungen authentifizieren Sie sich mit einem API-Schlüssel über {{prefix}}_SERVER und {{prefix}}_API_KEY.',
    manageKeys: 'API-Schlüssel verwalten',
    promptIntro:
      'Richte auf diesem Computer die CLI von {{appName}} (`{{bin}}`) ein, damit du mit {{appName}} unter {{serverUrl}} arbeiten kannst.',
    promptSteps: {
      checkNode:
        'Prüfe, ob Node.js 24 oder neuer installiert ist (unter Windows innerhalb von WSL).',
      install:
        'Installiere die CLI mit diesem kurzlebigen Download-Token (behandle das Token als Geheimnis und wiederhole es nicht in deiner Antwort):\n{{installCommand}}',
      skills:
        'Installiere die mitgelieferten CLI-Skills mit `{{bin}} skills install`.',
      login:
        'Führe `{{loginCommand}}` aus und gib mir den Bestätigungslink und den Code, damit ich im Browser zustimmen kann.',
      verify:
        'Führe zum Schluss `{{bin}} whoami` und `{{bin}} --help` aus, um die Verbindung zu bestätigen.',
    },
    platforms: { unix: 'macOS / Linux', windows: 'Windows (WSL)' },
    wslNote: 'Führen Sie diese Befehle unter Windows in WSL Ubuntu aus.',
    steps: {
      install: 'CLI installieren',
      login: 'Im Browser anmelden',
      skills: 'Mitgelieferte Agent-Skills installieren',
      verify: 'Anmeldung prüfen und Befehle auflisten',
    },
  },
  mcp: {
    title: 'MCP-Zugriff',
    menu: 'MCP',
    description:
      'Stellt die Geschäfts-APIs dieser Anwendung externen KI-Clients über das Standardprotokoll MCP bereit. Authentifizierung, Rollenberechtigungen und Regeln auf Zeilenebene gelten weiterhin.',
    status: {
      enabled: 'Aktiviert',
      disabled: 'Deaktiviert',
      readOnly: 'Schreibgeschützt',
    },
    readOnlyAccess:
      'Sie haben „Einstellungen anzeigen“. Zum Ändern der MCP-Konfiguration benötigen Sie „Einstellungen verwalten“.',
    storeDisabled:
      'Der Konfigurationsspeicher ist deaktiviert. Diese Einstellungen stammen daher aus der Bereitstellungskonfiguration und können hier nicht geändert werden.',
    loadFailed:
      'Einstellungen für den MCP-Zugriff konnten nicht geladen werden',
    enable: {
      title: 'MCP-Zugriff aktivieren',
      description:
        'Solange der Zugriff deaktiviert ist, antwortet der Endpunkt {{path}} mit 404. Sie können die Module unten schon vor dem Aktivieren auswählen.',
    },
    readOnly: {
      title: 'Nur Lesevorgänge',
      description:
        'Ist diese Option aktiviert, können MCP-Clients Daten nur lesen, aber nichts schreiben und keinen Status ändern.',
    },
    endpoint: {
      title: 'MCP-Endpunkt',
      description:
        'Verbinden Sie sich mit einem API-Schlüssel. Mitglieder und eingeschränkte Schlüssel benötigen die Geschäftsberechtigung „MCP verwenden“.',
      copy: 'Endpunkt kopieren',
      copied: 'Endpunkt kopiert',
      guide: 'Einrichtungsanleitung',
    },
    metaTools: 'Integrierte Meta-Werkzeuge:',
    excludedNote:
      'Aktionen, die für die Befehlszeile gesperrt sind, werden nie über MCP angeboten. Aktionen mit hohem Risiko funktionieren nur mit einem Schlüssel, für den sie einzeln ausgewählt wurden.',
    modules: {
      title: 'Modulzugriff',
      description:
        'Legen Sie fest, welche Module freigegeben sind. Eine Aktion ist nur verfügbar, wenn sowohl der Benutzer als auch der API-Schlüssel die Berechtigung haben.',
      open: 'Freigegebene Module: {{open}} / {{total}}',
      readOnlyBanner:
        '„Nur Lesevorgänge“ ist aktiviert: Schreibaktionen sind in der Anzahl je Modul unten nicht enthalten.',
      search: 'Module nach Name oder ID suchen…',
      clearSearch: 'Suche leeren',
      business: 'Geschäftsmodule',
      system: 'System- und Verwaltungsmodule',
      groupOpen: 'Freigegeben: {{open}} / {{total}}',
      blocked: 'Gesperrt',
      actionCount: '{{count}} verfügbar',
      viewActions: 'Aktionen anzeigen',
      hideActions: 'Aktionen ausblenden',
      noMatch: 'Kein passendes Modul gefunden.',
      empty: 'Noch bietet kein Modul Aktionen an',
      emptyHint:
        'Module erscheinen hier, sobald ein installiertes Plugin Aktionen anbietet.',
      read: 'LESEN',
      write: 'SCHREIBEN',
    },
    securityHint:
      'Sicherheitshinweis: Um einen einzelnen externen Client weiter einzuschränken (z. B. Tickets ansehen, aber nicht ändern), stellen Sie ihm unter „API-Schlüssel“ einen eingeschränkten Schlüssel mit minimalen Berechtigungen aus.',
    unsaved: {
      badge: 'Nicht gespeichert',
      message:
        'Die Einstellungen für den MCP-Zugriff enthalten nicht gespeicherte Änderungen',
      reset: 'Zurücksetzen',
      save: 'Speichern',
      saved: 'Gespeichert. Die Änderung gilt sofort.',
      conflict:
        'Ein anderer Benutzer hat die Konfiguration inzwischen geändert. Die neuesten Einstellungen werden angezeigt. Nehmen Sie Ihre Änderung erneut vor.',
    },
    dialog: {
      menuLabel: 'In MCP-Client verwenden',
      title: '{{appName}} in einem MCP-Client verwenden',
      description:
        'Verbinden Sie diese Anwendung über Ihren API-Schlüssel mit einem externen KI-Client. Er erreicht nur, was Ihre Rollenberechtigungen und der Umfang des Schlüssels erlauben.',
      disabledTitle: 'Der MCP-Zugriff ist nicht aktiviert',
      disabledDescription:
        'In dieser Anwendung ist der MCP-Zugriff noch nicht aktiviert. Sobald er aktiviert ist, können sich externe Clients über den standardmäßigen Streamable-HTTP-Endpunkt verbinden.',
      later: 'Später',
      enableNow: 'MCP-Zugriff jetzt aktivieren',
      enabled: 'MCP-Zugriff aktiviert',
      step1: 'MCP-Endpunkt',
      readOnlyBadge: 'Nur Lesevorgänge',
      step2: 'API-Schlüssel vorbereiten',
      step2Hint:
        'Erstellen Sie einen eingeschränkten API-Schlüssel nur mit „MCP verwenden“ und den erforderlichen Aktionen.',
      manageKeys: 'API-Schlüssel verwalten',
      step3: 'Client-Konfiguration',
      copySnippet: 'Konfiguration kopieren',
      snippetCopied: 'Konfiguration kopiert',
      copyPrompt: 'Prompt kopieren',
      promptCopied: 'Prompt kopiert',
      tools: 'Nach dem Verbinden verfügbare Werkzeuge:',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: 'Allgemeiner Prompt',
      },
      snippets: {
        claudeCodeCli:
          '# Option 1: über die Befehlszeile hinzufügen (empfohlen)',
        claudeCodeFile: '# Option 2: in die .mcp.json des Projekts schreiben',
        cursor:
          '// In .cursor/mcp.json (Projekt) oder ~/.cursor/mcp.json (global) schreiben',
        keyEnv: '# API-Schlüssel in der Umgebungsvariablen {{env}} ablegen',
        codexCli: '# Option 1: über die Befehlszeile hinzufügen',
        codexFile: '# Option 2: in ~/.codex/config.toml schreiben',
        opencodeFile:
          '# In opencode.json (Projekt) oder ~/.config/opencode/opencode.json (global) schreiben',
        prompt:
          'Füge diese NocoBase-Anwendung als MCP-Server in deine persönliche Konfiguration auf Benutzerebene ein, damit du ihre Werkzeuge verwenden kannst:\n\n- Name: {{name}}\n- Transport: Streamable HTTP (remote, zustandslos, ohne OAuth)\n- URL: {{url}}\n- Authentifizierung: Jede Anfrage sendet den Header "Authorization: Bearer {{key}}"\n\nSchritte:\n1. Richte den Remote-MCP-Server nach deiner eigenen Dokumentation ein. Schreibe die obige Konfiguration in deine Konfigurationsdatei auf Benutzerebene, niemals in eine Datei eines gemeinsamen Projekts oder Repositorys. Lass {{key}} genau so stehen.\n2. Nenne mir den vollständigen Pfad der geänderten Datei und das Feld mit dem Header, und weise mich darauf hin, dass ich {{key}} dort durch meinen eigenen API-Schlüssel ersetzen muss.\n3. Frage mich im Chat nie nach dem API-Schlüssel und gib ihn niemals aus und wiederhole ihn nicht.\n4. Warte, bis ich dir sage, dass ich ihn eingetragen habe. Lade dann die Konfiguration neu, falls dein Client das braucht, verbinde dich und liste die Werkzeuge des Servers auf, um die Funktion zu prüfen: Du solltest list_modules, list_actions und invoke_action sehen.',
      },
    },
  },
  cliSettings: {
    title: 'CLI-Zugriff',
    menu: 'CLI',
    description:
      'Ermöglicht Mitgliedern, die Anwendungs-CLI in externen Coding-Agenten und Terminals zu installieren und zu nutzen. Authentifizierung, Rollenberechtigungen und Regeln auf Zeilenebene gelten weiterhin.',
    status: {
      enabled: 'Aktiviert',
      disabled: 'Deaktiviert',
      readOnly: 'Schreibgeschützt',
    },
    readOnlyAccess:
      'Sie können die Einstellungen für den CLI-Zugriff anzeigen. Zum Ändern benötigen Sie „Einstellungen verwalten“.',
    storeDisabled:
      'Der Konfigurationsspeicher ist deaktiviert. Diese Einstellungen stammen daher aus der Bereitstellungskonfiguration und können hier nicht geändert werden.',
    loadFailed:
      'Einstellungen für den CLI-Zugriff konnten nicht geladen werden',
    enable: {
      title: 'Externen CLI-Zugriff aktivieren',
      description:
        'Solange der Zugriff deaktiviert ist, werden externe CLI-Installation, Manifest-Abruf und direkte CLI-Aufrufe abgelehnt; gehostete Laufzeitumgebungen und Online-Agenten sind davon nicht betroffen. Sie können Befehlsnamen und Module unten bereits vorher festlegen.',
    },
    readOnly: {
      title: 'Nur Lesevorgänge',
      description:
        'Ist diese Option aktiviert, können externe CLI-Clients nur Lesebefehle ausführen; Schreibbefehle werden ausgeblendet und abgelehnt.',
    },
    brand: {
      binLabel: 'CLI-Befehlsname',
      binFormatError:
        'Verwenden Sie 2 bis 32 Kleinbuchstaben, Ziffern oder Bindestriche, beginnend mit einem Buchstaben.',
      binReservedError:
        '„{{bin}}“ ist reserviert, um Konflikte mit gängigen Systembefehlen zu vermeiden. Wählen Sie einen anderen Namen.',
      binNotEditable:
        'Diese Anwendung verteilt ihre CLI über ein externes npm-Paket; der Befehlsname ist daher durch das Paket festgelegt.',
      envPrefixHint:
        'Umgebungsvariablen verwenden {{prefix}}_SERVER und {{prefix}}_API_KEY.',
      displayNameLabel: 'CLI-Anzeigename',
      displayNameHint:
        'Wird im Installationsdialog, in Hilfetexten und in Agent-Skills angezeigt. Leer lassen, um „{{fallback}}“ zu verwenden.',
      renameWarning:
        'Das Ändern des Befehlsnamens von {{from}} zu {{to}} gilt für neue Installationen und Updates. Bestehende Nutzer können „{{from}} update“ ausführen, um zu „{{to}}“ zu wechseln.',
    },
    install: {
      title: 'Installationsskript',
      description:
        'Mitglieder benötigen unter Geschäftsaktionen die Berechtigung „In externen Agenten verwenden“, um temporäre Download-Tokens zu erstellen und sich anzumelden.',
      notBuilt: 'Nicht erstellt',
      copy: 'Befehl kopieren',
      copied: 'Befehl kopiert',
      guide: 'Einrichtungsanleitung',
    },
    builtInCommands: 'Integrierte Befehle:',
    excludedNote:
      'Routen, die vom CLI-Manifest ausgeschlossen sind, werden nie bereitgestellt; Aktionen mit hohem Risiko erfordern ausdrückliche Berechtigungen.',
    modules: {
      title: 'Modulzugriff',
      description:
        'Legen Sie fest, welche Module externe CLI-Clients entdecken und aufrufen können. Ein Befehl funktioniert nur, wenn auch der Aufrufer die Berechtigung hat.',
      open: 'Freigegebene Module: {{open}} / {{total}}',
      readOnlyBanner:
        '„Nur Lesevorgänge“ ist aktiviert: Schreibbefehle sind in der Anzahl je Modul unten nicht enthalten.',
      search: 'Module oder Befehle suchen…',
      clearSearch: 'Suche leeren',
      business: 'Geschäftsmodule',
      system: 'System- und Verwaltungsmodule',
      groupOpen: 'Freigegeben: {{open}} / {{total}}',
      blocked: 'Gesperrt',
      commandCount: 'Befehle: {{count}}',
      viewCommands: 'Befehle anzeigen',
      hideCommands: 'Befehle ausblenden',
      noMatch: 'Kein passendes Modul und kein passender Befehl gefunden.',
      empty: 'Noch bietet kein Modul CLI-Befehle an',
      emptyHint:
        'Module erscheinen hier, sobald ein installiertes Plugin CLI-Befehle anbietet.',
      read: 'LESEN',
      write: 'SCHREIBEN',
    },
    securityHint:
      'Sicherheitshinweis: Um ein externes Skript oder einen Agenten weiter einzuschränken (z. B. Datensätze lesen, aber nicht ändern), stellen Sie unter „API-Schlüssel“ einen eingeschränkten Schlüssel mit minimalen Berechtigungen aus.',
    unsaved: {
      badge: 'Nicht gespeichert',
      message:
        'Die Einstellungen für den CLI-Zugriff enthalten nicht gespeicherte Änderungen',
      reset: 'Zurücksetzen',
      save: 'Speichern',
      saved: 'Gespeichert. Die Änderung gilt sofort.',
      conflict:
        'Ein anderer Benutzer hat die Konfiguration inzwischen geändert. Die neuesten Einstellungen werden angezeigt. Nehmen Sie Ihre Änderung erneut vor.',
    },
  },
};

export default deDE;
