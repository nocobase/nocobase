import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Demodaten zurücksetzen',
      description:
        'Den täglichen Termin prüfen und bei Fälligkeit die Demodaten wiederherstellen.',
    },
  },
  authorization: {
    title: 'Demodaten',
    read: 'Anzeigen',
    manage: 'Erzeugen und löschen',
    configuration: 'Demokonfiguration',
    configure: 'Konfigurieren',
  },
  errors: {
    readOnly: 'Dies ist eine Demo. Änderungen können nicht gespeichert werden.',
  },
};
export default resource;
