import type { WebPushServerResource } from './en-US.js';

const idID: WebPushServerResource = {
  testNotification: 'Notifikasi uji coba',
  'issues.unconfigured':
    'Kunci privat VAPID belum diatur, jadi tidak ada push yang dikirim. Atur WEB_PUSH_PRIVATE_KEY (push.privateKey) ke kunci tetap lalu mulai ulang.',
  'issues.keyStore':
    'Penyimpanan rahasia belum siap, jadi langganan browser tidak dapat disimpan atau dibaca. Atur SECRETS_KEYS (secrets.keys) lalu mulai ulang.',
  'summary.privateKey': 'Kunci privat VAPID',
  'summary.keyStore': 'Enkripsi langganan',
  'summary.contact': 'Kontak',
  'summary.proxy': 'Proksi',
  'issues.placeholderContact':
    'Kontak push masih example.com. Atur WEB_PUSH_CONTACT (push.contact) ke alamat mailto: atau URL https:// yang Anda pantau.',
};

export default idID;
