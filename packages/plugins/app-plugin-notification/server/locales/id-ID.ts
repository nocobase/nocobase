import type { NotificationServerResource } from './en-US.js';

const idID: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Templat tidak valid atau variabel tidak dikenal.',
    templateChanged: 'Templat ini telah berubah. Muat ulang sebelum menyimpan.',
    logNotFound: 'Log notifikasi tidak ditemukan.',
    kindNotFound: 'Templat notifikasi tidak ditemukan.',
    channelNotFound: 'Tidak ada saluran notifikasi aktif bernama “{{name}}”.',
    channelTestUnsupported:
      'Saluran “{{name}}” tidak dapat mengirim pesan uji.',
    channelNoRecipient:
      'Saluran “{{name}}” tidak memiliki alamat atau perangkat Anda.',
    deliveryNotFound: 'Pengiriman tidak ditemukan.',
    deliveryNotRetryable:
      'Pengiriman ini tidak dapat dicoba ulang: hanya pengiriman gagal yang salurannya tidak berubah yang bisa.',
    retryReasonRequired: 'Masukkan alasan percobaan ulang.',
    preferenceUnknown: 'Notifikasi ini tidak memiliki saluran tersebut.',
    preferenceRequired:
      'Notifikasi ini selalu dikirim lewat saluran ini; tidak dapat dimatikan.',
    channelUnavailable:
      'Saluran “{{name}}” dinonaktifkan atau gagal dimulai. Periksa pengaturannya dan log server.',
    deliveryChannelUnavailable:
      'Saluran pengiriman ini dinonaktifkan atau tidak dapat dimulai, jadi tidak dapat dicoba ulang sekarang.',
    rateLimited:
      'Terlalu banyak permintaan. Coba lagi dalam {{retryAfterSeconds}} detik.',
    settingsReadOnly: 'Konfigurasi aplikasi ini tidak bisa diubah di sini.',
    settingInvalid: '“{{field}}” bukan nilai yang valid.',
    settingRequired: 'Isi “{{field}}”.',
    channelEntryTaken:
      'Layanan pengirim bernama “{{name}}” sudah ada. Pilih nama lain.',
    channelEntryInUse:
      '“{{entry}}” masih dipakai oleh {{users}}, jadi saluran tidak dapat dihapus. Alihkan dulu ke layanan pengirim lain.',
    channelNameTaken: 'Saluran bernama “{{name}}” sudah ada.',
    channelNotDeletable:
      'Saluran “{{name}}” berasal dari config.yml atau kode aplikasi, jadi hanya bisa dinonaktifkan.',
    smtpConfigLoadFailed:
      'Konfigurasi saat ini gagal dimuat. Server email belum dapat diubah. Periksa log server, perbaiki konfigurasi, lalu coba lagi.',
    settingsChanged:
      'Pengaturan berubah sejak Anda membukanya. Nilai terbaru sudah dimuat; tinjau lalu simpan lagi.',
    settingsStoreDisabled:
      'Menyimpan pengaturan di sini dimatikan untuk aplikasi ini.',
    settingsSecretsUnavailable:
      'Nilai ini tidak bisa disimpan di sini karena aplikasi belum bisa menyimpan rahasia. Atur di config.yml atau variabel lingkungan.',
    settingsLocked:
      'Nilai ini diatur oleh config.yml atau variabel lingkungan, jadi tidak bisa diubah di sini.',
    settingsRejected: 'Pengaturan tidak dapat disimpan.',
  },
  audit: {
    previewTemplate: 'Pratinjau templat notifikasi',
    updateKindTemplate: 'Perbarui teks templat notifikasi',
    resetTemplate: 'Pulihkan teks bawaan templat notifikasi',
  },
  test: {
    title: 'Notifikasi uji',
    body: 'Ini adalah pesan uji dari Pengaturan sistem › Notifikasi untuk saluran “{{channel}}”.',
  },
  authorization: {
    section: 'Pesan',
    title: 'Notifikasi',
    read: 'Lihat',
    manage: 'Kelola',
    configure: 'Atur',
  },
  channelIssues: {
    unknownType:
      'Tidak ada plugin terpasang yang menyediakan jenis saluran ini. Pasang plugin yang menyediakannya atau perbaiki jenisnya.',
    startFailed:
      'Saluran gagal dimulai dengan konfigurasinya. Periksa pengaturannya dan log server.',
    restartToStart:
      'Tersimpan. Saluran mulai bekerja setelah aplikasi dimulai ulang.',
    restartToApply:
      'Perubahan yang disimpan berlaku setelah aplikasi dimulai ulang.',
    restartToRemove: 'Dihapus. Saluran hilang setelah aplikasi dimulai ulang.',
  },
  settings: {
    usedByChannel: 'Saluran notifikasi {{name}}',
    runtime: {
      groups: {
        delivery: 'Pengiriman',
        logs: 'Log pengiriman',
        rateLimits: 'Batas frekuensi',
      },
      maxAttempts: 'Percobaan per pengiriman',
      attemptsUnit: 'kali',
      retryInterval: 'Jeda antar percobaan',
      secondsUnit: 'detik',
      jobs: 'Antrean tugas',
      retentionDays: 'Simpan catatan selama',
      retentionDaysHint:
        'Notifikasi selesai yang lebih lama dari ini dihapus otomatis. Isi 0 untuk menyimpannya selamanya.',
      daysUnit: 'hari',
      pruneBatchSize: 'Notifikasi yang dihapus per batch',
      pruneBatchSizeHint:
        'Turunkan nilai ini jika pembersihan memperlambat basis data.',
      rateLimits: {
        channelTest: 'Uji saluran',
        deliveryRetry: 'Pengiriman ulang',
        kindPreview: 'Pratinjau templat',
        preferencesUpdate: 'Perubahan preferensi',
      },
    },
  },
};

export default idID;
