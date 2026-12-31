import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesIdID from '../../shared/locales/pages.id-ID.js';

const idID: LocaleResource<typeof enUS> = {
  access: pagesIdID.access,
  errors: {
    originalNotFound: 'Pesan asli tidak lagi tersedia di penyedia email.',
    originalTooLarge: 'Pesan asli melebihi batas unduhan 40 MiB.',
    operationUnsupported: 'Operasi email ini tidak tersedia.',
    connectionAuthenticationFailed:
      'Autentikasi {{protocol}} gagal. Periksa nama login dan kata sandi atau kata sandi aplikasi.',
    connectionHostNotFound:
      'Host {{protocol}} tidak dapat diresolusikan. Periksa nama server.',
    connectionConnectionRefused:
      'Koneksi {{protocol}} ditolak. Periksa host, port, dan ketersediaan server.',
    connectionConnectionTimeout:
      'Koneksi {{protocol}} kehabisan waktu. Periksa server dan jaringan.',
    connectionCertificateInvalid:
      'Validasi sertifikat {{protocol}} gagal. Periksa sertifikat dan nama host.',
    connectionTlsFailed:
      'Negosiasi TLS {{protocol}} gagal. Periksa SSL/STARTTLS dan port.',
    connectionConnectionFailed:
      'Koneksi {{protocol}} gagal. Periksa server dan jaringan.',
    connectionHostNotAllowed:
      'Alamat server {{protocol}} tidak diizinkan. Gunakan alamat server publik penyedia email.',
    connectionConnectionLost: 'Koneksi {{protocol}} terputus. Coba lagi.',

    imapMoveLocationChanged:
      'Folder atau salinan yang dipilih telah berubah. Sinkronkan kotak surat dan buka kembali folder sumber.',
    imapMoveNotWritable:
      'Folder yang dipilih tidak mengizinkan operasi ini. Periksa izin kotak surat.',
    imapMoveSourceRequired:
      'Buka folder sumber sebelum memindahkan atau menghapus pesan ini.',
    imapMoveUnsupported:
      'Server ini tidak dapat memindahkan pesan dengan aman. Gunakan aplikasi email Anda.',
    imapTrashNotFound:
      'Akun ini tidak memiliki folder Sampah. Gunakan aplikasi email Anda.',
    imapMoveOutcomeUnknown:
      'Pemindahan belum selesai atau hasilnya tidak diketahui. Periksa kotak surat sebelum mencoba lagi.',
    invalidRecipient:
      'Perbaiki alamat email dan nama tampilan penerima sebelum mengirim.',
    accessDenied: 'Akses email diperlukan.',
    idempotencyConflict:
      'Kunci idempotensi telah dikaitkan dengan permintaan lain.',
    invalidRequest: 'Permintaan surat tidak valid.',
    accountCredentialsInvalid:
      'Otentikasi kotak surat gagal. Periksa nama login dan kata sandi atau kode otorisasi Anda, dan konfirmasikan bahwa IMAP/SMTP diaktifkan. Gmail dan layanan lainnya mungkin memerlukan kata sandi aplikasi.',
    requestFailed: 'Permintaan surat tidak dapat diselesaikan.',
    providerRateLimited:
      'Layanan surat menerima terlalu banyak permintaan. Coba lagi nanti.',
    providerUnavailable:
      'Layanan surat tidak dapat dihubungi. Coba lagi nanti.',
    reauthorizationRequired:
      'Akun email ini harus dihubungkan kembali sebelum dapat digunakan.',
    syncRunNotFound: 'Sinkronisasi email yang dijalankan tidak ditemukan.',
    forwardAttachmentUnavailable:
      'Lampiran asli tidak dapat diunduh. Periksa email asli dan coba lagi.',
    attachmentsTooLarge: 'Ukuran total lampiran tidak boleh melebihi 25 MB.',
    messageNotFound: 'Pesan email tidak ditemukan.',
    authorizationStateRequired: 'Status otorisasi surat diperlukan.',
    settingsChanged:
      'Konfigurasi baru saja diubah oleh orang lain. Muat ulang lalu coba lagi.',
    settingsStoreDisabled:
      'Aplikasi ini tidak memiliki penyimpanan konfigurasi, sehingga pengaturannya hanya dapat diubah di config.yml.',
    settingsSecretKeys:
      'Atur secrets.keys di config.yml sebelum menyimpan rahasia di sini.',
    settingsRejected:
      'Konfigurasi tidak menerima pengaturan ini. Periksa nilainya lalu coba lagi.',
    providerNameTaken: 'Nama ini sudah digunakan.',
    providerInUse: 'Masih ada akun yang terhubung melalui penyedia ini.',
    providerNotDeletable:
      'Penyedia ini bagian dari konfigurasi deployment dan hanya dapat dinonaktifkan.',
    providerNotFound: 'Penyedia ini sudah tidak ada.',
  },
};

export default idID;
