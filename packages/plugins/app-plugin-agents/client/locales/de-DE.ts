import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Agenteneinstellungen öffnen',
  myConversations: 'Meine Unterhaltungen',
  fileUsage: 'Chat-Anhänge',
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
    delete: 'Löschen',
    edit: 'Bearbeiten',
    save: 'Speichern',
  },
  common: {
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
    secretKeptTail:
      'Gesetzt, endet auf {{tail}} – leer lassen, um ihn zu behalten',
    secretKept: 'Festlegen – leer lassen, um es zu behalten',
  },
  status: {
    loading: 'Wird geladen',
  },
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
    filter: {
      label: 'Show agents',
      all: 'All',
      api: 'Model API',
      machine: 'On a machine',
      disabled: 'Disabled',
      search: 'Search agents',
    },
    add: {
      open: 'Add agent',
      title: 'Add an agent',
      description:
        'Choose how it answers. You can change its settings afterwards.',
      api: {
        title: 'Through a model API',
        description:
          'Answers with a model service you set up, with its own name, instructions and skills.',
      },
      machine: {
        title: 'On a machine',
        description:
          'A coding tool and model a runtime runs, such as Claude Code or Codex.',
      },
    },
    api: {
      preview: 'How it shows in chat',
      newHint:
        'Its name, model and what it may do show here once it is created. People find it in the agent picker under Model API.',
      heading: 'Model API agents',
      hint: 'Answer through a model service. The built-in assistant can be renamed and given another model, not deleted.',
      builtInName: 'Assistant',
      builtIn: 'Built-in',
      noDescription: 'No description',
      defaultModel: 'Default chat model',
      everyone: 'Everyone',
      someRoles_one: '{{count}} role',
      someRoles_other: '{{count}} roles',
      status: { enabled: 'Enabled', disabled: 'Disabled' },
      columns: {
        agent: 'Agent',
        model: 'Model',
        who: 'Who can chat',
        status: 'Status',
      },
      actionsFor: 'Actions for {{name}}',
      edit: 'Edit',
      delete: 'Delete',
      deleted: '{{name}} deleted.',
      deleteTitle: 'Delete {{name}}?',
      deleteHint:
        'People can no longer start conversations with it. Its conversations stay.',
      newTitle: 'New model API agent',
      editTitle: 'Edit agent',
      formHint:
        'What people chat with: its name, the model it calls, what it is told and what it may do.',
      name: 'Name',
      description: 'What it is for',
      model: 'Model',
      newService: 'Neuer Modelldienst …',
      tabs: {
        label: 'Agent-Bereiche',
        settings: 'Einstellungen',
        activity: 'Unterhaltungen und Nutzung',
        history: 'Änderungsverlauf',
      },
      activity: {
        loadFailed: 'Unterhaltungen und Nutzung konnten nicht geladen werden',
        conversations: 'Unterhaltungen, 30 Tage',
        members: 'Mitglieder',
        tokens: 'Token',
        cost: 'Geschätzte Kosten',
        capped: 'Nur die neuesten Unterhaltungen gezählt.',
        none: 'Keine Unterhaltung in den letzten 30 Tagen',
        title: 'Unterhaltung',
        member: 'Mitglied',
        time: 'Letzte Nachricht',
        untitled: 'Ohne Titel',
        privacy:
          'Nur Titel: Die Nachrichten einer Unterhaltung sieht nur, wer sie geführt hat. Die gesamte Nutzung steht auf der Seite „Nutzung“.',
        usageLink: 'Nutzung öffnen',
      },
      history: {
        loadFailed: 'Änderungsverlauf konnte nicht geladen werden',
        empty: 'Noch keine Änderung aufgezeichnet',
        emptyHint: 'Ab jetzt gespeicherte Änderungen erscheinen hier.',
        someone: 'Jemand',
        on: 'An',
        off: 'Aus',
        none: 'Keine',
        skills_one: '{{count}} Skill',
        skills_other: '{{count}} Skills',
        actions: {
          created: 'hat ihn erstellt',
          updated: 'hat ihn geändert',
          enabled: 'hat ihn aktiviert',
          disabled: 'hat ihn deaktiviert',
          restored: 'hat die Standardwerte wiederhergestellt',
          variables: 'hat die Variablen geändert',
          archived: 'hat ihn archiviert',
        },
        fields: {
          name: 'Name',
          description: 'Zweck',
          model: 'Modell',
          instructions: 'Anweisungen',
          capabilities: 'Fähigkeiten',
          skillIds: 'Skills',
          chatRoles: 'Wer chatten darf',
          enabled: 'Aktiviert',
        },
      },
      builtInTitle: 'In die Anwendung eingebaut',
      builtInHint:
        'Er kann nicht gelöscht werden. Name, Modell, Anweisungen und wer chatten darf, lassen sich ändern; „Standard wiederherstellen“ setzt sie zurück.',
      modelHint: 'The default chat model follows the model services page.',
      instructions: 'Instructions',
      instructionsPlaceholder: 'What it is told before every conversation',
      capabilitiesLabel: 'What it may do',
      capabilities: {
        webSearch: 'Search the web',
        attachments: 'Read attached files',
        appData: 'Read and change application data',
      },
      skills: 'Skills',
      enabled: 'Enabled',
      restore: 'Restore defaults',
      create: 'Create',
      created: 'Agent created.',
      saved: 'Agent saved.',
    },
    unavailableNow: 'Derzeit nicht verfügbar',
    title: 'Agenten',
    description:
      'Fügen Sie Agents aus den Modellen hinzu, die Laufzeitumgebungen melden. Der Lead Agent übergibt jeden Schritt einer Aufgabe dem Agent, dessen Beschreibung passt.',
    fromRunners: 'Agenten von Runnern',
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
    emptyDescription:
      'Verbinden Sie einen Runner mit einem angemeldeten Codierungstool und fügen Sie dann unter „Verfügbare Modelle“ einen Agent hinzu.',
    noneInFilter: 'Kein Agent hier.',
    howToAdd:
      'Um einen Agent hinzuzufügen, installieren Sie ein Coding-Tool in einer Laufzeitumgebung und melden Sie sich bei einem Modell an, das Sie nutzen dürfen: Sobald die Laufzeitumgebung es meldet, fügen Sie es unter Verfügbare Modelle hinzu und beschreiben, worin es gut ist. Ein Agent, den nur persönliche Laufzeitumgebungen haben, arbeitet nur an Aufgaben, die ihre Besitzer starten.',
    goodAtMissing: 'Noch nicht geschrieben',
    columns: {
      agent: 'Agent',
      goodAt: 'Gut darin',
      where: 'Wo es läuft',
      effort: 'Argumentationsaufwand',
      state: 'Status',
      chatRoles: 'Wer darf chatten?',
    },
    where: {
      none: 'Kein Runner',
      team_one: '{{count}} Teamläufer',
      team_other: '{{count}} Teamläufer',
      personal_one: '{{count}} persönlicher Runner online',
      personal_other: '{{count}} persönliche Runner online',
      both: '{{team}}-Team · {{personal}} persönlich',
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
      minimal: 'Minimal',
      low: 'Niedrig',
      medium: 'Mittel',
      high: 'Hoch',
      xhigh: 'Extra hoch',
      max: 'Max',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one: 'Von {{count}}-Runner online gemeldet: {{names}}.',
      reportedBy_other: 'Von {{count}}-Runnern online gemeldet: {{names}}.',
      noRunnerNow: 'Kein Runner, der es hat, ist jetzt online.',
      goodAtHint:
        'Mit diesen Worten entscheidet der Lead Agent, was er diesem Agent geben soll. Sagen Sie, was Ihnen passt und was nicht.',
      goodAtRequired:
        'Schreiben Sie, was es gut kann, bevor Sie es aktivieren.',
      effortHint:
        'Der Lead Agent kann es bei der Übergabe der Arbeit nicht ändern.',
      personalOnly:
        'Nur persönliche Laufzeitumgebungen haben ihn: Der Lead Agent übergibt ihm nur Aufgaben, die ihre Besitzer starten.',
    },
    edit: {
      button: 'Bearbeiten',
      buttonFor: '{{name}} bearbeiten',
      title: '{{name}} bearbeiten',
      enabled: 'Aktiviert',
      done: '{{name}} gespeichert',
      model: 'Modell',
    },
    runnerEmpty: {
      title: 'Noch keine Agenten auf Rechnern',
      hint: 'Fügen Sie einen aus den gemeldeten Werkzeugen und Modellen hinzu; Mitglieder wählen ihn dann im Chat.',
      add: 'Agenten auf Rechnern hinzufügen',
    },
    why: {
      summary_one: '{{count}} Agent kann gerade nicht richtig chatten',
      summary_other: '{{count}} Agenten können gerade nicht richtig chatten',
      separator: ': ',
      more_one: 'und {{count}} weiterer.',
      more_other: 'und {{count}} weitere.',
      view: 'Ansehen',
      queuedTitle: 'Neue Unterhaltungen warten',
      cannotTitle: 'Er kann gerade nicht chatten',
      noRunner:
        'Keine Laufzeitumgebung mit ihm ist online; neue Unterhaltungen warten.',
      othersPersonal:
        'Nur persönliche Laufzeitumgebungen anderer haben ihn, und sie nehmen nur Arbeit ihrer Besitzer an.',
      unreported:
        'In letzter Zeit hat keine Laufzeitumgebung sein Werkzeug und Modell gemeldet.',
      noDefault:
        'Er nutzt das Standard-Chatmodell, aber keines ist festgelegt.',
      service: {
        refused:
          'sein Modelldienst {{service}} hat den Schlüssel abgelehnt: {{message}}',
        off: 'sein Modelldienst {{service}} ist ausgeschaltet.',
        missing: 'sein Modelldienst {{service}} existiert nicht mehr.',
      },
      fix: {
        runtimes: 'Laufzeitumgebungen öffnen',
        defaultModel: 'Standard-Chatmodell festlegen',
        chooseModel: 'Anderes Modell wählen',
        replaceKey: 'Schlüssel ersetzen',
        turnOn: 'Dienst einschalten',
      },
    },
    machine: {
      description:
        'Läuft auf den Rechnern des Teams: wofür er gut ist, wer chatten darf und wo er läuft.',
      toolModel: 'Werkzeug und Modell',
      toolModelHint:
        'Nach dem Hinzufügen fest. Für ein anderes Modell einen weiteren Agenten hinzufügen.',
      advanced: 'Erweitert',
      whereTitle: 'Wo er läuft',
      whereAny:
        'Jede verfügbare Laufzeitumgebung, auf der Werkzeug und Modell angemeldet sind. Eine Unterhaltung bleibt auf einer Laufzeitumgebung; eine persönliche nimmt nur Unterhaltungen ihres Besitzers an.',
      noneOnline: 'Gerade ist keine online.',
      more_one: 'und {{count}} weitere',
      more_other: 'und {{count}} weitere',
    },
    available: {
      dialogTitle: 'Agenten auf Rechnern hinzufügen',
      dialogDescription:
        'Wählen Sie aus den Werkzeugen und Modellen, die Ihre Laufzeitumgebungen gemeldet haben. Jeder Agent ist „Werkzeug / Modell“ und läuft auf jeder Laufzeitumgebung, die es hat.',
      refresh: 'Erneut prüfen',
      missingTool: 'Werkzeug oder Rechner fehlt?',
      missingToolHint:
        'Installieren Sie das Werkzeug auf einem Rechner und verbinden Sie ihn als Laufzeitumgebung; seine Werkzeuge erscheinen hier, sobald er sie meldet.',
      connectRuntime: 'Laufzeitumgebung hinzufügen',
      noRuntimeTitle: 'Noch keine Laufzeitumgebung online',
      noRuntimeHint:
        'Verbinden Sie einen Rechner mit Claude Code, Codex oder einem anderen Werkzeug; seine Werkzeuge und Modelle erscheinen hier, sobald er online ist.',
      open: 'Agent hinzufügen',
      title: 'Verfügbare Modelle',
      description:
        'Nur die auf der Laufzeitumgebung ausgewählten Tools werden jemals erkannt und hier aufgeführt. Die von der Anwendung empfohlenen Kombinationen erstellen und aktivieren sich selbst, sobald ein Runner sie meldet; fügen Sie aus jeder anderen einen Agent hinzu.',
      recommended: 'Wird beim Melden automatisch aktiviert',
      added: 'Hinzugefügt',
      add: 'Hinzufügen',
      status: {
        available: 'Verfügbar',
        needsSetup: 'Einrichtung erforderlich',
        versionTooOld: 'Version zu alt',
        failed: 'Erkennung fehlgeschlagen',
      },
      details: 'Tool-Details',
      setupCommand: 'Führen Sie {{command}} auf der Laufzeitumgebung aus.',
      setupUnknown:
        'Dieses Tool muss eingerichtet werden, aber wir kennen den Befehl dafür nicht.',
      upgradeAdvice:
        'Aktualisieren Sie das Tool und seinen ACP-Adapter auf der Laufzeitumgebung auf die neuesten Versionen und starten Sie die Erkennung erneut.',
      minimumVersionUnknown:
        'Die unterstützte Mindestversion des Tools ist unbekannt. Lesen Sie die Kompatibilitätsdokumentation.',
      noDetail: 'Das Tool hat keine weiteren Details angegeben.',
      showMore: 'Mehr anzeigen',
      showLess: 'Weniger anzeigen',
      groupSearchPlaceholder: 'Modelle dieses Tools durchsuchen',
      group_one: '{{tool}} · {{count}} Modell · {{runners}}',
      group_other: '{{tool}} · {{count}} Modelle · {{runners}}',
      runners_one: '{{count}} Runtime',
      runners_other: '{{count}} Runtimes',
      noModels: 'Kein Modell hier.',
      selectedCount_one: '{{count}} ausgewählt',
      selectedCount_other: '{{count}} ausgewählt',
      addSelected: '{{count}} hinzufügen',
      confirmTitle_one: '{{count}} Agent hinzufügen',
      confirmTitle_other: '{{count}} Agents hinzufügen',
      confirmAction_one: '{{count}} hinzufügen',
      confirmAction_other: '{{count}} hinzufügen',
      goodAtNeeded: 'Worin ist er gut?',
      addedCount_one: '{{count}} Agent hinzugefügt.',
      addedCount_other: '{{count}} Agents hinzugefügt.',
      addedPartial:
        '{{succeeded}} hinzugefügt, {{failed}} konnten nicht hinzugefügt werden. Grund jeweils darunter.',
      addFailed:
        '{{failed}} konnten nicht hinzugefügt werden. Grund jeweils darunter; bitte erneut versuchen.',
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
      tabs: {
        settings: 'Einstellungen',
        actions: 'Geschäftsaktionen',
        skills: 'Standardfähigkeiten',
        runs: 'Ausführungen',
      },
      actionsHint:
        'Aktionen, die dieser Agent in den Geschäftsdaten ausführen darf. Auch die Person, die ihn gestartet hat, muss dazu berechtigt sein.',
      actionsNone: 'Dieser Agent hat keine Geschäftsaktionen.',
      skillsHint:
        'Diese Standardfähigkeiten des Teams gelten für jeden Lauf aller Agenten. Sie können sie auf der Seite „Fähigkeiten“ ändern.',
      skillsNone: 'Noch keine Standardfähigkeiten für das Team.',
      skillsUnavailable:
        'Zum Anzeigen benötigen Sie Leserechte für Fähigkeiten.',
    },
    teamDefault: {
      label: 'Standardagent des Teams',
      none: 'Keine',
      hint: 'Neue Gespräche beginnen mit diesem Agenten, sofern kein persönlicher Standard festgelegt wurde. Als Teamstandard sind nur aktive Agenten zulässig, mit denen alle Mitglieder chatten dürfen.',
      saved: 'Standardagent des Teams gespeichert',
    },
  },
  agentTypes: {
    label: 'Agententyp',
    question: 'Was für ein Agent?',
    online: 'Online',
    runner: 'Runner',
    onlineHint:
      'Antworten in Sekundenschnelle auf dem Server durch einen Modelldienst. Keine Laufzeitumgebung erforderlich; Es kann keinen Code berühren.',
    runnerHint:
      'Treibt ein Codierungstool zur Laufzeitumgebung an und arbeitet in einem Arbeitsverzeichnis: Code, Dateien, Befehle.',
    immutable:
      'Ein Agent behält seinen Typ; Erstellen Sie einen anderen Agent für die andere Art.',
    onServer: 'Auf dem Server',
    filterAll: 'Alle Typen',
    noneOfType: 'Kein Agent dieser Art.',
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
    platform:
      'Plattformregeln und -aufgaben · über {{size}}-Zeichen (Englisch)',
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
        'Eine Variable mit diesem Namen existiert; Bearbeiten Sie es stattdessen.',
    },
  },
  scopeVariables: {
    title: 'Variablen und Geheimnisse',
    description:
      'Wird jedem hier tätigen Agent gegeben. Spezifischere Variablen (die eines Arbeitsverzeichnisses, dann die des Agent) überzeugen diese.',
  },
  scopes: {
    workdir: 'Arbeitsverzeichnis',
  },
  subjects: {
    conversation: 'Gespräch',
    consultation: 'Konsultation',
  },
  usage: {
    summary: {
      cost: 'Cost',
      tokens: 'Tokens',
      runs: 'Runs',
      failed: 'Failed runs',
      change: '{{change}} vs previous period',
      noPrevious: 'Nothing to compare with',
    },
    otherUse: {
      title: 'Andere Modellverwendung',
      description:
        'Modellaufrufe außerhalb von Agentenläufen, z. B. Indizierung und Durchsuchen der Wissensdatenbank.',
      purpose: 'Verwendung',
      source: 'Gefragt von',
      model: 'Modell',
      calls: 'Anrufe',
      units: 'Artikel',
      purposes: {
        embedding: 'Einbettungen',
        rerank: 'Neue Rangfolge',
        text: 'Texterzeugung',
      },
    },
    title: 'Verwendung',
    description:
      'Welche Agent laufen gebraucht und was kosten sie bei den aktuellen Modellpreisen?',
    loadFailed: 'Die Nutzung konnte nicht geladen werden',
    groupBy: 'Gruppieren nach',
    groupByValue: 'Gruppierung nach {{group}}',
    emptyState: {
      title: 'Keine Ausführung in diesem Zeitraum',
      hint: 'Die Nutzung erscheint hier, sobald Mitglieder mit Agenten chatten oder Agenten auf Rechnern arbeiten. Versuchen Sie einen anderen Zeitraum.',
      wider: 'Letzte 90 Tage anzeigen',
      chat: 'Zum Chat',
    },
    empty: 'Keine Läufe in diesem Zeitraum.',
    total: 'Insgesamt',
    noGroup: 'Keine',
    unknown: 'Unbekannt',
    onlineTool: 'Online (Modelldienste)',
    setPrices: 'Preise festlegen',
    chart: {
      title: 'Tagestrend',
      metric: 'Anzeigen',
      cost: 'Kosten',
      tokens: 'Token',
      total: 'Insgesamt',
      other: 'Sonstiges',
    },
    pricedNote:
      'Die Kosten decken {{priced}} der {{total}}-Läufe; Für diese Modelle gibt es noch keinen Preis: {{models}}.',
    filters: {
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
      tool: 'Codierungstool',
      type: 'Agententyp',
    },
    columns: {
      failed: 'Fehlgeschlagen',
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
      'Was dem Agent mitgeteilt wurde, als dieser Lauf zuletzt beansprucht wurde.',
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
    summary_one: 'Erstelltes {{created}} · {{count}}-Ereignis',
    summary_other: 'Erstellte {{created}} · {{count}}-Ereignisse',
    took: 'nahm {{duration}}',
    pendingInputs_one: '{{count}} Kommentar wartet auf den Agent',
    pendingInputs_other: '{{count}} Kommentare warten auf den Agent',
    inputDelivered_one: 'An den Agent geliefert',
    inputDelivered_other: '{{count}}-Eingaben werden an den Agent übermittelt',
    tokens: '{{input}}-Tokens rein, {{output}} raus',
    kinds: {
      text: 'Agent',
      thinking: 'Denken',
      toolUse: 'Werkzeug',
      toolResult: 'Ergebnis',
      allowed: 'Erlaubt',
      denied: 'Abgelehnt',
      input: 'Eingabe',
      checkout: 'Zur Kasse',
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
    contextOverflow: 'Das Gespräch wurde für das Model zu lang.',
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
    installed: 'Installed: {{tools}}',
    offline: {
      title: 'Kein Lebenszeichen seit {{time}}',
      hint: 'Zuletzt online {{at}}. Führen Sie {{command}} auf dem Rechner aus, um den Grund zu sehen; nach dem Neustart verbindet er sich wieder und wartende Unterhaltungen gehen weiter.',
    },
    pause: {
      label: 'Pause taking new work',
      hint: 'While paused it takes no new runs or jobs; the work it already holds runs to the end.',
      badge: 'Paused',
    },
    confirmTools: 'Tools to confirm',
    summary: {
      online: 'Online',
      running: 'Running',
      queued: 'Queued',
      free: 'Free slots',
      queuedHint:
        'Runs waiting for a runtime: usually all runtimes are busy, offline or paused, or none has the coding tool they need.',
    },
    offlineAlert_one:
      '{{count}} runtime is offline. Runs that only it can take wait in the queue.',
    offlineAlert_other:
      '{{count}} runtimes are offline. Runs that only they can take wait in the queue.',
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
      providers_one: '{{count}}-Anbieter mit Kontingent',
      providers_other: '{{count}}-Anbieter mit Kontingent',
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
      clearMark: 'Markierung löschen',
      confirmTitle: 'Kontingentmarkierung für {{target}} löschen?',
      confirm:
        'Löschen Sie sie erst, wenn das Kontingent wiederhergestellt ist. {{target}} bekommt sofort wieder Arbeit; ist das Kontingent noch erschöpft, markiert der nächste Lauf es erneut.',
      observed: 'Zuletzt gemeldet {{time}}',
      usedPercent: '{{percent}}% verwendet',
      noUsage: 'Noch keine Kontingentdaten',
      hint: 'Eine Markierung verschwindet zur bekannten Reset-Zeit oder sobald das Tool wieder verfügbares Kontingent meldet. Löschen Sie sie manuell erst, wenn das Kontingent wiederhergestellt ist. Nur der Laufzeitumgebungbesitzer und Administratoren können Markierungen löschen.',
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
      none: 'Keine Begrenzung',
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
  },
  connect: {
    riskHint:
      'Agents get full access to the machine they run on. Use a VM, a container or a machine kept for this.',
    steps: {
      label: 'Steps',
      s1: 'Purpose',
      s2: 'Install',
      s3: 'Confirm tools',
    },
    toolsDetected:
      'These are the coding tools found on it. Choose which it runs; nothing runs until you finish.',
    toolsManual:
      'This runner does not report what is installed. Choose the coding tools it runs.',
    later: 'Choose later',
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
    system: {
      macos: 'macOS',
      linux: 'Linux',
      windows: 'Windows',
    },
  },
  chat: {
    askCard: {
      title: 'Needs your decision',
      approve: 'Approve',
      reject: 'Reject',
      approved: 'Approved, go ahead.',
      rejected: 'Rejected, do not do it.',
    },
    starters: {
      summarize: 'Summarize what this page shows',
      draft: 'Draft a short update about this',
      find: 'Find the records I should look at today',
      all: 'Alle',
      waiting: 'Wartet auf Sie',
      running: 'Läuft',
      untitled: 'Ohne Titel',
      recent: 'Recent conversations',
    },
    failure: {
      title: 'The agent stopped before answering',
      unknown:
        'No reason was given. Try again, or ask a manager to check the model service.',
      resend: 'Send again',
      checkServices: 'Check model services',
      switchAgent: 'Send to another agent',
    },
    agentGroups: {
      api: 'Model API',
      machine: 'On a machine',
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
    // Keep new guidance available in English until this locale is translated.
    executionFailed:
      'Die Ausführung ist fehlgeschlagen. Prüfen Sie die gespeicherte Unterhaltung, bevor Sie es erneut versuchen.',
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
        'Der Online-Fallback-Agent kann nicht antworten ({{reason}}). Dieses Gespräch bleibt bei {{own}}, während es auf einen Runner wartet.',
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
      ...{
        count_one: '{{count}} Schritt',
        count_other: '{{count}} Schritte',
      },
      title: 'Schritte',
      waiting: 'Warten auf eine Laufzeitumgebung, die den Auftrag übernimmt …',
      elapsed: 'Läuft · {{time}}',
      starting: 'Wird gestartet…',
      started: 'Der Agent antwortet.',
      finished: 'Der Agent hat die Antwort abgeschlossen.',
    },
    // Plural forms of the panel wording, outside the typed shape (the rest falls back to English).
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
      modelSearch: 'Modelle suchen',
      noMatchingModels: 'Keine passenden Modelle',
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
        'Zeigt aktive Agenten und erklärt, warum ein Agent gerade nicht antworten kann. Online-Antworten verwenden ein Modell der Anwendung. Andere Agenten warten auf eine verfügbare Laufzeitumgebung.',
    },
    sharing: {
      related: 'Zugehörige Einträge',
      title: 'Snapshot teilen',
      description:
        'Empfänger sehen nur Inhalte bis zum Zeitpunkt der Freigabe. Eine nicht abgeschlossene Runde wird ausgeschlossen. Teilen Sie erneut, um den Snapshot zu aktualisieren.',
      sensitive:
        'Diese Unterhaltung kann vertrauliche Informationen enthalten. Teilen Sie sie nur mit Personen, die sie sehen sollen.',
      asOf: 'Geteilt mit Stand {{time}}',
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
    retrySaving: 'Speichern erneut versuchen',
    cancel: 'Abbrechen',
    editMessage: 'Bearbeiten',
    copyMessage: 'Kopieren',
    refreshReply: 'Neu generieren',
    copyFailed: 'Die Nachricht konnte nicht kopiert werden.',
    resendConfirm: 'Erneut senden',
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
      completed: 'Abgeschlossen.',
      cancelled:
        'Abgebrochen. Prüfen Sie möglicherweise bereits ausgeführte Aktionen, bevor Sie sie wiederholen.',
      failed:
        'Die Antwort ist fehlgeschlagen. Prüfen Sie den Verlauf, bevor Sie entscheiden, ob Sie erneut senden.',
      unknown:
        'Das Ergebnis oder sein gespeicherter Verlauf ist nicht bestätigt. Aktualisieren Sie den Verlauf, bevor Sie entscheiden, ob Sie erneut senden.',
      effectReview:
        'Einige Aktionen wurden möglicherweise ausgeführt. Prüfen Sie ihre Ergebnisse, bevor Sie sie wiederholen.',
    },
    historicalReadOnly:
      'Diese frühere Unterhaltung ist schreibgeschützt. Beginnen Sie einen neuen Chat, um fortzufahren.',
    connectionUnknown:
      'Verbindung unterbrochen. Das Ergebnis ist unbekannt. Aktualisieren Sie den gespeicherten Verlauf, bevor Sie sich für ein erneutes Senden entscheiden.',
    allowAnother: 'Erneutes Senden erlauben (evtl. doppelt)',
    refreshHistory: 'Verlauf aktualisieren',
    title: 'Agent-Chat',
    ask: 'Agenten fragen',
    launcher: 'Agenten öffnen',
    closeLauncher: 'Agenten schließen',
    close: 'Schließen',
    expand: 'Volle Breite',
    restoreSize: 'Zurück zum Seitenpanel',
    openPage: 'Im Vollbild öffnen',
    openInPanel: 'Im Seitenpanel öffnen',
    more: 'Mehr',
    newConversation: 'Neue Unterhaltung',
    rename: 'Umbenennen',
    renameHint: '{{title}} (zum Umbenennen klicken)',
    archive: 'Archivieren',
    unarchive: 'Aus dem Archiv holen',
    you: 'Sie',
    agentGone: 'Gelöschter Agent',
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
    modes: {
      online: 'Online-Agent',
      runner: 'Agenten in Laufzeitumgebungen',
      switchToOnline: 'Zum Online-Agent wechseln',
      switchToRunner: 'Zu Agenten in Laufzeitumgebungen wechseln',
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
      reply: 'Neue Antwort',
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
      inputDelivered: '{{count}} Eingabe(n) an den Agent übermittelt',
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
    title: 'Modelle',
    description:
      'Die von Online-Agents aufgerufenen Modelldienste und die jeweils angebotenen Modelle: Chat-Modelle für Agents, Einbettung und Neubewertung von Modellen für die Suche.',
  },
  defaultModel: {
    title: 'Standard-Chat-Modell',
    description:
      'Online-Agents ohne eigene Modelle antworten damit, z. B. ein neuer Agent oder einer, der mit der Anwendung geliefert wurde.',
    none: 'Es ist noch kein Chat-Modell aktiviert. Fügen Sie einen Modelldienst hinzu und aktivieren Sie ein Chat-Modell: Das erste wird zum Standard.',
    saved: 'Das Standard-Chat-Modell ist jetzt {{model}}.',
  },
  services: {
    usedBy: { column: 'Used by', none: 'No agent' },
    enabled: { column: 'On', toggle: 'Turn {{title}} on or off' },
    defaultChat: {
      title: 'Default chat model',
      hint: 'Agents without a model of their own, the built-in assistant among them, answer with it.',
      none: 'No chat model offered',
      saved: 'Default chat model saved.',
    },
    check: {
      failed: 'Connection failed',
      at: 'Checked {{time}}',
      never: 'Not checked',
      alertTitle: 'A model service refused the last check',
      replaceKey: 'Replace key',
    },
    list: 'Musterdienste',
    columns: {
      name: 'Name',
      provider: 'Anbietertyp',
      status: 'Status',
    },
    loadFailed: 'Die Modelldienste konnten nicht geladen werden',
    empty: {
      title: 'Noch kein Modellservice',
      description:
        'Sobald Sie einen Modelldienst hinzufügen, können Online-Agents über diesen antworten.',
      readOnly:
        'Bitten Sie einen Administrator, einen Modelldienst hinzuzufügen.',
    },
    usage: {
      title: 'Nutzung',
      agents_one: '{{count}} Agent nutzt ihn:',
      agents_other: '{{count}} Agenten nutzen ihn:',
      none: 'Kein Agent nutzt ihn.',
      cost: 'letzte 30 Tage {{cost}}',
    },
    add: {
      description: 'Nach dem Verbinden können Agenten seine Modelle nutzen.',
      keyHint: 'Wird verschlüsselt gespeichert und nie wieder angezeigt.',
      refused: 'Der Anbieter hat abgelehnt: {{message}}',
      more: 'Name und Base-URL (optional)',
      fetch: 'Testen und Modelle abrufen',
      fetchHint: 'Schlüssel eintragen, dann die Modelle des Anbieters abrufen.',
      fetched_one: 'Verbunden · {{count}} Modell gefunden',
      fetched_other: 'Verbunden · {{count}} Modelle gefunden',
      chosenHint_one:
        '{{count}} gängiges Modell ausgewählt; später jederzeit änderbar.',
      chosenHint_other:
        '{{count}} gängige Modelle ausgewählt; später jederzeit änderbar.',
      save: 'Dienst hinzufügen',
      saveWith_one: 'Dienst hinzufügen · {{count}} Modell',
      saveWith_other: 'Dienst hinzufügen · {{count}} Modelle',
      open: 'Dienst hinzufügen',
      title: 'Fügen Sie einen Modelldienst hinzu',
      provider: 'Anbietertyp',
      created: '{{title}} hinzugefügt.',
    },
    status: {
      on: 'An',
      off: 'Aus',
      noKey: 'Kein API-Schlüssel',
      noModels: 'Kein Modell vorhanden',
    },
    service: {
      edit: '{{title}} bearbeiten',
      defaultHost: 'Provider-Standard',
      actions: 'Weitere Aktionen für {{title}}',
      turnOn: 'Einschalten',
      turnOff: 'Ausschalten',
      turnedOn: '{{title}} ist eingeschaltet.',
      turnedOff: '{{title}} ist ausgeschaltet.',
      name: 'Name',
      enabled: 'Aktiviert',
      enabledHint:
        'Online-Agents dürfen ihre Modelle nur verwenden, solange sie aktiv sind.',
      saved: '{{title}} gespeichert.',
      delete: 'Löschen',
      deleteTitle: '{{title}} löschen?',
      deleteDescription:
        'Agenten, die seine Modelle verwenden, antworten nicht mehr, bis ihnen ein anderes gegeben wird, und seine Modellpreise werden gelöscht.',
      deleted: '{{title}} gelöscht.',
    },
    connection: {
      refused: 'Der Anbieter hat den Schlüssel abgelehnt: {{message}}',
      keyKeptHint:
        'Nach dem Speichern sind nur die letzten vier Zeichen sichtbar. Zum Ersetzen einen neuen Schlüssel einfügen.',
      retest: 'Erneut testen',
      testHint:
        'Prüft nur Schlüssel und Adresse; vorher muss kein Modell gewählt werden.',
      listed_one: 'Verbunden · der Anbieter bietet {{count}} Modell',
      listed_other: 'Verbunden · der Anbieter bietet {{count}} Modelle',
      apiKey: 'API-Taste',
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
    },
    models: {
      filter: 'Modellarten',
      all: 'Alle',
      title: 'Modelle',
      description:
        'Sehen Sie sich die Modelle an, die dieser Dienst anbietet, und geben Sie an, wofür sie jeweils gedacht sind: Chat-Modelle, Antworten auf Agents, Einbetten von Modellindextexten für die Suche, Neuordnen von Modellen in der Reihenfolge der Suchergebnisse. Ein Einbettungsmodell kann nach Vektoren einer Größe fragen.',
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
        embedding: 'Einbettung',
        rerank: 'Neu einstufen',
      },
      test: 'Test {{model}}',
      testOk: 'Beantwortet als {{kind}}.',
      testFailed: 'Nicht geantwortet: {{message}}',
      notKind: {
        chat: 'Dieses Modell sieht nicht wie ein Chat-Modell aus',
        embedding: 'Dieses Modell sieht nicht wie ein Einbettungsmodell aus',
        rerank: 'Dieses Modell sieht nicht wie ein Rerank-Modell aus',
      },
      looksLike: '{{notKind}}: Es antwortet als {{kind}}.',
      kindNouns: {
        chat: 'ein Chat-Modell',
        embedding: 'ein Einbettungsmodell',
        rerank: 'ein Reranking-Modell',
      },
      dimensions: 'Vektorgröße von {{model}}',
      dimensionsPlaceholder: 'Standard',
      counts: {
        chat: '{{count}}-Chat',
        embedding: '{{count}}-Einbettung',
        rerank: '{{count}} neu eingestuft',
      },
    },
  },
  prices: {
    loadFailed: 'Die Modellpreise konnten nicht geladen werden',
    page: {
      hint: 'Preise je Million Token, nur zur Kostenschätzung. Zeigt aktivierte und in den letzten 90 Tagen genutzte Modelle.',
      currency: 'Währung',
    },
    section: {
      onlineHint: 'Abrechnung nach Token',
      runnerHint: 'Nur von Laufzeitumgebungen gemeldete Werkzeuge',
      noTools: 'Noch keine Laufzeitumgebung hat ein Werkzeug gemeldet.',
      title: 'Modellpreise',
      description:
        'Pro Million Token, Input/Output. Daraus ermitteln die Berichte die Kosten.',
      online: 'Online (Modelldienste)',
      noOnline:
        'Noch kein Modell mit Preisangabe. Schalten Sie zuerst einen Modelldienst und seine Modelle ein.',
      runner: 'Runner (Codierungstools)',
    },
    price: {
      status: 'Status',
      cacheRead: 'Cache-Lesen / 1M',
      cacheReadOf: 'Cache-Lesepreis von {{model}} je Million Token',
      recent: 'Letzte 30 Tage',
      tokens: '{{tokens}} Token',
      priced: 'Mit Preis',
      model: 'Modell',
      state: 'Preisquelle und Aktionen',
      input: 'Eingabe / 1M',
      output: 'Ausgabe / 1M',
      inputOf: 'Eingabepreis von {{model}}, pro Million Token',
      outputOf: 'Ausgabepreis von {{model}}, pro Million Token',
      save: 'Preis für {{model}} speichern',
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
    bar: {
      label: 'Nicht gespeicherte Preisänderungen',
      changed_one:
        '{{count}} Preis geändert. Beim Speichern werden alle bisherigen Kosten neu geschätzt.',
      changed_other:
        '{{count}} Preise geändert. Beim Speichern werden alle bisherigen Kosten neu geschätzt.',
      invalid: 'Korrigieren Sie vor dem Speichern die rot markierten Beträge.',
      undo: 'Rückgängig',
      save: 'Preise speichern',
      saved: 'Preise gespeichert.',
    },
    tool: {
      byTokens: 'Nach Token',
      bySubscription: 'Abo, keine Schätzung',
      billing: 'Abrechnung von {{tool}}',
      summary: '{{models}} · {{tokens}} Token in 30 Tagen',
      models_one: '{{count}} Modell',
      models_other: '{{count}} Modelle',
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
        'Eine Regel ist eine Modell-ID oder ein Muster wie claude-sonnet-4*; Das spezifischste Spiel gewinnt.',
      ruleModel: 'Modell oder Muster',
      addRule: 'Preis hinzufügen',
      ruleAdded: 'Preis von {{model}} hinzugefügt.',
    },
  },
  skills: {
    filter: {
      all: 'All',
      global: 'Global',
      unused: 'Unused',
      search: 'Search skills',
      none: 'No skill matches.',
    },
    usedBy: {
      column: 'Used by',
      global: 'Every run',
      targets_one: '{{count}} place',
      targets_other: '{{count}} places',
      unused: 'Not used',
    },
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
      'Wiederverwendbare Anweisungen mit unterstützenden Dateien. Hängen Sie Teamstandards global oder an ein Projekt oder Arbeitsverzeichnis an.',
    newDialog: {
      title: 'Neuer Skill',
      description:
        'Name und Zweck landen im Front Matter von SKILL.md; kein YAML nötig.',
      start: 'Ausgangspunkt',
      template: 'Vorlage',
      templateHint: 'Mit „Wann verwenden“, Schritten und Beispielen',
      zip: 'Zip importieren',
      zipHint: 'Ein vorhandenes Skill-Verzeichnis mit SKILL.md',
      name: 'Name',
      nameHint:
        'Kleinbuchstaben, Ziffern und Bindestriche; benennt das Verzeichnis.',
      nameInvalid:
        'Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche, nicht am Anfang oder Ende.',
      what: 'Beschreibung',
      whatHint:
        'Was er tut und wann er gilt; Agenten entscheiden danach, ob sie ihn lesen.',
      whatRequired: 'Bitte den Zweck angeben.',
      zipNote:
        'Die SKILL.md im Zip benennt und beschreibt den Skill; Datei wählen, um zu importieren.',
      create: 'Erstellen und bearbeiten',
    },
    tabs: {
      label: 'Skill-Bereiche',
      content: 'Inhalt',
      use: 'Verwendet von',
      versions: 'Versionen · v{{version}}',
    },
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
      'Der Name der Titelseite ist der Ordnername des Skills: Durch Ändern wird der Skill umbenannt. Die Beschreibung sagt den Agents, wann sie sie lesen sollen.',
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
    usage: '{{files}}/{{maxFiles}}-Dateien · {{size}}/{{maxSize}}',
    uploadTooLarge: '{{name}} ist größer als {{max}}.',
    uploadInvalidName:
      '{{name}} kann hier nicht hinzugefügt werden; Benennen Sie es zuerst um.',
    skillTooLarge: 'Eine Fertigkeit hält insgesamt höchstens {{max}}.',
    tooManyFiles: 'Ein Skill enthält höchstens {{max}}-Dateien.',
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
      line: 'Line {{line}}:',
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
    },
    versions: {
      title: 'Versionen',
      description:
        'Jeder Speichervorgang erstellt eine neue Version; Agents erhalten immer die neueste Version.',
      current: 'Strom',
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
    },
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
      sameWorkActive: 'Nach dem Lauf schon drauf',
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
    section: 'Agententeam',
    businessSection: 'Agententeam',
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
            related:
              'Agents und Fähigkeiten ändern (Agents, die sie besitzen, und Fähigkeiten, die sie erstellt haben)',
            relatedLabel:
              'Agenten, die ich besitze, und Fähigkeiten, die ich erstellt habe',
            relatedHint:
              'Agenten, deren Eigentümer ich bin, und von mir erstellte Fähigkeiten',
            all: 'Change Agents und Fähigkeiten (alle)',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agenten',
        runners: 'Laufzeitumgebungen',
        prices: 'Modellpreise',
        services: 'Musterdienste',
        skills: 'Fähigkeiten',
      },
    },
    actions: {
      read: 'Anzeigen',
      manage: 'Verwalten',
    },
    humanOnly: {
      servicesManage:
        'Das Verwalten von Modelldiensten schreibt Anbieterschlüssel; nur eine Person darf das tun.',
    },
    keyScopes: {
      agents: {
        title: 'Agenten',
        description:
          'Siehe Agents, Fähigkeiten und Läufe; Agents und Fähigkeiten ändern, Läufe abbrechen und wiederholen.',
      },
      runners: {
        title: 'Laufzeitumgebungen',
        description: 'Siehe Runner und Registrierungsmarken; Runner verwalten.',
      },
      prices: {
        title: 'Modellpreise',
        description:
          'Siehe die Modellpreise, anhand derer die Kosten geschätzt werden; ändere sie.',
      },
      services: {
        title: 'Musterdienste',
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
    defaultAgent: { title: 'Mein Standardagent' },
    effort: {
      title: 'Denkaufwand',
      description:
        'Legt den Denkaufwand bei neuen Gesprächen fest. Sie können ihn im Gespräch ändern. Unterstützt das Programmierwerkzeug eines Agenten diese Einstellung nicht, gilt dessen Standard.',
      label: 'Mein Denkaufwand',
      default: 'Standard des jeweiligen Agenten',
      saved: 'Denkaufwand gespeichert',
    },
    runtimes: {
      title: 'Meine hinzugefügten Laufzeitumgebungen',
      description:
        'Persönliche Laufzeitumgebungen führen nur Ihre Aufträge aus. Fügen Sie unter Systemeinstellungen eine Laufzeitumgebung hinzu oder wenden Sie sich an die Administration.',
      none: 'Sie haben noch keine Laufzeitumgebung hinzugefügt.',
      loadFailed: 'Ihre Laufzeitumgebungen konnten nicht geladen werden',
      status: { online: 'Online', offline: 'Offline', revoked: 'Widerrufen' },
    },
    usage: {
      title: 'Mein Verbrauch',
      description: 'Verbrauch Ihrer Läufe in den letzten 30 Tagen.',
      runs: 'Ausführungen',
      tokens: 'Token',
      cost: 'Geschätzte Kosten',
      loadFailed: 'Ihr Verbrauch konnte nicht geladen werden',
    },
  },
};

export default deDE;
