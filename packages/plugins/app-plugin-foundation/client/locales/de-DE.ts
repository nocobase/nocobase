import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'Welche Plugins diese Anwendung nutzt, in welcher Version, und wie man die übrigen aktiviert.',
    edition: 'Edition und Support',
    editionDescription:
      'Sehen Sie Ihre aktuelle Edition und die erweiterten Funktionen der kommerziellen Editionen oder kontaktieren Sie uns für weitere Unterstützung.',
  },
  editionSupport: {
    title: 'Edition und Support',
    description:
      'Sehen Sie Ihre aktuelle Edition und die erweiterten Funktionen der kommerziellen Editionen oder kontaktieren Sie uns für weitere Unterstützung.',
    current: {
      title: 'Community-Version',
      description:
        'Kostenlos, Open Source und bereit für den Produktiveinsatz. Code und Daten bleiben auf Ihren eigenen Servern, auch in isolierten Netzen.',
    },
    upgrade: {
      title: 'Auf eine kommerzielle Edition upgraden',
      description:
        'Einmalige Dauerlizenz ohne Gebühren pro Benutzer oder Anwendung. Upgraden Sie diese Anwendung direkt und behalten Sie bestehenden Code und Daten.',
      portal: 'Im Customer Portal upgraden',
      pricing: 'Editionen und Preise vergleichen',
    },
    professional: {
      title: 'Professional-Edition',
      description:
        'Für Teams, die visuelle Freigaben, Unternehmensanmeldung und offiziellen Support benötigen.',
      includes: 'Alles aus Community, zusätzlich',
      features: {
        approvals:
          'Freigaben Pro: visueller Designer, Abstimmungen, Weiterleitung und Vertretung',
        lifecycle:
          'Bedingte Verzweigungen im Lebenszyklus und über- sowie untergeordnete Teilabläufe',
        sso: 'LDAP / Active Directory sowie Integration mit Feishu, DingTalk und WeCom',
        databases: 'Weitere Datenbanken: Dameng, KingbaseES und OceanBase',
        studio:
          'Studio-Workflows mit mehreren Rollen, Bereitstellungsfreigaben und Unternehmensanmeldung',
        support:
          'Einmaliger Bereitstellungsservice und privater Ticket-Support (Erstreaktion innerhalb von 12 Stunden)',
      },
    },
    enterprise: {
      title: 'Enterprise-Edition',
      description:
        'Für teamübergreifende Zusammenarbeit, geschäftskritische Systeme und Auslieferungen an mehrere Kunden.',
      includes: 'Alles aus Professional, zusätzlich',
      features: {
        orgChart:
          'Berichtslinien und Organigramme mit Excel-Import und Änderungsprotokollen',
        audit:
          'Audit-Protokolle auf Datenbankebene mit Vorher-Nachher-Vergleich, Export und Aufbewahrungsfristen',
        architecture:
          'Multi-Portal, Multi-App-Arbeitsbereich und Mandantenfähigkeit',
        cluster:
          'Hochverfügbarkeits-Clustering (Bereitschaftsprüfungen, Redis und RabbitMQ)',
        studio:
          'Studio-Qualitätspläne, automatisierte Release-Regression und umgebungsübergreifende Releases',
        priority:
          '3 Tage Bereitstellung, Schulung und Einführung sowie Prioritätssupport (Erstreaktion innerhalb von 4 Stunden)',
      },
    },
    contact: {
      title: 'Nicht sicher, welche Edition passt?',
      description:
        'Sagen Sie uns, welches System Sie aufbauen, wie viele Personen es nutzen und wann der Start geplant ist. Fragen zur Community-Edition können Sie im Forum stellen.',
      sales: 'Kontakt aufnehmen',
      forum: 'Forum der Community',
    },
  },
  access: {
    section: 'System',
    settings: { plugins: 'Plugins' },
    actions: { read: 'Anzeigen' },
  },
  page: {
    title: 'Plugins',
    description:
      'Welche Plugins diese Anwendung nutzt. Ein Plugin zu aktivieren oder zu deaktivieren ändert den Code der Anwendung und wirkt erst nach einem Neustart, deshalb zeigt diese Seite die auszuführenden Befehle statt Schalter.',
    deployed:
      'Um ein Plugin zu aktivieren, registrieren Sie es im Quellprojekt und stellen Sie die Anwendung erneut bereit.',
    attention_one:
      '{{count}} Plugin braucht Aufmerksamkeit und steht ganz oben.',
    attention_other:
      '{{count}} Plugins brauchen Aufmerksamkeit und stehen ganz oben.',
    search: 'Nach Name oder Paket suchen',
    refresh: 'Aktualisieren',
    empty: 'Kein Plugin passt',
    loadFailed: 'Die Plugins konnten nicht geladen werden',
    noPlugins: 'Keine Plugins',
    noPluginsHint:
      'Hier erscheinen die in dieser Anwendung registrierten Plugins.',
  },
  filters: {
    label: 'Anzeigen',
    all: 'Alle',
    enabled: 'Aktiviert',
    disabled: 'Nicht aktiviert',
    attention: 'Braucht Aufmerksamkeit',
    reset: 'Zurücksetzen',
  },
  source: {
    label: 'Herkunft',
    all: 'Alle Herkünfte',
    official: 'Offiziell',
    custom: 'Eigenentwicklung',
    'third-party': 'Drittanbieter',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Version',
    status: 'Status',
    actions: 'Aktionen',
  },
  status: {
    enabled: 'Aktiviert',
    skillsOnly: 'Aktiviert · Nur Skills',
    enabledAttention: 'Aktiviert · Braucht Aufmerksamkeit',
    disabled: 'Nicht aktiviert',
    preinstalled: 'Nicht aktiviert · Vorinstalliert',
    disabledAttention: 'Nicht aktiviert · Braucht Aufmerksamkeit',
    unknown: 'Unbekannt · Neu bauen',
    loading: 'Wird geladen',
    refreshing: 'Wird aktualisiert',
  },
  edition: {
    pro: 'Professional',
    enterprise: 'Enterprise',
  },
  policy: {
    deprecated: 'Veraltet',
  },
  reasons: {
    partialData:
      'Nur teilweise aktiviert: Seine Daten und seine API sind nicht registriert, daher lädt nichts, was es bereitstellt. Führen Sie den Reparaturbefehl aus, um das zu beheben.',
    partialPages:
      'Nur teilweise aktiviert: Seine Seiten sind nicht registriert und werden daher nicht angezeigt. Führen Sie den Reparaturbefehl aus, um das zu beheben.',
    partialCli:
      'Nur teilweise aktiviert: Die zugehörigen Befehle von pnpm nocobase fehlen. Führen Sie den Reparaturbefehl aus, um das zu beheben.',
    devDependency:
      'Aktiviert, wird aber beim Bereitstellen der Anwendung nicht mitgenommen, sodass es in der Live-Anwendung fehlt. Führen Sie den Reparaturbefehl aus, um das zu beheben.',
    notDeclared:
      'Aktiviert, aber die package.json der Anwendung deklariert es nicht. Führen Sie den Reparaturbefehl aus, um es erneut zu deklarieren.',
    missingRequires_one:
      '„{{title}}“ benötigt {{names}}, das nicht aktiviert ist.',
    missingRequires_other:
      '„{{title}}“ benötigt {{names}}, die nicht aktiviert sind.',
    other:
      'In dieser Anwendung nicht vollständig eingerichtet. Führen Sie den Aktivierungsbefehl erneut aus, um das zu beheben.',
    requiresFirst_one:
      'Zuerst aktivieren: {{names}} (im Aktivierungsbefehl enthalten)',
    requiresFirst_other:
      'Zuerst aktivieren: {{names}} (im Aktivierungsbefehl enthalten)',
    unknown:
      'Diese Anwendung wurde gebaut, bevor der Build festhielt, welche Kommandozeilen-Plugins sie registriert. Ob dieses aktiviert ist, lässt sich hier nicht feststellen. Führen Sie pnpm build erneut aus und stellen Sie neu bereit, um es zu sehen.',
  },
  actions: {
    commands: 'Befehle',
    commandsFor: 'Befehle für {{title}}',
    enable: 'So aktivieren',
    enableFor: 'So aktivieren Sie {{title}}',
    close: 'Schließen',
    done: 'Fertig',
  },
  commands: {
    title: 'Befehle für {{title}}',
    description:
      'Führen Sie jeden Befehl einzeln im Code-Verzeichnis der Anwendung aus und starten Sie sie danach neu; für die Live-Anwendung erneut bauen und bereitstellen.',
    fixTitle: 'Reparieren',
    fix: 'Registriert es überall erneut, wo es hingehört, und behebt, was Aufmerksamkeit braucht.',
    updateTitle: 'Aktualisieren',
    update: 'Aktualisiert es auf die neueste Version.',
    disableTitle: 'Deaktivieren',
    unregister:
      'Deaktiviert es und behält es als Entwicklungsabhängigkeit; seine Daten bleiben erhalten.',
    blockedByDependents_one:
      'Es kann nicht allein deaktiviert werden: {{names}} hängt davon ab. Deaktivieren Sie sie in dieser Reihenfolge: {{order}}.',
    blockedByDependents_other:
      'Es kann nicht allein deaktiviert werden: {{names}} hängen davon ab. Deaktivieren Sie sie in dieser Reihenfolge: {{order}}.',
    blockedByCode_one:
      'Es kann noch nicht deaktiviert werden: Der eigene Code der Anwendung importiert es in {{files}}. Entfernen Sie zuerst diesen Import.',
    blockedByCode_other:
      'Es kann noch nicht deaktiviert werden: Der eigene Code der Anwendung importiert es in {{files}}. Entfernen Sie zuerst diese Importe.',
    restoreDependency:
      'Seine Deklaration fehlt in der package.json der Anwendung. Führen Sie den Reparaturbefehl aus oder fügen Sie {{packageName}} wieder zu dependencies hinzu, bevor Sie es deaktivieren.',
    optionalDependents_one:
      '{{names}} nutzt es optional und funktioniert auch ohne es weiter, verliert aber die Funktionen, die darauf angewiesen sind.',
    optionalDependents_other:
      '{{names}} nutzen es optional und funktionieren auch ohne es weiter, verlieren aber die Funktionen, die darauf angewiesen sind.',
  },
  enable: {
    title: '{{title}} aktivieren',
    description: 'Im Code-Verzeichnis der Anwendung ausführen:',
    requires_one:
      '{{title}} benötigt {{names}}, das ebenfalls noch nicht aktiviert ist; der Befehl aktiviert es zuerst.',
    requires_other:
      '{{title}} benötigt {{names}}, die ebenfalls noch nicht aktiviert sind; der Befehl aktiviert sie zuerst.',
    optional_one:
      '{{names}} ist optional: {{title}} funktioniert ohne es und nutzt es für weitere Funktionen, sobald es aktiviert ist. Der Befehl lässt es weg.',
    optional_other:
      '{{names}} sind optional: {{title}} funktioniert ohne sie und nutzt sie für weitere Funktionen, sobald sie aktiviert sind. Der Befehl lässt sie weg.',
    development:
      'Lokale Entwicklung: Starten Sie danach pnpm dev neu und laden Sie diese Seite neu, um es aktiviert zu sehen.',
    live: 'Live-Anwendung: Änderung committen, pnpm build --tar ausführen und mit dem Installer aktualisieren.',
    data: 'Beim ersten Start werden seine Tabellen angelegt. Wird es später mit plugin unregister deaktiviert, bleiben seine Daten erhalten.',
  },
  dialog: {
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyLine: '{{line}} kopieren',
    copiedLine: '{{line}} kopiert',
    copyFailed:
      'Kopieren fehlgeschlagen; markieren Sie den Befehl und kopieren Sie ihn.',
    close: 'Verstanden',
  },
  listFeedback: {
    clear: 'Filter zurücksetzen',
    loading: 'Plugins werden geladen',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; die zuvor geladenen Plugins werden angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Neuer Versuch…',
    signIn: 'Anmelden',
    forbidden: 'Sie haben keine Berechtigung, Plugins anzuzeigen',
    unauthenticated: 'Ihre Sitzung ist abgelaufen; melden Sie sich erneut an',
  },
  pendingFeedback: {
    longWait: 'Das dauert länger als üblich. Sie können weiter warten.',
    working: 'Wird bearbeitet…',
  },
};

export default deDE;
