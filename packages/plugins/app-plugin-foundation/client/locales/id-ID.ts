import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugin',
    pluginsDescription:
      'Plugin yang digunakan aplikasi ini, versinya, dan cara mengaktifkan yang lain.',
    edition: 'Edisi dan dukungan',
    editionDescription:
      'Lihat edisi yang sedang digunakan dan fitur lanjutan edisi komersial, atau hubungi kami untuk dukungan lebih lanjut.',
  },
  editionSupport: {
    title: 'Edisi dan dukungan',
    description:
      'Lihat edisi yang sedang digunakan dan fitur lanjutan edisi komersial, atau hubungi kami untuk dukungan lebih lanjut.',
    current: {
      title: 'Edisi Komunitas',
      description:
        'Gratis, sumber terbuka, dan siap untuk produksi. Kode dan data tetap tersimpan di server Anda sendiri, termasuk jaringan tertutup.',
    },
    upgrade: {
      title: 'Tingkatkan ke edisi komersial',
      description:
        'Lisensi permanen sekali bayar tanpa biaya per pengguna atau per aplikasi. Tingkatkan aplikasi ini langsung tanpa kehilangan kode dan data yang ada.',
      portal: 'Tingkatkan di Customer Portal',
      pricing: 'Bandingkan edisi dan harga',
    },
    professional: {
      title: 'Edisi Profesional',
      description:
        'Untuk tim yang memerlukan persetujuan visual, login perusahaan, dan dukungan resmi.',
      includes: 'Semua fitur Komunitas, ditambah',
      features: {
        approvals:
          'Persetujuan Pro: perancang visual, pemungutan suara, pengalihan, dan delegasi',
        lifecycle:
          'Cabang bersyarat siklus hidup dan kolaborasi sub-alur induk-anak',
        sso: 'LDAP / Active Directory, serta integrasi Feishu, DingTalk, dan WeCom',
        databases: 'Basis data tambahan: Dameng, KingbaseES, dan OceanBase',
        studio:
          'Alur kerja multi-peran Studio, persetujuan penerapan, dan login perusahaan',
        support:
          'Satu layanan penerapan dan dukungan tiket privat (respons pertama dalam 12 jam)',
      },
    },
    enterprise: {
      title: 'Edisi Enterprise',
      description:
        'Untuk kolaborasi lintas tim, sistem bisnis penting, dan penyediaan bagi banyak pelanggan.',
      includes: 'Semua fitur Profesional, ditambah',
      features: {
        orgChart:
          'Garis pelaporan dan bagan organisasi, dengan impor Excel dan catatan perubahan',
        audit:
          'Log audit tingkat basis data dengan perbandingan perubahan, ekspor, dan retensi',
        architecture:
          'Multi-portal, ruang kerja multi-aplikasi, dan arsitektur multi-penyewa',
        cluster:
          'Klaster ketersediaan tinggi (pemeriksaan kesiapan, Redis, dan RabbitMQ)',
        studio:
          'Rencana kualitas Studio, regresi rilis otomatis, dan rilis lintas lingkungan',
        priority:
          '3 hari penerapan, pelatihan, dan implementasi, serta dukungan prioritas (respons dalam 4 jam)',
      },
    },
    contact: {
      title: 'Belum yakin edisi mana yang sesuai?',
      description:
        'Beri tahu kami sistem yang sedang dibangun, jumlah pengguna, dan rencana waktu peluncuran. Untuk pertanyaan seputar Edisi Komunitas, tanyakan di forum.',
      sales: 'Hubungi kami',
      forum: 'Forum komunitas',
    },
  },
  access: {
    section: 'Sistem',
    settings: { plugins: 'Plugin' },
    actions: { read: 'Lihat' },
  },
  page: {
    title: 'Plugin',
    description:
      'Plugin yang digunakan aplikasi ini. Mengaktifkan atau menonaktifkan plugin mengubah kode aplikasi dan baru berlaku setelah dimulai ulang, jadi halaman ini memberikan perintah yang perlu dijalankan, bukan sakelar.',
    deployed:
      'Untuk mengaktifkan plugin, daftarkan plugin di proyek sumber lalu deploy ulang aplikasi.',
    attention_one:
      '{{count}} plugin perlu perhatian dan ditampilkan paling atas.',
    attention_other:
      '{{count}} plugin perlu perhatian dan ditampilkan paling atas.',
    search: 'Cari berdasarkan nama atau paket',
    refresh: 'Muat ulang',
    empty: 'Tidak ada plugin yang cocok',
    loadFailed: 'Plugin tidak dapat dimuat',
    noPlugins: 'Tidak ada plugin',
    noPluginsHint: 'Plugin yang terdaftar di aplikasi ini muncul di sini.',
  },
  filters: {
    label: 'Tampilkan',
    all: 'Semua',
    enabled: 'Aktif',
    disabled: 'Belum aktif',
    attention: 'Perlu perhatian',
    reset: 'Atur ulang',
  },
  source: {
    label: 'Sumber',
    all: 'Semua sumber',
    official: 'Resmi',
    custom: 'Kustom',
    'third-party': 'Pihak ketiga',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Versi',
    status: 'Status',
    actions: 'Tindakan',
  },
  status: {
    enabled: 'Aktif',
    skillsOnly: 'Aktif · Hanya Skill',
    enabledAttention: 'Aktif · Perlu perhatian',
    disabled: 'Belum aktif',
    preinstalled: 'Belum aktif · Sudah terpasang',
    disabledAttention: 'Belum aktif · Perlu perhatian',
    unknown: 'Tidak dapat dipastikan · Build ulang',
    loading: 'Memuat',
    refreshing: 'Menyegarkan',
  },
  edition: {
    pro: 'Profesional',
    enterprise: 'Enterprise',
  },
  policy: {
    deprecated: 'Usang',
  },
  reasons: {
    partialData:
      'Baru aktif sebagian: data dan API-nya tidak terdaftar sehingga tidak ada yang disediakannya termuat. Jalankan perintah perbaikan untuk memperbaikinya.',
    partialPages:
      'Baru aktif sebagian: halamannya tidak terdaftar sehingga tidak muncul. Jalankan perintah perbaikan untuk memperbaikinya.',
    partialCli:
      'Baru aktif sebagian: perintah pnpm nocobase miliknya tidak ada. Jalankan perintah perbaikan untuk memperbaikinya.',
    devDependency:
      'Aktif, tetapi tidak ikut saat aplikasi di-deploy, sehingga aplikasi produksi tidak memilikinya. Jalankan perintah perbaikan untuk memperbaikinya.',
    notDeclared:
      'Aktif, tetapi package.json aplikasi tidak mendeklarasikannya. Jalankan perintah perbaikan untuk mendeklarasikannya lagi.',
    missingRequires_one: '“{{title}}” memerlukan {{names}}, yang belum aktif.',
    missingRequires_other:
      '“{{title}}” memerlukan {{names}}, yang belum aktif.',
    other:
      'Belum terpasang sepenuhnya di aplikasi ini. Jalankan lagi perintah aktivasi untuk memperbaikinya.',
    requiresFirst_one:
      'Aktifkan dulu: {{names}} (sudah termasuk dalam perintah aktivasi)',
    requiresFirst_other:
      'Aktifkan dulu: {{names}} (sudah termasuk dalam perintah aktivasi)',
    unknown:
      'Aplikasi ini dibangun sebelum proses build mencatat plugin baris perintah yang didaftarkannya, jadi di sini tidak dapat dipastikan apakah plugin ini aktif. Jalankan pnpm build lagi lalu deploy ulang untuk melihatnya.',
  },
  actions: {
    commands: 'Perintah',
    commandsFor: 'Perintah untuk {{title}}',
    enable: 'Cara mengaktifkan',
    enableFor: 'Cara mengaktifkan {{title}}',
    close: 'Tutup',
    done: 'Selesai',
  },
  commands: {
    title: 'Perintah untuk {{title}}',
    description:
      'Jalankan setiap perintah satu per satu di direktori kode aplikasi, lalu mulai ulang aplikasi; untuk aplikasi produksi, build dan deploy lagi.',
    fixTitle: 'Perbaiki',
    fix: 'Mendaftarkannya lagi di semua tempat yang semestinya, sehingga yang perlu perhatian diperbaiki.',
    updateTitle: 'Perbarui',
    update: 'Memperbaruinya ke versi terbaru.',
    disableTitle: 'Nonaktifkan',
    unregister:
      'Menonaktifkannya dan menyimpannya sebagai dependensi pengembangan; datanya tetap disimpan.',
    blockedByDependents_one:
      'Tidak dapat dinonaktifkan sendiri: {{names}} bergantung padanya. Nonaktifkan dengan urutan ini: {{order}}.',
    blockedByDependents_other:
      'Tidak dapat dinonaktifkan sendiri: {{names}} bergantung padanya. Nonaktifkan dengan urutan ini: {{order}}.',
    blockedByCode_one:
      'Belum dapat dinonaktifkan: kode aplikasi sendiri mengimpornya di {{files}}. Hapus impor tersebut terlebih dahulu.',
    blockedByCode_other:
      'Belum dapat dinonaktifkan: kode aplikasi sendiri mengimpornya di {{files}}. Hapus impor-impor tersebut terlebih dahulu.',
    restoreDependency:
      'Deklarasinya tidak ada di package.json aplikasi. Jalankan perintah perbaikan, atau tambahkan kembali {{packageName}} ke dependencies, sebelum menonaktifkannya.',
    optionalDependents_one:
      '{{names}} menggunakannya secara opsional. Tetap berjalan tanpanya, tetapi kehilangan fitur yang memerlukannya.',
    optionalDependents_other:
      '{{names}} menggunakannya secara opsional. Tetap berjalan tanpanya, tetapi kehilangan fitur yang memerlukannya.',
  },
  enable: {
    title: 'Aktifkan {{title}}',
    description: 'Jalankan di direktori kode aplikasi:',
    requires_one:
      '{{title}} memerlukan {{names}}, yang juga belum aktif; perintahnya mengaktifkannya terlebih dahulu.',
    requires_other:
      '{{title}} memerlukan {{names}}, yang juga belum aktif; perintahnya mengaktifkannya terlebih dahulu.',
    optional_one:
      '{{names}} bersifat opsional: {{title}} tetap berjalan tanpanya dan menggunakannya untuk fitur tambahan setelah diaktifkan. Perintahnya tidak menyertakannya.',
    optional_other:
      '{{names}} bersifat opsional: {{title}} tetap berjalan tanpanya dan menggunakannya untuk fitur tambahan setelah diaktifkan. Perintahnya tidak menyertakannya.',
    development:
      'Pengembangan lokal: mulai ulang pnpm dev setelah menjalankannya, lalu muat ulang halaman ini untuk melihatnya aktif.',
    live: 'Aplikasi produksi: commit perubahan, jalankan pnpm build --tar, lalu tingkatkan dengan installer.',
    data: 'Saat pertama kali dijalankan, tabelnya dibuat. Menonaktifkannya nanti dengan plugin unregister tetap menyimpan datanya.',
  },
  dialog: {
    copy: 'Salin',
    copied: 'Disalin',
    copyLine: 'Salin {{line}}',
    copiedLine: '{{line}} disalin',
    copyFailed: 'Gagal menyalin; pilih perintahnya lalu salin.',
    close: 'Mengerti',
  },
  listFeedback: {
    clear: 'Hapus filter',
    loading: 'Memuat plugin',
    refreshFailed:
      'Gagal menyegarkan; menampilkan plugin yang dimuat sebelumnya',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    signIn: 'Masuk',
    forbidden: 'Anda tidak memiliki izin untuk melihat plugin',
    unauthenticated: 'Sesi Anda telah berakhir; masuk lagi',
  },
  pendingFeedback: {
    longWait:
      'Ini memakan waktu lebih lama dari biasanya. Anda dapat terus menunggu.',
    working: 'Memproses…',
  },
};

export default idID;
