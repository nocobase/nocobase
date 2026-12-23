import type { DirectoryResource } from './en-US.js';

const idID: DirectoryResource = {
  Departments: 'Departemen',
  Read: 'Lihat',
  Manage: 'Kelola',
  recordAccess: {
    myDepartment: 'Departemen saya',
    myDepartmentHint: 'Catatan yang ditugaskan ke salah satu departemen Anda.',
    myDepartmentAndBelow: 'Departemen saya dan subdepartemennya',
    myDepartmentAndBelowHint:
      'Catatan yang ditugaskan ke salah satu departemen Anda atau subdepartemennya.',
  },
  userScopes: {
    members: 'Anggota departemen',
    leaders: 'Pemimpin departemen',
    subjectLeaders: 'Pemimpin departemen utama orang acuan',
    subjectSuperiors: 'Atasan orang acuan',
  },
  choose: 'Pilih departemen',
  noDepartmentOptions: 'Departemen tidak ditemukan',
  missing: 'Departemen tidak ditemukan ({{id}})',
  loadError: 'Tidak dapat memuat departemen.',
  below: 'Sertakan subdepartemen',
  level: 'Tingkat',
  direct: 'Utamakan atasan langsung',
};

export default idID;
