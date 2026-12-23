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
};

export default idID;
