import type { TaskCenterUiLocale } from './en-US.js';

const idID: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Sumber tugas',
      search: 'Cari jenis tugas',
      noMatches: 'Tidak ada jenis tugas yang cocok',
      clearSearch: 'Hapus pencarian',
      expand: 'Bentangkan {{name}}',
      collapse: 'Ciutkan {{name}}',
      subjects: 'Jenis tugas {{name}}',
      pending: '{{count}} perlu ditangani',
    },
    tabs: {
      pending: 'Perlu ditangani',
      closed: 'Selesai',
      all: 'Semua',
    },
    groups: {
      today: 'Hari ini',
      yesterday: 'Kemarin',
      earlier: 'Sebelumnya',
    },
    time: {
      received: 'Diterima {{time}}',
      closed: 'Ditutup {{time}}',
    },
    selection: {
      select: 'Pilih “{{name}}”',
      lockedTask:
        '“{{name}}” tidak dapat dipilih: {{type}} sedang dipilih, dan hanya tugas sejenis yang dapat dipilih bersamaan',
      otherType:
        '{{type}} sedang dipilih; hanya tugas sejenis yang dapat dipilih bersamaan',
      unsupportedTask: '“{{name}}” tidak memiliki tindakan massal',
      unsupported: 'Tugas jenis ini ditangani satu per satu',
    },
    bulk: {
      label: 'Tindakan massal',
      selected: '{{count}} dipilih',
      clear: 'Hapus pilihan',
      cancel: 'Batal',
      skipped:
        '{{count}} tugas lain yang dipilih tidak mendukung tindakan ini dan tidak akan berubah.',
    },
    empty: {
      pending: {
        title: 'Semua sudah ditangani',
        description: 'Tidak ada yang menunggu Anda di sini.',
      },
      closed: {
        title: 'Belum ada yang selesai',
        description:
          'Tugas yang Anda selesaikan atau yang dibatalkan akan muncul di sini.',
      },
      all: {
        title: 'Tidak ada tugas',
        description:
          'Tugas jenis ini akan muncul di sini saat Anda menerimanya.',
      },
      showAll: 'Tampilkan semua',
    },
    loading: 'Memuat tugas',
    pagination: {
      label: 'Halaman',
      summary: 'Halaman {{page}} dari {{pages}}, {{total}} tugas',
      previous: 'Sebelumnya',
      next: 'Berikutnya',
    },
  },
};

export default idID;
