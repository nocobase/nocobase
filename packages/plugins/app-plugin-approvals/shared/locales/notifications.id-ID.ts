import type notificationsEnUS from './notifications.en-US.js';

const notificationsIdID: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Persetujuan',
    category: 'Persetujuan',
    todo: {
      name: 'Tugas persetujuan',
      trigger:
        'Ada pengajuan yang menunggu Anda, seseorang mengingatkan Anda, atau tugas memerlukan penanggung jawab.',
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
      'Setiap tugas atau hasil diberitahukan satu kali melalui kanal yang dipilih administrator persetujuan.',
    languagePolicy: 'Dikirim dalam bahasa pilihan setiap penerima.',
    variables: {
      title: 'Apa yang terjadi',
      body: 'Isi notifikasi',
    },
  },
  audit: {
    operations: {
      retryExternalSync: 'Coba ulang sinkronisasi persetujuan eksternal',
      executeAction: 'Jalankan tindakan persetujuan khusus',
      terminate: 'Hentikan pengajuan persetujuan',
      handover: 'Serahkan tugas persetujuan',
      publish: 'Terbitkan alur persetujuan',
      createVersion: 'Buat versi persetujuan',
      editVersion: 'Edit versi persetujuan',
      deleteVersion: 'Hapus versi persetujuan',
      activate: 'Aktifkan versi persetujuan',
      rollback: 'Kembalikan alur persetujuan',
      deleteFlow: 'Hapus alur persetujuan',
      settings: 'Ubah pengaturan alur persetujuan',
      versionEnv: 'Tetapkan orang pada versi persetujuan',
      importPackages: 'Impor paket persetujuan',
    },
  },
};

export default notificationsIdID;
