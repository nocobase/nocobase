import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Tutup',
    done: 'Selesai',
  },
  dataTable: {
    noResults: 'Tidak ada hasil',
    sortAscending: 'Naik',
    sortDescending: 'Turun',
    sort: 'Urutkan',
    sortBy: 'Urutkan menurut',
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    selectPage: 'Pilih semua di halaman ini',
    hideColumn: 'Sembunyikan',
    view: 'Tampilan',
    toggleColumns: 'Tampilkan atau sembunyikan kolom',
    selectedCount: '{{selected}} dari {{total}} baris dipilih',
    rowsPerPage: 'Baris per halaman',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    firstPage: 'Ke halaman pertama',
    previousPage: 'Ke halaman sebelumnya',
    nextPage: 'Ke halaman berikutnya',
    lastPage: 'Ke halaman terakhir',
  },
  formFeedback: {
    required: 'Isi kolom ini.',
    invalidValue: 'Periksa nilai ini.',
    field: 'Nilai ini tidak diterima. Periksa lalu coba lagi.',
    invalid: 'Periksa kolom yang ditandai lalu coba lagi.',
    failed: 'Gagal menyimpan. Isian Anda tidak hilang. Coba lagi.',
    network:
      'Gagal terhubung. Periksa koneksi Anda lalu coba lagi. Isian Anda tidak hilang.',
    denied:
      'Akses Anda saat ini tidak mengizinkan pengiriman formulir ini. Isian Anda tidak hilang.',
  },
  listFeedback: {
    loading: 'Memuat',
    empty: 'Belum ada data',
    noResults: 'Tidak ada hasil',
    forbidden: 'Akses ditolak',
    unauthenticated: 'Sesi berakhir',
    failed: 'Gagal memuat daftar',
    refreshFailed: 'Gagal memuat ulang; data sebelumnya ditampilkan',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    clear: 'Hapus filter',
    signIn: 'Masuk',
  },
  status: {
    loading: 'Memuat',
    refreshing: 'Memuat ulang',
  },
  pendingFeedback: {
    working: 'Memproses…',
    longWait: 'Proses ini lebih lama dari biasanya. Anda dapat terus menunggu.',
  },
};

export default components;
