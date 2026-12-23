import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Rascunho',
    running: 'Em aprovação',
    returned: 'Devolvida',
    approved: 'Aprovada',
    rejected: 'Rejeitada',
    withdrawnToRevise: 'Retirada',
    withdrawn: 'Cancelada',
    terminated: 'Encerrada',
    unassigned: 'Sem pessoa designada',
  },
  values: {
    yes: 'Sim',
    no: 'Não',
  },
};

export default display;
