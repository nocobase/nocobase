import type { PasskeyServerLocaleResource } from './en-US.js';

const idID: PasskeyServerLocaleResource = {
  type: 'Passkey',
  signIn: 'Masuk dengan passkey',
  fields: {
    rpName: 'Nama yang ditampilkan browser',
    rpNameHint:
      'Yang dilihat orang saat menambahkan atau memakai passkey. Nama aplikasi jika kosong.',
    rpID: 'Domain',
    rpIDHint:
      'Domain pemilik passkey, misalnya example.com. Domain alamat publik jika kosong. Mengubahnya membuat semua passkey yang sudah ditambahkan tidak dapat dipakai.',
    origin: 'Alamat masuk',
    originHint:
      'Alamat untuk membuka aplikasi, misalnya https://app.example.com. Alamat publik jika kosong. Passkey memerlukan HTTPS, kecuali di localhost.',
  },
  problems: {
    rpID: '{{label}} harus berupa domain seperti example.com, tanpa https:// atau port.',
    origin:
      '{{label}} harus berupa alamat https tanpa jalur, misalnya https://app.example.com. http hanya berfungsi di localhost.',
  },
};

export default idID;
