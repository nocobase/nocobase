import type { ConfigClientResource } from './en-US.js';

const deDE: ConfigClientResource = {
  fileUsage: 'Markenbilder',
  access: {
    settings: { appearance: 'Erscheinungsbild' },
    actions: { read: 'Ansehen', manage: 'Ändern' },
  },
  common: { loading: 'Wird geladen' },
  workspace: {
    leaveTitle: 'Ungespeicherte Änderungen verwerfen?',
    stay: 'Weiter bearbeiten',
  },
  page: {
    retry: 'Erneut versuchen',
    noStore: {
      description:
        'Ändern Sie config.yml oder Umgebungsvariablen und starten Sie neu. Für Änderungen im laufenden Betrieb setzen Sie config.store.type: database.',
    },
  },
  item: {
    reset: 'Auf Standard zurücksetzen',
    willReset: 'Wird auf {{value}} zurückgesetzt',
  },
  settings: {
    shorthand:
      '{{setting}} ist in config.yml auf {{value}} gesetzt. Entfernen Sie den Eintrag dort, um es hier zu ändern.',
    leaveDescription: 'Noch nicht gespeicherte Änderungen gehen verloren.',
    leave: 'Verwerfen und verlassen',
    loadFailed: 'Die Einstellungen konnten nicht geladen werden.',
    saved: 'Gespeichert.',
    savedReloading:
      'Gespeichert. Die Seite wird neu geladen, um die Änderung zu übernehmen …',
    savedRestart:
      'Gespeichert. Die Änderung wird nach dem Neustart der Anwendung wirksam.',
    pendingRestart:
      'Einige gespeicherte Änderungen werden nach einem Neustart der Anwendung wirksam.',
    valueRefused: 'Dieser Wert wurde nicht akzeptiert.',
    invalid: 'Prüfen Sie diese Werte: {{settings}}',
    conflict:
      'Jemand anderes hat die Konfiguration zuerst geändert. Ihre Änderungen bleiben erhalten; speichern Sie erneut, um sie anzuwenden.',
    save: 'Speichern',
  },
  draft: { discard: 'Verwerfen' },
  save: {
    saving: 'Wird gespeichert…',
    failed: 'Die Änderungen konnten nicht gespeichert werden.',
  },
  sections: {
    client: {
      title: 'Erscheinungsbild',
      description:
        'Legen Sie Anwendungsname, Markenbilder, Standarddarstellung und Navigationslayout fest.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Farbschema der Vorschau',
      sidebar: 'Seitenleiste der Vorschau',
      expanded: 'Ausgeklappt',
      collapsed: 'Eingeklappt',
      label: 'Live-Vorschau',
      unsaved: 'Enthält ungespeicherte Änderungen',
      settings: 'Systemeinstellungen',
      inHeader: 'Einstellungen',
    },
    basics: { title: 'Allgemein' },
    brand: {
      hint: 'Laden Sie ein Bild hoch oder geben Sie einen mit / beginnenden Pfad unter public/ oder einen https://-Link ein',
      hintNoUploads:
        'Geben Sie einen mit / beginnenden Pfad unter public/ oder einen https://-Link ein. Zum Hochladen ist ein Standard-Speicherdatenträger nötig.',
      darkPreview: 'Dunkle Vorschau',
      watermarkBuiltin: 'Standard: NocoBase',
      watermarkNone: 'Leer: kein Wasserzeichen',
      watermarkHide: 'Wasserzeichen ausblenden',
      fallbacks: {
        dark: 'Logo des hellen Modus',
        mark: 'Logo des hellen Modus',
        markDark: 'Zeichen des hellen Modus',
      },
      image: {
        upload: 'Hochladen',
        invalid:
          'Ein lokaler Pfad beginnt mit /, etwa /logo.svg, oder verwenden Sie einen https://-Link',
        failed: 'Das Bild konnte nicht geladen werden. Prüfen Sie die Adresse.',
        type: 'Verwenden Sie ein PNG-, JPEG-, WebP-, SVG- oder ICO-Bild.',
        size: 'Das Bild darf höchstens 2 MB groß sein.',
        uploadFailed:
          'Das Bild konnte nicht hochgeladen werden. Versuchen Sie es erneut.',
      },
      title: 'Marke',
      logo: 'Logo',
      appTitle: 'Anwendungstitel',
      favicon: 'Browser-Tab-Symbol',
      imagePlaceholder: '/logo.svg oder https://…',
      watermark: 'Marken-Wasserzeichen',
      logos: {
        light: 'Logo (heller Modus)',
        dark: 'Logo (dunkler Modus)',
        mark: 'Logozeichen (heller Modus)',
        markDark: 'Logozeichen (dunkler Modus)',
      },
    },
    appearance: {
      hint: 'Persönliche Einstellungen haben Vorrang vor diesen Standards.',
      preferences: 'Zu den Einstellungen',
      title: 'Farbschema und Design',
      scheme: 'Standard-Farbschema',
      schemes: {
        system: { title: 'Wie das System' },
        light: { title: 'Hell' },
        dark: { title: 'Dunkel' },
      },
      theme: 'Standard-Design',
      themes: {
        default: { title: 'Großzügig' },
        compact: { title: 'Kompakt' },
      },
    },
    layout: {
      openModeHint:
        'Wie persönliche Einstellungen über das Kontomenü geöffnet werden',
      title: 'Navigation und Layout',
      sidebar: 'Seitenleistenstil',
      sidebars: {
        sidebar: { title: 'Am Rand' },
        floating: { title: 'Schwebend' },
        inset: { title: 'Eingesetzt' },
      },
      entry: 'Zugang zu den Systemeinstellungen',
      entries: {
        sidebar: { title: 'Seitenleiste unten links' },
        header: { title: 'Kopfzeile, neben dem Avatar' },
        none: {
          title: 'Ausgeblendet',
          description:
            'Speichern Sie vor dem Ausblenden die Adresse der Systemeinstellungen.',
        },
      },
      openModes: { page: 'Seite', dialog: 'Dialog' },
      footer: 'Fußzeile der Seitenleiste',
      footerTitle: 'Titel',
      footerSubtitle: 'Untertitel',
      footerHref: 'Link',
    },
  },
  panel: { readOnly: 'Schreibgeschützt' },
  catalog: {
    defaultLocale: { title: 'Standardsprache' },
    personalSettingsOpenMode: {
      title: 'Öffnungsmodus der persönlichen Einstellungen',
    },
    sidebarFooterTitle: { title: 'Titel der Seitenleisten-Fußzeile' },
    sidebarFooterSubtitle: { title: 'Untertitel der Seitenleisten-Fußzeile' },
    sidebarFooterHref: { title: 'Link der Seitenleisten-Fußzeile' },
  },
};

export default deDE;
