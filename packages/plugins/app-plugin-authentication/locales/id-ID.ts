import type { AuditLocaleResource } from './en-US.js';

const idID: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Masuk',
      signInWithEmail: 'Masuk dengan email',
      signInWithUsername: 'Masuk dengan nama pengguna',
      signUp: 'Daftar',
      signOut: 'Keluar',
      changePassword: 'Ubah kata sandi',
      resetPassword: 'Atur ulang kata sandi',
      updateProfile: 'Perbarui profil',
      createApiKey: 'Buat kunci API',
      revokeApiKey: 'Cabut kunci API',
      signInWithProvider: 'Masuk dengan penyedia',
      requestPasswordReset: 'Minta pengaturan ulang kata sandi',
      changeEmail: 'Ubah email',
      deleteAccount: 'Hapus akun',
      revokeSessions: 'Cabut sesi',
      linkAccount: 'Tautkan akun',
      unlinkAccount: 'Putuskan tautan akun',
      deviceAuthorization: 'Otorisasi perangkat',
      twoFactor: 'Autentikasi dua faktor',
      passkey: 'Passkey',
      testAuthenticator: 'Uji metode masuk',
    },
  },
  authenticators: {
    types: {
      username: 'Masuk dengan nama pengguna',
      deviceAuthorization: 'Masuk dari baris perintah',
      bearer: 'Token Bearer',
      twoFactor: 'Autentikasi dua faktor',
      social: 'Masuk dengan media sosial',
      oidc: 'Sistem masuk tunggal (OIDC)',
    },
    fields: {
      verificationUri: 'Halaman persetujuan',
      verificationUriHint:
        'Tempat orang menyetujui proses masuk, misalnya /device.',
      expiresIn: 'Masa berlaku kode',
      expiresInHint: 'Berapa lama kode dapat disetujui, misalnya 10m.',
      interval: 'Interval pemeriksaan',
      intervalHint:
        'Seberapa sering baris perintah menanyakan hasil, misalnya 5s.',
      clientIds: 'Klien yang diizinkan',
      clientIdsHint:
        'Klien baris perintah yang boleh meminta masuk. nocobase-cli jika kosong.',
      provider: 'Penyedia',
      clientId: 'ID klien',
      clientSecret: 'Rahasia klien',
      tenantId: 'ID penyewa',
      tenantIdHint:
        'Hanya untuk Microsoft: penyewa Entra ID yang akunnya boleh masuk.',
      signUp: 'Akun tidak dikenal',
      signUpHint:
        'Apakah masuk dengan akun yang belum ditautkan membuat pengguna baru, atau hanya pengguna yang sudah ada yang boleh masuk.',
      label: 'Nama di halaman masuk',
      labelHint: 'Teks tombol masuk. Nama metode jika kosong.',
      socialLabelHint:
        'Teks tombol masuk. Nama penyedia, seperti GitHub, jika kosong.',
      discoveryUrl: 'URL penemuan',
      discoveryUrlHint:
        'Alamat konfigurasi OpenID Connect milik penyedia. Alamat lain ditemukan secara otomatis.',
      authorizationUrl: 'URL otorisasi',
      authorizationUrlHint:
        'Hanya untuk penyedia tanpa URL penemuan, bersama URL token.',
      tokenUrl: 'URL token',
      userInfoUrl: 'URL info pengguna',
      scopes: 'Cakupan',
      scopesHint:
        'Yang diminta aplikasi dari penyedia. openid, profile, dan email jika kosong.',
      pkce: 'PKCE',
      pkceHint:
        'Mencegah orang lain memakai kode masuk. Matikan hanya jika penyedia tidak mendukungnya.',
      issuer: 'Nama di aplikasi autentikator',
      issuerHint:
        'Ditampilkan di samping kode di Google Authenticator, 1Password, dan aplikasi lain. NocoBase jika kosong.',
      trustDeviceDays: 'Percayai perangkat selama (hari)',
      trustDeviceDaysHint:
        'Dari 0 sampai 365. Selama waktu ini, perangkat tepercaya tidak meminta kode; 0 berarti selalu diminta setiap kali masuk.',
    },
    signUp: {
      create: 'Buat pengguna',
      existing: 'Hanya pengguna yang ada yang boleh masuk',
    },
    hints: {
      callbackUrl: 'URL callback',
      savedNotInUse: 'Tersimpan, tetapi tidak dipakai: {{message}}',
      shadowed:
        'Variabel lingkungan menetapkan nilainya: {{paths}}. Hapus variabel itu untuk mengubah nilai di sini.',
    },
    usedBy: {
      notificationChannel: 'Saluran notifikasi: {{name}}',
      userSync: 'Sinkronisasi pengguna: {{name}}',
    },
    test: {
      connected: 'Koneksi berfungsi.',
      failed: 'Koneksi gagal.',
      unreachable:
        'Penyedia tidak dapat dijangkau. Periksa alamat dan jaringan.',
      discoveryInvalid:
        'Alamat tidak mengembalikan konfigurasi OpenID Connect yang valid. Periksa URL penemuan.',
      credentialsRejected: 'Penyedia menolak ID klien atau rahasia klien.',
      tokenEndpointFailed:
        'Alamat token penyedia tidak menjawab seperti yang diharapkan. Periksa URL token.',
    },
    problems: {
      duration: '{{label}} harus berupa durasi, misalnya 30s, 10m, atau 1h.',
      trustDeviceDays:
        '{{label}} harus berupa bilangan bulat dari 0 sampai 365.',
    },
    errors: {
      readOnly:
        'Aplikasi ini tidak dapat mengubah konfigurasinya saat berjalan.',
      notFound: 'Tidak ada metode masuk bernama {{name}}.',
      nameTaken: 'Nama {{name}} sudah dipakai. Pilih nama lain.',
      typeUnknown:
        'Tidak ada plugin aplikasi ini yang menyediakan jenis {{type}}.',
      singletonExists:
        'Hanya satu metode dari jenis ini yang diizinkan, dan {{name}} sudah ada.',
      notRestorable:
        '{{name}} ditambahkan di sini, jadi tidak ada definisi deployment untuk dipulihkan.',
      notDeletable:
        '{{name}} tidak dapat dihapus karena ditetapkan oleh deployment. Matikan saja.',
      inUse:
        '{{name}} sedang dipakai: {{labels}}. Pilih metode lain di sana terlebih dahulu.',
      identityChange:
        'Perubahan ini dapat membuat {{total}} akun tertaut tidak bisa masuk. Konfirmasikan untuk melanjutkan.',
      identityChangeUsedBy:
        'Perubahan ini dapat membuat sumber sinkronisasi yang menggunakan metode ini tidak dapat disinkronkan: {{names}}. Konfirmasikan untuk melanjutkan.',
      identityChangeLinkedAndUsedBy:
        'Perubahan ini dapat membuat {{total}} akun tertaut tidak bisa masuk dan sumber sinkronisasi yang menggunakan metode ini tidak dapat disinkronkan: {{names}}. Konfirmasikan untuk melanjutkan.',
      lastSignInMethod:
        'Ini adalah cara masuk terakhir. Aktifkan metode masuk lain terlebih dahulu.',
      secretRequired:
        'Alamat berada di server lain, jadi rahasia harus dimasukkan lagi. Jika rahasia diatur oleh deployment, ubah alamatnya di sana.',
      testLimited: 'Terlalu banyak uji koneksi. Coba lagi dalam satu menit.',
      testUnsupported:
        'Metode dengan jenis {{type}} tidak memiliki uji koneksi.',
      invalid:
        '{{name}} tidak dapat dipakai dengan pengaturan ini: {{message}}',
    },
  },
};

export default idID;
