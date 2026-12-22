import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Alur',
  },
  enable: 'Aktifkan',
  flowSwitch: 'Aktifkan alur persetujuan',
  invalidVersion: 'Versi “{{version}}” tidak ada',
  versionFailed: 'Versi ini tidak dapat dimuat',
  noVersion: 'Persetujuan ini belum memiliki versi',
  noVersionHint:
    'Impor definisinya dari repositori untuk membuat versi pertama.',
  versions: {
    activate: 'Gunakan versi ini',
    activated: 'V{{no}} kini menjadi versi saat ini',
    history: 'Riwayat versi',
    viewing: 'Sedang dilihat',
    view: 'Lihat',
    actionsOf: 'Tindakan V{{no}}',
    remove: 'Hapus versi',
    deleteCurrent: 'Aktifkan versi lain sebelum menghapus versi ini.',
  },
};

export default versionPage;
