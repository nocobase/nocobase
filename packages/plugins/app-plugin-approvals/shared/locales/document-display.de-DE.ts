import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Entwurf',
    running: 'In Genehmigung',
    returned: 'Zur Überarbeitung zurückgegeben',
    approved: 'Genehmigt',
    rejected: 'Abgelehnt',
    withdrawnToRevise: 'Zurückgezogen, wartet auf Änderungen',
    withdrawn: 'Storniert',
    terminated: 'Beendet',
    unassigned: 'Bearbeiter fehlt',
  },
  values: {
    yes: 'Ja',
    no: 'Nein',
  },
};

export default display;
