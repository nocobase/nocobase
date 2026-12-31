import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  fileUsage: 'Berkas basis pengetahuan',
  indexing: {
    failedDocumentCount: 'Dokumen gagal: {{count}}',
    enabled: 'Aktifkan pengindeksan',
    enabledHint:
      'Nonaktifkan untuk hanya menggunakan pencarian teks. Perubahan berlaku setelah disimpan.',
    chooseInstance: 'Pilih instans indeks',
    documentProgress: 'Dokumen terindeks',
    pendingDocuments: 'Dokumen tertunda',
    failedDocuments: 'Dokumen gagal',
    preparedChunks: 'Potongan disiapkan',
    committedChunks: 'Potongan dikomit',
    agentPrompt:
      'Bantu saya mengonfigurasi indeks basis pengetahuan di aplikasi NocoBase 3 ini.\n\nBaca AGENTS.md dan periksa jenis indeks (type) yang benar-benar tersedia. Ada dua opsi basis data vektor: SQLite dengan sqlite-vec (type sqlite-vec, berkas lokal) dan PostgreSQL dengan pgvector (type pgvector, memerlukan ekstensi vector). Jelaskan opsi dan kebutuhannya sesuai lingkungan ini lalu biarkan saya memilih sebelum melanjutkan.\n\nSetelah saya memilih, tanyakan lokasi berkas untuk SQLite atau detail koneksi dan kesiapan ekstensi vector untuk PostgreSQL. Jangan tampilkan kata sandi atau kunci API.\n\nTunjukkan rencana konfigurasi dan minta konfirmasi sebelum menuliskannya ke knowledge.indexing dalam config.yaml. Pertahankan pengaturan lain. Jika aplikasi sudah memakai config.yml, edit berkas itu tanpa membuat berkas baru.\n\nValidasi konfigurasi dengan aman dan jelaskan cara memulai ulang aplikasi. Minta izin sebelum memulai ulang atau memasang dependensi. Kemudian pandu saya membuka kembali pengaturan, mengaktifkan indeks, memilih instans serta model embedding dan menyimpan. Panggilan model berbayar dan pembangunan ulang indeks juga memerlukan konfirmasi saya.',
    databases: {
      sqlite: {
        name: 'Basis data vektor SQLite',
        description:
          'Menggunakan ekstensi vektor sqlite-vec untuk menyimpan indeks dalam berkas SQLite lokal di server aplikasi. Tidak memerlukan layanan basis data terpisah; cocok untuk satu server.',
      },
      pgvector: {
        name: 'Basis data vektor PostgreSQL',
        description:
          'Menggunakan pgvector untuk menyimpan dan mencari vektor di PostgreSQL. Memerlukan koneksi basis data dan ekstensi vector aktif. Cocok untuk PostgreSQL yang sudah tersedia atau indeks bersama beberapa server.',
      },
    },
    setupTitle: 'Langkah konfigurasi',
    setup: {
      instance:
        'Buka config.yaml dan tambahkan instans di knowledge.indexing dengan nama, jenis dan lokasi berkas lokal atau detail koneksi.',
      restart:
        'Simpan berkas lalu mulai ulang aplikasi untuk memuat konfigurasi.',
      enable:
        'Buka kembali pengaturan indeks, aktifkan, pilih instans baru dan model embedding lalu simpan.',
    },
    agentHandoff:
      'Jika belum terbiasa dengan berkas konfigurasi, salin prompt berikut untuk meminta bantuan agen pengembangan.',
    global: 'Semua ruang pengetahuan',
    back: 'Kembali ke pengetahuan',
    configuration: 'Konfigurasi indeks',
    typeHint:
      'Instans dikelompokkan menurut type. Setiap tipe menentukan formulir dan kebutuhan model Embedding.',
    typeForm: 'Formulir dinamis dari tipe ini',
    openPage: 'Buka halaman pengaturan',
    emptyTitle: 'Konfigurasikan basis data vektor terlebih dahulu',
    emptyDescription:
      'Indeks memerlukan basis data vektor untuk menyimpan dan mencari vektor dokumen. Pilih salah satu opsi berikut dan tambahkan ke config.yaml aplikasi:',
    agentTitle: 'Prompt konfigurasi',
    copyPrompt: 'Salin petunjuk konfigurasi',
    promptCopied: 'Petunjuk disalin. Tidak ada operasi dijalankan.',
    promptCopyFallback:
      'Penyalinan otomatis tidak tersedia. Teks dipilih untuk disalin manual.',
    promptLabel: 'Petunjuk untuk agen pengembangan',
    rebuildHint: 'Perubahan memerlukan pembangunan ulang',
    editHint: 'Ubah konfigurasi untuk menyimpan',
    confirmRetryEmbedding:
      'Coba ulang hanya dokumen gagal di semua ruang. Pekerjaan selesai tidak diulang; biaya Embedding mungkin berlaku.',
    confirmRetry:
      'Coba ulang hanya dokumen gagal di semua ruang. Pekerjaan selesai tidak diulang, tetapi sumber daya layanan digunakan.',
    confirmResources:
      'Indeks semua ruang akan dibangun ulang. Tipe ini tidak memanggil Embedding, tetapi memakai penyimpanan dan sumber daya. Indeks terbit tetap tersedia sampai penggantinya siap.',
    deploymentPg:
      'Koneksi, Schema dan prefiks tabel dikelola dalam konfigurasi deployment.',
    deploymentFile:
      'Jalur berkas indeks dikelola dalam konfigurasi deployment.',
    errors: {
      configurationChanged:
        'Pengaturan indeks atau model telah berubah. Generasi lama tidak dapat dicoba ulang dengan pengaturan baru. Periksa pengaturan dan bangun ulang semua ruang jika perlu (biaya Embedding mungkin berlaku).',
      modelAuth:
        'Autentikasi Embedding gagal. Periksa API Key, izin akses, dan wilayah endpoint.',
      modelQuota:
        'Kuota atau saldo Embedding habis. Periksa akun model sebelum mencoba lagi.',
      modelRateLimit:
        'Layanan Embedding membatasi permintaan. Tunggu sebelum mencoba lagi.',
      modelConfig:
        'Model Embedding tersimpan tidak tersedia, berubah, atau tidak didukung. Periksa layanan dan model.',
      modelInput:
        'Input Embedding terlalu panjang. Periksa ukuran potongan dokumen.',
      modelPolicy:
        'Layanan Embedding menolak input berdasarkan kebijakan konten. Periksa konten terkait.',
      modelResponse:
        'Layanan Embedding mengembalikan vektor tidak valid. Periksa kompatibilitas dan dimensi.',
      modelUnavailable:
        'Layanan Embedding tidak dapat dijangkau atau sementara tidak tersedia. Periksa endpoint dan jaringan.',
      storageAuth:
        'Autentikasi penyimpanan indeks gagal. Periksa pengguna, kata sandi, dan koneksi basis data.',
      storagePermission:
        'Penyimpanan indeks menolak operasi atau hanya-baca. Periksa izin skema dan tabel.',
      storageSchema:
        'Basis data, skema, atau tabel indeks yang diperlukan tidak tersedia. Periksa penerapan dan skema.',
      storageUnavailable:
        'Penyimpanan indeks tidak dapat dijangkau atau koneksi terputus. Periksa alamat, port, dan jaringan.',
      storageBusy:
        'Penyimpanan indeks sibuk atau terjadi konflik transaksi. Tunggu kebijakan percobaan ulang host.',
      timeout:
        'Operasi pengindeksan kehabisan waktu. Periksa penyimpanan dan layanan model sebelum mencoba lagi.',
      vectorExtension:
        'Ekstensi vector PostgreSQL belum terpasang. Minta administrator memasangnya.',
      ownership:
        'Kepemilikan atau struktur target indeks tidak sesuai. Periksa sumber daya instans; jangan hapus tabel lain.',
      dependencies:
        'Instans, ekstensi, atau konfigurasi jobs host tidak tersedia. Periksa penerapan dan mulai ulang jika perlu.',
    },
    invalidValue: 'Periksa nilai ini.',
    title: 'Pengaturan indeks pengetahuan',
    description:
      'Konfigurasikan indeks pencarian untuk semua ruang pengetahuan.',
    progress: 'Progres pengindeksan',
    instance: 'Instans pengindeksan',
    off: 'Nonaktif — hanya pencarian teks',
    missingForm:
      'Formulir instans ini tidak tersedia. Opsi yang tersimpan tetap dipertahankan.',
    statusFailed: 'Tidak dapat memperbarui status indeks.',
    loadFailed:
      'Tidak dapat memuat pengaturan indeks. Periksa izin akses Anda dan coba lagi.',
    saveFailed: 'Permintaan tidak diterima. Draf Anda tetap tersimpan.',
    conflict:
      'Pengaturan diubah di tempat lain. Muat revisi terbaru tanpa membuang draf, tinjau, lalu simpan kembali.',
    saved: 'Permintaan diterima. Pengindeksan berlanjut di latar belakang.',
    workFailed:
      'Sebagian pekerjaan gagal. Periksa instans dan layanan model lalu coba lagi.',
    rebuild: 'Bangun ulang semua ruang',
    retry: 'Ulangi pekerjaan yang gagal',
    confirmTitle: 'Konfirmasi perubahan indeks global',
    confirmRebuild:
      'Ini memengaruhi semua ruang dan dapat menghitung ulang vektor semua dokumen, menimbulkan biaya model, serta membutuhkan penyimpanan tambahan. Indeks lama tetap tersedia sampai penggantinya siap.',
    confirmDisable:
      'Ini menonaktifkan pencarian indeks untuk semua ruang. Pencarian teks tetap tersedia. Pembersihan berjalan di latar belakang.',
    discardTitle: 'Buang perubahan yang belum disimpan?',
    discardDescription: 'Pengaturan indeks yang belum disimpan akan hilang.',
    discard: 'Buang perubahan',
    confirm: 'Konfirmasi',
    documents:
      'Dokumen: {{done}} / {{total}} · Tertunda: {{pending}} · Gagal: {{failed}}',
    chunks: 'Potongan disiapkan: {{prepared}} · Diterapkan: {{committed}}',
    availability: {
      disabled: 'Nonaktif — hanya pencarian teks',
      unavailable: 'Indeks tidak tersedia — pencarian teks tetap tersedia',
      building: 'Membangun indeks',
      ready: 'Indeks siap',
      degraded: 'Indeks menurun — pencarian teks tetap tersedia',
    },
    table: 'Nama tabel',
    modelService: 'Layanan model',
    model: 'Model embedding',
    chooseService: 'Pilih layanan model',
    chooseModel: 'Pilih atau masukkan nama model',
    loadingModels: 'Memuat model embedding…',
    modelsUnavailable:
      'Model embedding tidak tersedia. Periksa layanan model dan coba lagi.',
  },
  access: {
    businessSection: 'Pengetahuan',
    settingsSection: 'Pengetahuan',
    settings: {
      indexing: {
        title: 'Pengindeksan pengetahuan',
        read: 'Baca',
        configure: 'Konfigurasi',
        rebuild: 'Bangun ulang',
      },
    },
    businesses: {
      knowledge: {
        title: 'Pengetahuan',
        description: 'Dokumen dari setiap ruang pengetahuan.',
        actions: {
          read: {
            title: 'Baca pengetahuan',
            description:
              'Baca pengetahuan sistem dan pengetahuan ruang yang terkait dengan orang tersebut',
            related: 'Baca (terkait)',
            allDescription:
              'Baca pengetahuan di semua ruang, termasuk pengetahuan sistem.',
            relatedLabel: 'Ruang yang berhubungan dengan saya',
            relatedHint:
              'Aplikasi memutuskan ruang mana yang berhubungan dengan siapa',
            all: 'Baca (semua)',
          },
          propose: {
            title: 'Usulkan pengetahuan',
            description:
              'Usulkan perubahan untuk diputuskan oleh orang yang boleh mengedit; ini izin tertinggi yang dapat diberikan kepada agen',
            related: 'Usulkan (terkait)',
            allDescription:
              'Usulkan perubahan di semua ruang untuk ditinjau oleh editor.',
            relatedLabel: 'Ruang yang berhubungan dengan saya',
            relatedHint:
              'Aplikasi memutuskan ruang mana yang berhubungan dengan siapa',
            all: 'Usulkan (semua)',
          },
          edit: {
            title: 'Edit pengetahuan',
            description:
              'Edit, arsipkan, tandai terverifikasi, dan putuskan usulan; pengetahuan sistem memerlukan “semua”',
            related: 'Edit (terkait)',
            allDescription:
              'Edit, arsipkan, verifikasi, dan tinjau usulan di semua ruang, termasuk ruang sistem.',
            relatedLabel: 'Ruang yang berhubungan dengan saya',
            relatedHint:
              'Aplikasi memutuskan ruang mana yang berhubungan dengan siapa',
            all: 'Edit (semua)',
          },
          manage: {
            title: 'Kelola akses pengetahuan',
            description:
              'Ubah siapa yang boleh mengakses setiap folder dan artikel, dengan akses tetap ke semuanya; pengetahuan sistem memerlukan “semua”',
            related: 'Kelola akses (terkait)',
            allDescription:
              'Kelola akses folder dan artikel di semua ruang, termasuk ruang sistem.',
            relatedLabel: 'Ruang yang berhubungan dengan saya',
            relatedHint:
              'Aplikasi memutuskan ruang mana yang berhubungan dengan siapa',
            all: 'Kelola akses (semua)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Pengetahuan',
      system: 'Pengetahuan sistem',
      count_one: '{{count}} dokumen',
      count_other: '{{count}} dokumen',
      archivedCount_one: '{{count}} dokumen diarsipkan',
      archivedCount_other: '{{count}} dokumen diarsipkan',
      target: 'Buat di {{title}}',
      chooseTarget:
        'Pilih proyek atau pengetahuan sistem untuk membuat dokumen',
      expandAll: 'Perluas semuanya',
      collapseAll: 'Ciutkan semua',
      retry: 'Coba lagi',
      allProposals: 'Semua usulan',
      reviewPage: 'Halaman {{page}} dari {{pages}} · total {{total}}',
      previous: 'Sebelumnya',
      next: 'Berikutnya',
      empty: 'Tidak ada ruang pengetahuan yang dapat diakses',
      emptyAccessHint:
        'Minta akses ke pengetahuan proyek atau sistem kepada administrator.',
      noAccess:
        'Pengetahuan ini tidak tersedia atau Anda tidak lagi memiliki akses.',
      emptyHint:
        'Buka ruang ini untuk membuat dokumen, atau minta editor untuk menambahkannya.',
      createFailed:
        'Tidak dapat membuat entri ini. Periksa lokasi tujuan dan coba lagi.',
      showResults: 'Tampilkan hasil teratas untuk “{{q}}”',
      topResults:
        'Bagian peringkat teratas di semua proyek dan pengetahuan sistem.',
      welcome:
        'Bentangkan proyek atau pengetahuan sistem bersama untuk menelusuri dokumen. Pilih ruang untuk membuat dokumen di sana, atau cari di semua pengetahuan yang boleh Anda akses.',
    },
    title: 'Pengetahuan',
    someone: 'Seseorang',
    loading: 'Memuat',
    index: {
      states: {
        pending: 'Menunggu',
        done: 'Terindeks',
        failed: 'Gagal',
      },
      done: 'Terindeks',
      pending: 'Mengindeks {{indexed}}/{{total}}',
      failed: 'Pengindeksan gagal',
      failedHint:
        'Vektor beberapa bagian gagal dibuat setelah beberapa kali percobaan.',
      reason: 'Alasan: {{reason}}',
      retry: 'Indeks lagi',
      refreshFailed: 'Tidak dapat memuat ulang status pengindeksan',
      retryRefresh: 'Coba muat ulang lagi',
      queued: 'Dimasukkan kembali ke antrean pengindeksan',
    },
    chunks: {
      open: 'Lihat bagian',
      title: 'Bagian',
      description:
        'Versi “{{title}}” saat ini dibagi menjadi {{count}} bagian; pencarian dan kutipan bekerja per bagian. Pilih salah satu untuk menemukannya di dokumen.',
      lead: '(Sebelum judul pertama)',
      lines: 'Baris {{start}}–{{end}}',
      chars_one: '{{count}} karakter',
      chars_other: '{{count}} karakter',
      empty: 'Dokumen ini belum memiliki bagian.',
      showing: 'Menyorot baris {{start}}–{{end}}.',
      clear: 'Hapus sorotan',
    },
    chunking: {
      title: 'Pengaturan bagian',
      description:
        'Artikel dan file (teks hasil ekstraksinya) di {{space}} dibagi menjadi beberapa bagian menurut judulnya untuk pencarian dan kutipan: Word memakai judulnya sendiri, setiap halaman PDF atau slide dan setiap lembar kerja dianggap judul tingkat 2, dan teks tanpa judul dibagi menurut panjangnya. Ruang ini dapat memakai pembagian yang berbeda dari default.',
      own: 'Atur khusus untuk ruang ini',
      defaults:
        'Bawaan: judul sampai tingkat {{depth}}, target {{target}} karakter, maksimal {{max}}.',
      depth: 'Bagi menurut judul',
      depths: {
        '1': 'Hanya tingkat 1 (#)',
        '2': 'Sampai tingkat 2 (##)',
        '3': 'Sampai tingkat 3 (###)',
      },
      depthHint:
        'Judul yang lebih dalam tetap berada di bagiannya. Jika hanya tingkat 1, file tidak dibagi menurut halaman atau lembar kerja.',
      target: 'Panjang target (karakter)',
      max: 'Batas (karakter)',
      sizesHint:
        'Bagian yang melebihi batas dibagi di antara paragraf menjadi potongan yang mendekati panjang target; blok kode dan tabel tidak pernah dipotong.',
      invalid:
        'Panjang harus antara {{min}} dan {{max}}, dan target tidak boleh melebihi batas.',
      effect:
        'Setelah disimpan, dokumen dibagi ulang di latar belakang, dan bagiannya diindeks ulang jika pencarian semantik aktif.',
      rechunking: 'Membagi ulang dokumen di latar belakang…',
      save: 'Simpan',
      saved: 'Pengaturan bagian disimpan',
    },
    loadFailed: 'Tidak dapat memuat pengetahuan',
    kinds: {
      folder: 'Folder',
      article: 'Artikel',
      file: 'File',
    },
    folder: {
      empty: 'Folder ini kosong.',
    },
    new: {
      label: 'Baru',
      article: 'Artikel baru',
      folder: 'Folder baru',
      childArticle: 'Artikel baru di dalam',
      childFolder: 'Folder baru di dalamnya',
    },
    files: {
      upload: 'Unggah file',
      uploadHere: 'Unggah file di sini',
      dropHint: 'Letakkan file di sini atau pada folder untuk mengunggahnya.',
      uploaded_one: '{{count}} file diunggah; teksnya sedang diekstraksi.',
      uploaded_other: '{{count}} file diunggah; teksnya sedang diekstraksi.',
      download: 'Unduh',
      fullscreen: 'Layar penuh',
      close: 'Tutup',
      olderVersion: 'Versi {{version}} (versi lama)',
      textHint_one:
        'Pencarian dan jawaban AI memakai persis teks ini · {{count}} baris',
      textHint_other:
        'Pencarian dan jawaban AI memakai persis teks ini · {{count}} baris',
      copy: 'Salin',
      copied: 'Tersalin.',
      copyFailed:
        'Penyalinan otomatis tidak tersedia di sini; pilih teksnya lalu salin sendiri.',
      version: 'Versi {{version}}',
      statusHint: {
        parsing:
          'Teks sedang diekstraksi; file dapat ditemukan lewat pencarian setelah siap.',
        ready: 'Teks sudah diekstraksi; pencarian dan agen dapat membacanya.',
        failed: 'Teks tidak dapat diekstraksi.',
        unsupported:
          'Teks tidak diekstraksi dari jenis file ini; file disimpan apa adanya.',
      },
      replace: 'Ganti',
      replaced: 'Diganti: versi {{version}}.',
      reparse: 'Ekstrak lagi',
      file: 'File',
      propose: 'Usulkan',
      proposeNew: 'Usulkan file',
      proposeNewHint:
        'Orang yang boleh mengedit pengetahuan ini akan memutuskan; jika diterima, file ditambahkan.',
      proposeReplace: 'Usulkan pengganti',
      proposeReplaceHint:
        'Orang yang boleh mengedit pengetahuan ini akan memutuskan; jika diterima, file Anda menjadi versi berikutnya dari “{{title}}”.',
      proposeReasonHint:
        'Jelaskan mengapa file ini seharusnya di sini, untuk orang yang memutuskan.',
      proposed: 'Diusulkan; orang yang boleh mengedit akan memutuskan.',
      preview: 'Pratinjau',
      text: 'Teks yang diekstraksi',
      failed: 'Teks tidak dapat diekstraksi: {{reason}}',
      status: {
        parsing: 'Mengekstrak teks',
        ready: 'Teks diekstraksi',
        failed: 'Ekstraksi gagal',
        unsupported: 'Hanya disimpan',
      },
      noText: {
        parsing:
          'Teks sedang diekstraksi dan akan muncul di sini setelah siap.',
        ready: 'File tidak berisi teks.',
        failed: 'Teks tidak dapat diekstraksi.',
        unsupported:
          'Teks tidak diekstraksi dari file jenis ini; file disimpan apa adanya.',
      },
    },
    spaces: {
      actions: 'Tindakan ruang',
      access: 'Akses ruang',
      proposeOnly: 'Hanya usulkan',
      inherited: 'Diwarisi',
      inheritedHint: 'Diwarisi dari ruang lain; hanya baca di sini.',
      default: 'Pengetahuan',
      readOnly: 'Hanya-baca',
      empty: 'Belum ada dokumen.',
    },
    tree: {
      actions: 'Tindakan',
      expand: 'Perluas',
      collapse: 'Ciutkan',
      label: 'Dokumen',
      newDoc: 'Dokumen baru',
      archived: 'Tampilkan yang diarsipkan',
      archivedBadge: 'Diarsipkan',
      pending: '{{count}} menunggu',
      back: 'Semua dokumen',
      restricted:
        'Dibatasi: hanya orang yang terdaftar dan pengelola ruang yang dapat mengaksesnya',
    },
    doc: {
      permissions: 'Izin',
      restricted: 'Dibatasi · {{count}}',
      restrictedHint:
        'Hanya orang yang terdaftar dan pengelola ruang yang dapat mengaksesnya.',
      verifiedLabel: 'Terverifikasi',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Usulkan perubahan',
      more: 'Lebih banyak tindakan',
      pending_one: '{{count}} menunggu tinjauan',
      pending_other: '{{count}} menunggu tinjauan',
      updatedAgo: 'Diperbarui {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: 'Ganti nama “{{title}}”',
      renamedToast: 'Nama diganti.',
      notFound:
        'Dokumen ini sudah tidak ada, atau Anda tidak berhak melihatnya.',
      notVerified: 'Belum diverifikasi',
      contents: 'Daftar isi',
      edit: 'Edit',
      rename: 'Ganti nama',
      properties: 'Properti dan ringkasan',
      history: 'Riwayat',
      verify: 'Tandai terverifikasi',
      verifiedToast: 'Ditandai terverifikasi.',
      archive: 'Arsipkan',
      archiveTitle: 'Arsipkan “{{title}}”?',
      archiveDescription:
        'Dokumen ini tidak lagi ditampilkan di pohon dokumen dan tidak lagi terlihat oleh agen. Anda dapat memulihkannya nanti; semua versinya disimpan.',
      archivedToast: 'Diarsipkan.',
      restore: 'Pulihkan',
      restoredToast: 'Dipulihkan.',
      move: 'Pindahkan',
      moveTitle: 'Pindahkan “{{title}}”',
      moveTo: 'Pindahkan ke',
      root: 'Tingkat teratas',
      movedToast: 'Dipindahkan.',
      archivedNotice: 'Dokumen ini diarsipkan dan hanya dapat dibaca.',
      oldVersion: 'Anda sedang membaca versi {{version}}.',
      backToCurrent: 'Kembali ke versi saat ini',
      proposals: 'Usulan yang menunggu',
      empty: 'Dokumen ini kosong.',
    },
    editor: {
      editing: 'Sedang mengedit',
      proposing: 'Mengusulkan perubahan',
      properties: 'Properti',
      propertiesHint:
        'Informasi tentang dokumen ini yang dibaca agen dan tautan.',
      nothingToPreview: 'Belum ada yang bisa dipratinjau.',
      reasonPlaceholder:
        'Jelaskan alasan perubahan, untuk orang yang memutuskan',
      submitProposal: 'Kirim usulan',
      proposed: 'Diusulkan; orang yang boleh mengedit akan memutuskan.',
      title: 'Judul',
      slug: 'Slug',
      slugHint:
        'Huruf kecil, angka, dan tanda hubung; dipakai agen dan tautan untuk merujuk dokumen ini. Jika dikosongkan, dibuat dari judul.',
      summary: 'Ringkasan',
      summaryHint: 'Satu baris yang dibaca agen di indeks.',
      content: 'Konten',
      contentPlaceholder: 'Markdown',
      write: 'Tulis',
      preview: 'Pratinjau',
      note: 'Catatan perubahan',
      notePlaceholder: 'Apa yang berubah, untuk riwayat (opsional)',
      parent: 'Dokumen induk',
      save: 'Simpan',
      saved: 'Disimpan sebagai versi {{version}}.',
      unchanged: 'Tidak ada perubahan.',
      create: 'Buat',
      created: 'Dokumen dibuat.',
      cancel: 'Batal',
      conflict:
        'Seseorang menyimpan versi {{version}} saat Anda mengedit. Salin teks Anda, muat ulang, dan terapkan perubahan Anda lagi.',
      reload: 'Muat ulang',
    },
    history: {
      by: 'oleh {{name}}',
      title: 'Riwayat',
      current: 'Saat ini',
      fromProposal: 'Dari usulan',
      compare: 'Bandingkan',
      with: 'dengan',
      previous: 'versi sebelumnya',
      noChanges: 'Tidak ada perbedaan.',
      view: 'Lihat',
      unchangedLines: '{{count}} baris tidak berubah',
      approvedBy: 'disetujui oleh {{name}}',
    },
    search: {
      description: 'Cari di dokumen ruang ini dan ruang yang diwarisinya.',
      hint: 'Ketik untuk mencari di judul dan teks.',
      emptyHint: 'Coba kata lain, atau kurangi jumlah kata.',
      all: 'Tampilkan semua hasil untuk “{{q}}”',
      resultsFor: 'Hasil untuk “{{q}}”',
      placeholder: 'Cari pengetahuan',
      label: 'Cari pengetahuan',
      empty: 'Tidak ada hasil untuk “{{q}}”.',
      results: 'Hasil',
      inherited: 'Diwarisi',
    },
    home: {
      emptyTitle: 'Belum ada dokumen di {{space}}',
      emptyEdit: 'Tulis artikel pertama, atau unggah file untuk memulai.',
      emptyPropose:
        'Usulkan file; orang yang boleh mengedit memutuskan apakah file ditambahkan.',
      emptyRead: 'Belum ada yang ditulis di sini.',
      count_one: '{{count}} dokumen',
      count_other: '{{count}} dokumen',
      pending_one: 'Menunggu peninjauan ({{count}})',
      pending_other: 'Menunggu peninjauan ({{count}})',
      all: 'Lihat semua',
      recent: 'Baru diperbarui',
      updated: '{{time}} · {{name}}',
      unindexed: 'Belum sepenuhnya terindeks',
      unindexedFailed: '{{failed}} gagal · {{pending}} menunggu',
      unindexedPending_one: '{{count}} bagian menunggu',
      unindexedPending_other: '{{count}} bagian menunggu',
      unverified: 'Lama belum diverifikasi',
      verifiedAgo: 'Diverifikasi {{time}}',
    },
    diff: {
      changes_one: '{{count}} perubahan',
      changes_other: '{{count}} perubahan',
      previous: 'Perubahan sebelumnya',
      next: 'Perubahan berikutnya',
      layout: 'Tampilan perbandingan',
      inline: 'Sebaris',
      split: 'Berdampingan',
    },
    access: {
      you: {
        manage: 'Anda dapat mengelola',
        edit: 'Anda dapat mengedit',
        propose: 'Anda dapat mengusulkan',
        read: 'Anda dapat membaca',
        none: 'Tidak ada akses',
      },
      title: 'Akses ruang',
      description: 'Siapa yang dapat mengakses {{space}}.',
      yours: 'Akses Anda',
      actions: {
        read: 'Baca dokumen dan cari',
        propose:
          'Usulkan perubahan untuk diputuskan oleh orang yang boleh mengedit',
        edit: 'Mengedit, mengatur, dan memverifikasi dokumen',
        manage: 'Ubah siapa yang dapat mengakses setiap folder dan artikel',
      },
      allowed: 'Diizinkan',
      notAllowed: 'Tidak diperbolehkan',
      matrix: 'Berdasarkan peran',
      role: 'Peran',
      columns: {
        read: 'Baca',
        propose: 'Usulkan',
        edit: 'Edit',
        manage: 'Kelola',
      },
      from: 'Sumber: {{source}}',
      source: {
        space: 'akses Anda ke {{space}}',
        manager: 'Anda mengelola {{space}}',
        entry: '{{subject}}, diatur di “{{title}}”',
      },
      restrictedAt:
        'Dibatasi pada “{{title}}”: hanya orang yang terdaftar di sana dan pengelola ruang yang dapat mengaksesnya.',
      viewOnly:
        'Hanya pengelolanya yang dapat mengubah siapa yang boleh mengakses.',
      mine: '(milik Anda)',
      howTitle: 'Cara kerja akses di sini',
      agents:
        'Agen yang bertindak untuk seseorang paling banyak dapat membaca dan mengusulkan; tidak pernah mengedit atau memutuskan.',
      manage: 'Ubah di Peran',
    },
    permissions: {
      title: 'Izin “{{title}}”',
      description: {
        folder:
          'Siapa yang boleh membaca, mengusulkan, mengedit dan mengelola folder ini dan isinya.',
        article:
          'Siapa yang boleh membaca, mengusulkan, mengedit dan mengelola artikel ini.',
        file: 'Siapa yang boleh membaca, mengusulkan, mengedit dan mengelola file ini.',
      },
      modeLabel: 'Akses',
      modes: {
        inherit: 'Mewarisi dari induknya',
        custom: 'Hanya orang-orang yang terdaftar',
      },
      inheritHint:
        'Siapa pun yang dapat mengakses induknya juga dapat mengakses ini, dan orang yang ditambahkan di bawah mendapat setidaknya izin yang ditetapkan.',
      customHint:
        'Hanya orang di bawah ini yang dapat mengakses, apa pun izin induknya. Isi di dalamnya mengikuti aturan yang sama, kecuali dibatasi sendiri.',
      inherited: 'Diwarisi',
      fromSpace:
        'Setiap orang yang memiliki akses ke {{space}}, berdasarkan peran mereka',
      fromDoc: 'Dari “{{title}}”',
      fromRestricted:
        'Dari “{{title}}”, yang hanya dapat diakses oleh orang-orang yang terdaftar',
      added: 'Juga memiliki akses',
      listed: 'Orang yang terdaftar',
      add: 'Tambahkan orang',
      addPlaceholder: 'Tambahkan orang, peran…',
      noMatches: 'Tidak ada kecocokan.',
      noneAdded: 'Tidak ada orang lain selain yang diwarisi.',
      noneListed:
        'Tidak ada yang terdaftar: hanya pengelola ruang yang dapat mengaksesnya.',
      managers:
        'Pengelola ruang selalu memiliki akses. Agen paling banyak dapat membaca dan mengusulkan, dan hanya pada konten yang boleh diakses oleh agen maupun orang yang diwakilinya.',
      levelOf: 'Izin {{subject}}',
      levels: {
        read: 'Dapat membaca',
        propose: 'Dapat mengusulkan',
        edit: 'Dapat mengedit',
        manage: 'Dapat mengelola',
      },
      remove: 'Hapus',
      removedSubject: 'Dihapus ({{id}})',
      save: 'Simpan',
      close: 'Tutup',
      saved: 'Izin disimpan.',
      loadFailed: 'Tidak dapat memuat izin.',
    },
    searchTest: {
      title: 'Tes pencarian',
      description:
        'Menjalankan pencarian dengan izin Anda dan menunjukkan cara setiap hasil diperingkat: relevansi, peringkat menurut kata kunci dan makna, skor pemeringkatan ulang, dan posisinya dalam dokumen.',
      keyword: 'Kata Kunci',
      semantic: 'Makna',
      relevance: 'Relevansi {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: tidak ditemukan',
      lines: 'Baris {{start}}–{{end}}',
      notExplained:
        'Detail peringkat hanya ditampilkan kepada orang yang mengelola ruang atau pengaturan pencarian.',
      query: 'Kata yang dicari',
      run: 'Cari',
      fused: 'Gabungan {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Diperingkat ulang {{score}}',
      notReranked: 'Tidak diberi peringkat ulang',
    },
    proposals: {
      listTitle: 'Usulan',
      statuses: {
        pending: 'Menunggu tinjauan',
        accepted: 'Diterima',
        rejected: 'Ditolak',
        withdrawn: 'Ditarik',
      },
      none: {
        pending: 'Tidak ada usulan yang menunggu tinjauan.',
        accepted: 'Belum ada usulan yang diterima.',
        rejected: 'Tidak ada usulan yang ditolak.',
      },
      about: 'Tentang “{{title}}”',
      clearAbout: 'Tampilkan semua usulan',
      onBehalf: '{{proposer}} atas nama {{person}}',
      overview: 'Ikhtisar',
      changes: 'Perubahan',
      staleTitle: 'Dokumen telah berubah sejak itu',
      decision: 'Keputusan',
      commentLabel: 'Komentar',
      pendingEntry: 'Menunggu tinjauan · {{count}}',
      kinds: {
        update: 'Perubahan',
        create: 'Dokumen baru',
        verify: 'Masih berlaku',
      },
      by: '{{proposer}} untuk {{person}}',
      from: 'Dari {{source}}',
      reason: 'Alasan',
      summary: 'Ringkasan',
      stale:
        'Dokumen telah berubah sejak usulan ini ditulis (v{{base}} → v{{current}}). Jika diterima, seluruh isi usulan menggantikan versi saat ini.',
      diffProposed: 'Usulan perubahan (v{{base}} → usulan)',
      diffCurrent: 'Dibandingkan versi saat ini (v{{current}} → usulan)',
      newContent: 'Konten yang diusulkan',
      newFile: 'File yang diusulkan',
      replacementFile: 'Pengganti versi {{base}}',
      fileNote: 'Teksnya diekstraksi setelah diterima.',
      verifyNote:
        'Isi dokumen tidak berubah; dokumen ditandai terverifikasi per hari ini.',
      accept: 'Terima',
      acceptAnyway: 'Tetap terima',
      reject: 'Tolak',
      comment: 'Komentar (opsional)',
      accepted: 'Diterima.',
      rejected: 'Ditolak.',
      decided: '{{outcome}} oleh {{name}}',
      open: 'Buka',
      readOnly: 'Orang yang boleh mengedit pengetahuan ini yang memutuskan.',
    },
    breadcrumb: 'Lokasi dokumen',
  },
  errors: {
    DOC_NOT_FOUND: 'Dokumen tidak ditemukan.',
    VERSION_NOT_FOUND: 'Versi tidak ditemukan.',
    PROPOSAL_NOT_FOUND: 'Usulan tidak ditemukan.',
    FILE_NOT_FOUND: 'Berkas tidak ditemukan.',
    SPACE_NOT_FOUND: 'Ruang tidak ditemukan.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Usulan Anda sebelumnya untuk dokumen ini masih menunggu dan harus diputuskan lebih dulu.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Perubahan yang sama pernah ditolak; usulkan perubahan lain.',
    EMPTY_CONTENT: 'Konten yang diusulkan kosong.',
    INVALID_REASON: 'Jelaskan alasan perubahan (maksimal 500 karakter).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Seseorang telah menyimpan versi yang lebih baru; muat ulang dan terapkan kembali perubahan Anda.',
    KNOWLEDGE_SLUG_TAKEN:
      'Dokumen lain di ruang ini sudah memakai slug tersebut.',
    KNOWLEDGE_HAS_CHILDREN:
      'Arsipkan atau pindahkan subdokumennya terlebih dahulu.',
    KNOWLEDGE_ARCHIVED: 'Dokumen ini diarsipkan; pulihkan terlebih dahulu.',
    KNOWLEDGE_DEPTH_EXCEEDED:
      'Kedalaman hierarki dokumen maksimal empat tingkat.',
    KNOWLEDGE_INVALID_MOVE:
      'Dokumen tidak dapat dipindahkan ke bawah dirinya sendiri atau subdokumennya.',
    KNOWLEDGE_PROPOSAL_STALE: 'Dokumen telah berubah sejak usulan ditulis.',
    KNOWLEDGE_PROPOSAL_DECIDED: 'Usulan ini sudah diputuskan.',
    INVALID_SLUG:
      'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.',
    INVALID_TITLE: 'Judul diperlukan (maksimal 200 karakter).',
    FILE_TOO_LARGE: 'Filenya terlalu besar.',
    FILES_UNAVAILABLE: 'Aplikasi ini tidak menyimpan file.',
    INVALID_FILE: 'Kirim satu file.',
    INVALID_PARENT: 'Tidak ada yang dapat ditempatkan di bawah file.',
    KNOWLEDGE_NOT_FAILED:
      'Hanya file yang ekstraksinya gagal yang dapat diekstraksi ulang.',
    INVALID_CONTENT: 'Teks terlalu panjang (maksimal 200.000 karakter).',
    INVALID_SUMMARY: 'Ringkasan terlalu panjang (maksimal 300 karakter).',
    INVALID_NOTE: 'Catatan perubahan terlalu panjang (maksimal 500 karakter).',
    INVALID_COMMENT: 'Komentar terlalu panjang (maksimal 1.000 karakter).',
    INVALID_CHUNKING:
      'Pilih kedalaman judul 1 sampai 3 dan panjang 200 sampai 8.000 karakter; panjang target tidak boleh melebihi batas.',
    UNSUPPORTED_CONTENT_TYPE:
      'File tidak dapat dibaca. Pilih kembali file tersebut dan coba lagi.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'Pencarian semantik tidak tersedia. Periksa pengaturan indeks.',
    INDEXING_DISABLED: 'Pengindeksan dinonaktifkan.',
    INDEXING_UNAVAILABLE:
      'Pengindeksan tidak tersedia. Periksa pengaturan indeks.',
    INDEXING_JOBS_UNAVAILABLE:
      'Tugas latar belakang tidak tersedia, sehingga pengindeksan tidak dapat berjalan.',
  },
  ui: {
    nav: {
      knowledge: 'Pengetahuan',
    },
  },
  common: {
    forbidden: 'Anda tidak mempunyai izin untuk melakukan ini.',
    requestFailed: 'Permintaan gagal. Silakan coba lagi.',
  },
};

export default idID;
