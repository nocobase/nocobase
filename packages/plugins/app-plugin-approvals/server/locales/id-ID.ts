import accessIdID from '../../shared/locales/access.id-ID.js';
import notificationsIdID from '../../shared/locales/notifications.id-ID.js';
import type { ApprovalFlowsResource } from './en-US.js';

const idID: ApprovalFlowsResource = {
  ...accessIdID,
  ...notificationsIdID,
  validation: {
    MAX_LENGTH: 'Masukkan paling banyak {{limit}} karakter.',
    MIN_LENGTH: 'Masukkan paling sedikit {{limit}} karakter.',
    MAXIMUM: 'Masukkan nilai paling besar {{limit}}.',
    MINIMUM: 'Masukkan nilai paling kecil {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Masukkan nilai kurang dari {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Masukkan nilai lebih dari {{limit}}.',
    MAX_ITEMS: 'Pilih paling banyak {{limit}} item.',
    MIN_ITEMS: 'Pilih paling sedikit {{limit}} item.',
    PATTERN: 'Format nilai tidak sesuai.',
    ENUM: 'Pilih salah satu opsi yang tersedia.',
    TYPE: 'Jenis nilai tidak sesuai.',
    REQUIRED: 'Bidang ini wajib diisi.',
    INVALID: 'Masukkan nilai yang valid.',
    FIELD_OUT_OF_SCOPE: 'Pilih pengguna aktif dalam cakupan yang diizinkan.',
    UNAVAILABLE:
      'Catatan terkait tidak tersedia atau Anda tidak dapat membacanya.',
    NOT_WRITABLE: 'Bidang ini tidak dapat diubah di sini.',
    COLUMNS_UNREADABLE:
      'Anda tidak dapat membaca semua kolom yang dibutuhkan bidang ini.',
  },
};

export default idID;
