import type { SchedulerResource } from './en-US.js';

const idID: SchedulerResource = {
  nav: {
    automation: 'Otomatisasi',
  },
  authorization: {
    title: 'Jadwal',
    read: 'Baca',
    manage: 'Kelola',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Bersihkan riwayat jalannya jadwal',
      description:
        'Menghapus jalannya jadwal yang lebih lama dari hari retensi dan menjaga setiap jadwal dalam batasnya; jalannya yang gagal disimpan selama seluruh masa retensi.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Aktifkan jadwal',
      disableSchedule: 'Nonaktifkan jadwal',
      runSchedule: 'Jalankan jadwal sekarang',
      retryOccurrence: 'Ulangi jalannya jadwal',
      updateConfig: 'Ubah pengaturan penjadwal',
    },
  },
};

export default idID;
