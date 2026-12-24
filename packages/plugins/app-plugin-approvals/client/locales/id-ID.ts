import accessIdID from '../../shared/locales/access.id-ID.js';
import notificationsIdID from '../../shared/locales/notifications.id-ID.js';
import taskCenterUiIdID from '../extensions/nocobase-task-center-ui/locales/id-ID.js';
import adminIdID from './admin.id-ID.js';
import centerIdID from './center.id-ID.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const idID: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiIdID, {
    label: 'Sumber tugas',
    search: 'Cari persetujuan',
    noMatches: 'Tidak ada persetujuan yang cocok',
    subjects: 'Persetujuan di {{name}}',
    summary: 'Halaman {{page}} dari {{pages}}, {{total}} persetujuan',
  }),
  ...accessIdID,
  ...notificationsIdID,
  delivery: {
    pending: 'Belum pernah diaktifkan',
    unpublished: 'V{{no}} belum diterbitkan',
  },
  fileUsage: 'Lampiran persetujuan',
  nav: {
    center: 'Persetujuan',
    groupApprovals: 'Persetujuan',
    admin: 'Persetujuan',
    administration: 'Administrasi persetujuan',
    adminDescription:
      'Tinjau persetujuan yang diajukan dan kelola alur persetujuan.',
  },
  center: centerIdID,
  admin: adminIdID,
  timeControl: {
    hour: 'Jam',
    minute: 'Menit',
  },
  actions: {
    close: 'Tutup',
    done: 'Selesai',
  },
  status: {
    loading: 'Memuat',
  },
};

export default idID;
