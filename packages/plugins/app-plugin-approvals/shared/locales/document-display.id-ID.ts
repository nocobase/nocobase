import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Draf',
    running: 'Menunggu persetujuan',
    returned: 'Dikembalikan',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    withdrawnToRevise: 'Ditarik kembali',
    withdrawn: 'Dibatalkan',
    terminated: 'Dihentikan',
    unassigned: 'Perlu penanggung jawab',
  },
  values: {
    yes: 'Ya',
    no: 'Tidak',
  },
};

export default display;
