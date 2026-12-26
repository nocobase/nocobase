import type { WebPushServerResource } from './en-US.js';

const idID: WebPushServerResource = {
  testNotification: 'Notifikasi uji',
  'issues.runtimeLink': 'Pengaturan runtime › Push browser',
  'issues.unconfigured':
    'Kunci privat VAPID belum diatur, jadi tidak ada push yang dikirim. Buat di {{link}}, atau atur WEB_PUSH_PRIVATE_KEY lalu mulai ulang.',
  'summary.privateKey': 'Kunci privat VAPID',
  'summary.contact': 'Kontak',
  'summary.proxy': 'Proksi',
  'settings.title': 'Push browser',
  'issues.placeholderContact':
    'Kontak push masih example.com. Di {{link}}, atur alamat mailto: atau URL https:// yang Anda pantau.',
  'errors.expired.summary': 'Langganan push browser ini sudah kedaluwarsa',
  'errors.expired.action':
    'Minta penerima membuka aplikasi ini di browser tersebut dan mengaktifkan kembali notifikasi browser.',
  'errors.deviceOff.summary':
    'Notifikasi browser dijeda atau dihapus di perangkat ini',
  'errors.deviceOff.action':
    'Minta penerima mengaktifkan kembali notifikasi browser di pengaturan notifikasinya.',
  'errors.keyChanged.summary':
    'Browser ini berlangganan sebelum kunci push diubah',
  'errors.keyChanged.action':
    'Minta penerima membuka aplikasi ini sekali di browser tersebut agar langganannya diperbarui.',
  'errors.notConfigured.summary':
    'Push browser belum memiliki kunci privat VAPID',
  'errors.notConfigured.action':
    'Buat kunci privat VAPID di pengaturan runtime, lalu minta penerima mengaktifkan notifikasi browser.',
  'errors.authRejected.summary': 'Layanan push menolak kunci VAPID atau kontak',
  'errors.authRejected.action':
    'Periksa kunci privat VAPID, dan isi kontak dengan alamat mailto: atau URL https:// yang Anda pantau.',
  'errors.rateLimited.summary': 'Layanan push membatasi frekuensi pengiriman',
  'errors.rateLimited.action':
    'Tunggu sebelum mencoba lagi, dan kurangi notifikasi ke perangkat yang sama.',
  'errors.contentInvalid.summary':
    'Layanan push tidak menerima isi atau tautan',
  'errors.contentInvalid.action':
    'Persingkat notifikasi dan pastikan tautannya membuka halaman aplikasi ini.',
  'errors.unreachable.summary': 'Layanan push tidak dapat dihubungi',
  'errors.unreachable.action':
    'Pastikan server dapat mengakses layanan push browser lewat HTTPS. Atur WEB_PUSH_PROXY_URL jika memerlukan proksi.',
  'errors.rejected.summary': 'Layanan push tidak menerima notifikasi',
  'errors.rejected.action':
    'Coba lagi nanti. Jika terus gagal, minta penerima mematikan lalu mengaktifkan kembali notifikasi browser.',
};

export default idID;
