import type { WebPushServerResource } from './en-US.js';

const idID: WebPushServerResource = {
  testNotification: 'Notifikasi uji coba',
  'issues.unconfigured':
    'Kunci privat VAPID belum diatur, jadi tidak ada push yang dikirim. Atur WEB_PUSH_PRIVATE_KEY (push.privateKey) ke kunci tetap lalu mulai ulang.',
  'issues.placeholderContact':
    'Kontak push masih example.com. Atur WEB_PUSH_CONTACT (push.contact) ke alamat mailto: atau URL https:// yang Anda pantau.',
};

export default idID;
