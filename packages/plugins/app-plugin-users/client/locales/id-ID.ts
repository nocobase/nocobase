import auditLabels from '../../locales/id-ID.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Akun saya',
    myDepartment: 'Departemen saya',
    nonProtected: 'Akun tidak dilindungi (kecuali eksekutif)',
  },
  actions: {
    close: 'Tutup',
    done: 'Selesai',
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
    sortDescending: 'Turun',
    toggleColumns: 'Tampilkan/sembunyikan kolom',
    view: 'Tampilan',
  },
  formFeedback: {
    required: 'Isi kolom ini.',
    invalidValue: 'Periksa nilai ini.',
    denied:
      'Anda tidak dapat mengirim formulir ini dengan akses Anda saat ini. Masukan Anda tetap disimpan.',
    failed: 'Tidak dapat menyimpan. Masukan Anda tetap disimpan. Coba lagi.',
    field: 'Nilai ini ditolak. Periksa lalu coba lagi.',
    invalid: 'Periksa bidang yang ditandai lalu coba lagi.',
    network:
      'Tidak dapat terhubung. Periksa koneksi Anda lalu coba lagi. Masukan Anda tetap disimpan.',
  },
  listFeedback: {
    clear: 'Hapus filter',
    loading: 'Memuat',
    refreshFailed: 'Gagal menyegarkan; menampilkan data sebelumnya',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    signIn: 'Masuk',
    forbidden: 'Akses ditolak',
    unauthenticated: 'Sesi berakhir',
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
  management: {
    noMatch: 'Tidak ada pengguna yang cocok dengan pencarian atau filter.',
    loadFailed: 'Tidak dapat memuat pengguna',
    outcomeRetryRefused:
      'Percobaan ulang penyimpanan terakhir ditolak karena alasan di bawah, jadi masih belum diketahui apakah penyimpanan sebelumnya berhasil. Periksa daftar Pengguna terlebih dahulu. Jika tidak ada, pilih “Tidak tersimpan, lanjutkan” untuk mengubah formulir dan menyimpannya lagi.',
    assignRoleRequired:
      'Membuat pengguna juga menetapkan perannya, dan Anda tidak punya izin untuk menetapkan peran. Minta izin tersebut kepada administrator.',
    createdAt: 'Dibuat',
    delete: 'Hapus',
    deleteHint:
      'Akun akan dihapus dan tidak bisa masuk lagi. Tindakan ini tidak dapat dibatalkan.',
    deleteTitle: 'Hapus pengguna "{{name}}"?',
    edit: 'Ubah',
    hidePassword: 'Sembunyikan kata sandi',
    moreRoles: '+{{count}}',
    newPassword: 'Kata sandi baru',
    noRoleDefaultAccess:
      'Tidak ada peran yang dipilih. Pengguna ini tetap memiliki akses yang dimiliki setiap pengguna yang masuk.',
    passwordHint: 'Gunakan {{min}} hingga {{max}} karakter.',
    refresh: 'Muat ulang',
    resetPassword: 'Atur ulang kata sandi',
    resetPasswordRetry:
      'Percobaan terakhir belum selesai. Konfirmasi untuk mengirim kata sandi yang sama lagi.',
    resetPasswordHint:
      'Tetapkan kata sandi baru dan bagikan kepada pengguna ini dengan aman. Kata sandi saat ini tidak akan berlaku lagi.',
    resetPasswordTitle: 'Atur ulang kata sandi "{{name}}"?',
    showPassword: 'Tampilkan kata sandi',
    errors: {
      roleScopeRequired: 'Pilih peran untuk setiap cakupan peran yang wajib.',
      invalidRoleScopeValue:
        'Salah satu peran yang dipilih tidak dapat diberikan di sini. Muat ulang halaman lalu pilih lagi.',
      roleScopeNotFound:
        'Sebuah cakupan peran sudah tidak ada. Muat ulang halaman lalu coba lagi.',
      deletionNotConfigured:
        'Aplikasi ini tidak mendukung penghapusan pengguna. Nonaktifkan akun sebagai gantinya.',
      emailConflict: 'Email ini sudah digunakan akun lain.',
      invalidInvitation:
        'Satu atau beberapa alamat tidak dapat diundang. Periksa lalu coba lagi.',
      invitationClosed:
        'Undangan ini sudah diterima atau dicabut. Muat ulang daftar.',
      invitationLinkForbidden:
        'Hanya pengirim undangan yang dapat memperoleh tautannya. Kirim ulang lewat email sebagai gantinya.',
      lastAssignment:
        'Ini akun terakhir yang memegang peran yang harus selalu dimiliki seseorang. Tetapkan peran itu ke akun lain terlebih dahulu.',
      precondition: 'Tindakan ini tidak diizinkan dalam status akun saat ini.',
      protectedRole:
        'Peran ini dilindungi dan tidak dapat ditetapkan atau dihapus di sini.',
      selfDelete: 'Anda tidak dapat menghapus akun Anda sendiri.',
      serviceAccountPassword:
        'Akun layanan tidak memiliki kata sandi; akun ini hanya masuk dengan kunci API.',
      invalidUsername:
        'Nama pengguna ini tidak memenuhi aturan: 3–30 karakter, hanya huruf Latin, angka, garis bawah (_), dan titik (.).',
      usernameCharacters:
        'Nama pengguna hanya boleh berisi huruf Latin, angka, garis bawah (_), dan titik (.), tanpa spasi, tanda hubung, atau karakter lain.',
      usernameLength: 'Nama pengguna harus terdiri dari 3 hingga 30 karakter.',
      usernameConflict: 'Nama pengguna ini sudah digunakan akun lain.',
    },
    actions: 'Tindakan',
    actionsFor: 'Tindakan untuk {{name}}',
    all: 'Semua status',
    allRoles: 'Semua peran',
    assignedRoles: 'Peran yang ditetapkan',
    backToSource: 'Kembali ke halaman sebelumnya',
    cancel: 'Batal',
    confirm: 'Konfirmasi',
    conflict:
      'Permintaan bertentangan dengan data saat ini. Tinjau catatan terbaru sebelum mencoba lagi.',
    create: 'Buat',
    created: 'Pengguna "{{name}}" dibuat',
    denied: 'Anda tidak memiliki akses. Hubungi administrator.',
    disable: 'Nonaktifkan',
    disableHint:
      'Pengguna ini tidak akan dapat masuk dan sesi yang ada akan berakhir.',
    disableTitle: 'Nonaktifkan pengguna "{{name}}"?',
    disabled: 'Nonaktif',
    discardHint: 'Perubahan yang belum disimpan akan hilang.',
    discardTitle: 'Buang perubahan?',
    keepEditing: 'Lanjutkan mengedit',
    discardChanges: 'Buang perubahan',
    editUser: 'Edit pengguna',
    userDetails: 'Detail pengguna',
    close: 'Tutup',
    email: 'Email',
    enable: 'Aktifkan',
    enableHint: 'Pengguna ini akan dapat masuk lagi.',
    enableTitle: 'Aktifkan pengguna "{{name}}"?',
    enabled: 'Aktif',
    failed: 'Permintaan tidak dapat diselesaikan. Coba lagi.',
    identityConflict: 'Email atau nama pengguna ini sudah digunakan.',
    invalidEmail: 'Masukkan alamat email yang valid',
    invalidRequest:
      'Beberapa nilai tidak valid. Periksa masukan atau filter Anda, lalu coba lagi.',
    listChanged: 'Daftar telah berubah. Silakan coba lagi.',
    loading: 'Memuat',
    missing: 'Catatan ini tidak ada atau telah dihapus.',
    name: 'Nama',
    newUser: 'Pengguna baru',
    noAssignedRoles: 'Tidak ada peran yang ditetapkan',
    noRoleAccess:
      'Pengguna ini tetap dapat masuk dan menggunakan fitur dasar akun. Peran tidak memberikan akses bisnis apa pun.',
    noRolesFound: 'Peran tidak ditemukan.',
    password: 'Kata sandi awal',
    passwordPolicy: 'Kata sandi tidak memenuhi kebijakan kata sandi saat ini.',
    required: 'Isi bidang ini',
    retry: 'Coba lagi',
    revokeHint:
      'Akun ini akan keluar dari semua browser dan perangkat. Pengguna harus masuk lagi untuk melanjutkan.',
    revokeRoleHint:
      'Akses yang diberikan oleh peran yang tercantum akan dicabut.',
    revokeRoleTitle: 'Cabut peran dari "{{name}}"?',
    revokeSessions: 'Cabut sesi',
    revokeTitle: 'Cabut sesi "{{name}}"?',
    roleFilter: 'Filter menurut peran',
    roleFilterIncomplete:
      'Pilih cakupan peran dan peran sekaligus, atau hapus filter.',
    save: 'Simpan',
    saved: '"{{name}}" disimpan',
    saving: 'Menyimpan…',
    searchRoles: 'Cari peran',
    selectRoles: 'Pilih peran',
    sessionEnded: 'Sesi Anda telah berakhir. Masuk lagi.',
    signInAgain: 'Masuk lagi',
    status: 'Status',
    total_one: '{{count}} pengguna',
    total_other: '{{count}} pengguna',
    userActionSaved: {
      resetPassword: 'Kata sandi "{{name}}" telah diatur ulang',
      delete: 'Pengguna "{{name}}" telah dihapus',
      disable: 'Pengguna "{{name}}" dinonaktifkan',
      enable: 'Pengguna "{{name}}" diaktifkan',
      revokeSessions: 'Sesi aktif "{{name}}" dicabut',
    },
    userSearch: 'Cari nama, nama pengguna, atau email',
    clearSearch: 'Hapus pencarian',
    outcomeUnresolved:
      'Hasil penyimpanan sebelumnya dari formulir ini tidak diketahui, dan isian sebelumnya sudah tidak ada. Periksa dulu daftar pengguna apakah sudah tersimpan. Jika tidak ada, pilih “Tidak tersimpan, lanjutkan” untuk mengisi formulir lagi.',
    outcomeNotSaved: 'Tidak tersimpan, lanjutkan',
    username: 'Nama pengguna',
    usernameHint:
      '3–30 karakter: hanya huruf Latin, angka, garis bawah (_), dan titik (.).',
    outcomeUnknown:
      'Hasil penyimpanan terakhir tidak diketahui; masukan Anda tetap disimpan di formulir. Coba lagi untuk mengirim isi yang sama, atau periksa daftar pengguna untuk melihat apakah sudah tersimpan.',
    users: 'Pengguna',
    usersDescription: 'Kelola akun, akses, dan sesi aktif.',
  },
  invitations: {
    tooManyEmails: 'Undang paling banyak {{max}} alamat sekaligus.',
    assignRoleRequired:
      'Akun baru wajib memiliki peran, sedangkan Anda tidak memiliki izin untuk menetapkan peran. Minta izin tersebut kepada administrator.',
    actionFailed: 'Undangan tidak dapat diperbarui',
    actionsFor: 'Tindakan untuk undangan ke {{email}}',
    copyLink: 'Salin tautan',
    copyManually:
      'Tidak dapat menyalin otomatis. Tautan sudah dipilih; salin sendiri.',
    done: 'Selesai',
    emails: 'Alamat email',
    emailsPlaceholder: 'Satu per baris, atau pisahkan dengan koma',
    emailsRequired: 'Masukkan setidaknya satu alamat email.',
    expired: 'Kedaluwarsa',
    expiredAt: 'Kedaluwarsa pada {{date}}',
    expiresAt: 'Kedaluwarsa {{date}}',
    invalidEmails: 'Alamat email tidak valid: {{emails}}',
    invite: 'Undang pengguna',
    inviteHint:
      'Setiap alamat menerima undangan untuk membuat akun. Alamat yang sudah memiliki akun dilewati.',
    inviteTitle: 'Undang pengguna',
    invitedBy: 'Diundang oleh {{name}}',
    inviting: 'Mengundang…',
    loadingRoles: 'Memuat peran yang dapat diberikan undangan…',
    linkCopied: 'Tautan disalin',
    linkFor: 'Tautan undangan untuk {{email}}',
    linkHint:
      'Tautan baru ini menggantikan tautan sebelumnya, yang tidak berlaku lagi.',
    linkTitle: 'Tautan undangan untuk {{email}}',
    newLink: 'Salin tautan baru',
    notSent:
      'Email undangan ke {{email}} tidak dapat dikirim. Coba lagi nanti.',
    outcome: {
      emailSent: 'Email undangan terkirim.',
      existingUser: 'Sudah memiliki akun; tidak ada undangan yang dibuat.',
      linkOnly:
        'Tidak ada email yang dikirim. Salin tautan dan bagikan kepada orang ini.',
    },
    pending: 'Menunggu',
    resend: 'Kirim ulang email',
    resent: 'Undangan dikirim ulang ke {{email}}',
    results: 'Hasil undangan',
    resultsHint: 'Hasil untuk setiap alamat:',
    revoke: 'Cabut',
    revokeHint:
      'Tautannya tidak akan berlaku lagi. Anda dapat mengundang alamat ini lagi nanti.',
    revokeTitle: 'Cabut undangan ke {{email}}?',
    revoked: 'Undangan ke {{email}} dicabut',
    send: 'Kirim undangan',
    title: 'Undangan ({{count}})',
  },
  page: {
    roles: 'Peran',
    loading: 'Memuat',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Pengguna',
      category: 'Akun',
      name: 'Undangan pengguna',
      trigger:
        'Administrator mengundang seseorang, atau mengirim ulang undangan, dengan opsi email dipilih.',
      recipients:
        'Orang yang diundang, di alamat email yang dimasukkan untuknya.',
      businessRule:
        'Dikirim setiap kali undangan dibuat atau dikirim ulang dengan opsi email dipilih. Tidak ada tombol terpisah untuk mematikannya.',
      languagePolicy:
        'Ditulis dalam satu bahasa yang dipilih saat mengundang: bahasa antarmuka pengundang, kecuali dipilih bahasa lain. Pengiriman ulang tetap memakai bahasa itu. Jika bahasa tersebut belum memiliki teks email, email memakai bahasa default aplikasi dan bahasa Inggris.',
      channel: 'Pengirim email undangan',
      variables: {
        app: 'Nama aplikasi',
        inviter: 'Nama orang yang mengirim undangan',
        items: 'Peran atau akses yang diberikan undangan',
        date: 'Kapan undangan kedaluwarsa, dalam bahasa email dan dalam UTC',
        url: 'Tautan untuk menerima undangan; pratinjau menggunakan tautan fiktif',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed: 'Beberapa orang yang dipilih tidak dapat dimuat.',
    types: {
      users: 'Pengguna tertentu',
      role: 'Pengguna dengan peran',
    },
    conditions: 'Orang yang dipilih',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'Belum ada orang yang dipilih. Pilih pengguna tertentu, atau tambahkan orang menurut peran, departemen, dan lainnya.',
    addCondition: 'Tambah orang',
    anyCondition:
      'Semua orang di bawah ini disertakan; yang berulang dihitung sekali.',
    reorder: 'Ubah urutan {{label}}',
    remove: 'Hapus {{label}}',
    unknownType:
      'Cara memilih “{{type}}” tidak tersedia di aplikasi ini. Hapus atau pasang plugin yang menyediakannya.',
    preview: 'Pratinjau pengguna',
    previewing: 'Membuat pratinjau…',
    previewResult: 'Hasil pratinjau',
    subject: 'orang terkait',
    previewFor: 'Pratinjau untuk',
    previewForPlaceholder: 'Cari orang berdasarkan nama',
    trace: {
      title: 'Cara mereka ditemukan',
      separator: ', ',
      more: 'dan {{count}} lainnya',
      nobody: 'tidak ada',
      withheld:
        'Anda tidak berwenang melihat orang dan departemen pada pilihan ini.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'Ada pilihan yang tidak dapat diproses. Perbaiki pilihan yang ditandai, lalu pratinjau lagi.',
    resolvedCount_one: '{{count}} pengguna',
    resolvedCount_other: '{{count}} pengguna',
    andMore_one: 'dan {{count}} lainnya',
    andMore_other: 'dan {{count}} lainnya',
    searchUsers: 'Cari pengguna berdasarkan nama',
    searchUsersFor: 'Cari pengguna untuk {{label}}',
    unavailableUser: 'Pengguna tidak tersedia',
    loading: 'Memuat…',
    searching: 'Mencari…',
    loadMore: 'Muat lebih banyak ({{shown}} dari {{total}})',
    noUsersFound: 'Tidak ada pengguna',
    loadUsersFailed: 'Pengguna tidak dapat dimuat.',
    searchRoles: 'Cari peran',
    searchRolesFor: 'Cari peran untuk {{label}}',
    roleScopeFor: 'Jenis peran untuk {{label}}',
    multipleRoles: 'Beberapa peran',
    noRolesFound: 'Tidak ada peran',
    loadRolesFailed: 'Peran tidak dapat dimuat.',
    missingRole: 'Peran yang dihapus: {{role}}',
    missingRoleScope: 'Jenis peran “{{scope}}” sudah tidak ada.',
    invalidCondition:
      'Pengaturan tersimpan pilihan ini tidak valid. Atur ulang atau hapus.',
    resetCondition: 'Atur ulang pilihan',
    errors: {
      incomplete: 'Lengkapi atau hapus pilihan ini.',
      unavailable: 'Cara memilih ini tidak tersedia di sini.',
      typeNotFound: 'Cara memilih ini tidak tersedia di server.',
      subjectRequired:
        'Pilihan ini bergantung pada orang yang dituju, dan belum ada yang dipilih.',
      referenceNotFound:
        'Sesuatu yang dirujuk pilihan ini sudah tidak ada, misalnya peran yang dihapus. Perbarui atau hapus pilihan ini.',
      invalidParams: 'Pilihan ini tidak lengkap atau tidak valid.',
      previewFailed: 'Pengguna tidak dapat dipratinjau. Coba lagi.',
      previewForbidden:
        'Pratinjau pengguna memerlukan izin untuk melihat pengguna.',
      previewForForbidden:
        'Pratinjau untuk orang lain memerlukan izin mengedit pengguna tersebut.',
      previewSubjectMissing: 'Pengguna ini sudah tidak ada. Pilih orang lain.',
    },
  },
  accept: {
    passwordTooLong: 'Kata sandi paling banyak {{max}} karakter.',
    signInFailed: 'Akun Anda telah dibuat, tetapi gagal masuk.',
    summarySeparator: ', ',
    title: 'Terima undangannya',
    language: 'Bahasa',
    description: '{{inviter}} mengundang Anda.',
    summary: 'Anda juga akan bergabung: {{items}}',
    loading: 'Memuat undangan…',
    email: 'Email',
    name: 'Nama',
    username: 'Nama pengguna (opsional)',
    outcomeUnknown:
      'Kami tidak dapat memastikan apakah akun Anda sudah dibuat. Masukan Anda tetap disimpan. Coba lagi untuk mengirim data yang sama; ini tidak akan pernah membuat akun kedua.',
    usernameHint:
      'Anda dapat menggunakan nama pengguna ini untuk masuk. 3–30 karakter: hanya huruf Latin, angka, garis bawah (_), dan titik (.).',
    password: 'Kata sandi',
    nameRequired: 'Masukkan nama Anda.',
    passwordTooShort:
      'Kata sandi harus terdiri dari setidaknya {{min}} karakter.',
    submit: 'Buat akun dan bergabung',
    join: 'Terima undangan',
    submitting: 'Bergabung…',
    signedIn:
      'Anda masuk sebagai {{name}}. Keluar untuk menerima undangan ini dengan akun baru.',
    signOut: 'Keluar',
    signOutFailed: 'Tidak dapat keluar.',
    existingAccount:
      'Alamat ini sudah memiliki akun. Masuklah untuk melanjutkan.',
    alreadyHaveAccount: 'Sudah punya akun? Masuk',
    goToLogin: 'Pergi untuk masuk',
    signOutAndSignIn: 'Keluar lalu pergi untuk masuk',
    verifyEmail:
      'Akun Anda telah dibuat. Email verifikasi telah dikirim ke {{email}}. Buka tautan di dalamnya, lalu masuk.',
    resendVerification: 'Kirim ulang email verifikasi',
    verificationResent:
      'Email verifikasi telah dikirim ulang ke {{email}}. Buka tautan di dalamnya, lalu masuk.',
    accountCreated: 'Akun Anda telah dibuat. Masuk untuk melanjutkan.',
    errors: {
      notFound: 'Tautan undangan ini tidak valid.',
      expired: 'Undangan ini telah kedaluwarsa. Minta yang baru.',
      accepted: 'Undangan ini telah diterima.',
      revoked: 'Undangan ini telah dicabut.',
      password: 'Kata sandi tidak memenuhi persyaratan.',
      usernameConflict:
        'Nama ini sudah digunakan sebagai nama pengguna atau email. Pilih nama lain.',
      accountConflict: 'Akun dengan alamat ini tidak dapat dibuat.',
      failed: 'Ada yang tidak beres. Silakan coba lagi.',
    },
  },
};

export default idID;
