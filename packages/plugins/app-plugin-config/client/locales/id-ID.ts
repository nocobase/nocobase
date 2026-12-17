import type { ConfigClientResource } from './en-US.js';

const idID: ConfigClientResource = {
  access: {
    settings: { appearance: 'Antarmuka dan tampilan' },
    actions: { read: 'Lihat', manage: 'Ubah' },
  },
  common: { loading: 'Memuat' },
  workspace: {
    leaveTitle: 'Buang perubahan yang belum disimpan?',
    stay: 'Lanjut mengedit',
  },
  page: {
    retry: 'Coba lagi',
    noStore: {
      description:
        'Ubah config.yml atau variabel lingkungan lalu mulai ulang. Agar dapat diubah saat aplikasi berjalan, atur config.store.type: database.',
    },
  },
  item: {
    reset: 'Kembalikan ke default',
    willReset: 'Dikembalikan ke {{value}}',
  },
  settings: {
    shorthand:
      'config.yml mengatur {{setting}} ke {{value}}. Hapus di sana untuk mengubahnya di sini.',
    leaveDescription: 'Perubahan yang belum disimpan akan hilang.',
    leave: 'Buang dan keluar',
    loadFailed: 'Pengaturan tidak dapat dimuat.',
    saved: 'Tersimpan.',
    savedReloading:
      'Tersimpan. Memuat ulang halaman untuk menerapkan perubahan…',
    savedRestart:
      'Tersimpan. Perubahan berlaku setelah aplikasi dimulai ulang.',
    pendingRestart:
      'Beberapa perubahan yang disimpan berlaku setelah aplikasi dimulai ulang.',
    invalid: 'Periksa nilai berikut: {{settings}}',
    conflict:
      'Orang lain mengubah konfigurasi lebih dulu. Perubahan Anda tetap ada; simpan lagi untuk menerapkannya.',
    save: 'Simpan',
  },
  draft: { discard: 'Buang' },
  save: { saving: 'Menyimpan…', failed: 'Perubahan tidak dapat disimpan.' },
  sections: { client: { title: 'Antarmuka dan tampilan' } },
  clientPanel: {
    preview: {
      label: 'Pratinjau langsung',
      unsaved: 'Termasuk perubahan yang belum disimpan',
      settings: 'Pengaturan sistem',
      inHeader: 'Pengaturan',
    },
    basics: { title: 'Informasi dasar' },
    brand: {
      title: 'Merek',
      logo: 'Logo',
      appTitle: 'Judul aplikasi',
      favicon: 'Ikon tab browser',
      imagePlaceholder: '/logo.svg atau https://…',
      watermark: 'Tampilkan tanda air merek',
      logos: {
        light: 'Logo (mode terang)',
        dark: 'Logo (mode gelap)',
        mark: 'Tanda logo (mode terang)',
        markDark: 'Tanda logo (mode gelap)',
      },
    },
    appearance: {
      title: 'Skema warna dan tema',
      scheme: 'Skema warna bawaan',
      schemes: {
        system: { title: 'Ikuti sistem' },
        light: { title: 'Terang' },
        dark: { title: 'Gelap' },
      },
      theme: 'Tema bawaan',
      themes: { default: { title: 'Lapang' }, compact: { title: 'Ringkas' } },
    },
    layout: {
      title: 'Navigasi dan tata letak',
      sidebar: 'Gaya bilah sisi',
      sidebars: {
        sidebar: { title: 'Menempel di tepi' },
        floating: { title: 'Mengambang' },
        inset: { title: 'Tersisip' },
      },
      entry: 'Akses pengaturan sistem',
      entries: {
        sidebar: { title: 'Bilah sisi, kiri bawah' },
        header: { title: 'Header, di samping avatar' },
        none: {
          title: 'Tersembunyi',
          description: 'Hanya dibuka dari alamatnya',
        },
      },
      openModes: { page: 'Halaman', dialog: 'Dialog' },
      footer: 'Footer bilah sisi',
      footerTitle: 'Judul',
      footerSubtitle: 'Subjudul',
      footerHref: 'Tautan',
    },
  },
  panel: { readOnly: 'Hanya baca' },
  catalog: {
    defaultLocale: { title: 'Bahasa default' },
    personalSettingsOpenMode: { title: 'Mode membuka pengaturan pribadi' },
    sidebarFooterTitle: { title: 'Judul footer sidebar' },
    sidebarFooterSubtitle: { title: 'Subjudul footer sidebar' },
    sidebarFooterHref: { title: 'Tautan footer sidebar' },
  },
};

export default idID;
