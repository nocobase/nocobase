import type { ConfigClientResource } from './en-US.js';

const idID: ConfigClientResource = {
  access: {
    section: 'Sistem',
    settings: { application: 'Konfigurasi aplikasi' },
    actions: { read: 'Lihat', update: 'Ubah' },
  },
  common: { close: 'Tutup', loading: 'Memuat' },
  nav: {
    title: 'Konfigurasi aplikasi',
    description:
      'Pengaturan runtime, asal setiap nilai, dan sinkronisasi instans',
  },
  page: {
    title: 'Konfigurasi aplikasi',
    precedence:
      'Nilai digabungkan dengan urutan ini: variabel lingkungan > perubahan online (store) > file konfigurasi (config.yml) > default bawaan. Rahasia tidak pernah ditampilkan.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Gagal menyegarkan. Konfigurasi yang ditampilkan dimuat sebelumnya.',
    refresh: 'Muat ulang',
    loadFailed: 'Konfigurasi tidak dapat dimuat.',
    retry: 'Coba lagi',
    tabs: { items: 'Pengaturan', nodes: 'Sinkronisasi instans' },
    single: 'tunggal',
    pending: {
      title_one:
        '{{count}} pengaturan telah disimpan dan berlaku setelah dimulai ulang',
      title_other:
        '{{count}} pengaturan telah disimpan dan berlaku setelah dimulai ulang',
      all: ' (termasuk pengaturan yang memerlukan semua instans dimulai ulang)',
      paths: 'Menunggu: {{paths}}',
      showOnly: 'Tampilkan ini saja',
      restart: 'Mulai ulang untuk menerapkan',
    },
    noStore: {
      title: 'Hanya baca: penyimpanan konfigurasi runtime nonaktif',
      description:
        'Untuk mengubah pengaturan di sini dan menjaga instans tetap selaras, atur config.store.type: database di config.yml, atau APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Anda dapat melihat konfigurasi tetapi tidak dapat mengubahnya',
      description:
        'Mengubah pengaturan dan memulai ulang instans memerlukan izin “Konfigurasi aplikasi · Ubah”.',
    },
    storeErrors: 'Beberapa nilai tersimpan tidak dapat digunakan: {{paths}}',
  },
  groups: {
    all: 'Semua pengaturan',
    general: 'Dasar dan tampilan',
    apiLogging: 'API dan log',
    authMessages: 'Akun dan pesan',
    cluster: 'Kluster dan konkurensi',
    other: 'Lainnya',
    bootstrap: 'Infrastruktur startup',
    descriptions: {
      general: 'Alamat publik, bahasa default, branding, dan navigasi',
      apiLogging: 'Batas permintaan, batas waktu, dan level log',
      authMessages: 'Metode masuk, sesi, pengirim, dan saluran notifikasi',
      cluster: 'Backend job, kunci, dan sinkronisasi konfigurasi antar-instans',
      other: 'Pengaturan plugin lain, ditampilkan berdasarkan path',
      bootstrap:
        'Dimuat saat startup; ubah di config.yml atau variabel lingkungan',
      bootstrapCollapsed:
        'Database, kunci, port, dan pengaturan lain yang dimuat saat startup; klik untuk menampilkan',
    },
    count_one: '{{count}} item',
    count_other: '{{count}} item',
    bootstrapReadOnly: 'Hanya baca',
  },
  filters: {
    search: 'Cari berdasarkan nama, path, deskripsi, atau variabel lingkungan…',
    clear: 'Hapus',
    all: 'Semua',
    editable: 'Dapat diubah',
    customized: 'Disesuaikan',
    pendingRestart: 'Menunggu dimulai ulang',
    lockedByEnv: 'Lingkungan',
    empty: 'Tidak ada pengaturan yang cocok dengan filter ini.',
    reset: 'Atur ulang filter',
  },
  item: {
    source: {
      store: 'Diubah online',
      deployment: '{{name}}',
      defaults: 'Default',
      runtime: 'Runtime',
      env: 'Lingkungan',
    },
    pendingRestart: 'Menunggu dimulai ulang',
    needsRestart: 'Perlu dimulai ulang',
    needsRestartAll: 'Perlu semua instans dimulai ulang',
    encrypted: 'Terenkripsi',
    unsaved: 'Belum disimpan',
    on: 'Aktif',
    off: 'Nonaktif',
    empty: '(kosong)',
    secretPlaceholder:
      'Disimpan terenkripsi · kosongkan untuk mempertahankan, ketik untuk mengganti',
    arrayPlaceholder: 'Array JSON, misalnya ["a", "b"]',
    invalidArray: 'Masukkan array JSON.',
    undo: 'Urungkan',
    reset: 'Kembalikan ke default',
    clearSecret: 'Hapus',
    willReset: 'Dikembalikan ke {{value}}',
    builtIn: 'default bawaan',
    running: 'Berjalan',
    afterRestart: 'setelah dimulai ulang',
    shadowed: 'Nilai tersimpan {{value}} ditimpa oleh {{variable}}',
    defaultValue: 'Default: {{value}} ({{source}})',
    shadowedRunning: 'Digunakan: {{value}} dari {{variable}}',
    stale: {
      title: 'Perubahan ini tidak dapat disimpan lagi:',
      missing: 'pengaturan tidak lagi tercantum.',
      action: 'pengaturan tidak lagi menerima perubahan ini.',
      secret: 'sifat rahasia pengaturan telah berubah.',
      type: 'tipe pengaturan telah berubah.',
      permission: 'Anda tidak dapat lagi mengubah pengaturan.',
      undo: 'Batalkan perubahan tidak valid',
    },
    secretNote: 'Disimpan terenkripsi dan tidak pernah ditampilkan',
    details: 'Asal dan CLI',
    hideDetails: 'Sembunyikan',
    readonly: {
      bootstrap: 'Dimuat saat startup',
      shadowedByEnv: 'Diatur oleh variabel lingkungan',
      shadowedByEnvNamed: 'Diatur oleh {{variable}}',
      locked: 'Dikunci oleh deployment',
      noPermission: 'Hanya lihat',
      storeDisabled: 'Penyimpanan nonaktif',
      notWritable: 'Tidak dapat diubah online',
      variantKey: 'Memilih varian',
      unknownPath: 'Tidak dapat diubah online',
      default: 'Hanya baca',
    },
    provenance: {
      path: 'Path',
      apply: 'Berlaku',
      base: 'Nilai tanpa penyimpanan',
      variable: 'Variabel lingkungan',
      none: 'Tidak ada',
      cli: 'Perintah CLI yang setara',
      applyValues: {
        live: 'live (langsung berlaku)',
        restart: 'restart (setelah instans ini dimulai ulang)',
        'restart-all': 'restart-all (setelah semua instans dimulai ulang)',
      },
    },
  },
  draft: {
    count_one: '{{count}} perubahan belum disimpan',
    count_other: '{{count}} perubahan belum disimpan',
    note: 'Perubahan diperiksa dengan uji coba sebelum disimpan bersama.',
    stale:
      'Batalkan perubahan pada pengaturan yang tidak lagi ditawarkan seperti sebelumnya: {{paths}}',
    discard: 'Buang',
    discardStale: 'Batalkan perubahan tidak valid',
    review: 'Periksa dan simpan ({{count}})',
    checking: 'Memeriksa…',
  },
  save: {
    title: 'Tinjau perubahan',
    description:
      'Berdasarkan revisi penyimpanan #{{revision}}; {{count}} perubahan akan disimpan.',
    effect: {
      now: 'Semua langsung berlaku; tidak perlu dimulai ulang.',
      restart: 'Beberapa perubahan berlaku setelah instans dimulai ulang.',
      restartAll:
        'Beberapa perubahan baru berlaku setelah semua instans dimulai ulang.',
      shadowed:
        'Variabel lingkungan menimpa beberapa perubahan, sehingga nilai yang berjalan tetap.',
    },
    verdict: {
      now: 'Langsung',
      restart: 'Setelah dimulai ulang',
      restartAll: 'Setelah semua instans dimulai ulang',
      shadowed: 'Ditimpa oleh lingkungan',
    },
    set: 'Ubah',
    unset: 'Atur ulang',
    secretChanged: 'rahasia baru',
    audit:
      'Log audit mencatat path, revisi, dan siapa yang menyimpannya, tidak pernah nilai rahasia.',
    stale:
      'Perubahan atau revisi penyimpanan berubah setelah pemeriksaan. Periksa lagi sebelum menyimpan.',
    blocked:
      'Beberapa perubahan tidak dapat disimpan apa adanya. Kembali dan batalkan dulu perubahan yang tidak valid.',
    recheck: 'Periksa lagi',
    back: 'Kembali mengedit',
    confirm: 'Simpan',
    saving: 'Menyimpan…',
    savedNow: 'Revisi #{{revision}} disimpan; perubahan sudah berlaku.',
    savedRestart:
      'Revisi #{{revision}} disimpan; beberapa perubahan berlaku setelah dimulai ulang.',
    savedShadowed:
      'Revisi #{{revision}} disimpan; variabel lingkungan mempertahankan nilai yang berjalan.',
    unchanged: 'Tidak ada yang berubah.',
    conflict:
      'Orang lain telah menyimpan konfigurasi lebih dulu (sekarang revisi #{{revision}}). Muat ulang untuk melihat perubahan mereka; perubahan Anda yang belum disimpan tetap dipertahankan.',
    conflictRefresh: 'Muat ulang',
    invalid: 'Perubahan ditolak:',
    failed: 'Perubahan tidak dapat disimpan.',
  },
  restart: {
    title: 'Mulai ulang instans untuk menerapkan pengaturan yang menunggu',
    description: 'Meminta deployment untuk memulai ulang instans aplikasi.',
    remote: 'Nilainya setelah dimulai ulang hanya diketahui instans lain.',
    allWarning:
      'Mulai ulang ini menerapkan pengaturan yang memerlukan semua instans dimulai ulang, sehingga semua instans akan dimulai ulang.',
    nothing: 'Tidak ada pengaturan yang menunggu dimulai ulang.',
    scope: 'Instans mana',
    scopes: {
      auto: 'Otomatis (disarankan)',
      autoDescription:
        'Semua instans sekaligus bila suatu pengaturan memerlukannya, jika tidak satu per satu.',
      rolling: 'Satu per satu (bergulir)',
      rollingDescription:
        'Memulai ulang instans satu demi satu agar aplikasi tetap tersedia.',
      all: 'Semua sekaligus',
      allDescription:
        'Memulai ulang semua instans bersamaan, untuk pengaturan yang harus sama di semua instans.',
    },
    cancel: 'Batal',
    confirm: 'Mulai ulang',
    restarting: 'Meminta…',
    requested: 'Mulai ulang diminta ({{scope}}).',
    unavailable: 'Deployment ini tidak dapat memulai ulang instans dari sini.',
    unavailableHint:
      'Mulai ulang setiap instans aplikasi secara manual, misalnya melalui pengelola proses Anda.',
    notNeeded: 'Tidak ada pengaturan yang menunggu dimulai ulang.',
    failed: 'Mulai ulang tidak dapat diminta.',
  },
  nodes: {
    online: 'Instans online',
    applied: 'Pada penyimpanan terbaru',
    pending: 'Menunggu dimulai ulang',
    notifier: 'Notifier',
    shared: 'bersama',
    local: 'hanya proses ini',
    unknown: 'tidak diketahui',
    restart: 'Mulai ulang instans yang menunggu',
    unavailableTitle: 'Tidak ada status sinkronisasi instans dalam mode ini',
    unavailable:
      'Status instans memerlukan penyimpanan konfigurasi yang melacak instans, seperti APP_CONFIG_STORE=database. Setiap pengaturan di sini ditentukan dari config.yml dan lingkungan instans ini.',
    loadFailed: 'Status instans tidak dapat dimuat.',
    warnings: {
      localNotifier: 'Instans tidak langsung diberi tahu tentang perubahan',
      diverged: 'Instans berjalan dengan pengaturan deployment yang berbeda',
      deploymentDiverged:
        'Beberapa instans membaca config.yml atau lapisan deployment yang berbeda. Periksa file yang digunakan untuk men-deploy setiap instans.',
      envDiverged:
        'Beberapa instans berjalan dengan variabel lingkungan yang berbeda. Periksa lingkungan setiap instans.',
    },
    columns: {
      node: 'Instans',
      state: 'Status sinkronisasi',
      revision: 'Revisi penyimpanan',
      pending: 'Menunggu dimulai ulang',
      layers: 'Deployment / lingkungan',
      times: 'Sinkronisasi / heartbeat terakhir',
    },
    state: {
      synced: 'Tersinkron',
      lagging: 'Tertinggal',
      pending: 'Menunggu dimulai ulang',
      error_one: 'Kesalahan memuat',
      error_other: 'Kesalahan memuat ({{count}})',
      offline: 'Offline',
    },
    none: 'Tidak ada',
  },
  catalog: {
    publicOrigin: {
      title: 'Origin publik',
      description:
        'Alamat yang digunakan pengguna untuk mengakses aplikasi, dipakai untuk callback OAuth, undangan, dan tautan bersama.',
    },
    defaultLocale: {
      title: 'Bahasa default',
      description:
        'Bahasa yang digunakan bila browser tidak memiliki preferensi tersimpan.',
    },
    appTitle: {
      title: 'Nama aplikasi',
      description: 'Ditampilkan di tab browser dan di halaman masuk.',
    },
    defaultColorScheme: {
      title: 'Skema warna default',
      description:
        'Skema warna yang digunakan sebelum pengguna memilih sendiri.',
    },
    defaultTheme: {
      title: 'Tema default',
      description:
        'Preset tema yang digunakan sebelum pengguna memilih sendiri.',
    },
    appLogoLight: {
      title: 'Logo (mode terang)',
      description:
        'Logo penuh sidebar untuk mode terang: jalur relatif root (/assets/...), URL HTTP(S), atau gambar inline.',
    },
    appLogoDark: {
      title: 'Logo (mode gelap)',
      description:
        'Logo penuh untuk mode gelap; menggunakan logo terang jika tidak diatur.',
    },
    appLogoMark: {
      title: 'Ikon logo (mode terang)',
      description:
        'Tanda persegi untuk sidebar yang diciutkan, halaman masuk, dan tautan yang dibagikan.',
    },
    appLogoMarkDark: {
      title: 'Ikon logo (mode gelap)',
      description:
        'Tanda persegi untuk mode gelap; kembali ke tanda terang, logo gelap, atau logo terang.',
    },
    appFavicon: {
      title: 'Ikon tab browser',
      description:
        'Jalur relatif root (/assets/...), URL HTTP(S), atau gambar inline untuk ikon tab browser.',
    },
    appWatermark: {
      title: 'Tanda air latar belakang',
      description:
        'Tampilkan pola geometri NocoBase di belakang konten; nonaktif secara default jika logo khusus diatur.',
    },
    systemSettingsEntry: {
      title: 'Akses pengaturan sistem',
      description:
        'Tempat membuka pengaturan sistem: sidebar, header, atau tidak di mana pun.',
    },
    personalSettingsOpenMode: {
      title: 'Mode membuka pengaturan pribadi',
      description:
        'Buka pengaturan pribadi dari menu akun sebagai halaman atau dialog.',
    },
    sidebarFooterTitle: {
      title: 'Judul footer sidebar',
      description:
        'Judul khusus yang ditampilkan di bagian bawah sidebar sebagai pengganti slogan NocoBase.',
    },
    sidebarFooterSubtitle: {
      title: 'Subjudul footer sidebar',
      description:
        'Baris sekunder di bawah judul khusus footer sidebar; memerlukan judul.',
    },
    sidebarFooterHref: {
      title: 'Tautan footer sidebar',
      description:
        'URL HTTP(S) yang dibuka dari judul khusus footer sidebar; memerlukan judul.',
    },
    settingsMenuStyle: {
      title: 'Gaya menu pengaturan',
      description: 'Cara menu pengaturan mengelompokkan kategorinya.',
    },
    sidebarVariant: {
      title: 'Gaya sidebar',
      description:
        'Menempel di tepi, sebagai kartu mengambang, atau menjorok ke dalam.',
    },
    apiBodyLimit: {
      title: 'Batas body API',
      description: 'Body permintaan terbesar yang diterima route /api.',
    },
    apiTimeout: {
      title: 'Batas waktu API',
      description:
        'Berapa lama permintaan non-streaming boleh berjalan sebelum menjawab 503.',
    },
    apiRateLimitMax: {
      title: 'Batas laju per klien',
      description:
        'Jumlah permintaan yang diizinkan dari satu alamat klien di setiap jendela waktu.',
    },
    loggingLevel: {
      title: 'Level log',
      description:
        'Level terendah yang ditulis ke log; perubahan berlaku tanpa dimulai ulang.',
    },
    loggingPretty: {
      title: 'Log konsol yang mudah dibaca',
      description: 'Output terminal yang mudah dibaca, bukan JSON.',
    },
    auditEnabled: {
      title: 'Log audit',
      description: 'Apakah peristiwa audit dicatat.',
    },
    emailAndPassword: {
      title: 'Masuk dengan email dan kata sandi',
      description:
        'Izinkan anggota masuk dengan nama pengguna atau email dan kata sandi.',
    },
    passwordReset: {
      title: 'Atur ulang kata sandi mandiri',
      description: 'Memerlukan origin publik dan pengirim email.',
    },
    concurrencyDefault: {
      title: 'Backend konkurensi',
      description: 'Backend kunci yang digunakan aplikasi secara default.',
    },
    jobsDefault: {
      title: 'Backend job',
      description:
        'Tempat job terjadwal dan latar belakang berjalan; beberapa instans memerlukan redis.',
    },
    queueDefault: {
      title: 'Backend antrean',
      description:
        'Antrean yang digunakan pekerjaan latar belakang secara default.',
    },
    configPollInterval: {
      title: 'Interval polling konfigurasi (ms)',
      description:
        'Seberapa sering setiap instans memeriksa penyimpanan saat notifikasi tidak sampai.',
    },
    serverPort: {
      title: 'Port server',
      description: 'Port yang didengarkan oleh server HTTP.',
    },
    databaseDialect: {
      title: 'Dialek database utama',
      description: 'Jenis database dari koneksi utama.',
    },
  },
};

export default idID;
