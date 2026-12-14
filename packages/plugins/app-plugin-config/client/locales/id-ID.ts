import type { ConfigClientResource } from './en-US.js';

const idID: ConfigClientResource = {
  access: {
    section: 'Sistem',
    settings: { application: 'Konfigurasi aplikasi' },
    actions: { read: 'Lihat', update: 'Ubah' },
  },
  common: { close: 'Tutup', loading: 'Memuat' },
  workspace: {
    toolbar: 'Cari dan saring pengaturan',
    entryDiscard: 'Isian di formulir ini belum disimpan dan akan hilang.',
    summary:
      'Kelola pengaturan runtime, lihat asal setiap nilai, dan jaga agar instans tetap sinkron.',
    help: 'Cara nilai digabungkan',
    toggle: 'Tampilkan atau sembunyikan daftar bagian',
    title: 'Bagian',
    description: 'Pilih bagian konfigurasi untuk menampilkan pengaturannya.',
    categories: 'Kategori',
    collapseAll: 'Ciutkan semua',
    expandAll: 'Bentangkan semua',
    status: 'Saring menurut status',
    clearSearch: 'Hapus pencarian',
    results:
      'Bagian yang cocok: {{count}}. Pilih salah satu di kiri untuk menggulir ke sana; filter tetap berlaku.',
    copy: 'Salin perintah',
    copied: 'Perintah disalin',
    copyFailed: 'Tidak dapat menyalin perintah',
    inherited: 'Belum diatur · memakai {{value}}',
    notSet: 'Belum diatur',
    changesOpen: 'Lihat perubahan',
    changesTitle: 'Perubahan belum disimpan',
    jump: 'Ke pengaturan',
    undo: 'Batalkan perubahan ini',
    leaveTitle: 'Buang perubahan yang belum disimpan?',
    leaveDescription: 'Perubahan pengaturan yang belum disimpan akan hilang.',
    stay: 'Lanjut mengedit',
    discard: 'Buang dan keluar',
    entriesNote:
      'Entri diperiksa dan disimpan di dialognya sendiri, terpisah dari bilah simpan.',
    sync: 'Sinkron',
    heartbeat: 'Detak',
    nodesTitle: 'Instans',
    nodesDescription:
      'Revisi penyimpanan yang dijalankan setiap instans, yang menunggu restart, dan sidik jari lapisan berkas dan lingkungannya.',
    readWrite: 'Dapat diubah daring',
    readOnly: 'Hanya baca',
    pendingBadge: 'Menunggu restart',
    unsavedBadge: 'Perubahan belum disimpan: {{count}}',
    hitsBadge: 'Cocok: {{count}}',
  },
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
  categories: {
    app: 'Aplikasi dan tampilan',
    business: 'Bisnis dan integrasi',
    security: 'Akun dan keamanan',
    runtime: 'API dan klaster',
    extensions: 'Ekstensi',
    bootstrap: 'Infrastruktur awal',
  },
  sections: {
    client: {
      title: 'Antarmuka dan tampilan',
      description: 'Merek, logo, skema warna, tema, dan tata letak navigasi',
    },
    app: {
      title: 'Aplikasi',
      description: 'Origin publik, jalur dasar, dan identitas aplikasi',
    },
    i18n: {
      title: 'Bahasa',
      description: 'Bahasa antarmuka bawaan untuk pengunjung baru',
    },
    spa: {
      title: 'Aplikasi satu halaman',
      description: 'Dari mana aplikasi browser disajikan',
    },
    mail: {
      title: 'Kotak surat',
      description:
        'Penyedia email untuk kotak surat pribadi dan tim, serta sinkronisasi',
    },
    drive: {
      title: 'Penyimpanan file',
      description: 'Disk penyimpanan dan disk bawaan untuk unggahan',
    },
    mailers: {
      title: 'Pengirim sistem',
      description:
        'Pengirim untuk reset kata sandi, undangan, dan email sistem lainnya',
    },
    notification: {
      title: 'Saluran notifikasi',
      description: 'Saluran email, SMS, dan webhook untuk mengirim notifikasi',
    },
    agents: {
      title: 'Agen AI',
      description: 'Proses, percakapan, dan runner agen',
    },
    push: {
      title: 'Push browser',
      description: 'Kontak dan kunci notifikasi push browser',
    },
    auth: {
      title: 'Autentikasi',
      description: 'Metode masuk, pendaftaran, dan reset kata sandi',
    },
    session: {
      title: 'Sesi',
      description: 'Penyimpanan sesi, masa berlaku, dan cookie',
    },
    users: {
      title: 'Pengguna',
      description: 'Administrator pertama dan bawaan pengguna',
    },
    authorization: {
      title: 'Otorisasi',
      description: 'Bawaan peran dan kontrol akses',
    },
    sso: {
      title: 'Single sign-on',
      description: 'Penyedia identitas untuk aplikasi yang terhubung',
    },
    platform: {
      title: 'Masuk platform',
      description: 'Masuk melalui aplikasi utama',
    },
    api: {
      title: 'API dan batas',
      description: 'Ukuran body, batas waktu, dan batas permintaan /api',
    },
    logging: {
      title: 'Log',
      description: 'Level log, file, dan keluaran konsol',
    },
    audit: { title: 'Log audit', description: 'Peristiwa yang dicatat' },
    jobs: {
      title: 'Tugas latar belakang',
      description: 'Backend tugas dan yang bawaan',
    },
    caching: { title: 'Cache', description: 'Penyedia cache dan yang bawaan' },
    concurrency: {
      title: 'Kunci',
      description: 'Backend kunci; bawaan dapat dialihkan secara online',
    },
    queue: { title: 'Antrean', description: 'Backend antrean dan yang bawaan' },
    messageBroker: {
      title: 'Perantara pesan',
      description: 'Backend tempat instans bertukar pesan',
    },
    scheduler: {
      title: 'Penjadwal',
      description: 'Tugas terjadwal dan backend tugasnya',
    },
    realtime: {
      title: 'Waktu nyata',
      description: 'Koneksi waktu nyata ke browser',
    },
    backup: {
      title: 'Cadangan',
      description: 'Penyimpanan, koneksi, dan alat cadangan',
    },
    database: {
      title: 'Basis data',
      description: 'Koneksi basis data, dimuat saat mulai',
    },
    server: {
      title: 'Server',
      description: 'Host, port, dan keluaran saat mulai',
    },
    secrets: {
      title: 'Kunci rahasia',
      description: 'Kunci utama untuk nilai terenkripsi',
    },
    config: {
      title: 'Penyimpanan konfigurasi',
      description:
        'Tempat perubahan online disimpan dan cara instans disinkronkan',
    },
    snowflake: {
      title: 'Pembuatan ID',
      description: 'Worker dan epoch Snowflake',
    },
  },
  entryGroups: {
    mailProviders: 'Penyedia email',
    notificationChannels: 'Saluran',
    driveDisks: 'Disk',
    sessionStores: 'Penyimpanan sesi',
    concurrencyBackends: 'Backend kunci',
    jobsBackends: 'Backend tugas',
    queueBackends: 'Backend antrean',
    messageBrokerBackends: 'Backend perantara',
    cachingProviders: 'Penyedia cache',
    databaseConnections: 'Koneksi',
  },
  variants: { email: 'Email', sms: 'SMS', fs: 'Disk lokal' },
  sectionNav: {
    label: 'Bagian konfigurasi',
    all: 'Semua bagian',
    sections: 'Bagian: {{count}}',
    select: 'Bagian',
    unsaved: 'Ada perubahan belum disimpan',
    status: {
      editable: 'Ada pengaturan yang dapat Anda ubah',
      pending: 'Menunggu mulai ulang',
      readOnly: 'Hanya baca',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml menetapkan {{path}} sebagai satu nilai; lihat di daftar di bawah dan ubah di config.yml.',
    preview: {
      label: 'Pratinjau langsung',
      unsaved: 'Termasuk perubahan yang belum disimpan',
      settings: 'Pengaturan sistem',
      inHeader: 'Pengaturan',
    },
    brand: {
      title: 'Merek',
      appTitle: 'Judul aplikasi',
      favicon: 'Ikon tab browser',
      imagePlaceholder: '/logo.svg atau https://…',
      watermark: 'Tampilkan tanda air merek',
      watermarkDescription:
        'Grafik merek samar di belakang bagian atas setiap halaman. Bila tidak diatur, tampil kecuali aplikasi punya logo sendiri.',
      logos: {
        light: 'Logo (mode terang)',
        dark: 'Logo (mode gelap)',
        mark: 'Tanda logo (mode terang)',
        markDark: 'Tanda logo (mode gelap)',
      },
    },
    appearance: {
      title: 'Skema warna dan tema',
      scheme: 'Skema warna',
      schemes: {
        system: {
          title: 'Ikuti sistem',
          description: 'Terang atau gelap sesuai perangkat',
        },
        light: {
          title: 'Terang',
          description: 'Halaman terang dengan kontras tinggi',
        },
        dark: {
          title: 'Gelap',
          description: 'Halaman redup dengan silau lebih sedikit',
        },
      },
      theme: 'Tema',
      themes: {
        default: {
          title: 'Default',
          description: 'Jarak standar',
        },
        compact: {
          title: 'Ringkas',
          description: 'Jarak lebih rapat, lebih banyak di layar',
        },
      },
    },
    layout: {
      title: 'Navigasi dan tata letak',
      sidebar: 'Gaya bilah sisi',
      sidebars: {
        sidebar: {
          title: 'Menempel di tepi',
          description: 'Bilah sisi klasik di samping halaman',
        },
        floating: {
          title: 'Mengambang',
          description: 'Kartu mengambang dengan sudut membulat',
        },
        inset: {
          title: 'Tersisip',
          description: 'Halaman sebagai kartu terangkat di samping bilah sisi',
        },
      },
      entry: 'Akses pengaturan sistem',
      entries: {
        sidebar: {
          title: 'Bilah sisi, kiri bawah',
          description: 'Di bawah navigasi bilah sisi',
        },
        header: {
          title: 'Header, di samping avatar',
          description: 'Tombol pengaturan di header, di samping avatar',
        },
        none: {
          title: 'Tersembunyi',
          description: 'Hanya dibuka dari alamatnya',
        },
      },
      footer: 'Footer bilah sisi',
      footerDescription:
        'Judul, subjudul, dan tautan di bagian bawah bilah sisi; kosongkan judul untuk footer default.',
      footerTitle: 'Judul',
      footerSubtitle: 'Subjudul',
      footerHref: 'Tautan',
    },
    more: 'Pengaturan lainnya',
  },
  panel: {
    open: 'Buka {{section}}',
    editable: 'Dapat diubah online',
    readOnly: 'Hanya baca',
    empty: 'Bagian ini tidak memiliki pengaturan.',
  },
  entries: {
    count: 'Entri: {{count}}',
    add: 'Tambah',
    readOnly: 'Hanya baca',
    readOnlyFile: 'Hanya baca · config.yml',
    empty: 'Tidak ada entri.',
    emptyWritable: 'Belum ada entri. Tambahkan untuk menggunakannya.',
    noReferences:
      'Belum ada {{group}}. Tambahkan dulu di bagiannya, lalu pilih di sini.',
    currentDefault: 'Bawaan saat ini',
    protected: 'Bawaan, dilindungi',
    removing: 'Dihapus setelah mulai ulang',
    removingNote:
      'Entri ini sudah dihapus dari penyimpanan dan hilang setelah instans dimulai ulang.',
    view: 'Lihat',
    edit: 'Ubah',
    remove: 'Hapus',
    restore: 'Pulihkan bawaan',
    unknownVariant: 'Jenis tidak dikenal',
    missing: 'Entri ini sudah tidak ada di daftar.',
    locks: {
      unknownVariant: {
        title: 'Jenis ini tidak dapat diubah di sini',
        description:
          'Jenis entri ini berasal dari plugin atau config.yml, jadi di sini hanya dapat dilihat.',
      },
      protected: {
        title: 'Bawaan dan dilindungi',
        description:
          'Aplikasi bergantung pada entri ini, jadi tidak dapat diubah atau dihapus secara online.',
      },
      notWritable: {
        title: 'Dikelola di config.yml',
        description:
          'Entri ini milik deployment. Ubah di config.yml atau variabel lingkungan, lalu mulai ulang.',
      },
      bootstrap: {
        title: 'Dimuat saat mulai',
        description:
          'Aplikasi membacanya sebelum penyimpanan konfigurasi. Ubah di config.yml atau variabel lingkungan, lalu mulai ulang.',
      },
      locked: {
        title: 'Dikunci oleh deployment',
        description:
          'Deployment mengunci grup ini, jadi tidak dapat diubah secara online.',
      },
      noPermission: {
        title: 'Hanya lihat',
        description:
          'Mengubah entri memerlukan izin “Konfigurasi aplikasi · Ubah”.',
      },
      storeDisabled: {
        title: 'Penyimpanan konfigurasi mati',
        description:
          'Aktifkan penyimpanan dengan config.store.type: database untuk mengubah entri secara online.',
      },
    },
    conflict:
      'Orang lain menyimpan konfigurasi lebih dulu. Tutup dialog ini, muat ulang, lalu coba lagi.',
    removeTitle: 'Hapus {{name}}',
    restoreTitle: 'Pulihkan {{name}} ke bawaan',
    removeNote:
      'Entri dihapus dari penyimpanan dan hilang setelah instans dimulai ulang.',
    restoreNote:
      'Perubahan online dihapus; setelah mulai ulang, entri kembali memakai nilainya dari {{source}}.',
    addTitle: 'Tambah ke {{group}}',
    editTitle: 'Ubah {{name}}',
    writesTo: 'Disimpan sebagai satu entri di {{path}} setelah uji coba.',
    sealed: {
      title: 'Kunci rahasia belum diatur',
      description:
        'Jenis ini menyimpan rahasia, yang memerlukan secrets.keys di config.yml (atau SECRETS_KEYS). Jenis dan pengaturan tanpa rahasia baru tetap dapat disimpan.',
    },
    variant: 'Jenis',
    replaceNote: 'Mengganti jenis akan menggantikan seluruh entri.',
    advanced: 'Opsi lanjutan ({{count}})',
    dryRunNote:
      'Diperiksa dengan uji coba, lalu disimpan pada revisi penyimpanan #{{revision}}.',
    save: 'Periksa dan simpan',
    name: 'Nama',
    nameHint:
      'Huruf, angka, - dan _, diawali huruf. Nama tidak dapat diubah nanti.',
    nameErrors: {
      required: 'Masukkan nama.',
      pattern: 'Gunakan huruf, angka, - dan _, diawali huruf.',
      reserved: 'Nama ini dicadangkan.',
      exists: 'Entri dengan nama ini sudah ada.',
    },
    errors: {
      required: 'Wajib.',
      number: 'Masukkan angka.',
      json: 'Masukkan JSON yang valid.',
      sealed: 'Tidak dapat disimpan sampai kunci rahasia diatur.',
    },
    secretKeep: 'Disimpan terenkripsi · kosongkan untuk mempertahankan',
    shadowed:
      'Yang dipakai adalah nilai {{variable}}. Menyimpan mempertahankan nilai yang ditampilkan di sini.',
    mapPlaceholder: 'Objek JSON, misalnya {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Pengirim bawaan',
      description:
        'Pengirim untuk email sistem saat tidak ada yang ditentukan.',
    },
    driveDefault: {
      title: 'Disk bawaan',
      description: 'Disk tempat unggahan baru disimpan.',
    },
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
