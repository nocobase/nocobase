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
  sections: {
    client: {
      title: 'Antarmuka dan tampilan',
      description:
        'Atur nama aplikasi, gambar merek, tampilan bawaan, dan tata letak navigasi.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Skema warna pratinjau',
      sidebar: 'Bilah samping pratinjau',
      expanded: 'Dibentangkan',
      collapsed: 'Diciutkan',
      label: 'Pratinjau langsung',
      unsaved: 'Termasuk perubahan yang belum disimpan',
      settings: 'Pengaturan sistem',
      inHeader: 'Pengaturan',
    },
    basics: { title: 'Informasi dasar' },
    brand: {
      hint: 'Unggah gambar, atau masukkan jalur yang diawali / di bawah public/ atau tautan https://',
      hintNoUploads:
        'Masukkan jalur yang diawali / di bawah public/ atau tautan https://. Mengunggah memerlukan disk penyimpanan berkas bawaan.',
      darkPreview: 'Pratinjau gelap',
      watermarkBuiltin: 'Bawaan: NocoBase',
      watermarkNone: 'Kosong: tanpa tanda air',
      watermarkHide: 'Sembunyikan tanda air',
      fallbacks: {
        dark: 'Belum diatur: memakai logo terang',
        mark: 'Belum diatur: memakai logo terang',
        markDark: 'Belum diatur: memakai tanda terang',
      },
      image: {
        upload: 'Unggah',
        invalid:
          'Jalur lokal diawali /, seperti /logo.svg, atau gunakan tautan https://',
        failed: 'Gambar tidak dapat dimuat. Periksa alamatnya.',
        type: 'Gunakan gambar PNG, JPEG, WebP, SVG, atau ICO.',
        size: 'Gambar paling besar 2 MB.',
        uploadFailed: 'Gambar tidak dapat diunggah. Coba lagi.',
      },
      title: 'Merek',
      logo: 'Logo',
      appTitle: 'Judul aplikasi',
      favicon: 'Ikon tab browser',
      imagePlaceholder: '/logo.svg atau https://…',
      watermark: 'Tanda air merek',
      logos: {
        light: 'Logo (mode terang)',
        dark: 'Logo (mode gelap)',
        mark: 'Tanda logo (mode terang)',
        markDark: 'Tanda logo (mode gelap)',
      },
    },
    appearance: {
      hint: 'Preferensi pribadi lebih diutamakan daripada bawaan ini.',
      preferences: 'Buka Preferensi',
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
      openModeHint: 'Cara pengaturan pribadi dibuka dari menu akun',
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
          description:
            'Simpan alamat pengaturan sistem sebelum menyembunyikan aksesnya.',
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
