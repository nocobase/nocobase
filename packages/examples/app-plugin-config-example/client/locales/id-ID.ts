import type { ConfigExampleResource } from './en-US.js';

const idID: ConfigExampleResource = {
  navigation: {
    title: 'Contoh konfigurasi',
    description: 'Contoh konfigurasi server dan klien tanpa templat',
  },
  access: {
    resourceTitle: 'Konfigurasi contoh',
    resourceDescription:
      'Kelola batas contoh, rahasia server, dan penyedia bernama.',
    actions: {
      read: 'Lihat konfigurasi contoh',
      manage: 'Kelola konfigurasi contoh',
    },
  },
  page: {
    title: 'Contoh konfigurasi',
    subtitle:
      'Menunjukkan konfigurasi plugin tanpa templat, pembaruan langsung, rahasia terenkripsi, penyedia bernama, dan hook klien.',
    loading: 'Memuat konfigurasi...',
    loadError: 'Tidak dapat memuat pengaturan.',
    refresh: 'Muat ulang',
    storeBadge: 'Penyimpanan: {{name}}',
    storeDisabledNotice:
      'Penyimpanan konfigurasi runtime dinonaktifkan ({{name}}). Ubah config.yml atau variabel lingkungan.',
    tabs: {
      basic: 'Pengaturan dasar',
      providers: 'Penyedia bernama',
    },
  },
  server: {
    title: 'Konfigurasi server',
    revision: 'Rev {{rev}}',
    timeoutLabel: 'Batas waktu permintaan (md)',
    restartRequired: 'Perlu mulai ulang',
    enabledLabel: 'Aktifkan fitur contoh',
    publicLive: 'Publik, langsung',
    pageSizeLabel: 'Item per halaman (1 hingga 100)',
    apiSecretLabel: 'Rahasia API',
    serverSecret: 'Rahasia server',
    apiSecretRedacted: '[redacted] Masukkan rahasia baru untuk mengganti',
    apiSecretPlaceholder: 'Masukkan rahasia API',
    reset: 'Atur ulang',
    defaultProviderLabel: 'Penyedia bawaan',
    defaultProviderNone: 'Tidak ada (dalam memori)',
    save: 'Simpan pengaturan',
    saving: 'Menyimpan...',
    sourceBadge: 'Sumber: {{source}}',
  },
  client: {
    title: 'Konfigurasi klien',
    customFormatter: 'Format kustom',
    defaultFormatter: 'Format bawaan',
    publicSection: 'Nilai publik dari server',
    clientSection: 'Nilai konfigurasi klien',
    queryLabel: 'Kueri pratinjau',
    previewButton: 'Pratinjau',
    running: 'Menjalankan...',
    minLengthError: 'Masukkan minimal {{count}} karakter.',
    resultSummary:
      'Penyedia: {{provider}}, cocok {{total}}, ditampilkan {{shown}}',
  },
  providers: {
    title: 'Penyedia bernama',
    activeCount: 'Aktif: {{count}}',
    empty: 'Belum ada penyedia yang dikonfigurasi.',
    secretBadge: 'Rahasia diatur',
    delete: 'Hapus',
    nameLabel: 'Nama penyedia',
    typeLabel: 'Jenis penyedia',
    prefixLabel: 'Awalan kunci',
    endpointLabel: 'URL titik akhir',
    apiKeyLabel: 'Kunci API (opsional)',
    enabledLabel: 'Aktif',
    saveProvider: 'Simpan penyedia',
  },
  toasts: {
    saved: 'Pengaturan disimpan',
    savedDescription: 'Langsung diterapkan ({{mode}}).',
    secretCleared: 'Rahasia API dihapus',
    invalidPageSize:
      'Item per halaman harus berupa bilangan bulat 1 hingga 100.',
    missingProviderName: 'Masukkan nama penyedia terlebih dahulu.',
    providerSaved: 'Penyedia "{{name}}" disimpan',
    providerDeleted: 'Penyedia "{{name}}" dihapus',
    saveFailed: 'Gagal menyimpan pengaturan.',
    clearFailed: 'Gagal menghapus rahasia.',
    providerSaveFailed: 'Gagal menyimpan penyedia "{{name}}".',
    providerDeleteFailed: 'Gagal menghapus penyedia "{{name}}".',
    previewFailed: 'Gagal menjalankan pratinjau.',
  },
};

export default idID;
