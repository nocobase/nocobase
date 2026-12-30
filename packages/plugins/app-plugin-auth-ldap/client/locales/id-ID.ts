import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/id-ID.js';

const idID: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nama pengguna dan kata sandi direktori, diperiksa oleh server LDAP',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Nama pengguna direktori',
    usernamePlaceholder: {
      activeDirectory: 'nama, nama@domain, atau DOMAIN\\nama',
      openldap: 'ID pengguna (uid)',
    },
    password: 'Kata sandi',
    showPassword: 'Tampilkan kata sandi',
    hidePassword: 'Sembunyikan kata sandi',
    submit: 'Masuk',
    usernameRequired: 'Masukkan nama pengguna Anda.',
    passwordRequired: 'Masukkan kata sandi Anda.',
  },
  authenticator: {
    connection: 'Koneksi',
    attributes: 'Atribut',
    users: 'Orang yang masuk',
    required: 'Kolom ini wajib diisi.',
    choose: 'Pilih…',
    locked: 'Ditetapkan oleh deployment, jadi tidak dapat diubah di sini.',
    server: 'Server {{index}}',
    serversHint:
      'ldaps://, atau ldap:// yang dienkripsi dengan StartTLS. Server dicoba secara berurutan.',
    serverInvalid:
      'Masukkan alamat ldaps:// atau ldap:// yang terdiri dari host dan port opsional.',
    addServer: 'Tambah server',
    removeServer: 'Hapus server {{index}}',
    bindDnHint:
      'Akun yang mencari pengguna. Tanpa akun, pencarian dilakukan secara anonim.',
    keepPassword: 'Kosongkan untuk mempertahankan kata sandi tersimpan',
    passwordRequired: 'Masukkan kata sandi akun layanan.',
    caHint:
      'Teks PEM sertifikat yang dipercaya. Jika kosong, sertifikat sistem digunakan.',
    externalIdHint:
      'Mengenali setiap orang di direktori. Setelah perubahan, akun tertaut mungkin tidak dapat masuk lagi dan sumber sinkronisasi yang sudah menulis data tidak dapat disinkronkan lagi.',
    filterHint:
      '{{placeholder}} mewakili yang diketik. Jika kosong, filter jenis direktori digunakan.',
    autoCreateHint:
      'Jika nonaktif, hanya orang yang akunnya sudah tertaut, atau ditautkan oleh pengaturan di bawah, yang dapat masuk.',
    linkBy: {
      username: 'Tautkan akun yang ada dengan nama pengguna yang sama',
      email: 'Tautkan akun yang ada dengan email yang sama',
    },
    linkWarning:
      'Jika nama pengguna atau email diberikan kepada orang lain, pemilik barunya akan masuk ke akun yang ada.',
    syncEmailHint:
      'Juga mengganti alamat yang digunakan untuk memulihkan akun.',
    setsNone: 'Tidak ada',
    setsSearch: 'Cari set izin',
    setsEmpty: 'Tidak ada set izin yang ditemukan.',
    setsUnavailable: 'Untuk mengubahnya, Anda memerlukan izin melihat peran.',
    setHidden: 'Tersimpan, tidak dapat ditampilkan',
    setMissing: '{{name}} (tidak ada)',
    legacyTitle: 'Menggunakan akun dari login LDAP yang ada',
    legacyDescription:
      'Aplikasi sudah memasukkan orang dengan LDAP bernama {{name}}. Metode dengan nama yang sama akan masuk ke akun yang tertaut di sana.',
    legacyConfirm: 'Gunakan akun ini',
    legacyRequired: 'Konfirmasikan, atau pilih nama lain.',
  },
  syncSource: {
    externalIdHint:
      'Mengenali setiap orang dan departemen di direktori. Tidak dapat diubah setelah data ditulis.',
    bindDnHint:
      'Akun yang membaca pengguna dan unit organisasi yang disinkronkan.',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: 'Masuk dengan akun direktori belum diaktifkan.',
    LDAP_UNAVAILABLE:
      'Direktori tidak dapat dihubungi. Coba lagi nanti atau hubungi administrator Anda.',
    LDAP_USER_NOT_PROVISIONED:
      'Akun direktori Anda tidak memiliki akses ke aplikasi ini. Mintalah akses kepada administrator.',
    LDAP_ACCOUNT_CONFLICT:
      'Sudah ada akun dengan email yang sama. Mintalah administrator untuk menautkannya.',
    LDAP_SIGN_IN_REFUSED: 'Proses masuk ini ditolak. Hubungi administrator.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Hanya baca. Ubah bagian ldap pada konfigurasi atau variabel lingkungan LDAP_*, lalu muat ulang konfigurasi atau mulai ulang aplikasi.',
    enabled: 'Aktif',
    disabled: 'Nonaktif',
    issues: 'Perbaiki konfigurasi',
    warnings: 'Periksa konfigurasi',
    endpointMissing:
      'Masuk dengan LDAP diaktifkan, tetapi aplikasi tidak menyediakannya: tambahkan ldap(runtime) dari @nocobase/app-plugin-auth-ldap/server ke auth.plugins di server/config/auth.ts.',
    loading: 'Memuat',
    loadError: 'Pengaturan LDAP tidak dapat dimuat.',
    retry: 'Coba lagi',
    yes: 'Ya',
    no: 'Tidak',
    none: 'Tidak ada',
    connection: {
      title: 'Koneksi',
      servers: 'Server',
      encryption: 'Enkripsi',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Tidak ada (kata sandi dikirim sebagai teks biasa)',
      insecureAllowed:
        'allowInsecureTransport aktif: kata sandi dapat melewati jaringan tanpa enkripsi. Gunakan hanya dengan direktori uji.',
      certificate: 'Sertifikat server',
      verified: 'Diverifikasi',
      verifiedWithCa: 'Diverifikasi dengan CA yang dikonfigurasi',
      notVerified: 'Tidak diverifikasi',
      serviceAccount: 'Akun layanan',
      anonymous: 'Anonim',
      passwordSet: 'kata sandi diatur',
      passwordMissing: 'tanpa kata sandi',
      timeouts: 'Batas waktu',
      timeoutValue:
        'koneksi {{connect}} md, operasi {{operation}} md, seluruh proses masuk {{deadline}} md',
      clientCertificate: 'Sertifikat klien',
      clientCertificateSet: 'Diatur (diberikan ke server yang memintanya)',
    },
    users: {
      title: 'Pengguna',
      searchBase: 'Basis pencarian',
      filter: 'Filter pencarian',
      dnTemplate: 'Templat DN bind',
      idAttribute: 'Ditautkan berdasarkan',
      attributes: 'Atribut',
      autoCreate: 'Buat pengguna saat pertama kali masuk',
      linkExisting: 'Tautkan pengguna yang ada berdasarkan',
      syncName: 'Perbarui nama saat masuk',
      syncEmail: 'Perbarui email saat masuk',
      defaultPermissionSets: 'Set izin untuk pengguna baru',
    },
    groups: {
      title: 'Grup dan set izin',
      mode: 'Grup dari',
      modes: {
        memberOf: 'Atribut grup ({{attribute}})',
        search: 'Pencarian grup',
        none: 'Tidak dibaca',
      },
      nested: 'Grup bersarang',
      matchByName: 'Cocokkan grup berdasarkan nama',
      mappings: 'Pemetaan grup',
      missingSet: '(tidak ada)',
    },
    test: {
      title: 'Uji koneksi',
      description:
        'Terhubung dengan pengaturan di atas, menggunakan kredensial akun layanan jika sudah diatur. Masukkan nama pengguna untuk juga menemukan pengguna itu serta mencantumkan grupnya beserta set izin yang diberikan grup tersebut. Kata sandi pengguna itu tidak dikirim dan tidak ada yang masuk atas namanya.',
      username: 'Nama pengguna (opsional)',
      run: 'Uji',
      running: 'Menguji…',
      ok: 'Direktori dapat digunakan.',
      failed: 'Pengujian gagal.',
      error: 'Pengujian tidak dapat dijalankan.',
      stages: {
        config: 'Konfigurasi',
        dns: 'Nama host',
        connect: 'Koneksi',
        tls: 'TLS',
        bind: 'Akun layanan',
        search: 'Pencarian',
        groups: 'Grup',
      },
      status: {
        ok: 'Lulus',
        failed: 'Gagal',
        skipped: 'Dilewati',
      },
      noPermission:
        'Menguji koneksi memerlukan izin “Uji koneksi” direktori LDAP, yang tidak dimiliki peran Anda.',
      groupsTitle: 'Grup pengguna dan set izin yang diberikannya',
      noSets: 'tidak ada set izin',
    },
    enabledWithErrors: 'Aktif, ada kesalahan',
  },
  permissions: {
    directory: 'Direktori LDAP',
    testConnection: 'Uji koneksi',
  },
  audit: {
    operations: {
      testConnection: 'Uji koneksi LDAP',
    },
  },
  issues: {
    BOOLEAN: 'harus true atau false.',
    TEXT: 'harus berupa teks.',
    ONE_OF: 'harus salah satu dari: {{values}}.',
    PROVIDER_ID:
      'harus diawali huruf kecil dan hanya berisi huruf kecil, angka, dan tanda hubung (maksimal 64).',
    NUMBER_RANGE: 'harus berupa bilangan bulat dari {{min}} sampai {{max}}.',
    URL_LIST: 'harus berupa URL atau daftar URL.',
    URL_INVALID:
      'server {{index}} bukan URL ldap:// atau ldaps:// yang terdiri dari host dan port opsional; tidak boleh berisi nama pengguna, kata sandi, path, query, atau fragmen.',
    URL_TOO_MANY: 'berisi lebih dari {{max}} server.',
    URL_INSECURE:
      'server {{index}} menggunakan ldap:// tanpa enkripsi dan tanpa startTls, sehingga kata sandi akan melewati jaringan sebagai teks biasa. Gunakan ldaps:// atau startTls, atau setel allowInsecureTransport untuk direktori uji.',
    STARTTLS_WITH_LDAPS:
      'hanya berlaku untuk URL ldap://; URL ldaps:// sudah terenkripsi.',
    CERTIFICATE_UNCHECKED:
      'bernilai false, sehingga siapa pun di antara aplikasi dan direktori dapat membaca kata sandi. Konfigurasikan tls.ca sebagai gantinya, atau setel allowInsecureTransport untuk direktori uji.',
    INSECURE_ALLOWED:
      'aktif: kata sandi dapat melewati jaringan tanpa enkripsi atau sampai ke server yang belum diverifikasi. Gunakan hanya dengan direktori uji.',
    PLACEHOLDER_UNKNOWN:
      'menggunakan placeholder {{name}}; hanya {{allowed}} yang dapat digunakan.',
    PLACEHOLDER_MISSING:
      'harus menggunakan {{placeholders}}, jika tidak setiap proses masuk cocok dengan entri yang sama.',
    FILTER_SHAPE: 'harus berupa satu filter LDAP dalam tanda kurung.',
    ATTRIBUTE_NAME: 'harus berupa nama atribut.',
    IDENTIFIER_UNSUPPORTED:
      'harus objectGUID atau entryUUID; atribut lain, termasuk DN dan atribut biner seperti objectSid, bukan pengenal yang didukung.',
    LINK_ATTRIBUTES: 'harus berupa daftar username dan email.',
    PERMISSION_SETS: 'harus berupa daftar kunci set izin.',
    MAPPINGS: 'harus berupa daftar { group, permissionSets }.',
    MAPPING_NOT_DN:
      'entri {{index}} menyebut grup berdasarkan nama; tulis DN lengkap grup atau aktifkan groups.matchByName.',
    MAPPING_INVALID_DN: 'entri {{index}} bukan DN yang valid.',
    MATCH_BY_NAME:
      'aktif: pemetaan berdasarkan nama cocok dengan semua grup bernama sama, di unit organisasi mana pun. Lebih baik gunakan DN lengkap.',
    REQUIRED: 'wajib diisi selama LDAP diaktifkan.',
    SEARCH_BASE_REQUIRED:
      'wajib diisi selama LDAP diaktifkan, kecuali userDnTemplate disetel.',
    BIND_PASSWORD_REQUIRED:
      'wajib diisi bersama bindDn; setel LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'memerlukan Active Directory; direktori lain tidak memiliki aturan keanggotaan transitif.',
    CA_UNREADABLE: 'bukan teks PEM maupun berkas yang dapat dibaca.',
    AUTHORIZATION_MISSING:
      'memerlukan plugin otorisasi untuk menetapkan set izin; daftarkan plugin tersebut atau hapus pengaturan ini.',
    ENDPOINT_MISSING:
      'bernilai true, tetapi auth.plugins tidak memiliki plugin ldap(runtime). Tambahkan ldap(runtime) dari @nocobase/app-plugin-auth-ldap/server ke auth.plugins di server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'bernilai true, tetapi auth.plugins berisi lebih dari satu ldap(runtime).',
    PERMISSION_SET_MISSING:
      'menyebut set izin yang tidak ada: {{keys}}. Masuk pengguna yang akan menerimanya ditolak hingga set tersebut dibuat.',
    LABEL: 'harus memetakan lokal ({{locales}}) ke teks yang tidak kosong.',
    ENDPOINT_FOREIGN:
      'tidak dapat diterapkan: auth.plugins berisi ldap(runtime) yang tidak dibuat dengan runtime aplikasi ini. Buat di server/config/auth.ts aplikasi ini sebagai ldap(runtime), dengan runtime yang diterima defineAuthConfig({ defaults: (runtime) => … }), dan jangan pernah berbagi satu instans antar aplikasi.',
    ENDPOINT_NOT_SERVED:
      'bernilai true, tetapi layanan autentikasi tidak menyajikan tepat satu endpoint ldap(runtime) yang dibuat untuk aplikasi ini. Tambahkan ldap(runtime) dari @nocobase/app-plugin-auth-ldap/server ke auth.plugins di server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'sudah menjadi provider id akun metode masuk lain ({{method}}), yang tautan akunnya akan dipakai bersama oleh LDAP. Beri LDAP id sendiri, misalnya ldap atau ldap-corp.',
    CLIENT_CERT_PAIR:
      'memerlukan tls.cert dan tls.key: sertifikat klien diberikan bersama kunci privatnya.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'diatur, tetapi tls.key tidak.',
    CLIENT_CERT_UNREADABLE:
      'bukan teks PEM maupun berkas terbaca yang berisi sertifikat.',
    CLIENT_KEY_UNREADABLE:
      'bukan teks PEM maupun berkas terbaca yang berisi kunci privat, atau frasa sandinya (tls.passphrase) tidak ada atau salah.',
    CLIENT_KEY_MISMATCH: 'bukan kunci privat dari sertifikat di tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default idID;
