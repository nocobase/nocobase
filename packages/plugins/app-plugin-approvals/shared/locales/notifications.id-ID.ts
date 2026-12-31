import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsIdID: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Persetujuan',
    category: 'Persetujuan',
    todo: {
      name: 'Tugas persetujuan',
      trigger:
        'Ada pengajuan yang menunggu Anda atau tugas yang memerlukan penanggung jawab.',
    },
    cc: {
      name: 'Tembusan persetujuan',
      trigger: 'Sebuah pengajuan ditembuskan kepada Anda.',
    },
    result: {
      name: 'Hasil persetujuan',
      trigger:
        'Pengajuan Anda disetujui, ditolak, dikembalikan, atau dihentikan.',
    },
    recipients:
      'Penanggung jawab, penerima tembusan, atau pemohon; administrator untuk tugas tanpa penanggung jawab.',
    businessRule:
      'Setiap tugas atau hasil diberitahukan satu kali melalui saluran yang dipilih administrator persetujuan.',
    languagePolicy:
      'Setiap penerima menerima notifikasi dalam bahasa pilihannya.',
    variables: {
      title: 'Ringkasan peristiwa',
      body: 'Isi notifikasi',
    },
  },
  audit: {
    operations: {
      executeAction: 'Jalankan tindakan persetujuan khusus',
      terminate: 'Hentikan pengajuan persetujuan',
      handover: 'Serahkan tugas persetujuan',
      publish: 'Terbitkan alur persetujuan',
      createVersion: 'Buat versi persetujuan',
      editVersion: 'Edit versi persetujuan',
      deleteVersion: 'Hapus versi persetujuan',
      activate: 'Gunakan versi persetujuan',
      rollback: 'Kembalikan alur persetujuan',
      deleteFlow: 'Hapus alur persetujuan',
      settings: 'Ubah pengaturan alur persetujuan',
      copyVersion: 'Salin versi persetujuan',
      versionEnv: 'Tetapkan orang pada versi persetujuan',
      importPackages: 'Impor paket persetujuan',
      retryExternalSync: 'Coba ulang sinkronisasi persetujuan eksternal',
    },
  },
};

export default notificationsIdID;
