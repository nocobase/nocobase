import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugin',
    pluginsDescription:
      'Plugin yang digunakan aplikasi ini, versinya, dan cara mengaktifkan yang lain.',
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
    refresh: 'Segarkan',
    refreshing: 'Menyegarkan…',
    empty: 'Tidak ada plugin yang cocok.',
  },
  filters: {
    label: 'Tampilkan',
    all: 'Semua {{count}}',
    enabled: 'Aktif {{count}}',
    disabled: 'Belum aktif {{count}}',
    attention: 'Perlu perhatian {{count}}',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Versi',
    status: 'Status',
    actions: 'Tindakan',
  },
  groups: {
    enabled: 'Aktif {{count}}',
    disabled: 'Belum aktif {{count}}',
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
  },
  commands: {
    referencesUnknown:
      'Deployment ini dibuat sebelum mencatat plugin mana yang diimpor kode aplikasi sendiri, jadi hal itu tidak bisa diperiksa di sini. Jika plugin unregister menolak di proyek sumber, perintah itu menyebutkan file yang perlu diubah lebih dulu.',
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
    noDependents:
      'Tidak ada plugin aktif yang bergantung padanya, jadi bisa dinonaktifkan sendiri.',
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
    empty: 'Tidak ada plugin',
    noResults: 'Tidak ada plugin yang cocok',
    forbidden: 'Anda tidak memiliki izin untuk melihat plugin',
    unauthenticated: 'Sesi Anda telah berakhir; masuk lagi',
    failed: 'Plugin tidak dapat dimuat',
  },
  pendingFeedback: {
    longWait:
      'Ini memakan waktu lebih lama dari biasanya. Anda dapat terus menunggu.',
    working: 'Memproses…',
  },
};

export default idID;
