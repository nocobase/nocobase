import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Buat set izin',
      assignPermissionSet: 'Tetapkan set izin',
      unassignPermissionSet: 'Batalkan penetapan set izin',
      updatePermissionSet: 'Edit set izin',
      deletePermissionSet: 'Hapus set izin',
    },
  },
  sections: {
    pages: 'Akses halaman',
    page: 'Halaman',
    business: 'Operasi bisnis',
    administration: 'Sistem dan alat',
    other: 'Lainnya',
  },
  options: {
    roles: {
      title: 'Peran & izin',
      view: 'Lihat',
      create: 'Buat',
      edit: 'Edit',
      delete: 'Hapus',
      assign: 'Tetapkan anggota',
      humanOnly:
        'Mengubah peran berarti mengubah apa yang boleh dilakukan anggotanya, jadi hanya pengguna yang sudah masuk yang boleh melakukannya.',
    },
    defaultAndSharing: 'Gunakan cakupan data bawaan',
    actions: {
      assign: 'Kelola penetapan',
      configure: 'Atur',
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
      'permission-sets': 'Set izin',
      'authentication-settings': 'Autentikasi',
    },
    subjectTypes: {
      authenticated: 'Semua pengguna yang sudah masuk',
      authenticatedDescription:
        'Berlaku untuk setiap pengguna dengan sesi masuk yang valid.',
      user: 'Pengguna',
    },
    recordAccessPolicies: {
      allRecords: 'Semua catatan',
      recordsIOwn: 'Catatan yang menjadi tanggung jawab saya',
      recordsICreated: 'Catatan yang saya buat',
      customFilter: 'Filter khusus',
      customFilterHint: 'Pilih catatan dengan kondisi filter khusus.',
    },
  },
};

export default idID;
