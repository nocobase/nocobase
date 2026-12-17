import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const idID: OrganizationClientResource = {
  recordAccess: accessLabels['id-ID'],
  permissions: {
    organization: 'Organisasi',
    actions: {
      read: 'Lihat departemen dan anggota',
      manage: 'Kelola departemen dan anggota',
    },
  },
  navigation: {
    organization: 'Organisasi',
    departments: 'Departemen',
    members: 'Anggota',
  },
  actions: {
    loading: 'Memuat',
    close: 'Tutup',
    cancel: 'Batal',
    retry: 'Coba lagi',
    create: 'Buat',
    save: 'Simpan',
    delete: 'Hapus',
    rename: 'Ganti nama',
    createRoot: 'Buat departemen akar',
    createChild: 'Tambah subdepartemen',
  },
  tree: {
    check: 'Pilih {{name}}',
    title: 'Departemen',
    expand: 'Bentangkan {{name}}',
    collapse: 'Ciutkan {{name}}',
    dropHint: 'Lepaskan untuk memindahkan {{name}} ke bawah {{target}}.',
    dragHint:
      'Seret departemen ke departemen lain untuk memindahkannya ke sana.',
  },
  departments: {
    title: 'Departemen',
    description:
      'Susun pohon departemen. Orang dimasukkan ke departemen di halaman Anggota.',
    search: 'Cari departemen',
    empty: {
      title: 'Mulai bangun struktur organisasi Anda',
      description:
        'Buat departemen akar terlebih dahulu. Setelah itu Anda dapat menambah subdepartemen, mengatur anggota, dan menetapkan penanggung jawab.',
      readOnly:
        'Struktur organisasi belum dibuat. Minta administrator yang mengelola organisasi untuk membuatnya.',
    },
    createChild: 'Tambah subdepartemen',
    createChildDescription: 'Departemen baru ditempatkan di bawah {{parent}}.',
    rename: 'Ganti nama departemen',
    deleteTitle: 'Hapus {{name}}?',
    deleteDescription: 'Departemen akan dihapus secara permanen.',
  },
  setup: {
    label: 'Penyiapan organisasi',
    members:
      'Struktur organisasi belum dibuat. Buat departemen untuk mengatur anggota.',
    action: 'Buka Departemen',
  },
  details: {
    title: 'Detail departemen',
    memberCount:
      '{{direct}} di departemen ini · {{total}} termasuk subdepartemen',
    separator: ', ',
    viewMembers: 'Lihat anggota',
    viewMembersOf: 'Lihat anggota {{name}}',
  },
  fields: {
    name: 'Nama',
    parent: 'Departemen induk',
    head: 'Manajer departemen',
    members: 'Anggota',
    children: 'Subdepartemen',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'Departemen akar mewakili seluruh organisasi dan tidak dapat dihapus.',
      HAS_CHILDREN:
        'Departemen ini memiliki subdepartemen. Pindahkan atau hapus subdepartemen tersebut sebelum menghapusnya.',
      HAS_MEMBERS:
        'Departemen ini memiliki anggota. Keluarkan mereka di halaman Anggota sebelum menghapusnya.',
      HAS_DELETED_ACCOUNTS:
        'Departemen ini masih memiliki penugasan dari akun yang telah dihapus, sehingga tidak dapat dihapus.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'Departemen akar tidak dapat dipindahkan.',
      INVALID_PARENT:
        'Departemen tidak dapat dipindahkan ke bawah dirinya sendiri atau salah satu subdepartemennya.',
      DEPARTMENT_NAME_TAKEN:
        'Tujuan sudah memiliki subdepartemen dengan nama ini.',
      SAME_PARENT: 'Departemen sudah berada di sana.',
    },
  },
  toasts: {
    created: '{{name}} dibuat',
    renamed: 'Nama diganti menjadi {{name}}',
    moved: '{{name}} dipindahkan ke bawah {{parent}}',
    deleted: '{{name}} dihapus',
    added: '{{added}} ditambahkan ke {{department}}',
    addedSkipped:
      '{{added}} ditambahkan ke {{department}}; {{skipped}} sudah menjadi anggota',
    departmentsSaved: 'Departemen {{name}} disimpan',
    transferred:
      'Departemen utama {{count}} orang diubah; {{skipped}} dilewati',
    versioned: '{{title}} · versi organisasi {{version}}',
  },
  search: {
    noDepartments: 'Tidak ada departemen yang cocok.',
    empty: 'Tidak ada departemen atau orang yang cocok.',
    departments: 'Departemen',
    people: 'Orang',
    noDepartment: 'Tidak berada di departemen mana pun',
  },
  members: {
    title: 'Anggota',
    description:
      'Lihat semua orang, pilih departemen setiap orang, departemen utamanya, dan manajer departemen, lalu tambahkan orang ke departemen.',
    search: 'Cari departemen, nama, atau nama pengguna',
    personTitle: '{{name}} di seluruh organisasi',
    clearPerson: 'Hapus',
    refreshing:
      'Memuat ulang daftar setelah menyimpan. Memilih dan mengubah departemen dapat dilakukan lagi setelah selesai.',
    refreshFailed:
      'Departemen yang disimpan tidak dapat dimuat ulang. Coba lagi sebelum mengubahnya.',
    add: 'Tambah anggota',
    addTitle: 'Tambahkan anggota ke “{{name}}”',
    addDescription:
      'Pilih orang yang akan ditambahkan ke {{name}}. Orang yang sudah menjadi anggota akan dilewati.',
    searchPeople: 'Cari berdasarkan nama, nama pengguna, atau email',
    people: 'Orang',
    chosen: 'Orang terpilih',
    unchoose: 'Hapus {{name}} dari pilihan',
    noPeople: 'Tidak ada orang yang cocok.',
    alreadyMember: 'Sudah ada di departemen ini',
    addSubmit: 'Tambah ({{count}})',
    empty: {
      title: 'Tidak ada anggota',
      description: 'Belum ada siapa pun di sini.',
      readOnly: 'Tidak ada yang menjadi anggota departemen ini.',
    },
    includeDescendants: 'Sertakan subdepartemen',
    headBadge: 'Manajer',
    total: 'Total: {{count}}',
    allPeople: 'Semua orang',
    unassigned: 'Tanpa departemen',
    tabs: {
      all: 'Semua',
      own: 'Hanya departemen ini',
    },
    scope: 'Tampilkan',
    searchTitle: 'Cari “{{q}}”',
    picked: '{{count}} dipilih',
    clearPicked: 'Kosongkan',
    pick: 'Pilih {{name}}',
    pickPage: 'Pilih semua di halaman ini',
    moreHint:
      'Menampilkan {{count}} orang pertama dari {{total}}. Cari untuk mempersempit daftar.',
    joinsMain: '{{name}}: bergabung sebagai departemen utama',
    joinsOther:
      '{{name}}: bergabung sebagai departemen lain; departemen utama tidak berubah',
  },
  columns: {
    name: 'Nama',
    username: 'Nama pengguna',
    actions: 'Tindakan',
    mainDepartment: 'Departemen utama',
    otherDepartments: 'Departemen lain',
  },
  pagination: {
    previous: 'Halaman sebelumnya',
    next: 'Halaman berikutnya',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Terjadi kesalahan. Coba lagi.',
    AUTHORIZATION_DENIED: 'Anda tidak memiliki izin untuk melakukan ini.',
    DEPARTMENT_NOT_FOUND:
      'Departemen sudah tidak ada. Muat ulang untuk melihat departemen terbaru.',
    ROOT_DEPARTMENT_EXISTS: 'Organisasi sudah memiliki departemen akar.',
    ROOT_DEPARTMENT_LOCKED:
      'Departemen akar tidak dapat dipindahkan atau dihapus.',
    DEPARTMENT_NAME_TAKEN:
      'Departemen lain dengan induk yang sama sudah menggunakan nama ini.',
    INVALID_PARENT:
      'Departemen tidak dapat dipindahkan ke bawah dirinya sendiri atau salah satu subdepartemennya.',
    INVALID_DEPARTMENT_NAME: 'Masukkan nama sepanjang 1 hingga 100 karakter.',
    DEPARTMENT_NOT_EMPTY:
      'Keluarkan anggota dan subdepartemen sebelum menghapus departemen ini.',
    HEAD_POSITION_MISSING:
      'Departemen ini tidak dapat memiliki manajer departemen.',
    MEMBER_POSITION_MISSING: 'Orang tidak dapat ditambahkan ke departemen ini.',
    NOT_A_MEMBER: 'Orang ini sudah tidak berada di departemen tersebut.',
    USER_NOT_FOUND:
      'Akun yang dipilih sudah tidak ada atau tidak dapat bergabung dengan departemen.',
    ORGANIZATION_BUSY:
      'Orang lain sedang mengubah organisasi. Coba lagi sebentar lagi.',
    PRIMARY_REQUIRED: 'Pilih tepat satu departemen utama.',
    VALIDATION_FAILED: 'Perubahan melanggar aturan organisasi:',
  },
  changes: {
    after: 'Setelah disimpan:',
    chooseDepartment: 'Pilih departemen…',
    noDepartmentMatches: 'Tidak ada departemen yang cocok',
    edit: 'Ubah departemen',
    editFor: 'Ubah departemen {{name}}',
    editTitle: 'Departemen {{name}}',
    editAccount: 'Akun: {{account}}',
    editDescription:
      'Seseorang dapat menjadi anggota beberapa departemen, dan salah satunya harus menjadi departemen utama. Menghapus departemen tidak menghapus akun orang tersebut.',
    departmentRow: 'Departemen {{index}}',
    head: 'Manajer departemen',
    main: 'Departemen utama',
    remove: 'Hapus',
    removeRow: 'Hapus departemen {{index}}',
    addRow: 'Tambah departemen',
    noRows:
      'Tidak ada departemen. Menyimpan akan mengeluarkan orang ini dari semua departemen.',
    missingDepartment: 'Ada baris yang belum memilih departemen.',
    missingMain:
      'Belum ada departemen utama: pilih satu di kolom Departemen utama.',
    nothing: 'Belum ada perubahan.',
    batchTitle: 'Ubah departemen secara massal',
    batchDescription:
      'Pindahkan departemen utama {{count}} orang terpilih ke satu departemen yang sama.',
    newMain: 'Departemen utama baru',
    previousMain: 'Departemen utama sebelumnya',
    previous: {
      end: 'Hapus',
      keep: 'Pertahankan sebagai departemen lain',
    },
  },
  business: {
    departments: 'Departemen',
    allDepartments: 'Semua departemen',
    search: 'Cari departemen',
    expand: 'Bentangkan {{name}}',
    collapse: 'Ciutkan {{name}}',
    expandAll: 'Bentangkan semua',
    collapseAll: 'Ciutkan semua',
    includeDescendants: 'Sertakan subdepartemen',
    clear: 'Hapus',
    clearSelection: 'Hapus pilihan',
    selectedCount: 'Dipilih: {{n}}',
    loading: 'Memuat departemen…',
    empty: 'Tidak ada departemen yang tersedia',
    noMatches: 'Tidak ada departemen yang cocok',
    failed: 'Departemen tidak dapat dimuat.',
    busy: 'Organisasi sedang berubah. Coba lagi.',
    forbidden: 'Anda tidak memiliki akses ke departemen ini.',
    signedOut: 'Masuk lagi untuk memuat departemen.',
    retry: 'Coba lagi',
    loadMore: 'Muat lebih banyak ({{shown}} dari {{total}})',
    placeholder: 'Pilih departemen',
    placeholderMultiple: 'Pilih departemen',
    primary: 'Utama',
    revoked: 'Dicabut',
    unavailable: 'Departemen tidak tersedia',
  },
};

export default idID;
