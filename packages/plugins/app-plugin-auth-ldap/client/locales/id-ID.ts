import type { AuthLdapResource } from './en-US.js';

const idID: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nama pengguna dan kata sandi direktori, diperiksa oleh server LDAP',
  },
  login: {
    label: 'Akun direktori',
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
      'Hanya baca. Ubah bagian ldap pada konfigurasi atau variabel lingkungan LDAP_*, lalu mulai ulang aplikasi.',
    enabled: 'Aktif',
    disabled: 'Nonaktif',
    issues: 'Perbaiki konfigurasi',
    loadError: 'Pengaturan LDAP tidak dapat dimuat.',
    retry: 'Coba lagi',
    yes: 'Ya',
    no: 'Tidak',
    none: 'Tidak ada',
    loading: 'Memuat',
    connection: {
      title: 'Koneksi',
      servers: 'Server',
      encryption: 'Enkripsi',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Tidak ada (kata sandi dikirim sebagai teks biasa)',
      certificate: 'Sertifikat server',
      verified: 'Diverifikasi',
      verifiedWithCa: 'Diverifikasi dengan CA yang dikonfigurasi',
      notVerified: 'Tidak diverifikasi',
      serviceAccount: 'Akun layanan',
      anonymous: 'Anonim',
      passwordSet: 'kata sandi diatur',
      passwordMissing: 'tanpa kata sandi',
      timeouts: 'Batas waktu',
      timeoutValue: 'koneksi {{connect}} md, operasi {{operation}} md',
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
      updateOnSignIn: 'Perbarui nama dan email saat masuk',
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
      mappings: 'Pemetaan grup',
    },
    test: {
      title: 'Uji koneksi',
      description:
        'Menghubungkan dengan pengaturan di atas dan memasukkan akun layanan. Masukkan nama pengguna untuk juga mencari pengguna tersebut. Tidak ada kata sandi yang dikirim dan tidak ada yang masuk.',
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
    },
  },
};

export default idID;
