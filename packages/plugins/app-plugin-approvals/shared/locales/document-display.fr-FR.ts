import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Brouillon',
    running: 'En approbation',
    returned: 'Renvoyée pour modification',
    approved: 'Approuvée',
    rejected: 'Refusée',
    withdrawnToRevise: 'Retirée, à modifier',
    withdrawn: 'Annulée',
    terminated: 'Interrompue',
    unassigned: 'Sans personne chargée',
  },
  values: {
    yes: 'Oui',
    no: 'Non',
  },
};

export default display;
