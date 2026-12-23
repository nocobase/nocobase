import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Borrador',
    running: 'En aprobación',
    returned: 'Devuelta',
    approved: 'Aprobada',
    rejected: 'Rechazada',
    withdrawnToRevise: 'Retirada',
    withdrawn: 'Anulada',
    terminated: 'Finalizada',
    unassigned: 'Sin persona asignada',
  },
  values: {
    yes: 'Sí',
    no: 'No',
  },
};

export default display;
