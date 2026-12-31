import type { LocaleResource } from '@nocobase/i18n';

import auditLabels from '../../locales/id-ID.js';
import type enUS from './en-US.js';

const resource: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Kunci API akan kedaluwarsa',
    idle: 'Kunci API tidak aktif',
    expiring: 'Kunci akan segera kedaluwarsa.',
    disabling: 'Kunci yang tidak aktif akan segera dinonaktifkan.',
    owner: 'Pemilik kunci.',
    rule: 'Pemilik selalu menerima pengingat dalam aplikasi.',
    language: 'Menggunakan bahasa pilihan pemilik.',
    name: 'Nama kunci',
    date: 'Tanggal kedaluwarsa',
    disable: 'Tanggal penonaktifan',
  },
  navigation: {
    personal: 'Kunci API pribadi',
    system: 'Kunci API',
  },
  permissions: {
    apiKeys: 'Kunci API',
    personalApiKeys: 'Kunci API pribadi',
    read: 'Lihat kunci',
    readDescription: 'Lihat kunci sistem, kunci anggota, dan aturan kunci',
    manage: 'Kelola kunci',
    manageDescription:
      'Kelola kunci sistem, cabut kunci anggota, dan edit aturan',
    create: 'Buat kunci pribadi',
    createDescription:
      'Izinkan anggota membuat kunci API pribadi mereka sendiri',
  },
  templates: {
    readOnly: 'Hanya-baca',
  },
  common: {
    sameAsMe: 'Sama seperti saya',
    custom: 'Khusus',
    never: 'Tidak pernah kedaluwarsa',
    neverUsed: 'Belum pernah digunakan',
    expired: 'Kedaluwarsa',
    disabled: 'Nonaktif',
    daysLeft_one: 'Tersisa {{count}} hari',
    daysLeft_other: 'Tersisa {{count}} hari',
    expiresSoon_one: 'Kedaluwarsa dalam {{count}} hari',
    expiresSoon_other: 'Kedaluwarsa dalam {{count}} hari',
    createdOn: 'Dibuat pada {{date}}',
    permissionsCount_one: '{{count}} izin',
    permissionsCount_other: '{{count}} izin',
    objectsCount_one: 'pada {{count}} objek',
    objectsCount_other: 'pada {{count}} objek',
    recordsLimited_one: '{{count}} catatan dipilih',
    recordsLimited_other: '{{count}} catatan dipilih',
    cancel: 'Batal',
    done: 'Selesai',
    copy: 'Salin',
    copied: 'Disalin',
    copyFailed: 'Gagal menyalin. Pilih teksnya lalu salin sendiri.',
    loadFailed: 'Gagal memuat. Coba lagi.',
    retry: 'Coba lagi',
    notFound: 'Kunci ini tidak ada atau bukan milik Anda.',
    signedOut: 'Sesi berakhir',
    signedOutHint: 'Masuk lagi untuk melihat kunci ini.',
    forbidden: 'Akses ditolak',
    forbiddenHint:
      'Anda tidak memiliki izin untuk melihat kunci ini. Hubungi administrator.',
  },
  personal: {
    title: 'Kunci API pribadi',
    description:
      'Kunci pribadi bertindak atas nama Anda dengan izin yang tidak melebihi izin Anda. Kunci berhenti berfungsi saat Anda keluar dari tim atau akun Anda dinonaktifkan. Untuk integrasi jangka panjang, gunakan kunci sistem.',
    myKeys: 'Kunci pribadi',
    count_one: '{{count}} kunci',
    count_other: '{{count}} kunci',
    newKey: 'Kunci pribadi baru',
    empty: 'Anda belum memiliki kunci API',
    emptyCannotCreate: 'Peran Anda tidak mengizinkan pembuatannya.',
    cannotCreate:
      'Peran Anda tidak mengizinkan pembuatan kunci. Anda tetap dapat melihat dan mencabut kunci yang sudah ada.',
    columns: {
      name: 'Nama',
      scope: 'Yang dapat dilakukan',
      expiry: 'Masa berlaku',
      lastUsed: 'Terakhir digunakan',
    },
    rotate: 'Rotasi',
    revoke: 'Cabut',
    open: 'Buka',
    reminderSameAsMe:
      '“{{name}}” — Siapa pun yang memiliki kunci ini dapat memanggil API dengan seluruh izin Anda saat ini dan di masa mendatang, tetapi tidak dapat menggunakannya untuk masuk atau mengelola akun Anda. Cabut kunci jika tidak diperlukan lagi.',
    reminderIdle:
      '“{{name}}” tidak digunakan selama {{days}} hari. Cabut jika tidak diperlukan lagi.',
    revokeTitle: 'Cabut “{{name}}”?',
    revokeDescription:
      'Semua yang memakai kunci ini langsung berhenti berfungsi. Tindakan ini tidak dapat dibatalkan.',
    revoked: 'Kunci dicabut',
    revokeFailed: 'Gagal mencabut kunci.',
    rotateTitle: 'Rotasi “{{name}}”?',
    rotateDescription:
      'Nilai lama langsung tidak berlaku. Nama dan izin tetap sama. Masa berlaku dihitung ulang sejak penggantian dan dapat menjadi lebih pendek karena batas yang berlaku saat ini.',
    rotateFailed: 'Gagal merotasi kunci.',
    rotated: 'Nilai baru untuk “{{name}}”',
    emptyHint:
      'Buat satu untuk memanggil API sebagai diri Anda dari skrip atau alat.',
  },
  system: {
    title: 'Kunci API',
    refresh: 'Muat ulang',
    description:
      'Kelola kunci sistem, tinjau kunci anggota, dan atur aturan kunci. Untuk panggilan Anda sendiri, gunakan kunci API pribadi.',
    descriptionWithLink:
      'Kelola kunci sistem, tinjau kunci anggota, dan atur aturan kunci. Untuk panggilan Anda sendiri, gunakan {{link}}.',
    tabs: {
      system: 'Kunci sistem',
    },
    personalKeys: 'Kunci API pribadi',
    more: 'Tindakan lain',
    memberReview: 'Tinjau kunci anggota',
    keyRules: 'Aturan kunci',
    newKey: 'Kunci sistem baru',
    search: 'Cari kunci',
    clearSearch: 'Hapus pencarian',
    empty: 'Belum ada kunci sistem',
    columns: {
      status: 'Status',
    },
    ownedBy: 'Penanggung jawab: {{name}}',
    noOwner: 'Tanpa penanggung jawab',
    managedTag: 'Dikelola · {{title}}',
    statusEnabled: 'Aktif',
    enable: 'Aktifkan',
    disable: 'Nonaktifkan',
    enabled: 'Kunci diaktifkan',
    disabled: 'Kunci dinonaktifkan',
    delete: 'Hapus',
    deleted: 'Kunci dihapus',
    failed: 'Gagal menyimpan perubahan.',
    disableTitle: 'Nonaktifkan “{{name}}”?',
    disableDescription:
      'Panggilan dengan kunci ini langsung gagal sampai diaktifkan lagi. Izin dan riwayat perubahannya tetap disimpan.',
    disableManaged:
      'Panggilan dengan kunci ini langsung gagal, dan {{title}} akan diberi tahu bahwa kunci dinonaktifkan.',
    deleteTitle: 'Hapus “{{name}}”?',
    deleteDescription:
      'Kunci, akun layanannya, dan izinnya akan dihapus. Semua yang memakainya berhenti berfungsi. Tindakan ini tidak dapat dibatalkan.',
    deleteManaged:
      'Kunci, akun layanannya, dan izinnya akan dihapus, dan {{title}} akan diberi tahu. Tindakan ini tidak dapat dibatalkan.',
    create: {
      title: 'Kunci sistem baru',
      breadcrumb: 'Kunci sistem baru',
      namePlaceholder: 'Contoh: sinkronisasi ERP',
      descriptionPlaceholder: 'Opsional: apa yang memakainya dan untuk apa',
      owner: 'Penanggung jawab',
      ownerHint:
        'Menerima pengingat kedaluwarsa dan notifikasi tentang kunci. Kunci tidak bertindak atas namanya dan tetap berfungsi jika ia keluar.',
      expiryHint:
        'Rotasi sebelum kedaluwarsa; rotasi mempertahankan identitas dan izinnya.',
      dataRules:
        'Pilihannya semua catatan atau catatan yang dipilih: kunci sistem bukan anggota, jadi “milik saya” dan catatan lain yang bergantung pada seseorang tidak berlaku. Aturan pembatasan tetap berlaku.',
    },
    created: {
      title: 'Kunci sistem dibuat',
      identity: 'Akun layanannya sendiri',
    },
    detail: {
      breadcrumb: 'Kunci sistem',
      edit: 'Edit',
      check: 'Pemeriksaan izin',
      permissions: 'Izin',
      activity: 'Riwayat perubahan',
      save: 'Simpan',
      saved: 'Izin disimpan',
      discard: 'Buang perubahan',
      saveHint:
        'Perubahan langsung berlaku setelah disimpan. Izin sebelum dan sesudahnya dapat dilihat di Riwayat perubahan.',
      managed:
        'Dikelola oleh {{title}}: izin dan rotasinya diubah di sana. Di sini Anda dapat melihat, menonaktifkan, atau menghapusnya.',
      rotateDescription:
        'Kunci mendapat nilai baru dan nilai lama langsung berhenti berfungsi. Identitas, nama, izin, dan riwayat perubahannya tetap sama.',
    },
    activity: {
      create: 'Dibuat',
      update: 'Diedit',
      permissions: 'Izin diubah',
      rotate: 'Dirotasi',
      disable: 'Dinonaktifkan',
      enable: 'Diaktifkan',
      delete: 'Dihapus',
      adopt: 'Diimpor',
      system: 'Sistem',
      before: 'Sebelum',
      after: 'Sesudah',
      nothing: 'Tidak ada',
      showAll: 'Tampilkan semua perubahan',
      collapse: 'Ciutkan',
      more: '+{{count}} lagi',
      summary: '{{before}} sebelum · {{after}} sesudah',
      addedCount: '+{{count}} ditambahkan',
      removedCount: '−{{count}} dihapus',
      changedCount: '~{{count}} diubah',
      expiryDays_one: 'Kedaluwarsa dalam {{count}} hari',
      expiryDays_other: 'Kedaluwarsa dalam {{count}} hari',
      expiryNever: 'Tidak pernah kedaluwarsa',
      initialPermissions: 'Izin awal',
      nameChanged: 'Nama: {{before}} → {{after}}',
      descriptionChanged: 'Deskripsi: {{before}} → {{after}}',
      ownerAssigned: 'Penanggung jawab ditetapkan',
      ownerRemoved: 'Penanggung jawab dihapus',
      ownerReassigned: 'Penanggung jawab diganti',
      rotatedPrefix: 'Awalan kunci baru:',
      disabledIdle:
        'Dinonaktifkan otomatis setelah {{days}} hari tidak digunakan',
    },
    emptyHint:
      'Buat satu agar integrasi dapat memanggil API tanpa akun seseorang.',
  },
  members: {
    hint: 'Lihat ringkasan izin dan waktu terakhir digunakan untuk kunci pribadi semua anggota. Pengguna dengan izin pengelolaan dapat mencabut kunci. Rahasia kunci disembunyikan dan izinnya tidak dapat diubah.',
    inheritsMember: 'Mewarisi izin anggota',
    search: 'Cari kunci atau anggota',
    filter: 'Tampilkan',
    filters: {
      all: 'Semua',
      sameAsMember: 'Mewarisi izin anggota',
      idle: 'Tidak digunakan selama {{count}} hari',
    },
    reset: 'Atur ulang',
    columns: {
      member: 'Anggota',
    },
    empty: 'Belum ada kunci anggota',
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    revokeTitle: 'Cabut “{{name}}” milik {{member}}?',
    revokeDescription:
      'Semua yang memakai kunci ini langsung berhenti berfungsi, dan {{member}} tidak dapat memulihkannya. Tindakan ini tidak dapat dibatalkan.',
    revoked: 'Kunci dicabut',
    emptyHint:
      'Kunci pribadi yang dibuat anggota muncul di sini untuk ditinjau.',
  },
  rules: {
    newKeysOnly:
      'Aturan hanya berlaku untuk kunci yang dibuat atau dirotasi mulai sekarang; masa berlaku kunci yang ada tidak berubah.',
    whoMay: 'Buka Peran & izin',
    sameAsMe: {
      title: 'Izin kunci pribadi',
      description:
        'Jika aktif, anggota dapat membuat kunci pribadi dengan opsi “Sama seperti saya”. Siapa pun yang memiliki kunci tersebut dapat memanggil API dengan seluruh izin pemiliknya, tetapi tidak dapat menggunakannya untuk masuk atau mengelola akun. Jika nonaktif, izin setiap kunci pribadi baru harus dipilih.',
      allow: 'Izinkan anggota membuat kunci dengan semua izin mereka',
    },
    maxDays: {
      title: 'Masa berlaku maksimum kunci pribadi',
      description:
        'Kunci pribadi dengan izin yang dipilih tidak dapat berlaku lebih lama.',
    },
    defaultDays: {
      title: 'Masa berlaku bawaan kunci pribadi baru',
      description: 'Masa berlaku awal saat anggota membuat kunci.',
    },
    idle: {
      title: 'Nonaktifkan kunci yang tidak digunakan selama',
      description:
        'Berlaku untuk kunci pribadi dan kunci sistem yang dibuat atau dirotasi mulai sekarang; kunci sebelumnya mengikuti aturan lamanya. Penanggung jawab diberi tahu seminggu sebelumnya.',
      off: 'Nonaktif',
    },
    noLimit: 'Tanpa batas',
    readOnly:
      'Hanya pengguna yang mengelola kunci sistem yang dapat mengubah aturan.',
    saved: 'Aturan disimpan',
    restored: 'Aturan dipulihkan',
    failed: 'Gagal menyimpan aturan.',
    allowed: 'diizinkan',
    notAllowed: 'tidak diizinkan',
    sourceLabel: 'Sumber:',
    source: {
      default: 'Bawaan',
      config: 'config.yml',
      environment: 'Variabel lingkungan',
      store: 'Disimpan di sini',
      code: 'Kode aplikasi',
    },
    reason: {
      environment: 'Ubah {{name}} untuk mengubah aturan ini.',
      locked: 'Dikunci oleh deployment (config.locked).',
      notWritable: 'Ditetapkan oleh deployment; ubah di config.yml.',
    },
    restoreConfig: 'Pulihkan nilai config.yml ({{value}})',
    restoreDefault: 'Pulihkan nilai bawaan ({{value}})',
    storeDisabled:
      'Aplikasi ini tidak menyimpan pengaturan saat berjalan (config.store.type: none). Ubah aturan di config.yml atau variabel lingkungan API_KEYS_*, lalu mulai ulang.',
    shadowed:
      'Tersimpan, tetapi variabel lingkungan tetap menentukan nilai yang dipakai: {{names}}.',
    errors: {
      conflict:
        'Orang lain mengubah pengaturan lebih dulu. Aturan terbaru sudah dimuat; periksa lalu simpan lagi.',
      conflictPending:
        'Orang lain mengubah pengaturan lebih dulu dan server ini belum memuat perubahannya. Perubahan Anda tetap ada; coba simpan lagi sebentar lagi.',
      readOnly: 'Aplikasi ini tidak dapat menyimpan aturan saat berjalan.',
      locked: 'Deployment mengunci aturan yang Anda ubah.',
      invalid: 'Ada aturan di luar rentang. Periksa nilainya lalu simpan lagi.',
      forbidden: 'Anda tidak boleh mengubah aturan.',
      failed: 'Gagal menyimpan aturan.',
    },
    leave: {
      title: 'Buang perubahan yang belum disimpan?',
      description: 'Perubahan Anda pada aturan kunci belum disimpan.',
      keep: 'Lanjutkan mengedit',
      discard: 'Buang perubahan',
    },
  },
  check: {
    systemKey: 'Kunci sistem',
    personalKey: 'Kunci pribadi',
    systemIdentity: 'Kunci sistem',
    search: 'Cari',
    change: 'Ganti',
    none: 'Tidak ada hasil',
    loadMore: 'Muat lebih banyak ({{shown}} dari {{total}})',
    loading: 'Memuat…',
  },
  create: {
    title: 'Kunci pribadi baru',
    breadcrumb: 'Kunci pribadi baru',
    name: 'Nama',
    namePlaceholder: 'Contoh: sinkronisasi laporan',
    description: 'Deskripsi',
    descriptionPlaceholder: 'Opsional: mesin atau pipeline yang memakainya',
    scope: 'Izin',
    custom: 'Khusus (disarankan)',
    customHint:
      'Pilih dari izin Anda saat ini; izin tidak dapat diubah setelah kunci dibuat. Tindakan sensitif dan berisiko tinggi harus Anda pilih sendiri.',
    sameAsMe: 'Sama seperti saya',
    highRisk: 'Risiko tinggi',
    sameAsMeHint:
      'Melalui API, kunci dapat melakukan semua yang diizinkan peran Anda, dan izinnya mengikuti perubahan peran Anda.',
    sameAsMeKeeps:
      'Mencakup semua tindakan API yang diizinkan peran Anda, termasuk yang sensitif dan berisiko tinggi. Semua aturan data Anda juga berlaku.',
    sameAsMeNever:
      'Tidak mencakup akses halaman atau persetujuan kode perangkat di browser.',
    sameAsMeOff:
      'Dinonaktifkan oleh administrator: izin setiap kunci pribadi harus dipilih. Hubungi administrator jika Anda memerlukan opsi ini.',
    sameAsMeOffManager:
      'Dinonaktifkan: izin setiap kunci pribadi harus dipilih. Untuk mengaktifkannya, buka Pengaturan sistem → Kunci API → Aturan kunci, lalu aktifkan “Izinkan anggota membuat kunci dengan semua izin mereka”.',
    goToKeyRules: 'Buka Aturan kunci',
    sameAsMeWarning:
      'Siapa pun yang memiliki kunci ini dapat memanggil API dengan seluruh izin Anda saat ini dan di masa mendatang, tetapi tidak dapat menggunakannya untuk masuk atau mengelola akun Anda. Gunakan hanya dalam skrip tepercaya di perangkat Anda sendiri.',
    expiry: 'Kedaluwarsa dalam',
    days_one: '{{count}} hari',
    days_other: '{{count}} hari',
    never: 'Tidak pernah kedaluwarsa',
    neverDiscouraged: 'Kunci yang tidak pernah kedaluwarsa tidak disarankan.',
    maxDays_one: 'Administrator mengizinkan maksimal {{count}} hari.',
    maxDays_other: 'Administrator mengizinkan maksimal {{count}} hari.',
    template: 'Mulai dari templat…',
    quick: 'Pengaturan cepat',
    everything: 'Semua yang dapat saya lakukan',
    readOnly: 'Hanya-baca',
    clear: 'Kosongkan',
    dataRules:
      'Catatan yang dapat dilihat kunci juga bergantung pada aturan data (akses bawaan, aturan berbagi, dan aturan pembatasan), persis seperti Anda.',
    records: 'Catatan:',
    allRecords: 'Semua',
    selectedRecords_one: '{{count}} dipilih',
    selectedRecords_other: '{{count}} dipilih',
    noneSelected: 'Belum ada yang dipilih',
    pickRecords: 'Batasi ke catatan tertentu',
    moreRecords: 'Tampilkan lebih banyak',
    searchRecords: 'Cari',
    noRecords: 'Tidak ada catatan yang dapat Anda pilih',
    useAll: 'Semua catatan',
    nothingSelected: 'Pilih minimal satu izin.',
    pickRequired: 'Pilih catatan untuk {{name}}.',
    submit: 'Buat kunci',
    submitting: 'Membuat…',
    failed: 'Gagal membuat kunci.',
    errors: {
      API_KEY_CREATION_FORBIDDEN:
        'Peran Anda tidak mengizinkan pembuatan kunci.',
      SAME_AS_ME_DISABLED:
        'Kunci dengan izin yang sama seperti Anda dinonaktifkan. Pilih apa yang boleh dilakukan kunci ini.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'Kunci ini akan dapat melakukan lebih dari yang dapat Anda lakukan sekarang. Muat ulang halaman lalu pilih lagi.',
      KEY_ACTION_HUMAN_ONLY:
        'Salah satu tindakan ini hanya boleh dilakukan oleh pengguna.',
      EXPIRY_REQUIRED: 'Pilih kapan kunci kedaluwarsa.',
      INVALID_EXPIRY: 'Pilih masa berlaku yang diizinkan administrator.',
      NAME_REQUIRED: 'Masukkan nama.',
      INVALID_NAME: 'Nama kunci maksimal 100 karakter.',
      EMPTY_SCOPE: 'Pilih minimal satu izin.',
      SYSTEM_KEY_SCOPE:
        'Kunci sistem tidak mewakili anggota mana pun: berikan semua catatan atau catatan yang dipilih, bukan catatan yang bergantung pada seseorang.',
      INVALID_OWNER: 'Pilih anggota aktif sebagai penanggung jawab.',
      SYSTEM_KEY_MANAGED:
        'Kunci ini dikelola di tempat lain: ubah izinnya dan rotasi di sana.',
    },
  },
  created: {
    title: 'Kunci dibuat',
    onceOnly:
      'Kunci hanya ditampilkan sekali ini. Salin sekarang: setelah Anda keluar dari halaman ini, kunci tidak dapat dilihat lagi, hanya dapat dirotasi.',
    secret: 'Kunci',
    name: 'Nama',
    identity: 'Bertindak sebagai',
    you: 'Anda ({{name}})',
    expires: 'Masa berlaku',
    example: 'Coba',
    done: 'Sudah saya simpan',
  },
  detail: {
    breadcrumb: 'Kunci',
    key: 'Kunci',
    expires: 'Masa berlaku',
    lastUsed: 'Terakhir digunakan',
    description: 'Deskripsi',
    what: 'Yang dapat dilakukan',
    sameAsMe:
      'Kunci ini dapat melakukan semua tindakan API yang diizinkan peran Anda, termasuk yang sensitif dan berisiko tinggi serta izin yang Anda terima nanti, dengan aturan data yang sama seperti Anda. Kunci ini tidak mencakup akses halaman atau persetujuan kode perangkat di browser.',
    lapsed_one:
      '{{count}} izin tidak lagi berlaku karena Anda sudah tidak memilikinya. Izin tersebut akan aktif kembali saat Anda memperolehnya lagi.',
    lapsed_other:
      '{{count}} izin tidak lagi berlaku karena Anda sudah tidak memilikinya. Izin tersebut akan aktif kembali saat Anda memperolehnya lagi.',
    fixed:
      'Izin kunci pribadi tidak dapat diubah. Untuk memberi izin lebih, buat kunci baru lalu cabut yang ini.',
    records: 'Catatan: {{records}}',
  },
};

export default resource;
