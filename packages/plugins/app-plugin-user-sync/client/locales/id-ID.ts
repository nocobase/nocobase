import type { UserSyncClientLocale } from './en-US.js';

const idID: UserSyncClientLocale = {
  title: 'Sinkronisasi pengguna',
  description: 'Sinkronkan pengguna dan departemen dari direktori eksternal.',
  permission: {
    title: 'Sinkronisasi pengguna',
    manage: 'Kelola sinkronisasi pengguna',
    manageDescription:
      'Dapat membuat dan menautkan akun serta mengubah semua departemen.',
  },
  sources: {
    add: 'Tambah sumber',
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
    noAuthenticator:
      'Tidak ada metode masuk yang tersedia. Tambahkan di Autentikasi, lalu kembali ke sini.',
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
  errors: {
    failed: 'Terjadi kesalahan. Coba lagi.',
    denied: 'Anda tidak memiliki izin untuk mengelola sinkronisasi pengguna.',
    invalid: 'Beberapa pengaturan tidak valid. Periksa dan coba lagi.',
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
