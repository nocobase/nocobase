import type { IntegrationsResource } from './en-US.js';

const idID: IntegrationsResource = {
  navigation: {
    integrations: 'Integrasi',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Koneksi',
    connectionsDescription:
      'Kredensial, status, dan proses setiap koneksi ke integration eksternal',
    connectionDetail: 'Koneksi',
    connectIntegration: 'Hubungkan integration',
  },
  page: {
    connectHint: 'Isi kredensialnya untuk menghubungkan integration ini.',
    title: 'Koneksi',
    description:
      'Setiap koneksi ke integration eksternal: apakah berfungsi, galat terakhir, dan apa yang dijalankan.',
    loading: 'Memuat koneksi…',
    loadFailed: 'Koneksi tidak dapat dimuat.',
    empty:
      'Belum ada integration untuk dihubungkan. Setelah plugin integration seperti Slack atau GitHub didaftarkan di aplikasi, integration itu muncul di sini.',
    otherGroup: 'Lainnya',
    purposeSeparator: ' · ',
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
    saved: 'Koneksi disimpan.',
    savedConnected: 'Tersimpan dan terhubung.',
    savedTestFailed: 'Tersimpan, tetapi uji koneksi gagal.',
    savedCapabilitiesMissing:
      'Tersimpan dan terhubung, tetapi beberapa fungsi kekurangan izin.',
    saveBeforeTest:
      'Ada perubahan yang belum disimpan. Simpan untuk mengujinya.',
    saveFailed: 'Koneksi tidak dapat disimpan.',
    forbidden: 'Anda tidak boleh mengubah koneksi.',
    invalidSettings: 'Beberapa pengaturan tidak valid.',
    secretsNotConfigured:
      'Kunci rahasia belum dikonfigurasi di server (SECRETS_KEYS), sehingga kredensial tidak dapat disimpan.',
    secretUnavailable:
      'Kredensial yang disimpan tidak dapat dibuka dengan kunci yang dikonfigurasi. Masukkan lagi.',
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
    unknownIntegration:
      'Tidak ada plugin yang diaktifkan untuk integration ini.',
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
    title: 'Putuskan {{name}}?',
    description:
      'Kredensial tersimpan, riwayat proses, dan kotak masuk webhook dihapus, dan integration kembali tidak terhubung. Tindakan ini tidak dapat dibatalkan.',
    done: 'Terputus.',
    failed: 'Koneksi tidak dapat diputuskan.',
  },
};

export default idID;
