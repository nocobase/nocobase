import auditLabels from '../../locales/id-ID.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'id-ID', {
    rules: {
      restored: 'Aturan dipulihkan',
      allowed: 'diizinkan',
      notAllowed: 'tidak diizinkan',
      sourceLabel: 'Sumber:',
      source: {
        default: 'Bawaan',
        config: 'config.yml',
        environment: 'Variabel lingkungan',
        store: 'Disimpan di sini',
        code: 'Kode aplikasi',
      },
      reason: {
        environment: 'Ubah {{name}} untuk mengubah aturan ini.',
        locked: 'Dikunci oleh deployment (config.locked).',
        notWritable: 'Ditetapkan oleh deployment; ubah di config.yml.',
      },
      restoreConfig: 'Pulihkan nilai config.yml ({{value}})',
      restoreDefault: 'Pulihkan nilai bawaan ({{value}})',
      storeDisabled:
        'Aplikasi ini tidak menyimpan pengaturan saat berjalan (config.store.type: none). Ubah aturan di config.yml atau variabel lingkungan API_KEYS_*, lalu mulai ulang.',
      shadowed:
        'Tersimpan, tetapi variabel lingkungan tetap menentukan nilai yang dipakai: {{names}}.',
      errors: {
        conflict:
          'Orang lain mengubah pengaturan lebih dulu. Aturan terbaru sudah dimuat; periksa lalu simpan lagi.',
        conflictPending:
          'Orang lain mengubah pengaturan lebih dulu dan server ini belum memuat perubahannya. Perubahan Anda tetap ada; simpan lagi sebentar lagi.',
        readOnly: 'Aplikasi ini tidak dapat menyimpan aturan saat berjalan.',
        locked: 'Deployment mengunci aturan yang Anda ubah.',
        invalid:
          'Ada aturan di luar rentang. Periksa nilainya lalu simpan lagi.',
        forbidden: 'Anda tidak boleh mengubah aturan.',
        failed: 'Tidak dapat menyimpan aturan.',
      },
      leave: {
        title: 'Buang perubahan yang belum disimpan?',
        description: 'Perubahan Anda pada aturan kunci belum disimpan.',
        keep: 'Lanjutkan mengedit',
        discard: 'Buang perubahan',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
