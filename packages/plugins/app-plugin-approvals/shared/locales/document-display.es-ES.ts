import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Borrador',
    running: 'En aprobación',
    returned: 'Devuelta para corregir',
    approved: 'Aprobada',
    rejected: 'Rechazada',
    withdrawnToRevise: 'Retirada, pendiente de cambios',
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
