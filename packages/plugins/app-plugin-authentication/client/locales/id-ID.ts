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
    SESSION_EXPIRED:
      'Sesi Anda telah berakhir. Masuk lagi, lalu coba sekali lagi.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Akun eksternal ini sudah ditautkan ke pengguna lain.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Anda sudah menautkan akun ini.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: 'Akun Anda tidak memiliki kata sandi.',
    INVALID_CODE:
      'Kode salah. Pastikan waktu di ponsel Anda benar dan masukkan kode yang sekarang ditampilkan.',
    INVALID_BACKUP_CODE: 'Kode cadangan ini salah atau sudah dipakai.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Terlalu banyak kode salah. Masuk lagi dengan kata sandi Anda.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Terlalu banyak kode salah sehingga akun dikunci sementara. Coba lagi dalam 15 menit.',
    INVALID_TWO_FACTOR_COOKIE:
      'Waktu habis. Masuk lagi dengan kata sandi Anda.',
    TWO_FACTOR_NOT_ENABLED:
      'Autentikasi dua faktor belum disiapkan untuk akun ini.',
    TOTP_ALREADY_ENABLED:
      'Autentikasi dua faktor sudah disiapkan. Muat ulang halaman.',
  },
  settings: {
    title: 'Autentikasi',
    navigationDescription:
      'Cara orang masuk, mendaftar, memulihkan kata sandi, dan tetap masuk.',
    description:
      'Cara orang masuk, mendaftar, memulihkan kata sandi, dan tetap masuk.',
    loadFailed: 'Tidak dapat memuat pengaturan autentikasi.',
    retry: 'Coba lagi',
    yes: 'Ya',
    no: 'Tidak',
    source: {
      env: 'Variabel lingkungan',
      file: 'config.yml',
      code: 'Kode',
      default: 'Bawaan',
      store: 'Disimpan di sini',
    },
    columns: {
      source: 'Sumber',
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
      authenticators: 'Cara masuk',
      session: 'Sesi dan keamanan',
    },
    status: {
      enabled: 'Aktif',
      incomplete: 'Belum lengkap',
      disabled: 'Nonaktif',
      error: 'Tidak dipakai',
      notConfigured: 'Belum dikonfigurasi',
    },
    methods: {
      missingSettings: '{{provider}} belum memiliki {{settings}}',
      migration: 'Migrasi basis data',
      password: {
        title: 'Kata sandi',
        descriptionEmail: 'Email dan kata sandi',
        description: 'Email atau nama pengguna dan kata sandi',
      },
      device: {
        title: 'Masuk lewat baris perintah',
        description:
          'Setujui proses masuk alat baris perintah di browser (/device)',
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
    registration: {
      title: 'Pendaftaran mandiri',
      selfSignUp: 'Orang dapat mendaftar sendiri',
      allowed: 'Diizinkan',
      notAllowed: 'Tidak diizinkan',
      autoSignIn: 'Langsung masuk setelah mendaftar',
      requireEmailVerification: 'Verifikasi email',
      required: 'Wajib',
      notRequired: 'Tidak wajib',
      invite: 'Undangan',
      inviteAction: 'Undang di Pengguna',
      inviteLabel: 'Tautan undangan',
      inviteValue: 'Dikirim dari Pengguna',
      inviteEmail: 'Email undangan',
    },
    password: {
      username: 'Nama pengguna',
      usernameValue:
        '{{min}}–{{max}} huruf, angka, garis bawah, atau titik, tidak membedakan huruf besar/kecil',
      minLength: 'Panjang minimum',
      maxLength: 'Panjang maksimum',
      characters: 'karakter',
    },
    reset: {
      enabled: 'Pulihkan lewat email',
      senderMailer: 'Menggunakan mailer {{name}}',
      senderInline: 'Menggunakan auth.email ({{provider}})',
      sender_legacyChannel: 'Menggunakan kanal notifikasi lama',
      sender_custom: 'Callback milik aplikasi sendiri',
      sender_none: 'Pengirim email belum dikonfigurasi',
      publicOrigin: 'Alamat publik aplikasi',
      publicOriginMissing:
        'Belum diatur, sehingga tautan reset tidak dapat dibuat',
      customLabel: 'Email atur ulang',
      mailer: 'Layanan pengirim',
      mailerDefault: 'Layanan pengirim default ({{name}})',
      mailerDefaultNone: 'Layanan pengirim default',
      addMailChannel: 'Tambahkan saluran email di Notifikasi',
    },
    session: {
      title: 'Sesi',
      expiresIn: 'Tetap masuk selama',
      updateAge: 'Interval penyegaran',
      updateAgeValue: 'Paling banyak sekali setiap {{duration}}',
      storage: 'Disimpan di',
      storage_database: 'Database',
      storage_cache: 'Hanya cache',
      cookieCache: 'Cache cookie',
      cookie: 'Cookie',
      httpsOnly: 'Hanya HTTPS',
      httpAndHttps: 'HTTP dan HTTPS',
    },
    security: {
      title: 'Kunci dan cookie',
      signingKeys: 'Kunci penandatanganan',
      keys_authSecret: 'Satu auth.secret tanpa versi',
      keys_authSecrets_one:
        'Diatur di auth.secrets, saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_authSecrets_other:
        'Diatur di auth.secrets, saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_secretsKeys_one:
        'Diturunkan dari secrets.keys, saat ini v{{version}}, {{count}} versi lama disimpan',
      keys_secretsKeys_other:
        'Diturunkan dari secrets.keys, saat ini v{{version}}, {{count}} versi lama disimpan',
      oauthTokens: 'Token pihak ketiga',
      encrypted: 'Disimpan terenkripsi',
      notEncrypted: 'Disimpan tanpa enkripsi',
      rateLimit: 'Batas laju masuk',
      rateLimitEnabled: 'Batasi permintaan',
      rateLimitWindow: 'Jendela waktu',
      rateLimitMax: 'Permintaan per jendela',
      requests: 'permintaan',
    },
    blocked: {
      title: 'Akun yang tidak dapat masuk',
      disabled: 'Pengguna nonaktif',
      service: 'Akun layanan',
      none: 'Tidak ada',
      count_one: '{{count}} akun',
      count_other: '{{count}} akun',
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
      readOnlyFrom: 'Tidak bisa diubah di sini, diatur oleh',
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
          'Belum ada layanan pengirim yang bisa mengirim email verifikasi. Tambahkan saluran email terlebih dahulu.',
        noResetSender:
          'Belum ada layanan pengirim yang bisa mengirim email atur ulang. Tambahkan saluran email terlebih dahulu.',
        invalid: 'Nilai ini tidak diterima.',
        conflict:
          'Orang lain mengubah pengaturan ini lebih dulu. Nilai terbaru sudah dimuat dan perubahan Anda tetap ada; periksa lalu simpan lagi.',
        readOnly: 'Pengaturan ini tidak bisa disimpan di sini.',
        locked:
          'Pengaturan yang Anda ubah dikunci oleh konfigurasi penerapan dan tidak bisa diubah di sini.',
        forbidden: 'Anda tidak punya izin untuk mengubah pengaturan ini.',
        failed: 'Pengaturan tidak bisa disimpan. Coba lagi.',
        partial: 'Hanya sebagian perubahan yang tersimpan.',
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
    passkey: {
      title: 'Aktifkan passkey',
      description:
        'Setelah aktif, orang menambahkan passkey (sidik jari, wajah, atau kunci keamanan) di Akun dan keamanan, dan halaman masuk menawarkan “Masuk dengan passkey”. Ini memerlukan perubahan kode, migrasi database, dan deploy ulang: berikan prompt di bawah ini kepada agen pengembangan Anda (Claude Code, Codex, dan sejenisnya, di repositori aplikasi). Halaman ini tidak menyimpan apa pun.',
      note1:
        'Passkey hanya berfungsi lewat HTTPS (kecuali localhost); jika tidak, browser menolaknya.',
      note2:
        'Mengganti domain setelah deployment membuat semua passkey yang sudah ditambahkan tidak berlaku.',
      after:
        'Halaman masuk menawarkan “Masuk dengan passkey”, dan Akun dan keamanan menampilkan bagian Passkey.',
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
        'Aktifkan single sign-on dengan {{name}} di aplikasi NocoBase ini (auth.authenticators, type: oidc).',
      add: 'Di server/config/auth.ts, tambahkan {{id}} dengan type: oidc dan discoveryUrl {{discovery}} ke authenticators, pertahankan entri yang sudah ada.',
    },
    application: 'Aplikasinya adalah {{appName}}, diakses di {{origin}}.',
    oauth: {
      intro:
        'Aktifkan proses masuk dengan {{name}} di aplikasi NocoBase ini. type: social tidak mencakup {{name}}, jadi hubungkan di auth.authenticators dengan type: oidc, yang juga menerima endpoint penyedia OAuth 2.0.',
      add: 'Di server/config/auth.ts, tambahkan {{id}} dengan type: oidc ke authenticators, pertahankan entri yang sudah ada. Jika {{name}} mempublikasikan discovery OIDC, atur discoveryUrl-nya. Jika tidak, atur authorizationUrl, tokenUrl, dan userInfoUrl dari dokumentasi {{name}}; info pengguna harus mengembalikan id akun sebagai sub atau id, beserta email. Jika cara kerja {{name}} berbeda, daftarkan jenis autentikator untuknya seperti dijelaskan “Provide a type from the application” dalam referensi authenticators dari Skill.',
    },
    social: {
      intro:
        'Aktifkan proses masuk dengan {{name}} di aplikasi NocoBase ini (auth.authenticators, type: social).',
      add: 'Di server/config/auth.ts, tambahkan {{id}} dengan type: social dan provider: {{id}} ke authenticators, pertahankan entri yang sudah ada.',
    },
    custom: {
      intro:
        'Aktifkan single sign-on dengan {{name}} di aplikasi NocoBase ini. Proses masuk {{name}} tidak mengikuti standar OIDC, jadi type: oidc tidak dapat menghubungkannya: daftarkan jenis autentikator untuknya dan konfigurasikan di auth.authenticators.',
      add: 'Seperti dijelaskan “Provide a type from the application” dalam referensi authenticators dari Skill, daftarkan jenis {{type}} lewat authenticatorTypesToken di server/providers/{{id}}-sign-in.ts dan tambahkan provider itu ke server/providers/index.ts. Lalu tambahkan {{id}} dengan jenis ini ke authenticators di server/config/auth.ts, pertahankan entri yang sudah ada.',
      feishu:
        'Client ID adalah App ID aplikasi Feishu dan client secret adalah App Secret-nya; akun dikenali dari union_id. Untuk menerima alamat email, aktifkan izin contact:user.email:readonly di aplikasi Feishu dan minta izin itu di scopes.',
      dingtalk:
        'Client ID dan client secret adalah milik aplikasi DingTalk, yang memerlukan izin Contact.User.Read; akun dikenali dari unionId. Untuk hanya menerima organisasi Anda sendiri, minta scope openid dan corpid lalu tolak token dengan corpId lain.',
      wecom:
        'Client ID adalah CorpID perusahaan, client secret adalah Secret aplikasi, dan agentId adalah AgentId aplikasi; akun dikenali dari userid. Di konsol admin WeCom, atur domain {{origin}} sebagai domain callback aplikasi untuk proses masuk web dan tambahkan alamat IP keluar server ke IP tepercaya.',
    },
    credentials:
      'Petakan clientId dan clientSecret di env dari variabel lingkungan {{prefix}}_CLIENT_ID dan {{prefix}}_CLIENT_SECRET; jangan pernah menuliskannya di kode.',
    firstSignIn: {
      create:
        'Masuk pertama kali: buat akun secara otomatis, dengan peran yang sama seperti pendaftaran mandiri (signUp: create).',
      existing:
        'Masuk pertama kali: hanya akun yang sudah ada (signUp: existing). Orang diundang dulu di Pengguna dan menautkan {{name}} di Akun dan keamanan sebelum masuk dengannya.',
    },
    matching:
      'authenticators mencocokkan akun berdasarkan identitas penyedia dan tidak pernah menggabungkannya ke pengguna yang sudah ada berdasarkan email, jadi biarkan account.accountLinking apa adanya.',
    callback:
      'URL callback adalah {{callback}}. Pastikan app.publicOrigin adalah {{origin}}.',
    checkProvider:
      'Periksa bahwa halaman masuk menampilkan “Masuk dengan {{name}}” dan bahwa Akun dan keamanan dapat menautkan dan memutuskan tautan {{name}}. Keduanya menampilkannya sendiri, jadi client/plugins.ts tidak perlu diubah; hanya halaman masuk yang belum memanggil useAuthenticatorSignInButtons() yang perlu menambahkannya.',
    testsProvider:
      'Tambahkan pengujian alur masuk dan jalankan lint, typecheck, test, dan build. Tidak perlu migrasi database.',
    configIntro: 'Konfigurasi sebagai titik awal:',
    config: {
      merge:
        'gabungkan ke defineAuthConfig() yang ada dan pertahankan entri yang sudah ada',
      discovery: 'A. Penyedia menerbitkan OIDC discovery.',
      endpoints:
        'B. OAuth 2.0 biasa: gunakan entri ini sebagai gantinya. Info pengguna harus mengembalikan sub atau id, serta email.',
      placeholderEmail:
        'Better Auth memerlukan alamat email; alamat yang berakhiran .invalid tidak pernah menerima surat.',
      authCode:
        'DingTalk mengembalikan kode sebagai authCode; Better Auth membaca code.',
      corpToken:
        'Jangan pernah mengembalikan token akses perusahaan: Better Auth akan menyimpannya sebagai milik orang ini.',
    },
    doneProvider:
      'Setelah selesai, beri tahu saya file apa saja yang Anda ubah dan variabel lingkungan apa yang harus diatur oleh deployment.',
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
        'Pastikan Akun dan keamanan menampilkan bagian Passkey dan halaman masuk menampilkan tombol passkey. Tambahkan pengujian migrasi dan jalankan lint, typecheck, test, dan build.',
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
      'Id {{name}}, yang menjadi bagian dari URL callback. Untuk penyedia lain, pilih Lainnya.',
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
  authenticatorUi: {
    listFailed: 'Tidak dapat memuat metode.',
    loadFailed: 'Bagian halaman ini tidak dapat dimuat.',
    copy: 'Salin {{name}}',
    copied: 'Disalin',
    copyFailed: 'Tidak dapat menyalin. Pilih teks lalu salin sendiri.',
    columns: {
      name: 'Nama',
      type: 'Jenis',
      config: 'Dikonfigurasi di {{path}}',
    },
    signIn: {
      failed: 'Tidak dapat masuk. Coba lagi.',
      notLinked:
        'Akun ini belum ditautkan ke pengguna. Masuk dengan cara lain, lalu tautkan di Akun & keamanan.',
      signUpDisabled:
        'Tidak ada pengguna untuk akun ini. Minta akses kepada administrator.',
      cancelled: 'Proses masuk dibatalkan.',
    },
    form: {
      addTitle: 'Tambah metode',
      addDescription: 'Langsung dipakai setelah disimpan, tanpa memulai ulang.',
      nameHint:
        'Huruf kecil, angka, dan tanda hubung, diawali huruf. Tidak dapat diubah nanti.',
      callbackUrl: 'URL callback',
      callbackHint: 'Daftarkan alamat ini di penyedia identitas.',
      locked: 'Ditetapkan oleh deployment, jadi tidak dapat diubah di sini.',
      onePerLine: 'Isi satu per baris.',
      choose: 'Pilih',
      keepSecret: 'Tersimpan. Kosongkan untuk mempertahankannya.',
      test: 'Uji koneksi',
      testPassed: 'Koneksi berfungsi.',
      testFailed: 'Koneksi tidak dapat diuji. Coba lagi.',
      saved: '{{name}} disimpan',
      saveFailed: 'Tidak dapat menyimpan metode. Coba lagi.',
      errors: {
        required: 'Isi kolom ini.',
        name: 'Gunakan maksimal 32 huruf kecil, angka, dan tanda hubung, diawali huruf.',
        nameTaken: 'Nama ini sudah dipakai.',
      },
      added: '{{name}} telah ditambahkan',
      create: 'Tambah dan aktifkan',
      advanced: 'Pengaturan lanjutan',
    },
    restore: {
      title: 'Pulihkan {{name}}?',
      description:
        'Pengaturan yang disimpan di sini dihapus, dan pengaturan deployment dipakai kembali.',
      action: 'Pulihkan pengaturan deployment',
      done: '{{name}} dipulihkan',
    },
    identityChange: {
      title: 'Ubah cara mengenali akun?',
      description:
        '{{name}} memiliki {{total}} akun tertaut. Setelah perubahan ini, penyedia mungkin mengenali orang-orang ini secara berbeda dan mereka mungkin tidak dapat masuk lagi.',
      action: 'Tetap ubah',
    },
    actionsFor: 'Tindakan untuk {{name}}',
    use: 'Gunakan {{name}}',
    turnOn: 'Aktifkan',
    turnOff: 'Nonaktifkan',
    turnedOn: '{{name}} aktif',
    turnedOff: '{{name}} nonaktif',
    toggleFailed: '{{name}} tidak dapat diubah. Coba lagi.',
    linkedAccounts: 'Akun tertaut',
    usedByLabel: 'Digunakan oleh',
    usedBy: 'Digunakan oleh {{names}}',
    inCode:
      'Kode aplikasi mengatur ini di {{path}}, jadi di sini hanya ditampilkan.',
    notOnPage: 'Ini aktif, tetapi halaman masuk Anda tidak menampilkannya.',
    openSettings: 'Buka pengaturan',
    password: {
      title: 'Email dan kata sandi',
      rules: 'Masuk dan kata sandi',
      registration: 'Pendaftaran dan undangan',
      recovery: 'Pemulihan kata sandi',
      off: 'Tidak ada yang dapat masuk, mendaftar, atau memulihkan akun dengan kata sandi. Kata sandi, nama pengguna, dan pengaturan ini tetap disimpan.',
      username: 'Masuk dengan nama pengguna',
      usernameHint:
        'Jika dinonaktifkan, orang hanya dapat masuk dengan email dan kata sandi.',
    },
    commandLine: {
      bearer: 'Akses token Bearer',
      bearerHint:
        'Alat baris perintah memanggil API dengan token ini setelah masuk.',
    },
    apiKeys: {
      description:
        'Kunci dibuat dan dicabut di halaman kunci API. Saat ini nonaktif, kunci yang ada tetap disimpan tetapi tidak diterima.',
      manage: 'Kelola kunci API',
    },
    twoFactor: {
      description:
        'Meminta kode sekali pakai setelah kata sandi. Tidak wajib: setiap orang menyiapkannya sendiri di Akun dan keamanan.',
    },
    activation: {
      title: 'Aktifkan {{name}}',
      hint: 'Berikan baris ini kepada agen pengembangan Anda. Setelah aplikasi di-deploy ulang, jenis ini dapat ditambahkan di sini.',
    },
    remove: {
      title: 'Hapus {{name}}?',
      description:
        'Mulai sekarang orang tidak dapat lagi masuk dengannya, dan pengaturannya dihapus.',
      linked:
        'Mulai sekarang orang tidak dapat lagi masuk dengannya, dan pengaturannya dihapus. Akun tertaut: {{total}}.',
      action: 'Hapus',
      done: '{{name}} telah dihapus',
      failed: '{{name}} tidak dapat dihapus. Coba lagi.',
    },
  },
  twoFactorSignIn: {
    title: 'Autentikasi dua faktor',
    description: 'Masukkan kode enam digit dari aplikasi autentikator Anda.',
    code: 'Kode verifikasi',
    backupDescription:
      'Masukkan salah satu kode cadangan yang Anda simpan. Setiap kode hanya berlaku satu kali.',
    backupCode: 'Kode cadangan',
    trust: 'Percayai perangkat ini selama {{duration}}',
    submit: 'Verifikasi',
    useBackup: 'Gunakan kode cadangan',
    useApp: 'Gunakan aplikasi autentikator',
    back: 'Kembali ke halaman masuk',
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
    profile: {
      title: 'Profil',
      name: 'Nama tampilan',
      change: 'Ubah nama tampilan',
      changed: 'Nama tampilan diubah',
    },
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
    twoFactor: {
      title: 'Autentikasi dua faktor',
      descriptionOn:
        'Saat masuk, kode dari aplikasi autentikator diminta setelah kata sandi.',
      descriptionOff:
        'Saat masuk, kode dari aplikasi autentikator diminta setelah kata sandi, sehingga tidak ada yang bisa masuk hanya dengan kata sandi Anda.',
      noPassword:
        'Akun Anda tidak memiliki kata sandi, jadi langkah kedua tidak diperlukan.',
      setUp: 'Siapkan',
      newCodes: 'Kode cadangan baru',
      turnOff: 'Nonaktifkan',
      setUpTitle: 'Siapkan autentikasi dua faktor',
      setUpDescription:
        'Anda memerlukan aplikasi autentikator di ponsel, seperti Google Authenticator, Microsoft Authenticator, atau 1Password. Masukkan kata sandi untuk memulai.',
      continue: 'Lanjutkan',
      scan: 'Pindai kode QR dengan aplikasi autentikator, lalu masukkan kode yang ditampilkan.',
      qrCode: 'Kode QR untuk aplikasi autentikator',
      keyHint: 'Tidak bisa memindai? Masukkan kunci ini di aplikasi:',
      key: 'Kunci penyiapan',
      code: 'Kode enam digit',
      verify: 'Verifikasi dan aktifkan',
      codesTitle: 'Simpan kode cadangan Anda',
      codesDescription:
        'Tanpa ponsel, setiap kode dapat dipakai untuk masuk satu kali. Kode hanya ditampilkan sekarang, jadi simpan di tempat yang aman.',
      copyCodes: 'Salin kode',
      done: 'Sudah saya simpan',
      newCodesTitle: 'Buat kode cadangan baru?',
      newCodesDescription:
        'Kode cadangan Anda saat ini tidak akan berlaku lagi. Masukkan kata sandi untuk melanjutkan.',
      createCodes: 'Buat kode baru',
      turnOffTitle: 'Nonaktifkan autentikasi dua faktor?',
      turnOffDescription:
        'Masuk hanya akan meminta kata sandi, dan kode cadangan Anda tidak berlaku lagi. Masukkan kata sandi untuk melanjutkan.',
      turnedOn: 'Autentikasi dua faktor aktif',
      turnedOff: 'Autentikasi dua faktor nonaktif',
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
      commandLine: '{{client}} · baris perintah',
      unknown: 'Perangkat tidak dikenal',
      noAddress: 'Alamat tidak diketahui',
      current: 'Perangkat ini',
      lastUsed: 'Terakhir digunakan {{date}}',
      signOut: 'Keluar',
      signedOut: 'Perangkat berhasil dikeluarkan',
      note: 'Alat baris perintah yang disetujui lewat /device juga muncul di sini; mengeluarkannya akan mencabut akses masuknya. Kunci API tidak tercantum di sini.',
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
