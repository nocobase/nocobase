import directory from '../../shared/directory-locales/id-ID.js';
import type { DepartmentServerResource } from './en-US.js';

const idID: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'Catatan tidak ditemukan.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Catatan yang dirujuk tidak ada.',
    INVALID_INPUT: 'Periksa bidang yang dikirim.',
    DEPARTMENT_NAME_TAKEN:
      'Sudah ada departemen dengan nama ini di bawah departemen induk yang sama.',
    DEPARTMENT_NAME_INVALID: 'Nama departemen tidak boleh memuat “/”.',
    DEPARTMENT_HAS_CHILDREN:
      'Pindahkan atau hapus subdepartemen terlebih dahulu.',
    DEPARTMENT_PARENT_INVALID:
      'Departemen tidak dapat berada di bawah dirinya sendiri atau subdepartemennya.',
    ASSIGNMENT_DUPLICATED: 'Orang ini sudah termasuk dalam departemen ini.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Pilih tepat satu departemen utama.',
    JOB_TITLE_NAME_TAKEN: 'Jabatan ini sudah ada.',
    JOB_TITLE_DISABLED: 'Pilih jabatan yang aktif.',
    JOB_TITLE_IN_USE:
      'Jabatan ini pernah digunakan. Anda hanya dapat menonaktifkannya.',
    USER_NOT_ELIGIBLE: 'Akun ini tidak dapat ditambahkan ke departemen.',
    MEMBER_DISPOSITION_REQUIRED: 'Pilih tujuan untuk setiap anggota.',
    MEMBERS_CHANGED: 'Anggota telah berubah. Muat ulang sebelum melanjutkan.',
    REPORTING_CYCLE: 'Perubahan ini akan membuat hubungan pelaporan berputar.',
    BODY_TOO_LARGE: 'Permintaan melebihi 4 MB.',
    LOCK_TIMEOUT:
      'Orang lain sedang mengubah departemen. Coba lagi sebentar lagi.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Lebih dari 2.000 departemen cocok. Persempit pencarian Anda, lalu coba lagi.',
  },
};

export default idID;
