import type { UserSyncClientLocale } from './en-US.js';

const idID: UserSyncClientLocale = {
  title: 'Sinkronisasi pengguna',
  description: 'Sinkronkan pengguna dan departemen dari direktori eksternal.',
  tabs: {
    sources: 'Sumber',
    records: 'Riwayat',
  },
  permission: {
    title: 'Sinkronisasi pengguna',
    manage: 'Kelola sinkronisasi pengguna',
    manageDescription:
      'Dapat membuat dan menautkan akun serta mengubah semua departemen.',
  },
  sources: {
    add: 'Tambah sumber',
    start: 'Mulai sinkronisasi',
    writingElsewhere:
      '"{{name}}" sedang ditulis. Anda dapat memulai setelah selesai.',
    list: 'Sumber sinkronisasi',
    total: 'Total: {{count}}',
    columns: {
      name: 'Sumber',
      type: 'Jenis sumber',
      mode: 'Mode koneksi',
      scope: 'Cakupan',
      result: 'Hasil',
      lastRun: 'Sinkronisasi terakhir',
    },
    never: 'Belum pernah disinkronkan',
    syncing: 'Menyinkronkan',
    writing: 'Sumber ini sedang disinkronkan. Coba lagi setelah selesai.',
    moreOf: 'Tindakan untuk {{name}}',
    readOnly:
      'Aplikasi ini tidak dapat menyimpan pengaturan, sehingga sumber tidak dapat ditambah, diedit, atau dihapus di sini.',
    readOnlyShort: 'Aplikasi ini tidak dapat menyimpan pengaturan.',
    emptyTitle: 'Belum ada sumber sinkronisasi',
    emptyDescription:
      'Tambahkan sumber untuk menyinkronkan pengguna dan departemennya.',
  },
  empty: {
    title: 'Tidak ada sumber yang tersedia',
    description:
      'Aktifkan dahulu plugin yang mendukung sinkronisasi pengguna, misalnya plugin LDAP.',
    plugins: 'Buka plugin',
    docs: 'Lihat dokumentasi',
  },
  mode: {
    authenticator: 'Tautkan metode masuk yang ada',
    authenticatorHint:
      'Memakai pengaturan koneksi dari Autentikasi. Pengguna yang disinkronkan dapat masuk dengan metode ini.',
    standalone: 'Terpisah',
    standaloneHint:
      'Memakai pengaturan koneksi sendiri. Hanya menyinkronkan pengguna dan departemen, tanpa metode masuk.',
    recommended: 'Disarankan',
    linkedTo: 'Metode masuk - {{name}}',
  },
  scope: {
    both: 'Pengguna dan departemen',
    users: 'Hanya pengguna',
    departments: 'Hanya departemen',
  },
  result: {
    success: 'Berhasil',
    partial: 'Berhasil sebagian',
    failed: 'Gagal',
  },
  problem: {
    of: 'Masalah pada {{name}}',
    pluginDisabled: 'Plugin sumber sinkronisasi tidak aktif',
    authenticatorMissing: 'Metode masuk telah dihapus',
    parentMissing:
      'Departemen induk telah dihapus. Pilih yang lain di pengaturan.',
    departmentPluginOff:
      'Plugin departemen tidak aktif. Anda dapat mematikan "Sinkronkan departemen" di pengaturan.',
    departmentPluginOffOnly: 'Plugin departemen tidak aktif',
    identityChanged:
      'Atribut ID eksternal telah diubah. Kembalikan, atau tambahkan sumber dengan metode masuk baru.',
  },
  form: {
    addTitle: 'Tambah sumber sinkronisasi',
    editTitle: 'Edit sumber sinkronisasi',
    connection: 'Sumber dan koneksi',
    scope: 'Cakupan',
    name: 'Nama sumber',
    type: 'Jenis sumber',
    typeFixed: 'Jenis sumber tidak dapat diubah setelah ditambahkan.',
    mode: 'Mode koneksi',
    authenticator: 'Metode masuk',
    choose: 'Pilih',
    chooseAuthenticator: 'Pilih metode masuk',
    disabledOption: '{{label}} (nonaktif)',
    manageAuthenticator: 'Kelola koneksi di Autentikasi',
    goToAuth: 'Buka Autentikasi',
    noAuthenticator: 'Tidak ada metode masuk yang tersedia',
    addAuthenticatorOrStandalone:
      'Tambahkan dahulu di Autentikasi, atau pilih "Terpisah".',
    addAuthenticator: 'Tambahkan dahulu di Autentikasi.',
    usedBy: 'Digunakan oleh sumber "{{name}}"',
    usedByAnother: 'Digunakan oleh sumber lain',
    identityLocked: 'Data sudah ditulis, sehingga ini tidak dapat diubah.',
    secretKept: 'Sudah diatur. Kosongkan untuk mempertahankannya.',
    secretDefault:
      'Metode masuk memiliki nilai yang tidak dapat ditampilkan. Masukkan di sini.',
    onePerLine: 'Satu per baris.',
    connectionFormFailed: 'Formulir koneksi tidak dapat dimuat.',
    users: 'Sinkronkan pengguna',
    linkByUsername: 'Tautkan berdasarkan nama pengguna',
    linkByUsernameHint:
      'Menautkan akun yang ada secara otomatis jika nama pengguna dan nama sama; jika tidak, Anda mengonfirmasi sebelum sinkronisasi.',
    linkByEmail: 'Tautkan berdasarkan email',
    linkByEmailHint:
      'Menautkan akun yang ada secara otomatis jika email dan nama sama; jika tidak, Anda mengonfirmasi sebelum sinkronisasi.',
    createAccounts: 'Buat akun untuk pengguna baru',
    createAccountsHint: 'Jika nonaktif, hanya akun yang ada yang diperbarui.',
    createAccountsLocked: 'Tetap aktif selama kedua cara penautan nonaktif.',
    departments: 'Sinkronkan departemen',
    departmentsUnavailable:
      'Departemen tidak dapat disinkronkan karena plugin departemen tidak aktif.',
    parent: 'Departemen induk',
    parentHint:
      'Tanpa departemen induk, departemen yang disinkronkan berada di tingkat teratas.',
    createDepartment: 'Buat departemen',
    createDepartmentHint:
      'Jika aktif, sinkronisasi pertama membuat departemen ini di bawah induk dan menempatkan departemen sumber di bawahnya.',
    createDepartmentNeedsParent: 'Pilih departemen induk terlebih dahulu.',
    departmentName: 'Nama departemen',
    save: 'Simpan',
    saveOnly: 'Simpan saja',
    saveAndStart: 'Simpan dan mulai sinkronisasi',
    saving: 'Menyimpan',
    saved: '"{{name}}" disimpan',
    added: '"{{name}}" ditambahkan',
    loadFailed: 'Pengaturan tidak dapat dimuat.',
    pluginDisabled:
      'Plugin sumber sinkronisasi tidak aktif, sehingga pengaturan tidak dapat dilihat atau diubah. Pengaturan berlaku lagi setelah plugin diaktifkan.',
  },
  test: {
    action: 'Uji koneksi',
    running: 'Menguji',
    succeeded: 'Koneksi berhasil',
  },
  parent: {
    title: 'Pilih departemen induk',
    choose: 'Pilih departemen induk',
    clear: 'Hapus pilihan departemen induk',
    missing: 'Departemen yang dihapus',
    search: 'Cari departemen',
    noMatch: 'Tidak ada departemen yang cocok',
    empty: 'Belum ada departemen',
    failed: 'Departemen tidak dapat dimuat.',
    expand: 'Buka {{name}}',
    collapse: 'Tutup {{name}}',
    syncedBySource:
      'Disinkronkan oleh sumber ini, sehingga tidak dapat menjadi induk.',
  },
  validation: {
    required: 'Isi {{label}}.',
    nothingToSync:
      'Aktifkan "Sinkronkan pengguna" atau "Sinkronkan departemen".',
  },
  delete: {
    title: 'Hapus "{{name}}"?',
    description:
      'Hanya pengaturan dan tautan yang dihapus. Pengguna, departemen, dan riwayat tetap disimpan.',
    done: '"{{name}}" dihapus',
  },
  ignored: {
    title: 'Selalu diabaikan',
    hint: 'Dilewati tanpa bertanya di setiap sinkronisasi sumber ini. Setelah dipulihkan, akan ditinjau lagi pada sinkronisasi berikutnya.',
    setBy: 'Ditetapkan oleh',
    by: '{{name}}, {{time}}',
    restore: 'Pulihkan',
    restoreOne: 'Pulihkan "{{name}}"',
    restored: '"{{name}}" dipulihkan',
  },
  step: {
    label: 'Langkah sinkronisasi',
    of: 'Langkah {{step}} dari {{total}}',
    completed: 'Selesai',
    read: 'Baca data',
    users: 'Tinjau pengguna',
    usersNone: 'Tinjau pengguna (tidak ada)',
    preview: 'Pratinjau perubahan',
    done: 'Selesai',
    departments: 'Tinjau departemen',
    departmentsNone: 'Tinjau departemen (tidak ada)',
  },
  sync: {
    title: 'Sinkronisasi saat ini',
    description:
      'Sumber: {{name}} ({{type}}, {{scope}}). Tidak ada yang berubah sebelum Anda mengonfirmasi.',
    descriptionConfirmed: 'Sumber: {{name}} ({{type}}, {{scope}}).',
    blocked: 'Sinkronisasi tidak dapat dimulai',
    reading: 'Membaca "{{name}}"',
    readHint:
      'Langkah berikutnya terbuka otomatis. Meninggalkan halaman ini membatalkan sinkronisasi.',
    longRead: 'Datanya banyak. Biarkan halaman ini tetap terbuka.',
    disconnected: 'Kemajuan tidak dapat dimuat. Mencoba lagi.',
    readFailed: 'Tidak dapat membaca "{{name}}"',
    readFailedHint: 'Tidak ada yang diubah.',
    readStopped: 'Pembacaan berhenti. Mulai sinkronisasi lagi.',
    openSettings: 'Buka pengaturan sumber',
    backToList: 'Kembali ke Sinkronisasi pengguna',
    partialRead:
      'Beberapa item tidak dapat dibaca, sehingga item yang hilang tidak diperiksa kali ini',
    partialItems: 'Tidak terbaca: {{items}}',
    partialItemsMore: 'Tidak terbaca: {{items}} dan lainnya',
    next: 'Berikutnya',
    back: 'Kembali',
    confirm: 'Konfirmasi dan tulis',
    confirmNoWrite: 'Konfirmasi',
    submitting: 'Mengirim',
    configBusy:
      'Pengaturan lain sedang disimpan. Klik "Konfirmasi dan tulis" lagi.',
    write: 'Tulis perubahan',
    writeHint: 'Anda dapat meninggalkan halaman ini. Penulisan tetap berjalan.',
    writing: 'Menulis perubahan dari "{{name}}"',
    cancel: 'Batalkan sinkronisasi',
    continue: 'Lanjutkan sinkronisasi',
    cancelTitle: 'Batalkan sinkronisasi ini?',
    cancelDescription:
      'Tidak ada yang diubah. Pilihan Anda tidak akan disimpan.',
    cancelled: 'Sinkronisasi dibatalkan. Tidak ada yang diubah.',
    superseded:
      '{{name}} memulai sinkronisasi baru, sehingga yang ini tidak berlaku lagi',
    supersededUnknown: 'Sinkronisasi ini tidak berlaku lagi',
    sourceChanged:
      'Sumber berubah, sehingga sinkronisasi ini tidak berlaku lagi',
    sourceDeleted:
      'Sumber dihapus, sehingga sinkronisasi ini tidak berlaku lagi',
    nothingChanged: 'Tidak ada yang diubah. Mulai sinkronisasi lagi.',
    interruptedTitle: 'Penulisan dari "{{name}}" terputus',
    interruptedDescription:
      'Item yang ditulis: {{value}}. Data ini dipertahankan dan tidak dibuat dua kali. Jika perlu, mulai sinkronisasi baru dari daftar sumber.',
    toastFinished: 'Sinkronisasi "{{name}}" selesai',
    toastErrors: 'Sinkronisasi "{{name}}" selesai dengan kesalahan',
    toastPartial: 'Sinkronisasi "{{name}}" berhasil sebagian',
    viewDetails: 'Lihat detail',
  },
  review: {
    description:
      'Pengguna duplikat: {{value}}. Pilih tindakan untuk masing-masing; secara bawaan diabaikan kali ini.',
    bulkHint:
      '"Tautkan massal" hanya berlaku untuk akun dengan email yang sama.',
    namesHint:
      'Periksa pengguna dengan nama berbeda sebelum menautkan secara massal.',
    source: 'Data sumber',
    existing: 'Data yang ada',
    reason: 'Alasan',
    action: 'Tindakan',
    noName: 'Tidak ada nama di sumber',
    noNameReason:
      'Sumber tidak memiliki nama untuk memastikan bahwa ini orang yang sama',
    nameDiffers: 'Namanya berbeda. Pastikan ini orang yang sama.',
    shared: 'Beberapa pengguna di sumber cocok dengan akun ini',
    disabled: 'Dinonaktifkan',
    match: {
      username: 'Nama pengguna sama',
      email: 'Email sama',
      both: 'Nama pengguna dan email sama',
      split: 'Nama pengguna dan email cocok dengan dua akun berbeda',
    },
    blocked: {
      deleted: 'Akun yang dihapus tidak dapat ditautkan',
      service: 'Akun layanan tidak dapat ditautkan',
      unrestricted: 'Akun administrator sistem tidak dapat ditautkan',
      linkedOther: 'Sudah ditautkan ke pengguna lain dari sumber ini',
    },
    filter: {
      label: 'Filter duplikat',
      all: 'Semua duplikat',
      manual: 'Perlu dipilih manual',
      chosen: 'Tindakan dipilih',
    },
    linkInBulk: 'Tautkan massal',
    linkedInBulk: 'Pengguna yang akan ditautkan: {{value}}',
    ignoreAll: 'Selalu abaikan semua',
    ignoredAll: 'Pengguna yang akan selalu diabaikan: {{value}}',
  },
  departments: {
    description:
      'Departemen dengan nama yang sudah dipakai: {{value}}. Pilih tindakan untuk masing-masing; secara bawaan diabaikan kali ini. Departemen di bawah departemen yang diabaikan tidak disinkronkan, tetapi penggunanya tetap disinkronkan.',
    bulkHint:
      '"Ganti nama massal" melewati departemen yang disinkronkan sumber lain.',
    source: 'Departemen di sumber',
    existing: 'Departemen yang ada dengan nama ini',
    hint: 'Departemen abu-abu tidak bentrok. Hanya menunjukkan letak departemen lain.',
    syncedBy: 'Disinkronkan oleh "{{name}}"',
    syncedBefore: 'Sebelumnya disinkronkan oleh sumber ini',
    renameInBulk: 'Ganti nama massal',
    renamedInBulk: 'Departemen yang ada dengan nama baru: {{value}}',
    ignoredAll: 'Departemen yang disetel untuk selalu diabaikan: {{value}}',
    fate: {
      synced: 'Disinkronkan',
      once: 'Tidak disinkronkan kali ini',
      always: 'Tidak pernah disinkronkan',
    },
    newName: 'Nama baru untuk departemen yang ada "{{name}}"',
    newNamePlaceholder: 'Nama baru untuk departemen yang ada',
    problem: {
      empty: 'Masukkan nama baru.',
      slash: 'Nama tidak boleh berisi "/".',
      long: 'Gunakan maksimal 100 karakter.',
      same: 'Gunakan nama yang berbeda dari departemen di sumber.',
      taken: 'Sudah ada departemen dengan nama ini di tempat yang sama.',
    },
  },
  action: {
    of: 'Tindakan untuk "{{name}}"',
    link: 'Tautkan ke akun yang ada',
    linkBy: {
      username: 'Tautkan berdasarkan nama pengguna',
      email: 'Tautkan berdasarkan email',
      both: 'Tautkan berdasarkan nama pengguna dan email',
    },
    linkTaken: 'Sudah dipilih untuk pengguna lain',
    linkDisabled: 'Tetap nonaktif. Aktifkan agar dapat masuk dan diperbarui.',
    linkKept: 'Nama dan email tetap diperbarui oleh "{{name}}"',
    linkTakenOver: 'Nama dan email akan diperbarui oleh "{{name}}"',
    create: 'Buat akun',
    createWithoutUsername:
      'Nama pengguna sudah dipakai, sehingga akun baru tidak memilikinya',
    createWithoutEmail:
      'Email sudah dipakai, sehingga akun baru mendapat email sementara yang tidak dapat menerima pesan',
    createWithoutBoth:
      'Nama pengguna dan email sudah dipakai. Nama pengguna dikosongkan dan email memakai alamat sementara.',
    ignoreOnce: 'Abaikan kali ini',
    ignoreOnceNote:
      'Tidak ditulis sekarang. Sinkronisasi berikutnya akan bertanya lagi.',
    ignoreAlways: 'Selalu abaikan',
    ignoreAlwaysNote: 'Sinkronisasi berikutnya melewatinya tanpa bertanya',
    rename: 'Ganti nama yang ada',
    renameNote:
      'Departemen disinkronkan. Departemen yang ada mendapat nama baru dan tetap memiliki anggota serta izinnya.',
    renameBlocked:
      'Disinkronkan oleh "{{name}}", jadi namanya tidak dapat diganti. Untuk mempertahankan keduanya, tetapkan departemen induk untuk salah satu sumber.',
    departmentOnce:
      'Departemen ini dan yang di bawahnya tidak disinkronkan kali ini. Sinkronisasi berikutnya akan bertanya lagi.',
    departmentAlways:
      'Departemen ini dan yang di bawahnya tidak disinkronkan, sekarang maupun nanti',
    stayOnce:
      'Nama dan posisinya dipertahankan kali ini. Departemen baru di bawahnya tidak disinkronkan. Sinkronisasi berikutnya akan bertanya lagi.',
    stayAlways:
      'Nama dan posisinya selalu dipertahankan. Departemen baru di bawahnya tidak disinkronkan.',
  },
  preview: {
    willWrite: 'Item yang akan ditulis: {{value}} ({{summary}}).',
    willSkip: 'Item yang tidak ditulis: {{value}} ({{summary}}).',
    onlyAlways:
      'Tidak ada yang perlu ditulis. Konfirmasi untuk menyimpan yang selalu diabaikan.',
    nothing:
      'Tidak ada yang perlu ditulis. Konfirmasi untuk menyelesaikan sinkronisasi ini.',
    outdated: 'Pratinjau diperbarui di tab lain. Tinjau kembali.',
  },
  done: {
    finished: 'Sinkronisasi selesai',
    withErrors: 'Sinkronisasi selesai. Item dengan kesalahan: {{value}}',
    upToDate: 'Semuanya sudah terbaru',
    onlyReminders: 'Tidak ada yang perlu ditulis. Pengingat: {{value}}',
    written: 'Perubahan dari "{{name}}" telah ditulis.',
    same: 'Sistem ini sesuai dengan "{{name}}".',
    nothingWritten: 'Tidak ada yang ditulis.',
    savedAlways:
      'Tidak ada yang ditulis. Yang selalu diabaikan telah disimpan.',
    errorsHint:
      'Item ini tidak ditulis. Atasi sesuai catatan, lalu sinkronkan lagi.',
    ignoredHint:
      'Diabaikan kali ini. Sinkronisasi berikutnya akan bertanya lagi.',
    remindersHint:
      'Tidak diubah oleh sinkronisasi ini. Periksa apakah perlu dinonaktifkan, diaktifkan, atau dihapus.',
    more: 'Item lainnya di "Lihat detail": {{value}}',
    departmentsNotWritten: 'Departemen yang tidak ditulis',
    departmentsNotWrittenHint:
      'Akun yang ditulis tanpa departemennya: {{value}}. Atasi masalah sesuai catatan, lalu sinkronkan lagi.',
  },
  records: {
    columns: {
      time: 'Waktu',
      source: 'Sumber',
      result: 'Status',
      outcome: 'Hasil',
      actor: 'Dijalankan oleh',
    },
    moreOf: 'Tindakan untuk sinkronisasi pada {{time}}',
    allSources: 'Semua sumber',
    unknownSource: 'Sumber tidak dikenal',
    allResults: 'Semua status',
    deleted: 'Dihapus',
    unchanged: 'Tidak ada perubahan',
    nothingWritten: 'Tidak ada yang ditulis',
    incomplete: 'Penulisan tidak selesai',
    incompleteHint:
      'Yang sudah ditulis dipertahankan, dan sinkronisasi berikutnya tidak membuatnya dua kali.',
    emptyTitle: 'Belum ada sinkronisasi',
    emptyDescription:
      'Sinkronisasi yang dimulai dari "Sumber" tercantum di sini.',
    noMatch: 'Tidak ada sinkronisasi yang cocok',
    noMatchHint: 'Coba sumber atau status lain.',
  },
  record: {
    title: 'Detail sinkronisasi',
    finished: 'Selesai pada',
    read: 'Dibaca',
    usersRead: 'Pengguna: {{value}}',
    departmentsRead: 'Departemen: {{value}}',
    gone: 'Sinkronisasi ini sudah tidak ada.',
    failed: 'Sinkronisasi tidak dapat dimuat.',
  },
  tree: {
    name: 'Departemen setelah sinkronisasi',
    change: 'Perubahan',
    hint: 'Ditampilkan menurut susunan setelah sinkronisasi. Departemen abu-abu tidak berubah.',
    hintRecord:
      'Ditampilkan menurut susunannya. Departemen abu-abu tidak berubah.',
    showAll: 'Tampilkan departemen tanpa perubahan ({{value}})',
    showChanged: 'Tampilkan yang berubah saja',
    renamed: 'Nama diganti',
    moved: 'Dipindahkan',
    was: 'Sebelumnya: {{name}}',
    wasUnder: 'Sebelumnya di bawah: {{name}}',
    top: 'tingkat teratas',
    renames:
      'Departemen yang ada "{{name}}" (anggota: {{value}}), namanya diganti karena sama',
    renamedBefore: 'Sebelumnya: {{name}} (diganti karena namanya sama)',
    container:
      'Semua departemen dari sumber ini ditempatkan di bawah departemen ini',
  },
  item: {
    name: 'Nama',
    outcome: 'Hasil',
    expected: 'Hasil yang diharapkan',
    notes: 'Catatan',
    users: 'Pengguna',
    total: 'Total: {{count}}',
    search: 'Cari nama, nama pengguna, atau email',
    empty: 'Tidak ada perubahan',
    noMatch: 'Tidak ada yang cocok',
    noMatchHint: 'Coba kata kunci atau filter lain.',
    department: 'Departemen',
    departments: 'Departemen',
  },
  outcome: {
    all: 'Semua hasil',
    create: 'Dibuat',
    link: 'Ditautkan',
    update: 'Diperbarui',
    error: 'Kesalahan',
    ignore: 'Diabaikan',
    reminder: 'Pengingat',
    count: '{{outcome}} {{value}}',
    option: '{{outcome}} ({{value}})',
    separator: ', ',
  },
  change: {
    account: 'Ditautkan ke akun "{{to}}"',
    name: 'Nama: {{from}} → {{to}}',
    email: 'Email: {{from}} → {{to}}',
    none: 'kosong',
    placeholder: 'sementara',
    primaryDepartment: 'Departemen utama: {{from}} → {{to}}',
    primaryDepartmentAdded: 'Departemen utama: {{to}}',
    primaryDepartmentEnded: 'Departemen utama: {{from}} → tidak ada',
    departmentAdded: 'Departemen tambahan: {{to}}',
    departmentEnded: 'Tidak lagi di: {{from}}',
  },
  note: {
    PERMISSION_SET_MISSING:
      'Set izin untuk akun baru tidak ada. Ubah di Autentikasi.',
    CHANGED_SINCE_REVIEW:
      'Berubah setelah ditinjau. Sinkronisasi berikutnya akan memprosesnya lagi.',
    WRITE_FAILED: 'Gagal menulis. Sinkronkan lagi.',
    IGNORED_ONCE:
      'Diabaikan kali ini. Sinkronisasi berikutnya akan bertanya lagi.',
    IGNORED_ALWAYS: 'Selalu diabaikan. Pulihkan di pengaturan sumber.',
    CREATE_DISABLED:
      '"Buat akun untuk pengguna baru" nonaktif untuk sumber ini',
    SOURCE_DISABLED:
      'Dinonaktifkan di sumber, tetapi masih dapat masuk ke sistem ini',
    SOURCE_MISSING: 'Tidak ditemukan di sumber. Dipertahankan di sistem ini.',
    LOCAL_DISABLED: 'Dinonaktifkan di sistem ini. Tidak diperbarui.',
    LOCAL_DELETED: 'Dihapus di sistem ini. Tidak dibuat lagi.',
    LINKED_AUTO: {
      both: 'Ditautkan otomatis: nama pengguna dan email sama',
      email: 'Ditautkan otomatis: email sama',
      username: 'Ditautkan otomatis: nama pengguna sama',
    },
    LINKED_DISABLED:
      'Akun ini nonaktif. Aktifkan agar dapat masuk dan profilnya diperbarui.',
    PROFILE_KEPT: 'Nama dan email tetap diperbarui oleh "{{sourceName}}"',
    PROFILE_TAKEN: 'Nama dan email kini diperbarui oleh "{{sourceName}}"',
    USERNAME_EMPTY: {
      taken: 'Nama pengguna dikosongkan: sudah dipakai',
      shared: 'Nama pengguna dikosongkan: sama dengan pengguna baru lain',
      invalid: 'Nama pengguna dikosongkan: tidak memenuhi aturan',
    },
    EMAIL_MISSING: 'Sumber tidak memiliki email. Email sementara digunakan.',
    EMAIL_TAKEN: 'Email sudah dipakai. Email sementara digunakan.',
    EMAIL_SHARED:
      'Email sama dengan "{{names}}" di sumber. Email sementara digunakan.',
    EMAIL_KEPT: 'Email baru dipakai akun lain. Email saat ini dipertahankan.',
    DEPARTMENT_NAME_INVALID:
      'Nama departemen terlalu panjang atau ganda. Ubah di sumber.',
    REPORTING_CYCLE:
      'Garis pelaporan membentuk lingkaran, jadi tidak ada departemen yang ditulis: {{people}}',
    DEPARTMENT_RENAMED:
      'Departemen yang ada dengan nama ini diganti menjadi "{{newName}}"',
    DEPARTMENT_MOVED_BACK:
      'Dipindahkan di sistem ini. Dikembalikan ke posisi yang ditetapkan sumber.',
    DEPARTMENT_STAY: 'Nama dan posisinya dipertahankan',
    DEPARTMENT_SKIPPED:
      'Departemen "{{departments}}" tidak disinkronkan. Hanya akunnya.',
    DEPARTMENT_RECREATED: 'Dihapus di sistem ini, tetapi masih ada di sumber',
    DEPARTMENT_NAME_CONVERTED: '"/" dalam nama diubah menjadi "／"',
    PARENT_SKIPPED:
      'Tidak disinkronkan karena departemen induk "{{name}}" juga tidak',
    MEMBERSHIP_NOT_WRITTEN:
      'Akun sudah ditulis, tetapi departemennya belum. Sinkronkan lagi.',
    MEMBERSHIP_KEPT:
      '{{departments}} dipertahankan sebagai departemen tambahan',
    LEADER_VACANT: '{{departments}} tidak akan memiliki pemimpin',
    PROFILE_KEPT_WITH_DEPARTMENT:
      'Nama, email, dan departemen utama tetap diperbarui oleh "{{sourceName}}"',
    PROFILE_TAKEN_WITH_DEPARTMENT:
      'Nama, email, dan departemen utama kini diperbarui oleh "{{sourceName}}"',
  },
  errors: {
    failed: 'Terjadi kesalahan. Coba lagi.',
    denied: 'Anda tidak memiliki izin untuk mengelola sinkronisasi pengguna.',
    invalid: 'Beberapa pengaturan tidak valid. Periksa dan coba lagi.',
    tooLarge:
      'Permintaan melebihi ukuran yang diizinkan server. Minta administrator menaikkan batasnya, atau persempit cakupan sinkronisasi.',
  },
  actions: {
    close: 'Tutup',
    done: 'Selesai',
  },
  common: {
    actions: 'Tindakan',
    cancel: 'Batal',
    confirm: 'Konfirmasi',
    delete: 'Hapus',
    discard: 'Buang',
    discardConfirm: 'Buang perubahan yang belum disimpan?',
    discardHint: 'Perubahan yang belum disimpan akan hilang.',
    edit: 'Edit',
    loading: 'Memuat',
    refresh: 'Muat ulang',
    view: 'Lihat',
  },
  dataTable: {
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    firstPage: 'Ke halaman pertama',
    hideColumn: 'Sembunyikan',
    lastPage: 'Ke halaman terakhir',
    nextPage: 'Ke halaman berikutnya',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    previousPage: 'Ke halaman sebelumnya',
    rowsPerPage: 'Baris per halaman',
    selectPage: 'Pilih semua di halaman ini',
    selectedCount: '{{selected}} dari {{total}} baris dipilih.',
    sort: 'Urutkan',
    sortAscending: 'Naik',
    sortBy: 'Urutkan menurut',
    sortDefault: 'Urutan bawaan',
    sortDescending: 'Turun',
  },
  listFeedback: {
    clear: 'Hapus filter',
    forbidden: 'Akses ditolak',
    unauthenticated: 'Sesi berakhir',
    listChanged: 'Daftar telah berubah. Silakan coba lagi.',
    loading: 'Memuat',
    refreshFailed: 'Gagal menyegarkan; menampilkan data sebelumnya',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    signIn: 'Masuk',
  },
  pendingFeedback: {
    longWait:
      'Ini memakan waktu lebih lama dari biasanya. Anda dapat terus menunggu.',
    working: 'Memproses…',
  },
  routeOverlay: {
    close: 'Tutup',
  },
  status: {
    loading: 'Memuat',
    refreshing: 'Menyegarkan',
  },
};

export default idID;
