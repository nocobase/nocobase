import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot grup Feishu',
    dingtalkWebhook: 'Bot grup DingTalk',
    wecomWebhook: 'Bot grup WeCom',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Layanan email',
    server: 'Server',
    encryption: 'Enkripsi',
    username: 'Nama pengguna',
    password: 'Kata sandi',
    sender: 'Pengirim',
    apiKey: 'Kunci API',
    webhook: 'Webhook',
    signingSecret: 'Rahasia tanda tangan',
    signatureVerificationSecret: 'Rahasia tanda tangan',
    service: 'Layanan',
    signName: 'Tanda tangan',
    templates: 'Templat',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Endpoint',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Wilayah',
  },
  fields: {
    provider: 'Layanan pengirim',
    defaultMailer: 'Jadikan layanan pengirim bawaan',
    replyTo: 'Alamat balasan',
    host: 'Host SMTP',
    port: 'Port',
    secure: 'Gunakan TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID templat notifikasi',
  },
  usedBy: {
    passwordReset: 'Atur ulang kata sandi',
    emailVerification: 'Verifikasi email',
    invitations: 'Undangan pengguna',
  },
  issues: {
    emailOrigin:
      'Atur app.publicOrigin atau APP_PUBLIC_ORIGIN untuk menyertakan tautan ke aplikasi ini dalam email.',
    dingtalkSecret:
      'Rahasia tanda tangan belum diatur. Bot DingTalk dengan tanda tangan aktif menolak setiap permintaan tanpa tanda tangan yang valid: atur secret ke rahasia tanda tangan bot, atau lindungi bot dengan kata kunci atau daftar IP yang diizinkan.',
    smsNoPhoneDirectory:
      'Belum ada sumber nomor telepon pengguna: aktifkan plugin Verifikasi yang menyimpan nomor terverifikasi. Sampai saat itu saluran hanya mengirim ke nomor yang disebut pesan dan tidak dapat diuji.',
    smsNoNotificationTemplate:
      'Tidak ada templat bernama notification. Tambahkan satu dengan variabel title dan body di templates untuk memberi notifikasi pengguna dan menguji saluran ini.',
  },
  errors: {
    channelsLink: 'Saluran notifikasi',
    sms: {
      signatureInvalid: {
        summary: 'Tanda tangan SMS tidak ada atau belum disetujui',
        action:
          'Periksa di konsol penyedia SMS bahwa tanda tangan sudah disetujui, lalu isi di saluran persis seperti yang tertera di sana.',
      },
      templateInvalid: {
        summary: 'Templat SMS tidak ada atau belum disetujui',
        action:
          'Periksa di konsol penyedia SMS bahwa templat sudah disetujui dan milik akun ini, lalu perbaiki ID templat di saluran.',
      },
      paramsInvalid: {
        summary: 'Variabel templat SMS tidak lengkap atau tidak diterima',
        action:
          'Bandingkan variabel templat di konsol penyedia SMS dengan parameter templat di saluran, dan periksa panjang serta isi yang diizinkan untuk tiap variabel.',
      },
      invalidPhone: {
        summary: 'Penyedia SMS tidak menerima nomor telepon ini',
        action:
          'Periksa nomor dan kode negaranya. Jika sudah benar, tanyakan kepada penyedia SMS apakah nomor ini diblokir.',
      },
      authFailed: {
        summary: 'Penyedia SMS menolak kunci akses',
        action:
          'Periksa kunci akses dan secret-nya di saluran, serta pastikan kunci aktif dan boleh mengirim SMS.',
      },
      regionNotAllowed: {
        summary: 'Pengiriman SMS ke negara atau wilayah ini tidak diizinkan',
        action:
          'Izinkan negara atau wilayah ini di konsol penyedia SMS, dan gunakan tanda tangan serta templat yang disetujui untuknya.',
      },
      endpointInvalid: {
        summary: 'Alamat endpoint SMS salah',
        action:
          'Perbaiki endpoint saluran, atau hapus agar memakai alamat bawaan penyedia.',
      },
      insufficientBalance: {
        summary: 'Saldo atau paket SMS akun sudah habis',
        action:
          'Isi ulang akun atau beli paket SMS di konsol penyedia, lalu coba kirim lagi.',
      },
      rateLimited: {
        summary: 'Penyedia SMS membatasi frekuensi pengiriman',
        action:
          'Tunggu sebelum mencoba lagi. Jika sering terjadi, naikkan batas frekuensi di konsol penyedia SMS.',
      },
      providerUnavailable: {
        summary: 'Penyedia SMS tidak dapat dihubungi atau tidak menjawab',
        action:
          'Pastikan server dapat mengakses API penyedia SMS. Lihat catatan pengiriman penyedia sebelum mengirim lagi karena pesan mungkin sudah terkirim.',
      },
      aborted: {
        summary: 'Permintaan SMS berakhir sebelum penyedia menjawab',
        action:
          'Lihat catatan pengiriman penyedia SMS sebelum mengirim lagi karena pesan mungkin sudah terkirim.',
      },
      rejected: {
        summary: 'Penyedia SMS menolak pesan',
        action:
          'Cari nomor ini di catatan pengiriman penyedia SMS untuk melihat alasannya.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'Pemeriksaan tanda tangan bot grup gagal',
        action:
          'Salin kembali rahasia tanda tangan bot ke saluran, dan pastikan jam server benar.',
      },
      keywordMissing: {
        summary: 'Pesan tidak memuat kata kunci bot grup',
        action:
          'Di pengaturan keamanan bot, tambahkan kata kunci yang ada di setiap pesan, atau gunakan pengaturan keamanan lain selain kata kunci.',
      },
      ipNotAllowed: {
        summary: 'Alamat IP server tidak ada dalam daftar izin bot grup',
        action:
          'Tambahkan alamat IP keluar server ke daftar izin di pengaturan keamanan bot.',
      },
      securityCheck: {
        summary: 'Pesan tidak lolos pengaturan keamanan bot grup',
        action:
          'Periksa rahasia tanda tangan, kata kunci, dan daftar izin IP di pengaturan keamanan bot.',
      },
      webhookInvalid: {
        summary:
          'Alamat webhook tidak valid atau bot grup sudah tidak tersedia',
        action:
          'Pastikan bot masih ada di grup dan aktif, lalu salin kembali alamat webhook-nya ke saluran.',
      },
      refused: {
        summary: 'Bot grup menolak permintaan',
        action: 'Periksa alamat webhook dan rahasia tanda tangan di saluran.',
      },
      messageInvalid: {
        summary: 'Bot grup tidak menerima format atau isi pesan',
        action: 'Persingkat pesan dan periksa formatnya, lalu kirim lagi.',
      },
      rateLimited: {
        summary: 'Pesan terlalu sering dikirim ke bot grup',
        action:
          'Tunggu satu menit sebelum mencoba lagi, dan kurangi pesan ke grup ini.',
      },
      rejected: {
        summary: 'Layanan bot grup tidak menerima pesan',
        action:
          'Cari kode kesalahan di dokumentasi platform dan periksa pengaturan bot. Jika layanan sedang terganggu, coba lagi nanti.',
      },
      unreachable: {
        summary:
          'Layanan bot grup tidak dapat dihubungi atau tidak menjawab tepat waktu',
        action:
          'Periksa jaringan, DNS, proksi, dan firewall server, serta pastikan alamat webhook dapat dibuka lewat HTTPS.',
      },
    },
    email: {
      authFailed: {
        summary: 'Server email menolak nama pengguna atau kata sandi',
        action:
          'Periksa nama pengguna dan kata sandi pengirim. Beberapa layanan email memerlukan kata sandi aplikasi atau SMTP yang diaktifkan di pengaturan kotak surat.',
      },
      connectionFailed: {
        summary: 'Tidak dapat terhubung ke server email',
        action:
          'Periksa host SMTP, port, dan pengaturan TLS (port 465 memakai TLS, port 587 biasanya tidak), serta pastikan firewall mengizinkan koneksi.',
      },
      timeout: {
        summary: 'Server email tidak menjawab tepat waktu',
        action:
          'Periksa host SMTP, port, dan pengaturan TLS. Penyebab umumnya port diblokir atau pengaturan TLS salah.',
      },
      tlsFailed: {
        summary: 'Koneksi aman ke server email gagal',
        action:
          'Pastikan pengaturan TLS sesuai dengan port, dan sertifikat server email berlaku untuk host SMTP.',
      },
      hostNotFound: {
        summary: 'Nama host server email tidak ditemukan',
        action: 'Periksa ejaan host SMTP dan pengaturan DNS server.',
      },
      addressRefused: {
        summary: 'Server email menolak alamat pengirim atau penerima',
        action:
          'Pastikan penerima ada, dan alamat pengirim milik akun yang masuk atau domain yang terverifikasi.',
      },
      contentRefused: {
        summary: 'Layanan email menolak isi email',
        action:
          'Periksa ukuran, tautan, dan lampiran email, serta apakah layanan email menandainya sebagai spam.',
      },
      resendKeyInvalid: {
        summary: 'Resend menolak kunci API',
        action:
          'Buat kunci API dengan akses pengiriman di Resend, lalu isi di pengaturan pengirim.',
      },
      resendDomain: {
        summary: 'Resend menolak alamat pengirim atau email',
        action:
          'Verifikasi domain pengirim di Resend dan gunakan alamat pada domain itu. Sebelum terverifikasi, Resend hanya mengirim ke alamat Anda sendiri.',
      },
      quotaExceeded: {
        summary: 'Kuota pengiriman Resend sudah habis',
        action:
          'Tunggu hingga kuota diatur ulang, atau tingkatkan paket di Resend.',
      },
      rateLimited: {
        summary: 'Terlalu banyak email dikirim sekaligus',
        action:
          'Tunggu beberapa saat sebelum mencoba lagi. Jika sering terjadi, naikkan batas layanan email atau sebar pengiriman besar.',
      },
      resendUnreachable: {
        summary: 'Resend tidak dapat dihubungi',
        action:
          'Pastikan server dapat membuka https://api.resend.com melalui jaringan, proksi, dan firewall-nya.',
      },
      unavailable: {
        summary: 'Layanan email tidak tersedia atau menolak email',
        action: 'Periksa status layanan email dan coba lagi nanti.',
      },
    },
  },
};

export default idID;
