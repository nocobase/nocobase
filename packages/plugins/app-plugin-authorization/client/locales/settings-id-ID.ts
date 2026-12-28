import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Peran & izin',
  refresh: 'Muat ulang',
  permissionManagementDescription:
    'Atur apa yang dapat dibuka dan dilakukan setiap peran, serta data yang dapat dilihatnya.',
  rolesDescription:
    'Pilih halaman dan tindakan yang dapat diakses setiap peran.',
  createRoleAction: 'Buat',
  deleteRole: 'Hapus peran',
  deleteRoleHint:
    'Hapus peran “{{name}}”? Anggota akan kehilangan izin yang hanya diberikan oleh peran ini.',
  roleKeyHint: 'Pengenal peran tidak dapat diubah setelah dibuat.',
  editRole: 'Edit peran',
  dataRules: 'Aturan data',
  chooseRecords: 'Pilih catatan tertentu',
  recordsRequired: 'Pilih minimal satu catatan.',
  noRecords: 'Tidak ada catatan yang tersedia',
  moreRecords: 'Muat lebih banyak catatan',
  wideDefault:
    'Akses bawaan untuk {{name}} mencakup semua catatan. Cakupan peran yang lebih sempit tidak dapat menguranginya. Gunakan aturan pembatasan untuk membatasinya.',
  wideRoleDefault:
    'Akses bawaan mencakup semua catatan untuk tindakan ini. Cakupan peran yang lebih sempit tidak dapat menguranginya.',
  dataRulesDescription:
    'Akses bawaan, cakupan peran, dan aturan berbagi digabungkan, lalu catatan yang dibatasi dikecualikan. Setiap tindakan tetap memerlukan izinnya sendiri.',
  noDataRules: 'Tidak ada aturan data yang terpasang di aplikasi ini',
  listChanged: 'Daftar telah berubah. Coba lagi.',
  defaultAccess: {
    title: 'Akses bawaan',
    scopeHint:
      'Siapa pun yang diizinkan melakukan suatu tindakan juga dapat mengakses catatan yang dipilih untuknya di sini.',
    kindBusiness: 'operasi bisnis',
    kindTable: 'tabel data',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Dibuat dari nama aturan. Anda dapat mengubahnya.',
    keyFromResource: 'Dibuat dari objek bisnis. Anda dapat mengubahnya.',
    noResourcesShort: 'Tidak ada objek yang dapat diatur',
    scopeInvalid:
      'Pilih cakupan data yang valid atau lengkapi kondisi filternya.',
    deleteChanged:
      'Aturan ini telah diubah atau dihapus. Daftar sudah dimuat ulang; periksa sebelum menghapus.',
    filterDescription:
      'Terapkan kondisi ke aturan ini, lalu simpan aturan agar berlaku.',
    fieldLabels: {
      name: 'Nama',
      id: 'ID',
    },
    delete: 'Hapus',
    description:
      'Menambah akses data bagi pengguna yang memiliki izin tindakan, digabungkan dengan cakupan dari peran dan tetap tunduk pada aturan pembatasan.',
    new: 'Cakupan bawaan baru',
    edit: 'Detail cakupan bawaan',
    resource: 'Objek bisnis',
    chooseResource: 'Pilih objek bisnis',
    scopesAfterResource:
      'Pilih objek bisnis untuk mengatur cakupan data setiap tindakan.',
    action: 'Tindakan',
    scope: 'Cakupan data',
    scopes: 'Tindakan & cakupan data',
    none: 'Tanpa cakupan bawaan',
    all: 'Semua catatan',
    custom: 'Filter khusus',
    records: 'Catatan yang dipilih ({{count}})',
    retained: 'Pertahankan konfigurasi yang ada',
    search: 'Cari objek bisnis atau pengenal',
    noResources:
      'Semua objek bisnis yang tersedia sudah memiliki aturan bawaan, atau tidak ada objek terdaftar yang dapat diatur.',
    unsupported:
      'Aturan ini memuat konfigurasi yang tidak dikenali plugin saat ini. Konfigurasi tetap disimpan dan ditampilkan hanya-baca.',
    changed:
      'Aturan ini diubah atau dihapus saat Anda mengeditnya. Muat ulang sebelum menyimpan. Perubahan Anda belum disimpan.',
    duplicate:
      'Pengenal atau objek bisnis ini sudah memiliki aturan bawaan. Gunakan pengenal lain atau edit aturan yang ada.',
    invalid:
      'Konfigurasi tidak diterima. Periksa objek bisnis, tindakan, dan cakupan datanya.',
    keyRequired: 'Masukkan pengenal selain options, subjects, atau records.',
    resourceRequired: 'Pilih objek bisnis.',
    reload: 'Muat ulang aturan',
    saved: 'Cakupan bawaan “{{name}}” disimpan',
    deleted: 'Cakupan bawaan “{{name}}” dihapus',
    deleteTitle: 'Hapus cakupan bawaan “{{name}}”?',
    deleteHint:
      'Akses bawaan dari aturan ini akan dihapus. Izin dari peran dan aturan lain tetap berlaku. Tindakan ini tidak dapat dibatalkan.',
    back: 'Kembali ke cakupan bawaan',
    open: 'Lihat / edit',
    emptyTitle: 'Belum ada akses default',
    emptyHint:
      'Tambahkan agar semua orang dengan izin operasi dapat mengakses data yang Anda pilih.',
  },
  sharingRules: {
    title: 'Aturan berbagi',
    description:
      'Berikan catatan tertentu kepada orang tertentu, di luar yang diizinkan perannya. Aturan berbagi tidak pernah membagikan semua catatan.',
    new: 'Aturan berbagi baru',
    edit: 'Aturan berbagi',
    search: 'Cari aturan, objek, atau orang',
    rule: 'Aturan',
    sentenceHeader: 'Dalam satu kalimat',
    sentence: 'Bagikan {{resource}} ({{scopes}}) kepada {{subjects}}',
    none: 'Tidak dibagikan',
    nobody: 'belum ada orang',
    name: 'Nama aturan',
    namePlaceholder: 'Contoh: “Manajer penjualan melihat pelanggan tim”',
    scope: 'Catatan yang dibagikan',
    scopeHint:
      'Pilih tindakan yang akan dibagikan dan catatan untuk masing-masing. Biarkan tidak dibagikan jika tidak diperlukan.',
    subjects: 'Dibagikan kepada',
    subjectsRequired: 'Pilih minimal satu orang, peran, atau grup.',
    reason: 'Alasan (opsional)',
    reasonPlaceholder: 'Mengapa mereka memerlukan catatan ini',
    noResources: 'Tidak ada objek bisnis yang dapat dibagikan',
    saved: 'Aturan berbagi “{{name}}” disimpan',
    deleted: 'Aturan berbagi “{{name}}” dihapus',
    deleteTitle: 'Hapus aturan berbagi “{{name}}”?',
    deleteHint:
      'Orang yang tercantum akan kehilangan catatan yang dibagikan, kecuali peran atau aturan lain masih memberikannya. Tindakan ini tidak dapat dibatalkan.',
    changed:
      'Aturan ini diubah atau dihapus saat Anda mengeditnya. Muat ulang sebelum menyimpan. Perubahan Anda belum disimpan.',
    duplicate: 'Pengenal ini sudah dipakai. Gunakan pengenal lain.',
    emptyTitle: 'Belum ada aturan berbagi',
    emptyHint:
      'Tambahkan untuk memberi orang tertentu data yang tidak dicakup perannya.',
  },
  restrictionRules: {
    title: 'Aturan pembatasan',
    description:
      'Tetapkan batas maksimum yang dapat diakses orang tertentu, apa pun yang diberikan oleh peran dan aturan lain.',
    new: 'Aturan pembatasan baru',
    edit: 'Aturan pembatasan',
    search: 'Cari aturan, objek, atau orang',
    rule: 'Aturan',
    sentenceHeader: 'Dalam satu kalimat',
    sentence: 'Batas untuk {{subjects}}: {{scopes}} pada {{resource}}',
    none: 'Tanpa batas',
    nobody: 'belum ada orang',
    name: 'Nama aturan',
    namePlaceholder:
      'Contoh: “Karyawan magang tidak melihat kontrak yang diarsipkan”',
    scope: 'Yang tetap diizinkan',
    scopeHint:
      'Pilih apa yang masih dapat diakses setiap tindakan. Selain itu ditolak, meskipun peran atau aturan lain mengizinkannya.',
    subjects: 'Berlaku untuk',
    subjectsRequired: 'Pilih minimal satu orang, peran, atau grup.',
    reason: 'Alasan (opsional)',
    reasonPlaceholder: 'Mengapa akses mereka dibatasi',
    noResources: 'Tidak ada objek bisnis yang dapat dibatasi',
    saved: 'Aturan pembatasan “{{name}}” disimpan',
    deleted: 'Aturan pembatasan “{{name}}” dihapus',
    deleteTitle: 'Hapus aturan pembatasan “{{name}}”?',
    deleteHint:
      'Orang yang tercantum kembali dapat mengakses semua yang diberikan oleh peran dan aturan lain. Tindakan ini tidak dapat dibatalkan.',
    changed:
      'Aturan ini diubah atau dihapus saat Anda mengeditnya. Muat ulang sebelum menyimpan. Perubahan Anda belum disimpan.',
    duplicate: 'Pengenal ini sudah dipakai. Gunakan pengenal lain.',
    emptyTitle: 'Belum ada aturan pembatasan',
    emptyHint:
      'Tambahkan untuk membatasi data yang dapat diakses orang tertentu.',
  },
  permissionCheck: {
    key: {
      title: 'Kunci API',
      step: 'Kunci',
      disabled:
        'Kunci ini dinonaktifkan: semua permintaan yang memakainya ditolak.',
      expired:
        'Kunci ini sudah kedaluwarsa: semua permintaan yang memakainya ditolak.',
      unbounded:
        'Kunci ini dapat melakukan semua yang diizinkan peran pemegangnya, kecuali mengakses halaman.',
      bounded:
        'Tindakan yang diizinkan kunci: {{count}}. Aksesnya hanya sejauh yang juga diizinkan peran pemegangnya dan aturan data.',
      personless:
        'Kunci ini tidak mewakili siapa pun: akses bawaan dan aturan berbagi yang dihitung dari “saya” tidak menambah catatan untuknya. Aturan pembatasan tetap berlaku.',
      objects: '{{business}}: dibatasi pada catatan yang dipilih ({{count}}).',
      stepUnbounded:
        'Kunci ini tidak membatasi apa pun; peran pemegangnya yang menentukan.',
      stepMissing: 'Kunci tidak mencakup tindakan ini, jadi ditolak.',
      stepHumanOnly:
        'Hanya pengguna yang dapat melakukan tindakan ini; tidak ada kunci yang bisa, apa pun cakupannya.',
      stepSkipped:
        'Tidak diperiksa: kunci menolak tindakan ini sebelum peran dan aturan data dibaca.',
      stepCovers: 'Kunci mencakup tindakan ini.',
      configured: 'Diatur untuk {{scope}}: {{records}}.',
      reached: 'Dapat diakses sekarang: {{records}}.',
      recordsFailed:
        'Gagal memeriksa catatan mana yang dapat diakses sekarang. Coba lagi.',
      leftOut: 'Dikecualikan oleh peran dan aturan data di bawah: {{records}}.',
      intersection:
        'Catatan yang dapat diakses adalah yang dicakup kunci dan juga diizinkan oleh peran dan aturan data di bawah.',
      allRecords: 'semua catatan',
      noRecords: 'tidak ada catatan',
      roles: 'Peran pemegang kunci',
      unrestricted:
        'Pemegang kunci memiliki peran tanpa batas; kunci tetap hanya mengizinkan yang dicakupnya.',
      noRoles: 'Pemegang kunci tidak memiliki peran.',
      ownSet: 'set izin milik kunci ini',
      ownSetTitle: 'Set izin milik kunci ini',
      ownSetHint:
        'Kunci mendapat akses melalui set izin yang dibuat bersamanya. Set ini bukan peran dan tidak tercantum di Peran.',
      stepRoleNone:
        'Tidak ada peran pemegang kunci yang mengizinkan tindakan ini.',
      chosen: 'catatan yang dipilih ({{count}}): {{ids}}',
    },
    subjectKind: 'Siapa',
    member: 'Anggota',
    title: 'Pemeriksaan izin',
    description:
      'Periksa apa yang dapat dilakukan anggota atau kunci API, dan apakah konfigurasi izin sudah konsisten.',
    user: 'Pengguna',
    searchUser: 'Cari pengguna menurut nama atau email',
    noUsers: 'Tidak ada pengguna yang cocok',
    changeUser: 'Pilih pengguna lain',
    pickUser: 'Pilih pengguna untuk melihat izinnya.',
    mode: 'Yang diperiksa',
    all: 'Semua izin',
    one: 'Periksa satu halaman atau tindakan',
    roles: 'Peran',
    noRoles: 'Pengguna ini tidak memiliki peran',
    unrestricted:
      'Pengguna ini memiliki peran tanpa batas: semua pemeriksaan lolos.',
    withinScope: 'Dalam cakupan data',
    scopeTitle: 'Catatan yang dapat diakses',
    scopeConditions: 'Kondisi:',
    fromRoles: 'dari {{roles}}',
    object: 'Objek',
    chooseObject: 'Pilih objek',
    action: 'Tindakan',
    chooseAction: 'Pilih tindakan',
    can: 'Dapat melakukan “{{action}}” pada {{object}}',
    canWithin:
      'Dapat melakukan “{{action}}” pada {{object}}, dalam cakupan data',
    cannot: 'Tidak dapat melakukan “{{action}}” pada {{object}}',
    stepRole: 'Peran',
    stepRoleBy: 'Diizinkan oleh:',
    openRole: 'Buka peran ini',
    stepRoleNone: 'Tidak ada peran pengguna ini yang mengizinkannya.',
    step: {
      defaultAccess: 'Akses bawaan menambah',
      sharingRules: 'Aturan berbagi menambah',
      restrictionRules: 'Aturan pembatasan membatasi',
    },
    noRules: 'Tidak ada aturan yang berlaku',
    notInstalled: 'Tidak terpasang di aplikasi ini.',
    view: 'Yang ditampilkan',
    checkAccess: 'Periksa akses',
    pickKey: 'Pilih kunci untuk melihat apa yang dapat dilakukannya.',
    summary: 'Yang diizinkan di setiap tab',
    allowedCount: 'diizinkan',
    overviewHint:
      'Yang dapat dilakukan saat ini menurut keputusan server, ditata seperti editor peran. Hanya-baca: ubah di Peran.',
    fromOther: 'Diizinkan',
    scopeOf: '{{action}}: dalam cakupan data',
    why: 'Mengapa?',
    openPage: 'Buka halaman',
    canOpen: 'Dapat membuka “{{object}}”',
    cannotOpen: 'Tidak dapat membuka “{{object}}”',
    stepUnrestricted: 'Peran tanpa batas mengizinkan semuanya.',
    stepScope: 'Cakupan data',
    pageNoScope:
      'Halaman hanya bisa dibuka atau tidak; cakupan data berlaku untuk tindakan yang digunakannya.',
    switchNoScope:
      'Tindakan ini diizinkan atau ditolak sepenuhnya; tidak ada cakupan datanya.',
    denial: {
      noGrant: 'Tidak ada peran yang memberikannya.',
      humanOnly:
        'Hanya pengguna yang dapat melakukannya; tidak bisa dengan kunci API.',
      noRecords:
        'Ada peran yang memberikannya, tetapi cakupan datanya tidak memuat catatan apa pun.',
      keyDisabled: 'Kunci dinonaktifkan.',
      keyExpired: 'Kunci sudah kedaluwarsa.',
      keyScope: 'Kunci tidak mencakup tindakan ini.',
      unknown: 'Objek ini tidak lagi mendeklarasikan tindakan ini.',
      other: 'Ditolak. Alasannya tercantum di tampilan debug teknis.',
    },
    layer: {
      role: 'Cakupan peran:',
      defaultAccess: 'Akses bawaan:',
      sharingRules: 'Aturan berbagi:',
      restrictionRules: 'Aturan pembatasan:',
      keyScope: 'Batas kunci API:',
      none: 'tidak ada',
    },
    consistency: {
      title: 'Halaman dan tindakan',
      count: 'Perlu ditinjau: {{count}}',
      fine: 'Konsisten',
      none: 'Semua halaman yang dapat dibuka bisa menampilkan datanya, dan semua tindakan yang diizinkan ada di halaman yang dapat dibuka.',
      emptyPage:
        '“{{page}}” dapat dibuka, tetapi “{{object}} · {{action}}” nonaktif: halaman tampil kosong atau menampilkan galat 403.',
      unreachable:
        '“{{object}}” memiliki tindakan yang aktif, tetapi semua halaman yang menggunakannya tidak dapat dibuka ({{pages}}): tindakan itu hanya berfungsi lewat API.',
    },
    editor: {
      objectsHint:
        'Tindakan yang dicentang diizinkan saat ini. “Mengapa?” menampilkan peran dan aturan data yang mendasarinya.',
      missingPage:
        'Tidak dapat membuka {{pages}}: tindakan ini hanya berfungsi lewat halaman lain atau API.',
      settingsVisible: 'Halaman yang terlihat di Pengaturan sistem: {{pages}}.',
      settingsNoneVisible: 'Tidak ada halaman Pengaturan sistem yang terlihat.',
      pageOpens: 'Dapat membuka halaman ini',
      pageClosed: 'Tidak dapat membuka halaman ini',
      pageNotOpen: 'Tindakan aktif, tetapi halamannya tidak dapat dibuka.',
      pageMissingView:
        'Halaman dapat dibuka, tetapi isinya tidak boleh dilihat, jadi tampil kosong.',
    },
    lowLevel: {
      title: 'Tampilan debug teknis',
      hint: 'Tabel data yang mendasarinya dan kondisi yang diterapkan lapisan basis data, untuk tim teknis.',
      none: 'Tidak ada tabel data yang terdaftar',
      unrestricted: 'peran tanpa batas',
      everything: 'semua catatan dan bidang',
    },
    health: {
      title: 'Kondisi konfigurasi',
      issues: 'Perlu ditinjau: {{count}}',
      fine: 'Konfigurasi konsisten: tidak ada yang perlu diperbaiki.',
      storedGrants: 'Izin tersimpan yang tidak berlaku lagi',
      storedGrantsHint:
        'Izin ini masih tersimpan di peran, tetapi yang dirujuknya sudah berubah atau tidak ada, jadi tidak memberikan akses apa pun. Buka peran untuk menghapusnya.',
      grants: 'memberikan {{object}} · {{action}}',
      writeGrant: 'memiliki izin tulis yang tidak berlaku lagi pada {{field}}',
      hidden: 'Sumber daya yang tidak ada di tab mana pun',
      hiddenHint:
        'Tindakannya terdaftar, tetapi tidak ditampilkan di tab mana pun pada editor peran, jadi tidak dapat diberikan kepada peran dari sana.',
      untitled: 'Halaman yang dinamai dengan path',
      untitledHint:
        'Rute halaman ini tidak memiliki judul, jadi editor peran menampilkan path-nya. Beri rute judul navigasi atau breadcrumb.',
      none: 'Tidak ada temuan',
      problems: {
        unknownAction: 'Aplikasi tidak lagi mendeklarasikan tindakan ini.',
        invalidPolicy:
          'Pengaturan yang tersimpan tidak lagi sesuai dengan tindakan ini.',
        invalidWriteGrant:
          'Izin ini memuat kolom atau relasi yang tidak dapat ditulis.',
      },
    },
    grantProblems: {
      unknownAction: 'Tindakan tidak dikenal: {{action}}',
      unknownScope: 'Cakupan data tidak dikenal: {{scope}}',
      invalidScope: 'Nilai cakupan data {{scope}} tidak valid',
      scopeNotOffered: 'Cakupan data {{scope}} tidak menyediakan {{selection}}',
      duplicateScope: 'Cakupan data {{scope}} diatur dua kali',
      invalidPolicy: 'Pengaturan yang tersimpan tidak valid',
      unregisteredType:
        'Cakupan data {{scope}} berlaku untuk jenis sumber daya {{resourceType}} yang tidak terdaftar',
      noRecordAccess:
        'Cakupan data {{scope}} berlaku untuk jenis sumber daya {{resourceType}} yang tidak mendukung cakupan data',
      fieldNotWritable:
        '“{{field}}” bukan kolom skalar “{{collection}}” yang dapat ditulis',
      relationNotFound: '“{{collection}}” tidak memiliki relasi “{{relation}}”',
      relationTargetNotFound:
        'Target “{{target}}” dari relasi “{{relation}}” tidak ada',
      throughNotSupported:
        'through memerlukan relasi belongsToMany, sedangkan “{{relation}}” bukan relasi jenis itu',
      throughNotFound:
        'Tabel perantara “{{through}}” dari relasi “{{relation}}” tidak ada',
    },
    reasons: {
      granted: '{{source}} mengizinkan {{target}}.',
      unrestricted: 'Akses tanpa batas mengizinkan {{target}}.',
      noGrant: 'Tidak ada izin yang mengizinkan {{target}}.',
      grantInvalid:
        '{{source}} memberikan {{target}}, tetapi izinnya tidak berlaku lagi.',
      fieldNotAllowed:
        'Ada kolom masukan, keluaran, filter, urutan, atau pengelompokan yang tidak diizinkan.',
      unknownField: '{{target}} meminta kolom yang tidak terdaftar.',
      noRecordAccess: 'Tidak ada cakupan data yang mengizinkan tindakan ini.',
      emptyRecordAccess: 'Cakupan data tidak memuat catatan apa pun.',
      databaseUnavailable:
        'Izin basis data terpasang tanpa koneksi basis data.',
      userRequired: 'Cakupan data bergantung pada pengguna yang sudah masuk.',
    },
  },
  ruleSubjects: {
    appliesTo: 'Berlaku untuk',
    preview: 'Pratinjau',
    addSubject: 'Tambah',
    removeSubject: 'Keluarkan {{name}}',
    addSubjectTitle: 'Tambah orang',
    addSubjectDescription: 'Pilih satu atau beberapa: {{types}}.',
    subjectType: 'Jenis',
    searchSubjects: 'Cari',
    noSubjects: 'Tidak ada yang cocok',
    required: 'Wajib diisi',
    coversEveryone:
      'Mencakup semua orang yang dapat masuk, termasuk yang ditambahkan nanti.',
    coversEveryoneAndOthers:
      '“{{name}}” sudah mencakup yang lain di sini, termasuk orang yang ditambahkan nanti. Yang lain tetap ada dalam aturan dan berlaku sendiri setelah Anda menghapus “{{name}}”.',
    coversAny:
      'Berlaku bagi siapa pun yang cocok dengan setidaknya satu di antaranya.',
  },
  unnamedPage: 'Halaman tanpa nama ({{path}})',
  keyConflict: 'Pengenal peran ini sudah dipakai.',
  userPermissions: 'Pengguna & akun',
  readUsers: 'Lihat pengguna',
  createUsers: 'Buat pengguna',
  updateUsers: 'Edit pengguna',
  assignRole: 'Tetapkan peran',
  identityConflict: 'Email atau nama pengguna ini sudah dipakai.',
  signInAgain: 'Masuk lagi',
  reload: 'Muat ulang peran',
  roles: 'Peran',
  roleSearch: 'Cari nama peran',
  newRole: 'Peran baru',
  roleName: 'Nama peran',
  key: 'Pengenal',
  actions: 'Tindakan',
  actionsFor: 'Tindakan untuk {{name}}',
  clear: 'Hapus filter',
  save: 'Simpan',
  cancel: 'Batal',
  saving: 'Menyimpan…',
  confirm: 'Konfirmasi',
  enable: 'Aktifkan',
  disable: 'Nonaktifkan',
  revokeSessions: 'Akhiri sesi',
  saved: '“{{name}}” disimpan',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Isi bagian ini',
  protected: 'Dilindungi',
  protectedHint:
    'Peran ini dilindungi. Hanya perubahan yang diizinkan secara khusus yang dapat dilakukan.',
  unsaved: 'Ada perubahan yang belum disimpan',
  discardTitle: 'Buang perubahan?',
  discardHint: 'Perubahan yang belum disimpan akan hilang.',
  keepEditing: 'Lanjutkan mengedit',
  failed: 'Permintaan gagal diproses. Coba lagi.',
  invalidRequest:
    'Ada nilai yang tidak valid. Periksa isian atau filter Anda, lalu coba lagi.',
  retry: 'Coba lagi',
  loading: 'Memuat',
  loadMore: 'Muat lebih banyak ({{shown}} dari {{total}})',
  loadingMore: 'Memuat…',
  denied: 'Anda tidak memiliki akses. Hubungi administrator.',
  missing: 'Catatan ini tidak ada atau sudah dihapus.',
  conflict:
    'Permintaan ini bertentangan dengan data saat ini. Periksa catatan terbaru sebelum mencoba lagi.',
  sessionEnded: 'Sesi Anda telah berakhir. Masuk lagi.',
  access: 'Akses',
  menuPages: 'Halaman menu',
  otherPages: 'Halaman lain',
  permissionReadOnlyHint: 'Izin ini hanya-baca.',
  noRecordScope: 'Gunakan aturan bawaan',
  permissionFilter: {
    limit: 'Maksimal 20 kondisi',
    configure: 'Kondisi',
    title: 'Atur filter catatan',
    description:
      'Terapkan kondisi ke peran ini, lalu simpan peran agar berlaku.',
    all: 'Penuhi semua kondisi',
    any: 'Penuhi salah satu kondisi',
    field: 'Bidang',
    operator: 'Operator',
    valueType: 'Jenis nilai',
    value: 'Nilai',
    text: 'Teks',
    number: 'Angka',
    boolean: 'Ya atau tidak',
    true: 'Ya',
    false: 'Tidak',
    add: 'Tambah kondisi',
    remove: 'Hapus',
    cancel: 'Batal',
    apply: 'Terapkan',
    invalid:
      'Pilih bidang yang valid dan lengkapi semua nilai. Sertakan minimal satu kondisi.',
    advanced:
      'Filter ini memakai kondisi lanjutan. Filter tetap dipertahankan kecuali Anda mengaturnya ulang.',
    reconfigure: 'Atur ulang',
    operators: {
      $eq: 'Sama dengan',
      $ne: 'Tidak sama dengan',
      $includes: 'Berisi',
      $gt: 'Lebih dari',
      $gte: 'Minimal',
      $lt: 'Kurang dari',
      $lte: 'Maksimal',
      $empty: 'Kosong',
      $notEmpty: 'Tidak kosong',
    },
  },
  copyOfRole: '{{name}} (salinan)',
  selectRole: 'Pilih peran',
  duplicateRole: 'Duplikat sebagai peran baru',
  rename: 'Ganti nama',
  renameTitle: 'Ganti nama peran',
  discardChanges: 'Buang perubahan',
  unrestrictedRole: 'Semua izin',
  openPage: 'Izinkan akses',
  escalation: {
    roles:
      'Siapa pun yang dapat membuat atau mengubah peran bisa memberikan izin apa pun kepada peran mana pun, termasuk perannya sendiri. Server tidak membatasinya pada izin yang sudah dimiliki, jadi berikan hanya kepada administrator tepercaya.',
    users:
      'Menetapkan peran memberi pengguna semua yang diizinkan peran tersebut, termasuk peran administrator. Berikan hanya kepada administrator tepercaya.',
    deleteUsers:
      'Menghapus pengguna akan menghapus akunnya secara permanen: mereka tidak bisa masuk lagi dan tindakan ini tidak dapat dibatalkan. Berikan hanya kepada administrator tepercaya.',
  },
  reviewAndSave: 'Tinjau dan simpan',
  unsavedRisky:
    'Ada perubahan yang belum disimpan (termasuk izin berisiko tinggi)',
  review: {
    extensionRisky: 'Risiko tinggi: {{count}}',
    title: 'Tinjau perubahan',
    description_one:
      'Periksa {{count}} perubahan ini sebelum menyimpan. Anggota tidak dicantumkan: penambahan atau pengeluaran anggota langsung berlaku.',
    description_other:
      'Periksa {{count}} perubahan ini sebelum menyimpan. Anggota tidak dicantumkan: penambahan atau pengeluaran anggota langsung berlaku.',
    highRisk_one:
      '{{count}} perubahan memberikan izin berisiko tinggi. Pastikan semua orang dengan peran ini memang perlu memilikinya.',
    highRisk_other:
      '{{count}} perubahan memberikan izin berisiko tinggi. Pastikan semua orang dengan peran ini memang perlu memilikinya.',
    role: 'Peran',
    lapsedRemoved: 'Izin yang tidak berlaku dihapus: {{name}}',
    other: 'Filter catatan berubah',
    tabs: {
      menus: 'Akses halaman',
      objects: 'Operasi bisnis',
      settings: 'Pengaturan sistem',
    },
    added: 'Diizinkan',
    removed: 'Dicabut',
    scope: 'Cakupan diubah',
    ownerAction: '{{owner}}: {{action}}',
    scopeChange: 'Dari “{{before}}” menjadi “{{after}}”',
    scopeSet: 'Cakupan: {{scope}}',
    scopeFilter: 'Kondisi “{{scope}}” diubah',
    scopeOf: '{{name}}: {{change}}',
    back: 'Kembali mengedit',
    confirm: 'Konfirmasi dan simpan',
  },
  ruleHints: {
    inEffect:
      'Aturan data yang berlaku: {{rules}}. Aturan ini menambah dan membatasi apa yang dapat dilihat peran ini.',
    defaults: 'Akses bawaan: {{count}}',
    sharing: 'Aturan berbagi: {{count}}',
    restrictions: 'Aturan pembatasan: {{count}}',
    wide: 'Akses bawaan membuka semua catatan tabel ini bagi setiap peran yang dapat melihatnya. Pertimbangkan untuk mempersempitnya di Aturan data.',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Bagian peran',
  sectionPermissions: 'Izin',
  roleCreated: 'Peran “{{name}}” dibuat',
  roleRenamed: 'Nama peran diganti menjadi “{{name}}”',
  roleDuplicated: 'Peran diduplikat sebagai “{{name}}”',
  roleDeleted: 'Peran “{{name}}” dihapus',
  members: {
    removeTitle: 'Keluarkan {{name}} dari peran ini?',
    removeHint:
      'Izin yang hanya diberikan peran ini langsung hilang; perubahan izin yang belum disimpan tidak terpengaruh.',
    checkPermissions: 'Periksa izin',
    tab: 'Anggota',
    empty: 'Belum ada yang memiliki peran ini',
    member: 'Anggota',
    type: 'Jenis',
    add: 'Tambah anggota',
    addTitle: 'Tambah anggota',
    addDescription:
      'Setiap orang yang ditambahkan langsung memiliki peran ini.',
    search: 'Cari menurut nama',
    noMatches: 'Tidak ada yang cocok',
    alreadyMember: 'Sudah menjadi anggota',
    addOne: 'Tambah',
    addMember: 'Tambah {{name}}',
    added: '{{name}} ditambahkan',
    remove: 'Keluarkan',
    removeMember: 'Keluarkan {{name}}',
    removed: '{{name}} dikeluarkan',
    keepOne: 'Peran ini harus memiliki minimal satu anggota.',
    onlyTypes: 'Peran ini hanya dapat diberikan kepada: {{types}}.',
    typeNotAllowed: 'Peran ini tidak dapat diberikan kepada {{type}}.',
    immediate:
      'Penambahan dan pengeluaran anggota langsung berlaku dan tidak memengaruhi perubahan izin yang belum disimpan.',
  },
  keyPermissions: {
    missing: 'Anda tidak memiliki: {{actions}}',
    quick: 'Pengaturan cepat',
    template: 'Mulai dari templat…',
    readOnly: 'Hanya-baca',
    everything: 'Semua yang dapat saya lakukan',
    clear: 'Kosongkan',
    hiddenSummary:
      'Kunci API tidak dapat memiliki akses halaman atau tindakan khusus pengguna di {{count}} area, jadi izin tersebut disembunyikan.',
    hiddenPagesOnly:
      'Kunci API tidak dapat memiliki akses halaman, jadi izin halaman disembunyikan. Tindakan sensitif dan berisiko tinggi tidak pernah dipilih secara otomatis. Aktifkan satu per satu sesuai kebutuhan kunci.',
    hiddenShow: 'Tampilkan yang tersembunyi',
    hiddenHide: 'Sembunyikan',
    hiddenPages: 'Semua akses halaman',
    selectedRecords: 'Catatan yang dipilih',
    recordsChosen: 'Catatan dipilih: {{count}}',
  },
  permissionEditor: {
    savedScope: 'Cakupan tersimpan',
    menusTab: 'Akses halaman',
    objectsTab: 'Operasi bisnis',
    settingsTab: 'Pengaturan sistem',
    noMenus: 'Tidak ada halaman',
    openView: 'Aktifkan “{{action}}”',
    opensWith: 'Ditampilkan bersama “{{action}}”',
    objects: 'Operasi',
    search: 'Cari objek atau tindakan',
    clearSearch: 'Hapus pencarian',
    noResults: 'Tidak ada objek atau tindakan yang cocok',
    empty:
      'Aplikasi ini belum mendeklarasikan tindakan. Tindakan seperti “Lihat pelanggan” dideklarasikan saat fitur bisnis dibuat, lalu muncul di sini untuk diaktifkan dengan cakupan data.',
    objectColumn: 'Modul',
    operationsColumn: 'Tindakan',
    otherGroup: 'Lainnya',
    selectObject: 'Semua tindakan pada {{object}}',
    selectGroup: 'Semua tindakan di {{group}}',
    selectAll: 'Semua tindakan',
    quickAllHint: 'Aktifkan atau nonaktifkan semua tindakan yang dapat diatur',
    sameAsViewShort: 'Sama dengan lihat',
    objectsHint:
      'Mencentang halaman juga mencentang tindakan bawaan yang dapat diaktifkan secara otomatis. Perubahan izin baru berlaku setelah disimpan. Klik label untuk mengatur cakupan data; label bergaris putus-putus memakai cakupan “Lihat” dan ikut berubah bersamanya.',
    onlyEnabled: 'Hanya tampilkan yang aktif',
    sameAsView: 'Sama dengan lihat ({{scope}})',
    sameAsObjectView: 'Sama dengan lihat {{object}} ({{scope}})',
    needsView: 'Memerlukan izin lihat {{object}}',
    scopeFor: 'Cakupan data {{action}}',
    scopeForSlot: '{{action}}: {{scope}}',
    managed: 'Dikelola oleh aplikasi',
    unrestrictedTitle: 'Semua izin (tanpa batas)',
    unrestrictedDescription:
      'Peran ini memiliki semua izin, termasuk yang ditambahkan nanti. Izinnya hanya-baca.',
    confirmDisable_one:
      'Menonaktifkan {{actions}} juga menonaktifkan {{dependents}} yang memerlukannya.',
    confirmDisable_other:
      'Menonaktifkan {{actions}} juga menonaktifkan {{dependents}} yang memerlukannya.',
    confirm: 'Nonaktifkan',
    confirmDisableTitle: 'Nonaktifkan yang ini juga?',
    confirmRisky: '“{{action}}” adalah tindakan berisiko tinggi.',
    confirmRiskyMany:
      'Ini mengaktifkan {{count}} tindakan berisiko tinggi: {{actions}}.',
    confirmRiskyTitle: 'Aktifkan tindakan berisiko tinggi?',
    confirmRiskyAction: 'Aktifkan',
    dismiss: 'Tutup',
    noticeScopeReset_one:
      '{{actions}} kini dibatasi pada cakupan “Lihat” ({{view}}) dan tidak ikut meluas saat “Lihat” diperluas.',
    noticeScopeReset_other:
      '{{actions}} kini dibatasi pada cakupan “Lihat” ({{view}}) dan tidak ikut meluas saat “Lihat” diperluas.',
    noticeAutoEnabled: 'Tindakan yang diperlukan juga diaktifkan: {{actions}}.',
    noticeStaysOff_one: '{{actions}} tetap nonaktif.',
    noticeStaysOff_other: '{{actions}} tetap nonaktif.',
    noticeTurnOnFirst_one:
      'Aktifkan {{actions}} terlebih dahulu: tidak pernah diaktifkan secara otomatis.',
    noticeTurnOnFirst_other:
      'Aktifkan {{actions}} terlebih dahulu: tidak pernah diaktifkan secara otomatis.',
    noticeManagedRequirement_one:
      '{{actions}} dikelola oleh aplikasi dan tidak dapat diaktifkan di sini.',
    noticeManagedRequirement_other:
      '{{actions}} dikelola oleh aplikasi dan tidak dapat diaktifkan di sini.',
    noticeManagedDependent_one:
      'Tidak ada yang dinonaktifkan: {{actions}} dikelola oleh aplikasi dan memerlukannya.',
    noticeManagedDependent_other:
      'Tidak ada yang dinonaktifkan: {{actions}} dikelola oleh aplikasi dan memerlukannya.',
    opensEmpty: 'Tampil kosong',
    defaultsAdded: '{{actions}} juga diizinkan dengan cakupan bawaan.',
    adjustOperations: 'Atur tindakan',
    usedOn: 'Digunakan di: {{pages}}',
    notOnPage: 'Tidak digunakan di halaman mana pun',
    missingPage:
      'Peran ini tidak dapat membuka {{pages}}: tindakan ini hanya berfungsi lewat halaman lain atau API.',
    sensitive: 'Sensitif',
    highRisk: 'Risiko tinggi',
    settingsPageColumn: 'Modul',
    settingsEntryColumn: 'Buka halaman',
    settingsActionsColumn: 'Tindakan',
    enterPage: 'Buka halaman',
    searchSettings: 'Cari halaman pengaturan atau tindakan',
    settingsVisible:
      'Halaman Pengaturan sistem yang terlihat oleh peran ini: {{pages}}.',
    settingsNoneVisible:
      'Peran ini tidak melihat halaman Pengaturan sistem apa pun. Aktifkan “Buka halaman” untuk menampilkannya.',
    settingsPagesOpen: '{{visible}} / {{total}} halaman terbuka',
    publicPage: 'Semua orang',
    searchPages: 'Cari halaman',
    onlyChecked: 'Hanya yang dicentang',
    noMatchingPages: 'Tidak ada halaman yang cocok',
    toggleGroup: 'Tampilkan atau sembunyikan {{group}}',
    usedOnLabel: 'Digunakan di',
    pageOpens: 'Peran ini dapat membuka halaman ini',
    pageClosed: 'Peran ini tidak dapat membuka halaman ini',
    humanOnly: 'Khusus pengguna',
    lapsed: 'Tidak berlaku',
    quoted: '“{{text}}”',
    filterAll: 'Semua',
    filterEnabled: 'Aktif',
    filterRisky: 'Risiko tinggi / sensitif',
    filterWarnings: 'Peringatan',
    searchTab: 'Cari di tab ini',
    undo: 'Urungkan',
    showIds: 'Tampilkan ID izin',
    noSettingsPageEntry: 'Tanpa halaman sendiri',
    pageNotOpen:
      'Tindakan aktif, tetapi peran ini tidak dapat membuka halamannya.',
    openPage: 'Buka halaman',
    pageMissingView:
      'Halaman dapat dibuka, tetapi peran ini tidak dapat melihat isinya, jadi tampil kosong.',
    noPageNeeded: 'Tidak memerlukan halaman',
    turnedOff: '{{actions}} dinonaktifkan.',
    turnedOffWith:
      '{{actions}} dinonaktifkan, beserta yang memerlukannya: {{dependents}}.',
    lapsedHeading: 'Tidak tersedia lagi',
    lapsedHint:
      'Izin ini merujuk ke tindakan yang tidak lagi dideklarasikan aplikasi. Izin ini tidak berpengaruh; hapus untuk merapikan peran.',
    removeLapsed: 'Hapus',
  },
};

export default settings;
