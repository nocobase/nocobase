import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  channels: {
    inApp: 'Dalam aplikasi',
  },
  providers: {
    builtIn: 'Bawaan',
  },
  errors: {
    authenticationRequired: 'Anda harus masuk.',
    invalidPageToken: 'pageToken bukan token yang diberikan oleh daftar ini.',
    notFound: 'Notifikasi tidak ditemukan.',
  },
};

export default idID;
