import type { AuditLocaleResource } from './en-US.js';

const idID: AuditLocaleResource = {
  authenticator: {
    label: 'Kunci API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Buat kunci API pribadi',
      rotatePersonalKey: 'Rotasi kunci API pribadi',
      revokePersonalKey: 'Cabut kunci API pribadi',
      revokeMemberKey: 'Cabut kunci API pribadi anggota',
      updateRules: 'Perbarui aturan kunci API',
      createSystemKey: 'Buat kunci API sistem',
      updateSystemKey: 'Edit kunci API sistem',
      replaceSystemKeyPermissions: 'Ganti izin kunci API sistem',
      rotateSystemKey: 'Rotasi kunci API sistem',
      disableSystemKey: 'Nonaktifkan kunci API sistem',
      enableSystemKey: 'Aktifkan kunci API sistem',
      deleteSystemKey: 'Hapus kunci API sistem',
    },
  },
};

export default idID;
