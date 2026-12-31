import type { UserSyncServerResource } from './en-US.js';

const idID: UserSyncServerResource = {
  errors: {
    sourceNotFound: 'Sumber sinkronisasi ini sudah tidak ada.',
    nameTaken: 'Sumber lain sudah memakai nama ini.',
    authenticatorTaken: 'Sumber lain sudah memakai metode masuk ini.',
    sourceChanged:
      'Pengaturan diubah oleh orang lain. Buka kembali dan coba lagi.',
    writing: '"{{name}}" sedang ditulis. Coba lagi setelah selesai.',
    identityLocked:
      'Data sudah ditulis, jadi mode koneksi, metode masuk, dan pengaturan ID eksternal tidak dapat diubah.',
    secretRequired: 'Alamat server berubah. Masukkan kembali kata sandi.',
    readOnly: 'Aplikasi ini tidak dapat menyimpan pengaturan.',
    inDeployment:
      'Sumber ini ditentukan oleh deployment dan hanya dapat dihapus di sana.',
    testLimit: 'Terlalu banyak uji koneksi. Coba lagi dalam satu menit.',
    testUnsupported: 'Jenis sumber ini tidak mendukung uji koneksi.',
    typeUnknown: 'Plugin untuk jenis sumber ini belum diaktifkan.',
    modeUnsupported: 'Jenis sumber ini tidak mendukung mode koneksi ini.',
    authenticatorRequired: 'Pilih metode masuk.',
    authenticatorMissing: 'Metode masuk ini sudah tidak ada.',
    nothingToSync:
      'Aktifkan "Sinkronkan pengguna" atau "Sinkronkan departemen".',
    createAccountsRequired:
      '"Buat akun untuk pengguna baru" harus aktif selama kedua cara penautan nonaktif.',
    departmentsUnavailable:
      'Departemen tidak dapat disinkronkan karena plugin departemen belum diaktifkan.',
    parentMissing: 'Departemen induk telah dihapus. Pilih yang lain.',
    parentOwn:
      'Departemen induk tidak boleh departemen yang disinkronkan sumber ini atau di bawahnya.',
    parentRequired: 'Pilih departemen induk untuk membuat departemen.',
    departmentNameInvalid:
      'Masukkan nama departemen maksimal 100 karakter tanpa "/".',
    departmentNameTaken:
      'Departemen induk sudah memiliki departemen dengan nama ini. Masukkan nama lain.',
    departmentToCreateTaken:
      'Departemen induk sudah memiliki departemen lain dengan nama yang sama seperti departemen yang akan dibuat untuk sumber ini. Ubah nama departemen tersebut atau nama di pengaturan sumber, lalu sinkronkan lagi.',
    fieldRequired: 'Isi {{label}}.',
    fieldInvalid: '{{label}} tidak valid.',
    fieldUnknown: 'Jenis sumber ini tidak memiliki pengaturan "{{field}}".',
    runSuperseded: 'Sinkronisasi ini tidak lagi berlaku.',
    runSourceChanged:
      'Sumber berubah, jadi sinkronisasi ini tidak lagi berlaku.',
    planOutdated: 'Pratinjau diperbarui di tab lain. Tinjau kembali.',
    runNotFound: 'Sinkronisasi ini sudah tidak ada.',
    sourceUnavailable:
      'Sumber ini bermasalah dan tidak dapat disinkronkan. Periksa pengaturannya.',
    configBusy: 'Pengaturan lain sedang disimpan. Coba lagi.',
    choiceInvalid: 'Beberapa pilihan tidak lagi tersedia. Pilih kembali.',
  },
  connection: {
    tooManyUsers:
      'Sumber memiliki lebih dari 10.000 pengguna. Bagi menjadi beberapa sumber.',
    tooManyDepartments:
      'Sumber memiliki lebih dari 2.500 departemen. Bagi menjadi beberapa sumber.',
    CONFIG_INVALID:
      'Pengaturan sumber tidak lengkap atau tidak dapat dipakai. Periksa kembali.',
    UNREACHABLE: 'Sumber tidak dapat dijangkau. Periksa alamat dan jaringan.',
    ACCESS_DENIED: 'Kredensial salah atau tidak memiliki izin baca.',
    INCOMPLETE:
      'Data tidak dapat dibaca seluruhnya. Coba lagi nanti atau persempit cakupan.',
    INVALID_DATA:
      'Sumber mengembalikan data yang tidak valid. Hubungi penyedia plugin sumber.',
    UNKNOWN: 'Koneksi gagal. Lihat log layanan.',
  },
  review: {
    renamed: ' (lama)',
    renamedAgain: ' (lama {{number}})',
  },
};

export default idID;
