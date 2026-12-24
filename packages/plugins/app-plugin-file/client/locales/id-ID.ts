import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Hapus filter',
    loading: 'Memuat',
    refreshFailed: 'Gagal menyegarkan; menampilkan data sebelumnya',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    signIn: 'Masuk',
    empty: 'Belum ada data',
    noResults: 'Tidak ada hasil',
    forbidden: 'Akses ditolak',
    unauthenticated: 'Sesi berakhir',
    failed: 'Tidak dapat memuat daftar',
  },
  pendingFeedback: {
    longWait:
      'Ini memakan waktu lebih lama dari biasanya. Anda dapat terus menunggu.',
    working: 'Memproses…',
  },
  status: {
    loading: 'Memuat',
    refreshing: 'Menyegarkan',
  },
  storage: {
    title: 'Penyimpanan file',
    navDescription:
      'Tempat file yang diunggah disimpan, dan fitur mana yang menyimpannya',
    description:
      'Lihat pengaturan penyimpanan dan fitur yang menggunakan setiap disk.',
    checkAction: 'Periksa penyimpanan',
    refresh: 'Muat ulang',
    refreshErrors: {
      failed: 'Gagal memuat ulang. Menampilkan data yang terakhir dimuat.',
      forbidden:
        'Anda tidak lagi memiliki izin untuk melihat penyimpanan file. Menampilkan data yang terakhir dimuat.',
      unauthenticated:
        'Sesi Anda telah berakhir. Masuk lagi untuk memuat ulang. Menampilkan data yang terakhir dimuat.',
    },
    justNow: 'baru saja',
    back: 'Kembali ke penyimpanan file',
    emptyDisks:
      'Belum ada disk yang dikonfigurasi. Tambahkan disk di `drive.disks` pada `config.yml`, lalu deploy ulang.',
    tabs: { disks: 'Penyimpanan', usages: 'Fitur' },
    hints: {
      title_one: '{{count}} pemberitahuan',
      title_other: '{{count}} pemberitahuan',
      incomplete:
        'Disk {{disk}} belum dikonfigurasi sepenuhnya ({{problems}}): tidak berdampak selama tidak digunakan, dan gagal saat dipilih.',
    },
    columns: {
      name: 'Nama',
      type: 'Tipe · lokasi',
      visibility: 'Visibilitas',
      maxFileSize: 'Ukuran file maks.',
      usages: 'Fitur',
      status: 'Status',
      feature: 'Fitur',
      collection: 'Tabel file',
      disk: 'Disimpan di',
      download: 'Unduhan',
      files: 'File',
      actions: 'Tindakan',
    },
    default: 'Bawaan',
    usageCount_one: '{{count}} fitur',
    usageCount_other: '{{count}} fitur',
    drivers: {
      fs: 'Disk lokal',
      s3: 'Penyimpanan kompatibel S3',
      oss: 'Alibaba Cloud OSS',
      custom: 'Driver kustom',
    },
    location: {
      inApp: '{{path}} (di dalam direktori aplikasi)',
      outsideApp: 'Di luar direktori aplikasi',
      bucketMissing: 'bucket belum diatur',
      endpoint: 'endpoint {{host}}',
      domain: 'domain {{host}}',
      unknown: 'Diatur di kode',
    },
    visibility: {
      private: 'Privat',
      public: 'Publik',
      privateLong: 'Privat: hanya diunduh melalui aplikasi',
      publicLong: 'Publik: siapa pun yang memiliki URL dapat mengunduh',
      unknown: 'Ditentukan oleh driver',
    },
    urls: {
      application: 'Disajikan oleh aplikasi (stream)',
      public: 'URL publik',
      signed: 'URL bertanda tangan yang kedaluwarsa',
    },
    status: {
      ok: 'Baca dan tulis OK',
      failed: 'Pemeriksaan gagal',
      incomplete: 'Konfigurasi belum lengkap',
      unchecked: 'Belum diperiksa',
      checkedAgo: 'Diperiksa {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location kosong',
      BUCKET_MISSING: 'bucket kosong',
      REGION_MISSING: 'region kosong',
      CREDENTIALS_MISSING: 'kredensial tidak ada',
      REGION_INVALID: 'region harus berbentuk oss-<region>',
      CREDENTIALS_INVALID: 'kredensial mencampur dua sumber atau tidak valid',
      SETTINGS_INVALID: 'timeout atau domain tidak valid',
      NOT_LOADED: 'tidak dimuat oleh aplikasi',
    },
    sources: { code: 'Kode', config: 'Konfigurasi', default: 'Nilai default' },
    settings: {
      driver: 'Tipe',
      location: 'Lokasi',
      visibility: 'Visibilitas',
      maxFileSize: 'Ukuran file maks.',
      urls: 'Tautan unduhan',
    },
    backToList: 'Penyimpanan file',
    defaultSubtitle: 'Unggahan baru disimpan di sini secara default.',
    notDefaultSubtitle: 'Hanya digunakan oleh fitur yang menyebutkannya.',
    notFound: 'Disk {{disk}} belum dikonfigurasi.',
    configuration: 'Konfigurasi dasar',
    rowActions: 'Tindakan untuk {{disk}}',
    viewDetails: 'Lihat konfigurasi dan diagnostik',
    howToChange: 'Cara mengubah',
    howToChangeIntro:
      'Atur `drive.disks.{{disk}}` di `config.yml`, lalu deploy ulang aplikasi.',
    howToChangeNote:
      'Alibaba Cloud OSS (`oss`) dan driver kustom juga didukung. Deploy ulang setelah perubahan, dan naikkan batas ukuran body permintaan reverse proxy setidaknya sebesar ukuran file maks.',
    snippet: {
      copy: 'Salin',
      copied: 'Tersalin',
      copyFailed: 'Tidak dapat menyalin',
      default:
        'unggahan baru disimpan di sini; file yang ada tidak dipindahkan',
      location: 'direktori, relatif terhadap direktori aplikasi',
      endpoint: 'hanya untuk layanan yang kompatibel dengan S3',
      ossRegion: 'selalu berbentuk oss-<region>',
      ossDomain: 'domain HTTPS kustom, opsional',
      custom: 'driver disk ini ditentukan dalam kode',
      maxFileSize: 'ukuran maksimum satu file, dalam MB',
      s3Credentials:
        'hilangkan untuk memakai rantai kredensial default AWS SDK, seperti peran IAM',
      ossCredentials:
        'atau provider: aliyun-ecs-ram-role sebagai ganti kunci, jangan keduanya',
    },
    check: {
      title: 'Pemeriksaan baca dan tulis',
      run: 'Periksa disk',
      all: 'Periksa semua disk',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Semua disk telah diperiksa. OK: {{ok}}. Gagal atau tidak berjalan: {{failed}}.',
      leftBehind:
        'File sementara {{key}} masih ada di disk. Hapus secara manual.',
      stepStatus: {
        passed: 'Lulus',
        failed: 'Gagal',
        skipped: 'Dilewati',
      },
      running: 'Memeriksa…',
      failed: 'Pemeriksaan tidak dapat dijalankan.',
      never: 'Disk ini belum diperiksa pada instans ini sejak dimulai.',
      scope:
        'Hanya satu file sementara di direktori `nocobase-check/` pada disk yang ditulis, dibaca, dan dihapus; file bisnis tidak disentuh. Dengan beberapa instans, hanya instans ini yang diperiksa.',
      steps: {
        write: 'Tulis file sementara',
        read: 'Baca kembali dan bandingkan',
        url: 'Buat tautan unduhan',
        delete: 'Hapus file sementara',
      },
      details: {
        bytes: '{{bytes}} byte cocok',
        APPLICATION: 'Disajikan melalui aplikasi',
        PUBLIC: 'URL publik dibuat',
        SIGNED: 'URL bertanda tangan dibuat',
        deleted: 'Dihapus',
        skipped: 'Dilewati',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Konfigurasi belum lengkap: {{detail}}',
        DISK_UNAVAILABLE: 'Disk tidak dapat dibuka',
        WRITE_FAILED: 'Penulisan gagal',
        READ_FAILED: 'Pembacaan gagal',
        CONTENT_MISMATCH: 'Isi yang dibaca kembali berbeda',
        URL_FAILED: 'Tautan tidak dapat dibuat',
        DELETE_FAILED: 'Penghapusan gagal',
        unknown: 'Gagal',
      },
    },
    usedBy: 'Fitur yang menggunakan disk ini',
    noUsagesOnDisk: 'Tidak ada fitur yang menyimpan file di disk ini.',
    download: {
      authenticated: 'Masuk dan izin',
      public: 'Tautan publik',
    },
    diskDefault: 'Bawaan ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Bawaan ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Aplikasi',
    filesValue_one: '{{files}} file · {{size}}',
    filesValue_other: '{{files}} file · {{size}}',
    filesUnavailable: 'Tidak dapat dihitung',
    empty: {
      title: 'Belum ada fitur yang menyimpan file',
      description:
        'Tabel file dibuat oleh plugin atau kode aplikasi. Setelah plugin dengan lampiran dipasang (seperti proyek, basis pengetahuan, atau agen), plugin itu muncul di sini tanpa pengaturan tambahan.',
      defaultDisk:
        'Pengaturan penyimpanan tetap berlaku: tabel file yang ditambahkan kemudian menyimpan file di {{disk}} secara default.',
    },
    notes: {
      changeDefault:
        'Perubahan disk default hanya berlaku untuk unggahan baru.',
      deleteRecords: 'Menghapus catatan tidak menghapus file-nya dari disk.',
      publicLinks:
        'Tautan publik dapat dibuka oleh siapa pun yang mengetahuinya, tanpa masuk. File sensitif sebaiknya disajikan melalui rute terautentikasi milik plugin itu sendiri.',
      noBrowser:
        'Tidak ada penjelajah file global: file adalah milik fiturnya masing-masing dan dilihat sesuai izin setiap fitur.',
      readOnly:
        'Fitur dideklarasikan oleh kode plugin atau aplikasi (tabel file, disk, metode unduhan). Daftar ini hanya-baca; tabel file tidak dapat dibuat di sini.',
    },
  },
  'files.ooxmlLoadFailed': 'Tidak dapat merender file Office Open XML ini.',
  'files.ooxmlLoadTimedOut':
    'Pratinjau tidak selesai dimuat dalam waktu {{minutes}} menit.',
  'files.previewRequestFailed': 'Permintaan pratinjau gagal ({{status}}).',
  uploadFailed: 'Pengunggahan file gagal.',
  fileLimitReached: 'Jumlah maksimum file telah tercapai.',
  fileTooLarge: 'File melebihi ukuran maksimum.',
  fileTypeNotAllowed: 'Jenis file tidak diperbolehkan.',
  removalFailed: 'Penghapusan file gagal.',
  urlNotAllowed: 'File URL tidak diperbolehkan.',
  downloadFailed: 'Pengunduhan file gagal.',
  invalidUrl: 'File URL hilang atau tidak diizinkan.',
  pdfPreviewFailed: 'Tidak dapat memuat pratinjau PDF.',
  pdfPreviewMarkup: 'File URL mengembalikan HTML atau XML, bukan PDF.',
  previewFailed: 'Tidak dapat memuat pratinjau file.',
  'files.empty': 'Tidak ada file.',
  'files.preview': 'Pratinjau',
  'files.download': 'Unduh',
  'files.remove': 'Hapus',
  'files.chooseMany': 'Pilih file',
  'files.chooseOne': 'Pilih berkas',
  'files.retry': 'Coba lagi',
  'files.done': 'Selesai',
  'files.uploading': 'Mengunggah',
  'files.failed': 'Gagal',
  'files.pending': 'Tertunda',
  'files.previous': 'Berkas sebelumnya',
  'files.next': 'Berkas selanjutnya',
  'files.loadingPreview': 'Memuat pratinjau...',
  'files.downloadFile': 'Unduh berkas',
  'files.previewUnavailable': 'Pratinjau tidak tersedia untuk jenis file ini.',
  'files.imageFailed':
    'Gambar ini tidak dapat ditampilkan. Mungkin rusak atau dalam format yang tidak didukung.',
  'files.officeFailed': 'Office Online tidak dapat memuat file ini.',
  'files.officeUrl':
    'Office Online memerlukan file absolut URL yang dapat diakses internet.',
  'files.cancelFile': 'Batalkan {{filename}}',
  'files.status.uploading': 'Mengunggah',
  'files.status.pending': 'Tertunda',
  'files.status.error': 'Gagal',
};

export default idID;
