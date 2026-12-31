import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessIdID: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Hanya berlaku dengan Approvals Pro. Izin ini dipertahankan agar peran yang menerimanya saat Approvals Pro terpasang tetap dapat dimuat; matikan jika Anda tidak akan memasang ulang Approvals Pro.',
    businesses: {
      flows: {
        title: 'Alur persetujuan',
        description:
          'Definisi alur persetujuan, drafnya, versi, dan pengaturan.',
        actions: {
          view: {
            title: 'Lihat alur persetujuan',
          },
          manage: {
            title: 'Kelola alur persetujuan',
            description:
              'Buat dan rancang alur, jalankan pengujian, dan impor versi kandidat tanpa kode.',
          },
          code: {
            title: 'Edit kode persetujuan',
            description:
              'Tulis atau impor halaman khusus dan hook dengan akses basis data tingkat sistem.',
          },
          publish: {
            title: 'Terbitkan alur persetujuan',
            description:
              'Ganti versi, aktifkan atau nonaktifkan alur, dan izinkan pengeditan langsung versi aktif.',
          },
          configure: {
            title: 'Atur peserta persetujuan',
          },
          delete: {
            title: 'Hapus alur persetujuan',
          },
        },
      },
      documents: {
        title: 'Pengajuan persetujuan',
        description:
          'Semua pengajuan dari semua alur dan tindakan administrator padanya.',
        actions: {
          view: {
            title: 'Lihat semua pengajuan',
          },
          manage: {
            title: 'Kelola pengajuan',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Serahkan tugas persetujuan' },
        },
      },
    },
  },
};

export default accessIdID;
