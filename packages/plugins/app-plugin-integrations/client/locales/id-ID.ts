import type { IntegrationsResource } from './en-US.js';

const idID: IntegrationsResource = {
  navigation: {
    integrations: 'Integrasi',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Lainnya',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
    integrationMissing: 'Plugin integration belum terdaftar',
  },
  actions: {
    connect: 'Hubungkan',
    retry: 'Coba lagi',
    testConnection: 'Uji koneksi',
    runs: 'Proses',
    delete: 'Putuskan',
    cancel: 'Batal',
    close: 'Tutup',
    manage: 'Kelola',
    view: 'Lihat',
    saveConnection: 'Simpan koneksi',
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
  },
  columns: {
    name: 'Nama',
    account: 'Akun',
    integration: 'Integration',
    state: 'Status',
    lastError: 'Galat terakhir',
    checkedAt: 'Terakhir diperiksa',
    actions: 'Tindakan',
  },
  state: {
    notConnected: 'Belum terhubung',
    disabled: 'Nonaktif',
    ok: 'Terhubung',
    error: 'Galat',
    off: 'Belum diperiksa',
    unchecked: 'Belum diperiksa',
    failures: 'Gagal {{count}} kali berturut-turut',
    pausedUntil: 'Dijeda hingga {{time}}',
    configured: 'Configured',
    notEnabled: 'Not enabled',
  },
  test: {
    succeeded: 'Koneksi berfungsi.',
    failed: 'Uji koneksi gagal.',
    skipped: 'Proses lain sedang berjalan; coba lagi sebentar lagi.',
    capabilitiesMissing: 'Terhubung, tetapi beberapa fungsi kekurangan izin.',
  },
  form: {
    setupSteps: 'Langkah penyiapan',
    integration: 'Integration',
    enabled: 'Aktif',
    noForm:
      'Plugin integration ini tidak menyediakan formulir pengaturan di sini, jadi hanya status aktif yang dapat diubah.',
    saved: 'Saved.',
    savedConnected: 'Tersimpan dan terhubung.',
    savedTestFailed: 'Tersimpan, tetapi uji koneksi gagal.',
    savedCapabilitiesMissing:
      'Tersimpan dan terhubung, tetapi beberapa fungsi kekurangan izin.',
    saveBeforeTest:
      'Ada perubahan yang belum disimpan. Simpan untuk mengujinya.',
    saveFailed: 'Koneksi tidak dapat disimpan.',
    enabledSaved: 'Diaktifkan.',
    disabledSaved: 'Dinonaktifkan.',
    enableFailed: 'Tidak dapat diaktifkan.',
    disableFailed: 'Tidak dapat dinonaktifkan.',
    forbidden: 'Anda tidak boleh mengubah koneksi.',
    invalidSettings: 'Beberapa pengaturan tidak valid.',
    secretsNotConfigured:
      'Kunci rahasia belum dikonfigurasi di server (SECRETS_KEYS), sehingga kredensial tidak dapat disimpan.',
    secretUnavailable:
      'Kredensial yang disimpan tidak dapat dibuka dengan kunci yang dikonfigurasi. Masukkan lagi.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
  },
  secret: {
    cleared: 'Akan dihapus',
    keepPlaceholder: 'Tersimpan. Biarkan kosong untuk mempertahankannya.',
    clear: 'Hapus',
    undoClear: 'Pertahankan',
    required: 'Wajib diisi.',
    generate: 'Buat',
    generated:
      'Salin ke integration sebelum menyimpan: setelah disimpan, nilai ini tidak ditampilkan lagi.',
  },
  runs: {
    title: 'Proses {{name}}',
    description: 'Sinkronisasi dan penarikan terbaru, disimpan selama 30 hari.',
    loadFailed: 'Proses tidak dapat dimuat.',
    empty: 'Belum ada yang dijalankan.',
    total: '{{total}} proses',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    previousPage: 'Halaman sebelumnya',
    nextPage: 'Halaman berikutnya',
    kind: 'Jenis',
    state: 'Status',
    startedAt: 'Mulai',
    detail: 'Hasil',
    states: {
      running: 'Berjalan',
      succeeded: 'Berhasil',
      failed: 'Gagal',
      skipped: 'Dilewati',
    },
    kinds: {
      test: 'Tes',
      sync: 'Sinkronisasi',
      pull: 'Pengambilan',
      templates: 'Templat',
      gateway: 'Koneksi tetap',
    },
    counts: {
      read: 'Tautan dibaca: {{value}}',
      lost: 'Tautan hilang: {{value}}, tidak diikuti lagi',
      templates: 'Templat: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Obrolan',
    issues: 'Issue',
    pullRequests: 'Pull request',
    code: 'Kode',
    notifications: 'Notifikasi',
    mail: 'Mail',
  },
  capabilities: {
    title: 'Fungsi',
    ok: 'Izin lengkap',
    missing: 'Izin yang kurang: {{permissions}}',
    missingUnnamed: 'Kredensial tidak memiliki izin yang diperlukan.',
    unverified: 'Tidak dapat diverifikasi',
    none: 'Tidak ada yang diaktifkan.',
    missingTag: 'Izin kurang',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Koneksi',
    failures: 'Gagal berturut-turut',
    tabFailures_one: '{{count}} gagal',
    tabFailures_other: '{{count}} gagal',
    pausedUntil: 'Dijeda hingga',
    runs: 'Proses',
    notFound: 'Koneksi ini sudah tidak ada.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
  },
  copyField: {
    copy: 'Salin',
    copied: 'Disalin.',
    open: 'Buka',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'Alamat muncul setelah koneksi disimpan.',
    description:
      'Alamat tujuan integration mengirim event-nya. Setiap event yang bertanda tangan sah disimpan, lalu diproses beberapa detik kemudian, dengan percobaan ulang.',
    loadFailed: 'Tidak dapat memuat webhook.',
    address: 'Alamat webhook',
    lastReceivedAt: 'Terakhir diterima',
    never: 'Belum pernah',
    pending: 'Menunggu',
    failed: 'Gagal',
    lastError: 'Kegagalan terakhir',
  },
  delete: {
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Putuskan {{name}}?',
    description:
      'Kredensial tersimpan, riwayat proses, dan kotak masuk webhook dihapus, dan integration kembali tidak terhubung. Tindakan ini tidak dapat dibatalkan.',
    done: 'Terputus.',
    failed: 'Koneksi tidak dapat diputuskan.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default idID;
