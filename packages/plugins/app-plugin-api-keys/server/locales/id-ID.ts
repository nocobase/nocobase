import audit from '../../locales/id-ID.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Pemeliharaan kunci API',
      description:
        'Menonaktifkan kunci yang tidak digunakan sesuai aturan dan mengirim pengingat ketidakaktifan dan kedaluwarsa.',
    },
  },
  reminders: {
    unnamedKey: 'Kunci API',
    expiry: {
      title: 'Kunci API “{{name}}” akan segera kedaluwarsa',
      body: '“{{name}}” kedaluwarsa pada {{date}}. Rotasi sebelum tanggal itu agar tetap berfungsi.',
    },
    idle: {
      title: 'Kunci API “{{name}}” akan dinonaktifkan',
      body: '“{{name}}” sudah lama tidak digunakan. Jika tetap tidak digunakan, kunci ini akan dinonaktifkan pada {{date}}.',
    },
  },
};

export default resource;
