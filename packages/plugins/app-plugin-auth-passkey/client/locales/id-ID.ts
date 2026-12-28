import type { PasskeyLocaleResource } from './en-US.js';

const idID: PasskeyLocaleResource = {
  title: 'Passkey',
  signIn: 'Masuk dengan passkey',
  description:
    'Masuk dengan sidik jari, wajah, atau kunci keamanan. Setiap orang menambahkan passkey-nya sendiri di {{link}}.',
  errors: {
    cancelled: 'Permintaan passkey dibatalkan atau waktunya habis. Coba lagi.',
    notSupported:
      'Browser ini tidak dapat memakai passkey di sini. Buka aplikasi lewat HTTPS di browser versi terbaru.',
    address:
      'Passkey tidak berfungsi di alamat ini. Minta administrator memeriksa domain passkey dan alamat publik aplikasi.',
    alreadyAdded: 'Perangkat ini sudah memiliki passkey untuk akun Anda.',
    notFound:
      'Passkey ini tidak terdaftar di sini. Masuk dengan cara lain, lalu tambahkan lagi.',
    verification: 'Passkey tidak dapat diverifikasi. Coba lagi.',
  },
  panel: {
    title: 'Passkey',
    intro:
      'Masuk dengan sidik jari, wajah, atau kunci keamanan, bukan kata sandi.',
    empty: 'Anda belum memiliki passkey.',
    add: 'Tambah passkey',
    addTitle: 'Tambah passkey',
    addDescription:
      'Masukkan nama yang mudah dikenali, lalu ikuti petunjuk browser.',
    name: 'Nama',
    placeholder: 'Laptop kerja',
    added: 'Passkey ditambahkan',
    rename: 'Ganti nama',
    renameTitle: 'Ganti nama passkey',
    save: 'Simpan',
    renamed: 'Nama passkey diganti',
    delete: 'Hapus',
    deleteTitle: 'Hapus {{name}}?',
    deleteDescription:
      'Anda tidak dapat lagi masuk dengan passkey ini. Jika masih ada di perangkat atau pengelola kata sandi Anda, hapus juga dari sana.',
    deleted: 'Passkey dihapus',
    unnamed: 'Passkey tanpa nama',
    actions: 'Tindakan untuk {{name}}',
    single: 'Hanya perangkat ini',
    multi: 'Dapat disinkronkan antarperangkat',
    backedUp: 'Dicadangkan',
    notBackedUp: 'Tidak dicadangkan',
    addedAt: 'Ditambahkan {{date}}',
    cancel: 'Batal',
    loadFailed: 'Passkey Anda tidak dapat dimuat.',
    retry: 'Coba lagi',
  },
};

export default idID;
