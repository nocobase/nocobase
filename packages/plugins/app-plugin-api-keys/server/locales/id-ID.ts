import audit from '../../locales/id-ID.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Pemeliharaan kunci API',
      description:
        'Nonaktifkan kunci yang tidak digunakan sesuai aturan dan kirim pengingat ketidakaktifan dan kedaluwarsa.',
    },
  },
};

export default resource;
