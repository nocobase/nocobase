import type { WebPushServerResource } from './en-US.js';

const idID: WebPushServerResource = {
  testNotification: 'Notifikasi uji coba',
  'issues.unconfigured':
    'Kunci privat VAPID belum diatur, jadi tidak ada push yang dikirim. Buat di Pengaturan runtime › Push browser, atau atur WEB_PUSH_PRIVATE_KEY, lalu mulai ulang.',
  'summary.privateKey': 'Kunci privat VAPID',
  'summary.contact': 'Kontak',
  'summary.proxy': 'Proksi',
  'settings.title': 'Push browser',
  'settings.privateKeyEffect':
    'Kunci P-256 tetap. Menggantinya membuat setiap browser harus menyalakan push lagi.',
  'settings.contactEffect':
    'Alamat mailto: atau URL https:// yang dapat dipakai layanan push untuk menghubungi Anda.',
  'issues.placeholderContact':
    'Kontak push masih example.com. Di Pengaturan runtime › Push browser, atur alamat mailto: atau URL https:// yang Anda pantau.',
};

export default idID;
