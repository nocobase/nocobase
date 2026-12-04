import type { TableViewsResource } from './en-US.js';

const idID: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'Pengaturan tabel',
      title: 'Pengaturan tabel',
      description:
        'Kolom, urutan, filter default, dan ekspor pribadi pada daftar yang menyediakan pengaturan tabel.',
      customize: 'Gunakan pengaturan tabel',
      publish: 'Tetapkan default tabel untuk semua orang',
    },
    settings: 'Pengaturan tabel',
    settingsCustomized: 'Pengaturan tabel (pengaturan Anda berlaku)',
    search: 'Cari',
    export: 'Ekspor',
    exporting: 'Mengekspor…',
    exportFailed: 'Ekspor tidak dapat diselesaikan. Coba lagi.',
    loadFailed: 'Pengaturan tabel tidak dapat dimuat.',
    retry: 'Coba lagi',
    defaultRange: 'Rentang default: {{conditions}}',
    and: '; ',
    me: 'Saya',
    ops: {
      eq: 'adalah',
      ne: 'bukan',
      contains: 'berisi',
      gte: 'paling sedikit',
      lte: 'paling banyak',
      empty: 'kosong',
      notEmpty: 'tidak kosong',
      within: 'dalam',
    },
    ranges: {
      today: 'hari ini',
      thisWeek: 'minggu ini',
      thisMonth: 'bulan ini',
      lastNDays: 'N hari terakhir',
      lastDays_one: '{{count}} hari terakhir',
      lastDays_other: '{{count}} hari terakhir',
    },
    errors: {
      pending:
        'Penyimpanan sebelumnya mungkin belum selesai. Coba lagi, atau muat ulang halaman untuk memeriksa.',
      forbidden: 'Anda tidak memiliki izin untuk membuat perubahan ini.',
      notFound: 'Tabel ini tidak lagi menyediakan pengaturan.',
      fieldNotAllowed:
        'Tabel ini tidak dapat difilter atau diurutkan dengan cara itu.',
      failed: 'Pengaturan tidak dapat disimpan. Coba lagi.',
    },
    drawer: {
      title: 'Pengaturan tabel',
      description:
        'Hanya berlaku untuk Anda. Perubahan langsung diterapkan dan disimpan otomatis.',
      saving: 'Menyimpan…',
      saved: 'Tersimpan',
      tabs: {
        columns: 'Kolom',
        sort: 'Urutan',
        filters: 'Filter default',
        display: 'Tampilan',
      },
      show: 'Tampilkan {{name}}',
      label: 'Nama tampilan untuk {{name}}',
      rename: 'Ganti nama {{name}}',
      confirmLabel: 'Simpan nama',
      originalName: 'Nama asli: {{name}}',
      drag: 'Seret atau gunakan tombol panah untuk mengurutkan ulang {{name}}',
      freeze: 'Bekukan kolom awal',
      freezeNone: 'Tidak ada',
      freezeCount_one: '{{count}} kolom pertama',
      freezeCount_other: '{{count}} kolom pertama',
      widthHint:
        'Seret tepi kolom di header tabel untuk mengubah lebarnya; klik dua kali untuk menyesuaikan dengan isi.',
      addSort: 'Tambah bidang urutan',
      noSort: 'Tidak ada bidang urutan; urutan default tabel berlaku.',
      sortField: 'Bidang urutan',
      direction: 'Arah',
      ascending: 'Naik',
      descending: 'Turun',
      remove: 'Hapus',
      filtersHint:
        'Baris yang ditampilkan tabel saat dibuka; baris harus memenuhi semua kondisi. Filter pada tabel menyaring lebih lanjut dalam rentang ini.',
      addFilter: 'Tambah kondisi',
      noFilters: 'Tidak ada kondisi; semua baris ditampilkan.',
      filterField: 'Bidang',
      operator: 'Kondisi',
      value: 'Nilai',
      days: 'Jumlah hari',
      density: 'Tinggi baris',
      densities: {
        compact: 'Rapat',
        standard: 'Standar',
        comfortable: 'Lega',
      },
      pageSize: 'Baris per halaman',
      reset: 'Pulihkan default',
      done: 'Selesai',
      cancel: 'Batal',
      setEveryoneDefault: 'Tetapkan sebagai default untuk semua',
      publishTitle: 'Jadikan pengaturan ini default untuk semua orang?',
      publishDescription:
        'Orang tanpa pengaturan sendiri akan melihat tabel dengan kolom, urutan, filter default, dan tampilan ini. Orang yang sudah punya pengaturan sendiri tidak terpengaruh.',
      publishConfirm: 'Tetapkan sebagai default',
      restoreOwnDefault: 'Pulihkan default tabel',
      restoreTitle: 'Pulihkan default bawaan tabel untuk semua orang?',
      restoreDescription:
        'Orang tanpa pengaturan sendiri akan kembali melihat tabel seperti yang ditentukan aplikasi. Orang dengan pengaturan sendiri tidak terpengaruh.',
      restoreConfirm: 'Pulihkan',
    },
  },
};

export default idID;
