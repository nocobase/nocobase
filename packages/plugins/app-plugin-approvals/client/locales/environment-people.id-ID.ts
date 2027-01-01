import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Diubah di lingkungan ini',
  saving: 'Menyimpan…',
  autoSaved: 'Disimpan otomatis',
  unsaved: 'Perubahan belum disimpan',
  saveFailed: 'Perubahan tidak tersimpan.',
  restore: 'Pulihkan bawaan',
  restored: '“{{step}}” kembali memakai orang bawaannya',
  restoreTitle: 'Pulihkan orang bawaan “{{step}}”?',
  restoreDescription:
    'Orang yang diatur di lingkungan ini dihapus dan kembali menjadi:',
  discard: 'Buang',
  everyoneLocked:
    'Hanya definisi alur yang dapat mengizinkan semua orang memulai persetujuan ini.',
  applicantNote: 'Orang yang mengirim pengajuan ini.',
  needPeople: 'Tambahkan setidaknya satu kondisi.',
  defaultsChanged:
    'Orang bawaan alur telah berubah. Lingkungan ini masih memakai pengaturannya sendiri.',
  newDefault: 'Bawaan baru',
  keep: 'Pertahankan orang saat ini',
  kept: '“{{step}}” mempertahankan orang saat ini',
  missingStep: 'Pilih orang agar versi ini dapat digunakan.',
  unavailableStep:
    'Peran, departemen, atau hal lain yang dipilih di sini sudah tidak ada. Pilih orang lagi.',
  copy: 'Salin sebagai versi baru',
  copied: 'Disalin sebagai V{{no}}. Versi ini belum digunakan.',
  frozenNotice:
    'Versi ini sudah digunakan, sehingga alur dan orangnya tidak dapat diubah lagi. Di versi baru hanya orang yang dapat diubah, dan berlaku untuk pengajuan baru setelah versi itu digunakan.',
  activeNotice:
    'Versi ini sedang digunakan dan mengubahnya langsung memerlukan izin publikasi. Di versi baru hanya orang yang dapat diubah, dan berlaku untuk pengajuan baru setelah orang yang berizin menggunakannya.',
  frozenDraftNotice:
    'Versi ini sudah digunakan, sehingga alur dan orangnya tidak dapat diubah lagi. Draf V{{no}} sudah ada, dan Anda dapat melanjutkan perubahan orangnya di sana.',
  frozenImportedNotice:
    'Versi ini sudah digunakan, sehingga alur dan orangnya tidak dapat diubah lagi. Versi impor V{{no}} sudah menunggu untuk digunakan, dan Anda dapat mengubah orangnya.',
  frozenDraftsNotice:
    'Versi ini sudah digunakan, sehingga alur dan orangnya tidak dapat diubah lagi. Sudah ada {{total}} draf yang belum dipublikasikan, yang terbaru adalah V{{no}}.',
  activeDraftNotice:
    'Versi ini sedang digunakan dan mengubahnya langsung memerlukan izin publikasi. Draf V{{no}} sudah ada, dan Anda dapat melanjutkan perubahan orangnya di sana.',
  activeImportedNotice:
    'Versi ini sedang digunakan dan mengubahnya langsung memerlukan izin publikasi. Versi impor V{{no}} sudah menunggu untuk digunakan, dan Anda dapat mengubah orangnya.',
  activeDraftsNotice:
    'Versi ini sedang digunakan dan mengubahnya langsung memerlukan izin publikasi. Sudah ada {{total}} draf yang belum dipublikasikan, yang terbaru adalah V{{no}}.',
  openVersion: 'Buka V{{no}}',
  missingNotice:
    'Pilih orang untuk langkah berikut sebelum menggunakan versi ini.',
  defaultsNotice:
    'Orang bawaan langkah berikut telah berubah. Lingkungan ini masih memakai pengaturannya sendiri.',
  finishEditing: 'Selesaikan perubahan orang terlebih dahulu.',
  group_subject: 'Terkait pemohon',
  group_fixed: 'Orang tertentu',
  group_variables: 'Dari formulir',
  previewFor: 'Pratinjau untuk pemohon',
  on: 'Aktif',
  off: 'Nonaktif',
  replace: 'Ganti orang',
  replaceTitle: 'Ganti seseorang',
  replaceDescription:
    'Ganti satu orang dengan orang lain di setiap langkah versi ini yang menyebutnya. Peran, departemen, dan kondisi lain tidak berubah.',
  replaceFrom: 'Ganti',
  replaceTo: 'Dengan',
  replaceSteps: '{{name}} disebut di: {{steps}}',
  replaceAction: 'Ganti',
  replaced: '{{from}} diganti dengan {{to}}',
  useTitle: 'Gunakan V{{no}}?',
  useDescription:
    'Pengajuan baru akan memakai V{{no}}. Pengajuan yang sedang berjalan tetap memakai versi dan orangnya.',
  samePeople: 'Hanya orang yang berubah, alur sama dengan V{{no}}',
};

export default environmentPeople;
