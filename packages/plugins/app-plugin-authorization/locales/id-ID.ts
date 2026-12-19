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
    pages: 'Izin halaman',
    page: 'Halaman',
    business: 'Izin usaha',
    administration: 'Administrasi',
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
        'Mengubah peran mengubah apa yang boleh dilakukan anggotanya; hanya orang yang masuk yang boleh melakukannya.',
    },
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
