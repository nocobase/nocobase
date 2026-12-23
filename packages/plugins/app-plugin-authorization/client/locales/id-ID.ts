import auditLabels from '../../locales/id-ID.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const idID: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: 'Isi kolom ini.',
    invalidValue: 'Periksa nilai ini.',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: 'Peran ini hanya dapat diberikan kepada: {{types}}.',
      typeNotAllowed: 'Peran ini tidak dapat diberikan kepada: {{type}}.',
    },
  },
  permissionSets: {
    builtIn: {
      root: 'Administrator sistem',
      member: 'Anggota',
    },
  },
  sections: {
    pages: 'Izin halaman',
    page: 'Halaman',
    business: 'Izin usaha',
    administration: 'Administrasi',
    other: 'Lainnya',
  },
  options: {
    roles: auditLabels.options.roles,
    defaultAndSharing: 'Gunakan cakupan data default',
    actions: {
      assign: 'Kelola tugas',
      configure: 'Konfigurasi',
      read: 'Baca',
      create: 'Buat',
      update: 'Perbarui',
      delete: 'Hapus',
      access: 'Akses',
    },
    settingsModules: {
      authorization: 'Otorisasi',
    },
    pages: {
      all: 'Semua halaman',
      allDescription:
        'Izinkan akses ke setiap halaman, termasuk halaman yang ditambahkan nanti.',
    },
    settings: {
      'permission-sets': 'Kumpulan izin',
      'authentication-settings': 'Masuk dan autentikasi',
    },
    subjectTypes: {
      authenticated: 'Semua pengguna yang masuk',
      authenticatedDescription:
        'Berlaku untuk setiap pengguna dengan sesi masuk yang valid.',
      user: 'Pengguna',
    },
    recordAccessPolicies: {
      allRecords: 'Semua Catatan',
      recordsIOwn: 'Catatan yang Saya Miliki',
      recordsICreated: 'Catatan yang Saya Buat',
      customFilter: 'Filter Khusus',
      customFilterHint: 'Pilih rekaman dengan kondisi filter khusus.',
    },
  },
};

export default idID;
