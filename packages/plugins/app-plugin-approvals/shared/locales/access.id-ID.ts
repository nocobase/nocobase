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
              'Membuat dan merancang alur persetujuan, menulis kodenya, menjalankan pengujian, mengimpor versi, dan memilih versi yang digunakan. Pemegang izin, atau agen yang bertindak atas namanya, dapat menulis hook yang berjalan di dalam transaksi persetujuan dengan hak basis data tingkat sistem dan dapat membaca serta menulis tabel apa pun kecuali tabel milik persetujuan itu sendiri. Ini setara dengan administrator sistem: berikan izin ini hanya kepada administrator sistem.',
          },
          configure: {
            title: 'Atur peserta persetujuan',
          },
          delete: {
            title: 'Hapus alur persetujuan',
            humanOnly: 'Menghapus alur persetujuan tidak dapat dibatalkan.',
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
            humanOnly:
              'Menghentikan persetujuan dan tindakan administrator lainnya memengaruhi pekerjaan pengguna lain sehingga harus dilakukan langsung oleh pengguna.',
          },
        },
      },
    },
  },
};

export default accessIdID;
