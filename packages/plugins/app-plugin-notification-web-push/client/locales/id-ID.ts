import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Terdaftar: {{total}} · Aktif: {{active}}',
  'push.active': 'Aktif',
  'push.paused': 'Dijeda',
  'push.pause': 'Jeda',
  'push.resume': 'Lanjutkan',
  'push.title': 'Perangkat penerima notifikasi push',
  'push.name': 'Nama perangkat',
  'push.empty': 'Tidak ada perangkat terdaftar',
  'push.unavailable':
    'Push belum dikonfigurasi. Minta administrator mengonfigurasi VAPID dan kunci enkripsi rahasia.',
  'push.current': 'Perangkat ini',
  'push.more': 'Tindakan perangkat',
  'push.remove': 'Hapus',
  'push.removeTitle': 'Hapus perangkat “{{name}}”?',
  'push.removeHint':
    'Perangkat ini akan berhenti menerima notifikasi push. Anda dapat berlangganan lagi dari perangkat itu.',
  'push.cancel': 'Batal',
  'push.saved': 'Pengaturan perangkat disimpan',
  'push.saving': 'Menyimpan pengaturan perangkat',
  'push.testSent': 'Layanan push menerima notifikasi uji',
  'push.invalid':
    'Browser mengembalikan data langganan yang tidak valid. Coba berlangganan lagi.',
  'push.endpoint':
    'Server tidak mendukung layanan push yang digunakan browser ini.',
  'push.owned':
    'Langganan browser ini milik akun lain. Hapus dari akun tersebut sebelum berlangganan lagi.',
  'push.browserFailed':
    'Browser tidak dapat membuat langganan push. Periksa pengaturan notifikasi dan koneksi browser.',
  'push.expired':
    'Langganan perangkat ini telah kedaluwarsa atau dihapus. Berlangganan lagi di perangkat tersebut.',
  'push.testPaused':
    'Aktifkan kembali push di perangkat ini sebelum mengirim notifikasi uji.',
  'push.testLimited': 'Tunggu 30 detik di antara pengiriman notifikasi uji.',
  'push.testNetwork':
    'Server tidak dapat menjangkau layanan push. Minta administrator memeriksa jaringan dan proksi Web Push.',
  'push.testGatewayAuth':
    'Layanan push menolak kredensial server. Minta administrator memeriksa kunci VAPID.',
  'push.testGatewayLimited':
    'Layanan push membatasi permintaan. Coba lagi nanti.',
  'push.testGateway':
    'Layanan push tidak dapat menerima notifikasi uji. Coba lagi nanti.',
  'push.deviceLimit':
    'Anda telah mencapai jumlah perangkat maksimum. Hapus perangkat yang tidak lagi digunakan, lalu coba lagi.',
  'push.failed': 'Gagal memperbarui notifikasi push. Coba lagi.',
  'push.loadingFailed': 'Gagal memuat perangkat. Coba lagi.',
  'push.retry': 'Coba lagi',
  'push.description':
    'Aktifkan push secara terpisah di setiap perangkat yang ingin menerimanya. Setelah aktif, notifikasi tetap masuk saat aplikasi ditutup.',
  'push.subscribe': 'Aktifkan push di perangkat ini',
  'push.test': 'Kirim notifikasi uji',
  'push.emptyHint':
    'Aktifkan perangkat ini di atas, atau buka halaman ini di perangkat lain untuk mengaktifkannya di sana.',
  'push.nameHint': 'Jika nama dikosongkan, nama browser dan sistem digunakan.',
  'push.subscribed': 'Push aktif di perangkat ini',
  'push.removed': 'Perangkat dihapus',
  'push.subscribedAt': 'Berlangganan {{date}}',
  'push.emptyBlocked':
    'Setelah notifikasi diizinkan, Anda dapat mengaktifkan push di perangkat ini.',
  'push.recheck': 'Periksa lagi',
  'push.blocked.unconfigured.title': 'Push belum dikonfigurasi',
  'push.blocked.unconfigured.hint':
    'Minta administrator mengonfigurasi saluran push browser (VAPID dan kunci enkripsi rahasia) di config.yml.',
  'push.blocked.unsupported.title': 'Browser ini tidak dapat menerima push',
  'push.blocked.unsupported.hint':
    'Push memerlukan HTTPS dan browser yang mendukung Web Push. Buka halaman ini melalui HTTPS di browser terbaru.',
  'push.blocked.ios.title': 'Tambahkan aplikasi ke Layar Utama terlebih dahulu',
  'push.blocked.ios.hint':
    'Di iPhone atau iPad (iOS 16.4 atau lebih baru), buka menu Bagikan di Safari, pilih Tambahkan ke Layar Utama, lalu buka aplikasi dari ikonnya dan aktifkan push.',
  'push.blocked.denied.title': 'Browser ini memblokir notifikasi',
  'push.blocked.denied.hint':
    'Izinkan notifikasi di pengaturan situs browser Anda, lalu muat ulang halaman. Di iPhone atau iPad, tambahkan aplikasi ke Layar Utama dan buka dari sana terlebih dahulu.',
  'push.status.unavailable': 'Tidak tersedia',
  'push.status.unavailableDetail':
    'Push belum dikonfigurasi oleh administrator',
  'push.status.denied': 'Browser ini memblokir notifikasi',
  'push.status.unsupported': 'Browser ini tidak mendukung push',
  'push.status.otherDevices':
    'Perangkat lain dengan push aktif tidak terpengaruh',
  'push.status.active': 'Perangkat aktif: {{n}}',
  'push.status.none': 'Belum ada perangkat aktif',
  'push.status.thisDevice': 'Termasuk perangkat ini',
  'push.status.notThisDevice': 'Belum aktif di perangkat ini',
  'push.status.notOnThisBrowser': 'Tidak tersedia di browser ini',
  'channelType.title': 'Push browser',
  'channelType.testHint':
    'Mengirim notifikasi uji ke browser tempat Anda mengaktifkan push. Aktifkan dulu di Pengaturan pribadi › Notifikasi.',
};

export default idID;
