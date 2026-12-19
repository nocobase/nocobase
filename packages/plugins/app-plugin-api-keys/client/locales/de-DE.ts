import auditLabels from '../../locales/de-DE.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'de-DE', {
    rules: {
      restored: 'Regel wiederhergestellt',
      allowed: 'erlaubt',
      notAllowed: 'nicht erlaubt',
      sourceLabel: 'Quelle:',
      source: {
        default: 'Standard',
        config: 'config.yml',
        environment: 'Umgebungsvariable',
        store: 'Hier gespeichert',
        code: 'Anwendungscode',
      },
      reason: {
        environment: 'Ändern Sie {{name}}, um diese Regel zu ändern.',
        locked: 'Vom Deployment gesperrt (config.locked).',
        notWritable: 'Vom Deployment festgelegt; ändern Sie sie in config.yml.',
      },
      restoreConfig: 'config.yml-Wert wiederherstellen ({{value}})',
      restoreDefault: 'Standard wiederherstellen ({{value}})',
      storeDisabled:
        'Diese Anwendung speichert während der Ausführung keine Einstellungen (config.store.type: none). Ändern Sie die Regeln in config.yml oder in den Umgebungsvariablen API_KEYS_* und starten Sie neu.',
      shadowed:
        'Gespeichert, aber eine Umgebungsvariable bestimmt weiterhin den Wert: {{names}}.',
      errors: {
        conflict:
          'Jemand anderes hat die Einstellungen zuerst geändert. Die aktuellen Regeln wurden geladen; prüfen Sie sie und speichern Sie erneut.',
        conflictPending:
          'Jemand anderes hat die Einstellungen zuerst geändert, und dieser Server hat die Änderung noch nicht geladen. Ihre Änderungen bleiben erhalten; speichern Sie gleich noch einmal.',
        readOnly:
          'Diese Anwendung kann die Regeln während der Ausführung nicht speichern.',
        locked: 'Das Deployment sperrt eine Regel, die Sie geändert haben.',
        invalid:
          'Eine Regel liegt außerhalb des zulässigen Bereichs. Prüfen Sie die Werte und speichern Sie erneut.',
        forbidden: 'Sie dürfen die Regeln nicht ändern.',
        failed: 'Die Regeln konnten nicht gespeichert werden.',
      },
      leave: {
        title: 'Ungespeicherte Änderungen verwerfen?',
        description:
          'Ihre Änderungen an den Schlüsselregeln wurden nicht gespeichert.',
        keep: 'Weiter bearbeiten',
        discard: 'Änderungen verwerfen',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
