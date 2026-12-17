import type { NotificationServerResource } from './en-US.js';

const idID: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Templat tidak valid atau variabel tidak dikenal.',
    templateChanged: 'Templat telah berubah. Muat ulang.',
    logNotFound: 'Log notifikasi tidak ditemukan.',
    kindNotFound: 'Template notifikasi tidak ditemukan.',
    channelNotFound: 'Tidak ada saluran notifikasi aktif bernama "{{name}}".',
    channelTestUnsupported:
      'Saluran "{{name}}" tidak dapat mengirim pesan uji.',
    channelNoRecipient:
      'Saluran "{{name}}" tidak memiliki alamat atau perangkat Anda.',
    deliveryNotFound: 'Pengiriman tidak ditemukan.',
    deliveryNotRetryable:
      'Pengiriman ini tidak dapat dicoba ulang: hanya pengiriman gagal yang salurannya tidak berubah yang bisa.',
    retryReasonRequired: 'Masukkan alasan percobaan ulang.',
    preferenceUnknown: 'Notifikasi ini tidak memiliki saluran tersebut.',
    preferenceRequired:
      'Notifikasi ini selalu dikirim lewat saluran ini; tidak dapat dimatikan.',
    channelUnavailable:
      'Kanal "{{name}}" dinonaktifkan atau gagal dimulai. Periksa pengaturannya dan log server.',
    deliveryChannelUnavailable:
      'Saluran pengiriman ini dinonaktifkan atau tidak dapat dimulai, jadi tidak dapat dicoba ulang sekarang.',
    rateLimited:
      'Terlalu banyak permintaan. Coba lagi dalam {{retryAfterSeconds}} detik.',
    settingsReadOnly: 'Konfigurasi aplikasi ini tidak bisa diubah di sini.',
    settingInvalid: '"{{field}}" bukan nilai yang valid.',
    settingRequired: 'Isi "{{field}}".',
    channelNameTaken: 'Kanal bernama "{{name}}" sudah ada.',
    channelNotDeletable:
      'Kanal "{{name}}" berasal dari config.yml atau kode aplikasi, jadi hanya bisa dinonaktifkan.',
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
    updateKindTemplate: 'Perbarui teks template notifikasi',
  },
  test: {
    title: 'Notifikasi uji',
    body: 'Ini adalah uji dari Pengaturan › Notifikasi untuk saluran "{{channel}}".',
  },
  authorization: {
    section: 'Pesan',
    title: 'Notifikasi',
    read: 'Lihat',
    manage: 'Kelola',
    configure: 'Konfigurasi',
  },
  channelIssues: {
    unknownType:
      'Tidak ada plugin terpasang yang menyediakan jenis kanal ini. Pasang plugin yang menyediakannya atau perbaiki jenisnya.',
    startFailed:
      'Kanal gagal dimulai dengan konfigurasinya. Periksa pengaturannya dan log server.',
    restartToStart:
      'Tersimpan. Kanal mulai bekerja setelah aplikasi dimulai ulang.',
    restartToApply:
      'Perubahan yang disimpan berlaku setelah aplikasi dimulai ulang.',
    restartToRemove: 'Dihapus. Kanal hilang setelah aplikasi dimulai ulang.',
  },
  settings: {
    runtime: {
      groups: {
        delivery: 'Pengiriman',
        rateLimits: 'Batas frekuensi',
      },
      maxAttempts: 'Percobaan per pengiriman',
      maxAttemptsEffect:
        'Termasuk yang pertama. 1 berarti pengiriman gagal tidak dicoba lagi.',
      attemptsUnit: 'kali',
      retryInterval: 'Jeda antar percobaan',
      retryIntervalEffect:
        'Berapa lama pengiriman gagal menunggu sebelum dicoba lagi.',
      secondsUnit: 'detik',
      jobs: 'Antrean tugas',
      jobsEffect:
        'Konfigurasi tugas latar tempat pengiriman berjalan. Kosong memakai yang bawaan.',
      rateLimitsEffect:
        'Seberapa sering satu orang boleh melakukan tiap tindakan ini; lewat dari itu harus menunggu.',
      rateLimits: {
        channelTest: 'Uji kanal',
        deliveryRetry: 'Pengiriman ulang',
        kindPreview: 'Pratinjau template',
        preferencesUpdate: 'Perubahan preferensi',
      },
    },
  },
};

export default idID;
