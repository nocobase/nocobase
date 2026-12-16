import type { NotificationServerResource } from './en-US.js';

const idID: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Templat tidak valid atau variabel tidak dikenal.',
    templateChanged: 'Templat telah berubah. Muat ulang.',
    logNotFound: 'Log notifikasi tidak ditemukan.',
    kindNotFound: 'Jenis notifikasi tidak ditemukan.',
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
      'Saluran "{{name}}" dinonaktifkan atau tidak dapat dimulai. Periksa konfigurasinya di config.yml dan log server.',
    deliveryChannelUnavailable:
      'Saluran pengiriman ini dinonaktifkan atau tidak dapat dimulai, jadi tidak dapat dicoba ulang sekarang.',
    rateLimited:
      'Terlalu banyak permintaan. Coba lagi dalam {{retryAfterSeconds}} detik.',
  },
  audit: {
    updateKindTemplate: 'Ubah teks jenis notifikasi',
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
  },
  channelIssues: {
    unknownType:
      'Tidak ada plugin terpasang yang menyediakan jenis kanal ini. Pasang plugin penyedianya atau perbaiki jenisnya di config.yml.',
    startFailed:
      'Kanal tidak dapat dimulai dengan konfigurasinya. Periksa pengaturannya di config.yml dan log server.',
  },
};

export default idID;
