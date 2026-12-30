import type { AuthLdapServerResource } from './en-US.js';

const idID: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Nama di halaman masuk',
    labelHint: 'Jika kosong, nama metode yang ditampilkan.',
    directoryType: 'Jenis direktori',
    url: 'Server',
    userSearch_base: 'Basis pencarian pengguna',
    bindDn: 'DN akun layanan',
    bindPassword: 'Kata sandi akun layanan',
    tls_ca: 'Sertifikat CA',
    attributes_id: 'Atribut ID eksternal',
    userSearch_filter: 'Filter pencarian pengguna',
    attributes_username: 'Atribut nama pengguna',
    attributes_email: 'Atribut email',
    attributes_name: 'Atribut nama',
    users_autoCreate: 'Buat pengguna saat pertama kali masuk',
    users_linkExistingBy: 'Tautkan pengguna yang ada berdasarkan',
    users_syncName: 'Perbarui nama saat masuk',
    users_syncEmail: 'Perbarui email saat masuk',
    users_defaultPermissionSets: 'Set izin untuk pengguna baru',
    baseDn: 'DN dasar',
    baseDnHint: 'Hanya yang ada di bawahnya yang disinkronkan.',
    userFilter: 'Filter pengguna',
    userFilterHint:
      'Filter LDAP untuk orang yang disinkronkan. Filter buatan sendiri untuk Active Directory harus mengecualikan akun komputer.',
  },
  problems: {
    hiddenSet:
      'Set izin yang tersimpan tidak dapat ditampilkan di sini. Hapus, lalu pilih kembali set izinnya.',
    url: '{{label}}: masukkan paling banyak 10 alamat ldap:// atau ldaps:// yang terdiri dari host dan port opsional.',
    ca: '{{label}}: masukkan teks sertifikat PEM.',
    filter:
      '{{label}}: masukkan satu filter dalam tanda kurung yang berisi placeholder nama pengguna.',
    attribute: '{{label}}: masukkan nama atribut direktori.',
    baseDn:
      '{{label}}: masukkan distinguished name, misalnya DC=example,DC=com.',
    userFilter:
      '{{label}}: masukkan satu filter LDAP yang valid dalam tanda kurung, tanpa placeholder nama pengguna.',
  },
  syncErrors: {
    authenticatorInvalid:
      'Pengaturan autentikator tidak dapat digunakan. Periksa di halaman Autentikasi.',
    connectionInvalid:
      'Pengaturan koneksi tidak dapat digunakan. Periksa di pengaturan sumber.',
    baseDnMissing: 'Masukkan DN dasar di pengaturan sumber.',
    userFilterMissing: 'Masukkan filter pengguna di pengaturan sumber.',
    baseDnNotFound:
      'DN dasar tidak ada, berada di server lain, atau tidak terlihat oleh akun layanan.',
    userFilterRefused: 'Direktori tidak menerima filter pengguna.',
    accessDenied:
      'Direktori tidak mengizinkan akun layanan membaca DN dasar. Periksa akun dan izinnya.',
    tooManyUsers:
      'Lebih dari 10.000 pengguna cocok. Bagi menjadi beberapa sumber dengan DN dasar atau filter pengguna masing-masing.',
    tooManyUnits:
      'Ada lebih dari 2.500 unit organisasi di bawah DN dasar. Bagi menjadi beberapa sumber dengan DN dasar masing-masing.',
    serverLimit:
      'Server membatasi jumlah yang dikembalikan sehingga tidak semuanya terbaca. Naikkan batasnya untuk akun layanan.',
    interrupted:
      'Pembacaan direktori terhenti sebelum selesai. Coba lagi nanti.',
    unitWithoutId:
      'Ada unit organisasi tanpa ID eksternal yang dapat digunakan. Periksa atribut ID eksternal dan izin akun layanan.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'Direktori menolak akun layanan. Periksa DN dan kata sandinya.',
    BIND_FAILED: 'Direktori tidak dapat memeriksa akun layanan.',
    SEARCH_FAILED: 'Direktori tidak dapat mencari di basis pencarian pengguna.',
    LDAP_RESULT: 'Direktori menjawab dengan kesalahan.',
    PERMISSION_SET_MISSING:
      'Salah satu set izin untuk pengguna baru sudah tidak ada, sehingga orang tanpa akun tidak dapat masuk. Pilih yang lain.',
    RATE_LIMITED: 'Terlalu banyak uji koneksi. Coba lagi dalam satu menit.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'Server menolak koneksi.',
    HOST_NOT_FOUND: 'Nama host tidak dapat di-resolve.',
    HOST_UNREACHABLE: 'Host tidak dapat dijangkau.',
    CONNECTION_CLOSED: 'Server menutup koneksi.',
    TIMEOUT: 'Server tidak menjawab tepat waktu.',
    TLS_FAILED:
      'Handshake TLS gagal: sertifikat server tidak tepercaya atau tidak cocok dengan nama host.',
    STARTTLS_FAILED:
      'StartTLS gagal: server menolaknya, atau sertifikatnya tidak tepercaya atau tidak cocok dengan nama host.',
    SERVICE_BIND_REFUSED:
      'Direktori menolak akun layanan (bindDn / bindPassword).',
    BIND_FAILED: 'Bind gagal dengan hasil LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'Basis pencarian pengguna tidak ada.',
    SEARCH_FAILED: 'Pencarian gagal dengan hasil LDAP {{result}}.',
    GROUPS_FAILED:
      'Pembacaan grup pengguna gagal dengan hasil LDAP {{result}}.',
    CA_UNREADABLE: 'Berkas sertifikat CA tidak dapat dibaca.',
    INSECURE_TRANSPORT:
      'Server {{index}} tidak terenkripsi dan allowInsecureTransport nonaktif.',
    NO_SERVER: 'Tidak ada URL server yang dapat digunakan.',
    DEADLINE_EXCEEDED: 'Direktori tidak selesai dalam batas waktu.',
    LDAP_RESULT: 'Server menjawab dengan hasil LDAP {{result}}.',
    UNKNOWN: 'Direktori tidak dapat digunakan.',
    USER_NOT_FOUND: 'Tidak ada pengguna yang cocok dengan filter.',
    USER_AMBIGUOUS:
      'Lebih dari satu pengguna cocok dengan filter; buat agar hanya cocok dengan satu entri.',
    USER_DISABLED: 'Pengguna dinonaktifkan di direktori.',
    USER_NO_IDENTIFIER:
      'Pengguna tidak memiliki pengenal {{attribute}} yang dapat digunakan.',
    USER_REFUSED: 'Pengguna tidak dapat masuk.',
    NOT_REACHED: 'Tidak dijangkau.',
    RESOLVED: 'Berhasil di-resolve.',
    PARTLY_RESOLVED: 'Berhasil di-resolve; belum di-resolve: {{hosts}}.',
    CONNECTED: 'Terhubung ke {{url}}.',
    CONNECTED_STARTTLS: 'Terhubung ke {{url}} dan TLS dimulai.',
    SERVICE_BOUND: 'Akun layanan berhasil masuk.',
    ANONYMOUS_BOUND: 'Bind secara anonim.',
    NO_SEARCH_BASE:
      'Tidak ada basis pencarian pengguna: pengguna melakukan bind langsung melalui templat DN.',
    SEARCH_BASE_READABLE: 'Basis pencarian pengguna dapat dibaca.',
    USER_FOUND: '{{dn}} ditemukan.',
    GROUPS_NOT_READ: 'Grup tidak dibaca.',
    GROUPS_COUNTED: '{{count}} grup.',
    GROUPS_INCOMPLETE:
      'Grup pengguna tidak dapat dibaca sepenuhnya: direktori mengembalikan daftar sebagian atau merujuk ke server lain.',
    GROUPS_USERNAME_MISSING:
      'Filter pencarian grup memerlukan atribut {{attribute}} milik pengguna, yang tidak dikembalikan direktori.',
    DN_TEMPLATE_NOT_TESTED:
      'Pengguna melakukan bind langsung dengan templat DN; masukkan nama pengguna untuk membaca entri yang dirujuknya.',
    DN_TEMPLATE_UNREADABLE:
      'Entri {{dn}} tidak ada atau tidak dapat dibaca tanpa kata sandi pengguna, sehingga pencarian dan grup tidak diuji.',
    GROUPS_MAPPING_AMBIGUOUS:
      'Pemetaan berdasarkan nama {{group}} cocok dengan lebih dari satu grup pengguna, sehingga proses masuk pengguna ditolak. Petakan grup tersebut dengan DN lengkap.',
    STRONGER_AUTH_REQUIRED:
      'Direktori menolak simple bind pada koneksi ini (strongerAuthRequired): gunakan ldaps:// atau startTls; pengendali domain yang mewajibkan penandatanganan LDAP menolaknya melalui LDAP tanpa enkripsi.',
    CLIENT_CERT_UNREADABLE:
      'Sertifikat klien atau kuncinya (tls.cert, tls.key) tidak dapat dibaca.',
    CLIENT_CERT_REQUIRED:
      'Server menutup koneksi selama jabat tangan TLS: server mungkin mewajibkan sertifikat klien, dan belum ada yang dikonfigurasi (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'Server menolak sertifikat klien yang diberikan: server tidak menerimanya (tidak diterbitkan CA yang dipercayainya, kedaluwarsa, atau dicabut).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Setiap server menutup koneksi setelah sertifikat klien diberikan, tanpa menyebut alasannya: mungkin server tidak menerima sertifikat itu (tidak diterbitkan CA yang dipercayainya, kedaluwarsa, atau dicabut), atau jaringan memutus koneksi.',
  },
};

export default idID;
