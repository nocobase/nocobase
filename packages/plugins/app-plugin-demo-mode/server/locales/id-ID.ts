import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Atur ulang data demo',
      description:
        'Periksa jadwal harian dan pulihkan data demo pada waktunya.',
    },
  },
  authorization: {
    title: 'Data demo',
    read: 'Lihat',
    manage: 'Buat dan hapus',
    configuration: 'Konfigurasi demo',
    configure: 'Konfigurasi',
  },
  errors: {
    readOnly: 'Ini adalah demo. Perubahan tidak dapat disimpan.',
  },
};
export default resource;
