import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot grup Feishu',
    dingtalkWebhook: 'Bot grup DingTalk',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Layanan surel',
    server: 'Server',
    encryption: 'Enkripsi',
    username: 'Nama pengguna',
    password: 'Kata sandi',
    sender: 'Pengirim',
    apiKey: 'Kunci API',
    webhook: 'Webhook',
    signingSecret: 'Rahasia tanda tangan',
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
    replyTo: 'Alamat balasan',
    mailerEffect:
      'Layanan email di Pengaturan › Email yang dipakai untuk mengirim. Kosong memakai layanan bawaan.',
    host: 'Host SMTP',
    port: 'Port',
    secure: 'Gunakan TLS',
    secureEffect:
      'Aktifkan untuk port 465; biarkan mati untuk 587, yang mengenkripsi lewat STARTTLS.',
    signingSecretEffect:
      'Rahasia tanda tangan robot, bila penandatanganan diaktifkan.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID template notifikasi',
    notificationTemplateEffect:
      'Template yang disetujui dengan variabel title dan body, dipakai untuk notifikasi dan pengujian.',
  },
  issues: {
    emailOrigin:
      'Atur app.publicOrigin atau APP_PUBLIC_ORIGIN untuk menyertakan tautan ke aplikasi ini dalam email.',
    dingtalkSecret:
      'Rahasia tanda tangan belum diatur. Robot DingTalk dengan tanda tangan aktif menolak setiap pesan tanpanya: atur secret ke rahasia tanda tangan robot, atau lindungi robot dengan kata kunci atau daftar IP yang diizinkan.',
    smsNoPhoneDirectory:
      'Belum ada sumber nomor telepon pengguna: aktifkan plugin Verifikasi yang menyimpan nomor terverifikasi. Sampai saat itu kanal hanya mengirim ke nomor yang disebut pesan dan tidak dapat diuji.',
    smsNoNotificationTemplate:
      'Tidak ada templat bernama notification. Tambahkan satu dengan variabel title dan body di templates untuk memberi notifikasi pengguna dan menguji kanal ini.',
  },
};

export default idID;
