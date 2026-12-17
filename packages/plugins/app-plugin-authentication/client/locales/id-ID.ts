import auditLabels from '../../locales/id-ID.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Ada yang tidak beres. Silakan coba lagi.',
    network:
      'Tidak dapat menjangkau server. Periksa koneksi Anda dan coba lagi.',
    rateLimited:
      'Terlalu banyak percobaan. Harap tunggu sebentar dan coba lagi.',
    INVALID_EMAIL_OR_PASSWORD: 'Email atau kata sandi salah.',
    INVALID_USERNAME_OR_PASSWORD: 'Nama pengguna atau kata sandi salah.',
    INVALID_PASSWORD: 'Kata sandi salah.',
    INVALID_EMAIL: 'Masukkan alamat email yang valid.',
    INVALID_USERNAME:
      'Nama pengguna hanya boleh berisi huruf, angka, garis bawah, dan titik.',
    USERNAME_TOO_SHORT: 'Nama pengguna ini terlalu pendek.',
    USERNAME_TOO_LONG: 'Nama pengguna ini terlalu panjang.',
    USERNAME_IS_ALREADY_TAKEN: 'Nama pengguna ini sudah dipakai.',
    USER_ALREADY_EXISTS: 'Akun dengan email ini sudah ada.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Akun dengan email ini sudah ada. Gunakan email lain.',
    PASSWORD_TOO_SHORT: 'Kata sandi ini terlalu pendek.',
    RESET_PASSWORD_DISABLED:
      'Reset kata sandi layanan mandiri tidak diaktifkan. Hubungi administrator untuk mengatur ulang kata sandi Anda.',
    PASSWORD_TOO_LONG: 'Kata sandi ini terlalu panjang.',
    EMAIL_NOT_VERIFIED: 'Verifikasi alamat email Anda sebelum masuk.',
    INVALID_TOKEN: 'Tautan ini tidak valid atau telah kedaluwarsa.',
    TOKEN_EXPIRED: 'Tautan ini telah kedaluwarsa.',
    ACCOUNT_DISABLED: 'Akun ini dinonaktifkan. Hubungi administrator Anda.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Akun layanan tidak dapat masuk; itu hanya bekerja melalui kunci API.',
    invalidOriginWithAddress:
      'Asal ini tidak dipercaya. Atur app.publicOrigin di config.yml ke {{origin}}, mulai ulang aplikasi, dan coba lagi.',
    INVALID_ORIGIN:
      'Asal ini tidak dipercaya. Centang app.publicOrigin di config.yml, mulai ulang aplikasi, dan coba lagi.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'Anda tidak dapat memutuskan tautan satu-satunya cara masuk Anda.',
    INVALID_CSRF_ORIGIN:
      'Permintaan ini datang dari situs lain dan ditolak. Muat ulang halaman dan coba lagi.',
    SESSION_NOT_FRESH:
      'Demi keamanan, keluar lalu masuk lagi, kemudian coba sekali lagi.',
    ACCOUNT_NOT_FOUND:
      'Akun ini tidak ditemukan. Muat ulang halaman dan coba lagi.',
    APP_ACCESS_DENIED: 'Akun Anda tidak memiliki akses ke aplikasi ini.',
  },
  settings: {
    title: 'Autentikasi',
    navigationDescription:
      'Cara orang masuk, mendaftar, memulihkan kata sandi, dan tetap masuk.',
    description:
      'Siapa yang bisa masuk dan dengan cara apa, apakah orang bisa mendaftar sendiri, bagaimana kata sandi dipulihkan, dan berapa lama sesi masuk bertahan. Ubah pengaturan pendaftaran, kata sandi, dan sesi di sini: perubahan yang disimpan langsung berlaku untuk proses masuk dan permintaan baru. Metode masuk ditambahkan di kode dan dicantumkan di sini.',
    loadFailed: 'Tidak dapat memuat pengaturan autentikasi.',
    retry: 'Coba lagi',
    yes: 'Ya',
    no: 'Tidak',
    source: {
      env: 'Variabel lingkungan',
      file: 'config.yml',
      code: 'Kode',
      default: 'Default',
      store: 'Disimpan di sini',
    },
    columns: {
      source: 'Sumber',
      method: 'Metode',
      config: 'Konfigurasi',
      status: 'Status',
    },
    duration: {
      days_one: '{{count}} hari',
      days_other: '{{count}} hari',
      hours_one: '{{count}} jam',
      hours_other: '{{count}} jam',
      minutes_one: '{{count}} menit',
      minutes_other: '{{count}} menit',
      seconds_one: '{{count}} detik',
      seconds_other: '{{count}} detik',
    },
    tabs: {
      methods: 'Cara masuk',
      registration: 'Pendaftaran',
      password: 'Kata sandi dan pemulihan',
      session: 'Sesi dan keamanan',
    },
    issues: {
      title_one: '{{count}} item perlu diperhatikan',
      title_other: '{{count}} item perlu diperhatikan',
      passwordResetUnavailable:
        'Pemulihan kata sandi nonaktif: orang yang lupa kata sandi harus meminta administrator untuk meresetnya.',
      publicOriginMissing:
        'app.publicOrigin belum diatur: tautan di email dan URL callback masuk pihak ketiga tidak dapat dibuat.',
      registrationFeedback:
        'Mendaftar dengan email yang sudah memiliki akun tidak memberi petunjuk apa pun kepada orang tersebut. Aktifkan masuk setelah pendaftaran, verifikasi email, atau pemberitahuan pengguna yang sudah ada.',
      view: 'Lihat',
    },
    status: {
      enabled: 'Aktif',
      incomplete: 'Belum lengkap',
      notConfigured: 'Belum dikonfigurasi',
    },
    methods: {
      details: 'Detail',
      howToEnable: 'Cara mengaktifkan',
      addProvider: 'Tambahkan penyedia',
      missingSettings: '{{provider}} belum memiliki {{settings}}',
      migration: 'Migrasi basis data',
      noteRedeploy:
        'Mengaktifkan metode masuk berarti mengubah kode atau konfigurasi lalu menerapkan ulang; metode yang butuh tabel baru (autentikasi dua faktor, passkey) juga butuh migrasi basis data.',
      noteUsers:
        'Nonaktifkan pengguna, reset kata sandi, atau cabut sesinya dari menu tindakan pada barisnya di Pengguna.',
      password: {
        title: 'Kata sandi',
        descriptionEmail: 'Email dan kata sandi',
        description: 'Email atau nama pengguna dan kata sandi',
      },
      device: {
        title: 'Masuk lewat command line',
        description:
          'Setujui proses masuk alat command line di browser (/device)',
      },
      apiKey: {
        title: 'Kunci API',
        description: 'Program memanggil API tanpa halaman masuk',
      },
      sso: {
        title: 'Single sign-on (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID, dan lainnya',
      },
      social: {
        title: 'Akun sosial',
        description: 'Google, GitHub, Microsoft, dan lainnya',
      },
      twoFactor: {
        title: 'Autentikasi dua faktor',
        description: 'Masukkan kode sekali pakai setelah kata sandi',
      },
      passkey: {
        title: 'Passkey',
        description: 'Masuk dengan sidik jari, wajah, atau kunci keamanan',
      },
    },
    signInPage: {
      title: 'Yang ditampilkan halaman masuk',
      password: 'Email atau nama pengguna dan kata sandi',
      signUp: 'Belum punya akun? Daftar',
      forgotPassword: 'Lupa kata sandi',
      providers: 'Masuk dengan {{names}}',
      noProviders: 'Tombol masuk pihak ketiga',
      noButton: 'sudah dikonfigurasi, tidak ada tombol di halaman masuk',
      notRendered:
        'sudah diaktifkan, tetapi halaman masuk Anda tidak menampilkannya',
      hidden: 'tidak ditampilkan',
    },
    registration: {
      title: 'Pendaftaran mandiri',
      selfSignUp: 'Orang dapat mendaftar sendiri',
      selfSignUpHint:
        'Halaman masuk menampilkan “Belum punya akun? Daftar”. Menonaktifkannya menyembunyikan entri dan server menolak pendaftaran; bisa diaktifkan lagi nanti.',
      allowed: 'Diizinkan',
      notAllowed: 'Tidak diizinkan',
      autoSignIn: 'Langsung masuk setelah mendaftar',
      requireEmailVerification: 'Verifikasi email',
      requireEmailVerificationHint:
        'Akun baru mengonfirmasi alamat email sebelum bisa masuk.',
      required: 'Wajib',
      notRequired: 'Tidak wajib',
      invite: 'Undangan',
      inviteAction: 'Undang di Pengguna',
      inviteDescription:
        'Saat pendaftaran mandiri dimatikan, anggota baru bergabung lewat tautan undangan yang dikirim dari Pengguna.',
      autoSignInHint:
        'Orang langsung masuk setelah mendaftar. Jika ini dan verifikasi email nonaktif, mendaftar dengan email yang sudah punya akun tidak memberi tahu apa pun.',
      requireEmailVerificationNoSender:
        'Akun baru mengonfirmasi alamat email sebelum bisa masuk. Perlu pengirim email verifikasi, yang belum dimiliki aplikasi.',
      inviteLabel: 'Tautan undangan',
      inviteValue: 'Dikirim dari Pengguna',
    },
    password: {
      title: 'Aturan kata sandi',
      username: 'Nama pengguna',
      usernameValue:
        '{{min}}–{{max}} huruf, angka, garis bawah, atau titik, tidak membedakan huruf besar/kecil',
      minLength: 'Panjang minimum',
      minLengthHint:
        'Kata sandi yang lebih pendek ditolak saat mendaftar, mengubah, atau mengatur ulang kata sandi.',
      maxLength: 'Panjang maksimum',
      maxLengthHint: 'Kata sandi yang lebih panjang ditolak.',
      characters: 'karakter',
      usernameHint: 'Diatur oleh username() di kode.',
    },
    reset: {
      title: 'Lupa kata sandi (pemulihan lewat email)',
      off: 'Nonaktif',
      custom:
        'Aplikasi mengirim email reset dengan callback sendResetPassword miliknya sendiri, yang diutamakan daripada pemeriksaan di bawah.',
      enabled: 'Pulihkan lewat email',
      senderMailer: 'Menggunakan mailer {{name}}',
      senderInline: 'Menggunakan auth.email ({{provider}})',
      sender_legacyChannel: 'Menggunakan kanal notifikasi lama',
      sender_custom: 'Callback milik aplikasi sendiri',
      sender_none: 'Pengirim email belum dikonfigurasi',
      publicOrigin: 'Alamat publik aplikasi',
      publicOriginMissing:
        'belum diatur, sehingga tautan reset tidak dapat dibuat',
      availableNote:
        'Halaman masuk menampilkan “Lupa kata sandi”, dan orang mereset kata sandi dari tautan di email.',
      unavailableNote:
        'Halaman masuk menampilkan “Lupa kata sandi” hanya jika ini aktif, pengirim email sudah dipilih, dan alamat publik sudah diatur. Sampai saat itu, orang yang lupa kata sandi meminta administrator mengatur ulang di Pengguna.',
      customLabel: 'Email atur ulang',
      mailer: 'Pengirim email atur ulang',
      mailerHint:
        'Dipakai: {{sender}}. Email atur ulang dibatasi per alamat email dan IP.',
      mailerMissing:
        'Belum ada pengirim email; tambahkan pengirim ke aplikasi terlebih dahulu.',
      mailerDeployment: 'Sesuai konfigurasi penerapan',
      mailerDeploymentNamed: 'Sesuai konfigurasi penerapan ({{name}})',
      mailerDefault: '{{name}} (default)',
      publicOriginHint:
        'Tautan di email atur ulang dibuat darinya. Atur app.publicOrigin di konfigurasi penerapan.',
    },
    session: {
      title: 'Sesi',
      expiresIn: 'Tetap masuk selama',
      expiresInHint:
        'Berapa lama sesi masuk bertahan; diperpanjang otomatis selama dipakai.',
      updateAge: 'Interval penyegaran',
      updateAgeValue: 'Paling banyak sekali setiap {{duration}}',
      storage: 'Disimpan di',
      storageHint:
        'Basis data menyimpan sesi setelah mulai ulang dan memungkinkan administrator mencabutnya di Pengguna.',
      storage_database: 'Database',
      storage_cache: 'Hanya cache',
      cookieCache: 'Cache cookie',
      cookieCacheHint:
        'Saat aktif, perangkat yang sudah keluar tetap masuk sampai sesi dalam cache-nya kedaluwarsa.',
      cookie: 'Cookie',
      httpsOnly: 'Hanya HTTPS',
      httpAndHttps: 'HTTP dan HTTPS',
      updateAgeHint:
        'Sesi yang dipakai diperpanjang paling sering sekali dalam rentang ini. Tidak boleh lebih lama dari durasi sesi masuk.',
      cookieHint:
        'Diatur oleh konfigurasi penerapan: mengubah atribut cookie mengeluarkan semua orang.',
    },
    security: {
      title: 'Kunci dan cookie',
      signingKeys: 'Kunci penandatanganan',
      signingKeysHint:
        'Dikelola di rahasia aplikasi dan tidak pernah ditampilkan di sini. Menghapus versi lama mengeluarkan semua orang.',
      keys_authSecret: 'Satu auth.secret tanpa versi',
      keys_authSecrets_one:
        'Diatur di auth.secrets · saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_authSecrets_other:
        'Diatur di auth.secrets · saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_secretsKeys_one:
        'Diturunkan dari secrets.keys · saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_secretsKeys_other:
        'Diturunkan dari secrets.keys · saat ini v{{version}}, {{count}} versi lama disimpan',
      oauthTokens: 'Token pihak ketiga',
      encrypted: 'Disimpan terenkripsi',
      notEncrypted: 'Disimpan tanpa enkripsi',
      rateLimit: 'Batas laju masuk',
      rateLimitHint:
        'Membatasi seberapa sering permintaan masuk dan autentikasi lain dari satu alamat diterima.',
      rateLimitEnabled: 'Batasi permintaan',
      rateLimitWindow: 'Jendela waktu',
      rateLimitWindowHint: 'Permintaan dihitung selama periode ini.',
      rateLimitMax: 'Permintaan per jendela',
      rateLimitMaxHint:
        'Permintaan berikutnya dari alamat yang sama ditolak sampai jendela berakhir.',
      requests: 'permintaan',
      oauthTokensHint:
        'Diatur oleh konfigurasi penerapan: mengubahnya membuat token yang tersimpan tidak terbaca.',
    },
    blocked: {
      title: 'Akun yang tidak dapat masuk',
      disabled: 'Pengguna nonaktif',
      disabledDescription:
        'Saat mencoba masuk, akan muncul pesan bahwa akun dinonaktifkan; perangkat mereka yang sedang masuk dikeluarkan dan koneksi realtime-nya ditutup.',
      service: 'Akun layanan',
      serviceDescription:
        'Identitas di balik kunci API sistem; mereka hanya memanggil API dengan kunci dan tidak dapat masuk dengan kata sandi atau single sign-on.',
      cannotSignIn: 'Tidak bisa masuk',
    },
    off: 'Nonaktif',
    form: {
      unsaved: 'Ada perubahan yang belum disimpan',
      discard: 'Buang perubahan',
      save: 'Simpan',
      saved: 'Pengaturan disimpan',
      savedNow: 'Proses masuk dan permintaan baru sudah memakainya.',
      shadowed:
        'Belum dipakai: variabel lingkungan {{name}} masih mengaturnya.',
      overridden: 'Belum dipakai: konfigurasi penerapan masih mengaturnya.',
      discardTitle: 'Buang perubahan yang belum disimpan?',
      discardDescription:
        'Perubahan Anda belum disimpan. Jika dilanjutkan, perubahan akan hilang.',
      keepEditing: 'Lanjutkan mengedit',
      readOnlyFrom: 'Tidak bisa diubah di sini · diatur oleh',
      unit: 'Satuan',
      units: {
        seconds: 'detik',
        minutes: 'menit',
        hours: 'jam',
        days: 'hari',
      },
      viewOnly:
        'Anda bisa melihat pengaturan ini tetapi tidak bisa mengubahnya: perlu izin Konfigurasi pada Autentikasi.',
      storeDisabled:
        'Pengaturan ini tidak bisa disimpan di sini karena aplikasi tidak memiliki penyimpanan konfigurasi. Ubah di config.yml lalu mulai ulang.',
      noStore:
        'Pengaturan ini tidak bisa diubah saat aplikasi berjalan. Ubah di config.yml lalu mulai ulang.',
      errors: {
        range: 'Masukkan bilangan bulat dari {{min}} sampai {{max}}.',
        durationRange: 'Masukkan durasi dari {{min}} sampai {{max}}.',
        minAboveMax: 'Panjang minimum tidak boleh lebih dari panjang maksimum.',
        updateAgeAboveExpiry: 'Tidak boleh lebih lama dari durasi sesi masuk.',
        noVerificationSender:
          'Aplikasi belum bisa mengirim email verifikasi. Tambahkan pengirim email verifikasi di kode (emailVerification.sendVerificationEmail) sebelum mengaktifkannya.',
        invalid: 'Nilai ini tidak diterima.',
        conflict:
          'Orang lain mengubah pengaturan ini lebih dulu. Nilai terbaru sudah dimuat dan perubahan Anda tetap ada; periksa lalu simpan lagi.',
        readOnly: 'Pengaturan ini tidak bisa disimpan di sini.',
        locked:
          'Pengaturan yang Anda ubah dikunci oleh konfigurasi penerapan dan tidak bisa diubah di sini.',
        forbidden: 'Anda tidak punya izin untuk mengubah pengaturan ini.',
        failed: 'Pengaturan tidak bisa disimpan. Coba lagi.',
      },
    },
  },
  guide: {
    handOver: 'Serahkan ke agen',
    promptHint:
      'Terisi dari konfigurasi aplikasi ini; ubah sebelum menyalin jika perlu.',
    publicOriginMissing:
      'app.publicOrigin belum diatur, sehingga prompt memakai alamat yang sedang Anda buka ({{origin}}). Pastikan itu alamat publik.',
    notes: 'Catatan',
    after: 'Setelah deployment',
    twoFactor: {
      title: 'Aktifkan autentikasi dua faktor',
      description:
        'Setelah aktif, orang menyiapkan aplikasi autentikator di Akun dan keamanan, lalu setelah kata sandi mereka memasukkan kode 6 digit. Ini memerlukan perubahan kode, migrasi database, dan deploy ulang: berikan prompt di bawah ini kepada agen pengembangan Anda (Claude Code, Codex, dan sejenisnya, di repositori aplikasi). Halaman ini tidak menyimpan apa pun.',
      note1:
        'Tidak ada yang dipaksa menggunakannya: setiap orang menyiapkannya sendiri di Akun dan keamanan.',
      after:
        'Di Cara masuk, barisnya menampilkan Aktif, dan Akun dan keamanan menampilkan bagian Autentikasi dua faktor.',
    },
    passkey: {
      title: 'Aktifkan passkey',
      description:
        'Setelah aktif, orang menambahkan passkey (sidik jari, wajah, atau kunci keamanan) di Akun dan keamanan, dan halaman masuk menawarkan “Masuk dengan passkey”. Ini memerlukan perubahan kode, migrasi database, dan deploy ulang: berikan prompt di bawah ini kepada agen pengembangan Anda (Claude Code, Codex, dan sejenisnya, di repositori aplikasi). Halaman ini tidak menyimpan apa pun.',
      note1:
        'Passkey hanya berfungsi lewat HTTPS (kecuali localhost); jika tidak, browser menolaknya.',
      note2:
        'Mengganti domain setelah deployment membuat semua passkey yang sudah ditambahkan tidak berlaku.',
      after:
        'Di Cara masuk, barisnya menampilkan Aktif, halaman masuk menawarkan “Masuk dengan passkey”, dan Akun dan keamanan menampilkan bagian Passkey.',
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Salin prompt',
    label: 'Prompt untuk agen pengembangan Anda',
    followSignIn:
      'Ikuti referensi “Adding sign-in methods” dari Skill nocobase-app-plugin-authentication:',
    followPlugin:
      'Ikuti referensi “Enabling an official Better Auth plugin” dari Skill nocobase-app-plugin-authentication:',
    discoveryUnknown:
      '(URL discovery OIDC yang dipublikasikan {{name}}, berakhiran /.well-known/openid-configuration)',
    sso: {
      intro:
        'Aktifkan single sign-on dengan {{name}} di aplikasi NocoBase ini (Better Auth genericOAuth, OIDC).',
      add: 'Di server/config/auth.ts, tambahkan genericOAuth dari better-auth/plugins ke plugins, pertahankan plugin yang sudah ada, dengan providerId {{id}} dan discoveryUrl {{discovery}}. Baca clientId dan clientSecret dari variabel lingkungan {{prefix}}_CLIENT_ID dan {{prefix}}_CLIENT_SECRET; jangan pernah menuliskannya di kode. Browser tidak memerlukan plugin klien: proses masuk dan penautan berjalan lewat signIn.social dan linkSocial.',
    },
    application: 'Aplikasinya adalah {{appName}}, diakses di {{origin}}.',
    oauth: {
      intro:
        'Aktifkan proses masuk dengan {{name}} di aplikasi NocoBase ini. {{name}} bukan salah satu penyedia sosial bawaan Better Auth, jadi hubungkan dengan plugin OAuth generik (genericOAuth, OAuth 2.0 atau OIDC), bukan socialProviders yang hanya menerima id bawaan.',
      add: 'Di server/config/auth.ts, tambahkan genericOAuth dari better-auth/plugins ke plugins, pertahankan plugin yang sudah ada, dengan providerId {{id}}. Jika {{name}} mempublikasikan discovery OIDC, atur discoveryUrl-nya dan jangan atur accountSubject: Better Auth mengambil id akun dari klaim sub. Jika tidak, atur authorizationUrl, tokenUrl, dan userInfoUrl dari dokumentasi {{name}}: Better Auth lalu membaca id akun dari field id pada info pengguna, dan hanya jika {{name}} menamai id akun stabilnya secara berbeda, seperti user_id, tambahkan accountSubject yang membaca field itu, misalnya ({ profile }) => String(profile.user_id). Gunakan mapProfileToUser hanya untuk data profil seperti email, nama, dan gambar. Baca clientId dan clientSecret dari variabel lingkungan {{prefix}}_CLIENT_ID dan {{prefix}}_CLIENT_SECRET; jangan pernah menuliskannya di kode. Browser tidak memerlukan plugin klien: proses masuk dan penautan berjalan lewat signIn.social dan linkSocial.',
    },
    social: {
      intro:
        'Aktifkan proses masuk dengan {{name}} di aplikasi NocoBase ini (Better Auth socialProviders.{{id}}).',
      add: 'Di server/config/auth.ts, tambahkan {{id}} ke socialProviders. Baca clientId dan clientSecret dari variabel lingkungan {{prefix}}_CLIENT_ID dan {{prefix}}_CLIENT_SECRET; jangan pernah menuliskannya di kode.',
    },
    firstSignIn: {
      create:
        'Masuk pertama kali: buat akun secara otomatis, dengan peran yang sama seperti pendaftaran mandiri (disableSignUp: false).',
      existing:
        'Masuk pertama kali: hanya akun yang sudah ada (disableSignUp: true). Orang diundang dulu di Pengguna dan menautkan {{name}} di Akun dan keamanan sebelum masuk dengannya.',
    },
    matching:
      'Cocokkan akun berdasarkan identitas penyedia (issuer + subject) dan jangan pernah menggabungkannya ke pengguna yang sudah ada berdasarkan email: atur account.accountLinking.disableImplicitLinking: true.',
    callback:
      'URL callback adalah {{callback}}. Pastikan app.publicOrigin adalah {{origin}}.',
    checkProvider:
      'Periksa bahwa halaman masuk menampilkan “Masuk dengan {{name}}” (sebutkan juga penyedianya di authentication({ signInButtons })) dan bahwa Akun dan keamanan dapat menautkan dan memutuskan tautan {{name}}.',
    testsProvider:
      'Tambahkan pengujian alur masuk dan jalankan lint, typecheck, test and build. Tidak perlu migrasi database.',
    configIntro: 'Konfigurasi sebagai titik awal:',
    config: {
      noImplicitLinking:
        'jangan pernah menautkan proses masuk ke pengguna yang sudah ada berdasarkan email',
      chooseOne: 'Gunakan salah satu dari keduanya.',
      discovery:
        'A. Penyedia menerbitkan OIDC discovery: Better Auth mengambil ID akun dari klaim sub; jangan atur accountSubject.',
      plainOauth:
        'B. OAuth 2.0 biasa: Better Auth membaca ID akun dari kolom id pada informasi pengguna.',
      accountSubject:
        'Hanya jika penyedia menamai ID akun stabilnya secara berbeda, seperti user_id:',
      profileOnly: 'Hanya data profil: ID akun tidak pernah berasal dari sini.',
      noClientPlugin:
        'Browser tidak memerlukan plugin klien: proses masuk dan penautan berjalan melalui signIn.social dan linkSocial.',
    },
    doneProvider:
      'Setelah selesai, beri tahu saya file apa saja yang Anda ubah dan variabel lingkungan apa yang harus diatur oleh deployment.',
    twoFactor: {
      intro:
        'Aktifkan autentikasi dua faktor di aplikasi NocoBase ini (plugin resmi Better Auth twoFactor).',
      add: 'Di server/config/auth.ts, tambahkan twoFactor({ issuer: {{appName}} }) dari better-auth/plugins ke plugins, dan di client/config/auth.ts tambahkan twoFactorClient() dari better-auth/client/plugins, pertahankan plugin yang sudah ada.',
      migration:
        'Tambahkan migrasi di database/main/migrations/ yang mengikuti skema twoFactor dari better-auth versi yang terpasang (Skill memiliki versi untuk 1.7.21): buat tabel twoFactor dan tambahkan twoFactorEnabled ke user, beserta down. Jangan jalankan migrate atau pembuatan skema milik better-auth sendiri.',
      account:
        'Tambahkan bagian Autentikasi dua faktor ke Akun dan keamanan (perluas halamannya atau gantikan dengan authentication({ accountSecurityComponentLoader })): orang mengaktifkannya dengan kata sandi, memindai kode dengan aplikasi autentikator, memverifikasinya, menyimpan kode cadangan, dan dapat menonaktifkannya lagi. Fitur ini tetap opsional bagi semua orang.',
      signIn:
        'Di halaman masuk, saat proses masuk menjawab twoFactorRedirect, minta kodenya dan selesaikan dengan twoFactor.verifyTotp, atau twoFactor.verifyBackupCode untuk kode cadangan.',
      tests:
        'Pastikan Akun dan keamanan menampilkan bagian Autentikasi dua faktor. Tambahkan pengujian migrasi dan pengujian alur masuk, lalu jalankan lint, typecheck, test and build.',
    },
    passkey: {
      intro:
        'Aktifkan passkey di aplikasi NocoBase ini (plugin resmi Better Auth passkey, dari paket @better-auth/passkey).',
      add: "Pasang @better-auth/passkey dengan versi yang sama dengan better-auth. Di server/config/auth.ts, tambahkan passkey dari @better-auth/passkey ke plugins dengan rpName {{appName}}, baca rpID (nama host) dan origin dari app.publicOrigin alih-alih menulisnya langsung; alamat publiknya adalah {{origin}}, jadi atur app.publicOrigin ke nilai itu. Berikan schema: { passkey: { fields: { credentialID: 'credentialId' } } }, karena nama kolom snake_case tidak dapat dieja kembali menjadi credentialID. Di client/config/auth.ts, tambahkan passkeyClient dari @better-auth/passkey/client, pertahankan plugin yang sudah ada.",
      migration:
        'Tambahkan migrasi di database/main/migrations/ yang mengikuti skema passkey dari versi yang terpasang (Skill memiliki versi untuk 1.7.21), menyimpan credentialID sebagai credentialId: buat tabel passkey, beserta down. Jangan jalankan migrate atau pembuatan skema milik better-auth sendiri.',
      account:
        'Tambahkan bagian Passkey ke Akun dan keamanan (perluas halamannya atau gantikan dengan authentication({ accountSecurityComponentLoader })) tempat orang menambah, mengganti nama, dan menghapus passkey mereka.',
      signIn:
        'Tambahkan “Masuk dengan passkey” ke halaman masuk (signIn.passkey).',
      tests:
        'Pastikan Akun dan keamanan menampilkan bagian Passkey dan halaman masuk menampilkan tombol passkey. Tambahkan pengujian migrasi dan jalankan lint, typecheck, test and build.',
    },
    doneMethod:
      'Setelah selesai, beri tahu saya file apa saja yang Anda ubah dan hal apa yang perlu diperhatikan saat deployment.',
  },
  sso: {
    breadcrumb: 'Aktifkan single sign-on atau masuk dengan akun sosial',
    title: 'Aktifkan single sign-on (OIDC)',
    socialTitle: 'Aktifkan masuk dengan akun sosial',
    description:
      'Buat aplikasi di penyedia identitas, lalu berikan prompt di bawah ini kepada agen pengembangan Anda (Claude Code, Codex, dan sejenisnya, di repositori aplikasi). Client secret tetap berada di variabel lingkungan deployment dan tidak pernah dimasukkan di sini. Halaman ini tidak menyimpan apa pun.',
    provider: 'Penyedia identitas',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Lainnya',
    id: 'Pengenal',
    idLocked:
      'Id milik Better Auth untuk {{name}}, yang diwajibkan oleh socialProviders. Untuk penyedia lain, pilih Lainnya.',
    idHint:
      'Bagian dari URL callback. Jangan diubah setelah deployment, atau akun yang sudah tertaut berhenti berfungsi.',
    createApp: '1. Buat aplikasi di {{name}}',
    copy: 'Salin',
    copied: 'Tersalin',
    callbackHint:
      'Masukkan URL callback ini sebagai URL redirect di konsol pengembang {{name}}, dan catat client ID dan client secret.',
    publicOriginMissing:
      'app.publicOrigin belum diatur, sehingga URL callback memakai alamat yang sedang Anda buka. Pastikan itu alamat publik.',
    firstSignIn: '2. Masuk pertama kali',
    create: 'Buat akun secara otomatis',
    createHint:
      'Masuk pertama kali dengan {{name}} membuat pengguna baru, dengan peran yang sama seperti pendaftaran mandiri.',
    existing: 'Hanya akun yang sudah ada',
    existingHint:
      'Undang orang dulu di Pengguna; mereka menautkan {{name}} di Akun dan keamanan sebelum masuk dengannya.',
    handOver: '3. Serahkan ke agen',
    promptHint:
      'Diperbarui sesuai pilihan di atas; ubah sebelum menyalin jika perlu.',
    deploy: '4. Deploy',
    deployDescription:
      'Atur {{prefix}}_CLIENT_ID dan {{prefix}}_CLIENT_SECRET di deployment lalu deploy ulang. Di Cara masuk, barisnya menampilkan Aktif, dan halaman masuk menampilkan “Masuk dengan {{name}}”.',
    back: 'Kembali',
  },
  account: {
    title: 'Akun dan keamanan',
    navigationDescription: 'Detail masuk, kata sandi, dan perangkat Anda.',
    description:
      'Detail masuk, kata sandi, dan perangkat tempat Anda masuk. Perubahan di sini hanya memengaruhi Anda.',
    cancel: 'Batal',
    save: 'Simpan',
    failed: 'Terjadi kesalahan. Silakan coba lagi.',
    loadFailed: 'Tidak dapat memuat akun masuk Anda.',
    signIn: {
      title: 'Detail masuk',
      username: 'Nama pengguna',
      email: 'Email',
      contactAdmin:
        'Minta administrator untuk mengubah nama pengguna atau email Anda.',
    },
    password: {
      title: 'Kata sandi',
      changedAt: 'Terakhir diubah {{date}}',
      change: 'Ubah kata sandi',
      none: 'Anda masuk tanpa kata sandi, melalui akun yang tertaut.',
      mismatch: 'Kata sandi baru tidak cocok.',
      changed: 'Kata sandi diubah',
      current: 'Kata sandi saat ini',
      new: 'Kata sandi baru',
      confirm: 'Konfirmasi kata sandi baru',
      revokeOthers: 'Keluar dari perangkat lain',
      revokeOthersCount_one: 'Keluar dari perangkat lain ({{count}})',
      revokeOthersCount_other: 'Keluar dari perangkat lain ({{count}})',
    },
    devices: {
      title: 'Perangkat yang sedang masuk',
      count_one: '{{count}} perangkat',
      count_other: '{{count}} perangkat',
      signOutOthers: 'Keluar dari semua perangkat lain',
      signedOutOthers: 'Berhasil keluar dari semua perangkat lain',
      signOutOthersTitle: 'Keluar dari semua perangkat lain?',
      signOutOthersDescription_one:
        '{{count}} perangkat lain harus masuk lagi. Perangkat ini tetap masuk.',
      signOutOthersDescription_other:
        '{{count}} perangkat lain harus masuk lagi. Perangkat ini tetap masuk.',
      loadFailed: 'Tidak dapat memuat perangkat Anda.',
      commandLine: '{{client}} · command line',
      unknown: 'Perangkat tidak dikenal',
      noAddress: 'Alamat tidak diketahui',
      current: 'Perangkat ini',
      lastUsed: 'Terakhir digunakan {{date}}',
      signOut: 'Keluar',
      signedOut: 'Perangkat berhasil dikeluarkan',
      note: 'Alat command line yang disetujui lewat /device juga muncul di sini; mengeluarkannya akan mencabut akses masuknya. Kunci API tidak tercantum di sini.',
    },
    linked: {
      title: 'Akun tertaut',
      description:
        'Akun single sign-on dan sosial yang dapat Anda gunakan untuk masuk',
      linkedAs: 'Tertaut · {{id}}',
      notLinked: 'Belum tertaut',
      link: 'Tautkan',
      unlink: 'Putuskan tautan',
      unlinked: 'Tautan akun diputuskan',
      unlinkTitle: 'Putuskan tautan {{name}}?',
      unlinkDescription:
        'Anda tidak dapat masuk dengan {{name}} sampai Anda menautkannya lagi.',
      loadFailed: 'Tidak dapat memuat akun tertaut Anda.',
      lastMethod:
        'Anda tidak dapat memutuskan tautan satu-satunya cara masuk Anda.',
    },
  },
};

export default idID;
