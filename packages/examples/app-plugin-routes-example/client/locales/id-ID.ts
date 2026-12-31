import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  providerDescription:
    'Halaman ini menggunakan penyedia yang dikontribusikan oleh plugin klien yang sama.',
  loadError: 'Tidak dapat memuat rute server.',
  clientExample: 'Contoh rute klien',
  title: 'Contoh rute',
  pageDescription:
    'Itu dimuat dengan lambat dan membaca respons dari rute server plugin yang sama.',
  loading: 'Memuat data server…',
  retry: 'Coba lagi permintaan',
  plugin: 'Pengaya',
  scope: 'Cakupan',
  message: 'Pesan',
  settingsTitle: 'Pengaturan contoh rute',
  settingsDescription:
    'Dideklarasikan oleh plugin contoh rute dengan defineSystemSettingsRoutes().',
  settingsBody:
    'Halaman pengaturan ini berasal dari plugin. Halaman ini dideklarasikan dengan defineSystemSettingsRoutes(), masuk ke kategori Sistem, dan dipasang di bawah /settings.',
  workspaceTitle: 'Meja permintaan',
  workspaceSections: 'Bagian meja permintaan',
  workspaceGroup: 'Permintaan',
  workspaceInbox: 'Kotak masuk',
  workspaceMine: 'Milik saya',
  workspaceDone: 'Selesai',
  workspaceListDescription:
    'Contoh permintaan di kotak ini. Buka salah satunya dan kotak tetap terpilih di bilah sisi.',
  workspaceRequest: 'Permintaan #{{id}}',
  workspaceRequestTitle: 'Permintaan',
  workspaceRequestDescription:
    'Halaman detail ini tidak memiliki entri menu sendiri; halaman ini membuat kotak asalnya tetap terpilih.',
  workspaceRequestMissing: 'Permintaan ini tidak ada.',
  workspaceNew: 'Permintaan baru',
  workspaceNewDescription:
    'Aksi utama di bilah sisi meja permintaan membuka halaman ini.',
  libraryTitle: 'Pustaka dokumen',
  libraryNavigation: 'Folder dan label pustaka',
  libraryFolders: 'Folder',
  libraryLabels: 'Label',
  libraryFolderProjects: 'Proyek',
  libraryFolderWebsite: 'Situs web',
  libraryFolderMobile: 'Aplikasi seluler',
  libraryFolderContracts: 'Kontrak',
  libraryFolderArchive: 'Arsip',
  libraryLabelUrgent: 'Mendesak',
  libraryLabelReview: 'Sedang ditinjau',
  libraryLabelFinance: 'Keuangan',
  libraryFolder: 'Folder',
  libraryLabel: 'Label',
  libraryDescription:
    'Dokumen contoh. Folder dan label di bilah samping berasal dari data pustaka, bukan dari rute.',
  libraryDocument: 'Dokumen #{{id}}',
  libraryEmpty: 'Belum ada dokumen di sini.',
  libraryMissing: 'Folder atau label ini tidak ada.',
  libraryNew: 'Dokumen baru',
  libraryNewDescription:
    'Aksi utama bilah samping pustaka dokumen membuka halaman ini.',
};

export default idID;
