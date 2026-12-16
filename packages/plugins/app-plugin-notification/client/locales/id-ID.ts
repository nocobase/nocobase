import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Kosongkan kolom untuk memakai teks bawaan lagi.',
    messageTitle: 'Judul',
    messageBody: 'Isi',
    save: 'Simpan',
    invalidTemplate: 'Templat tidak valid atau variabel tidak dikenal.',
    templateChanged: 'Templat telah berubah. Muat ulang.',
    title: 'Templat notifikasi',
    coverage:
      'Notifikasi yang dikirim sistem secara otomatis beserta isinya. Notifikasi yang dikirim langsung oleh alur kerja atau kode kustom tidak tercantum.',
    filters: 'Filter templat',
    search: 'Cari templat',
    category: 'Kategori',
    channel: 'Saluran',
    all: 'Semua',
    details: 'Detail templat',
    close: 'Tutup',
    providedBy: 'Disediakan oleh {{name}}',
    trigger: 'Kapan dikirim',
    recipients: 'Siapa yang menerima',
    businessRule: 'Syarat pengiriman',
    languagePolicy: 'Bahasa',
    combined:
      'Satu pesan berisi semua bahasa ({{languages}}). Setiap penerima mendapat isi yang sama.',
    singleLocale: 'Hanya dikirim dalam {{language}}.',
    status: 'Saluran pengiriman',
    statusHelp:
      'Plugin menetapkan kebijakan kanal; di sini hanya baca. "Sudah diatur" hanya berarti config.yml punya kanal aktif, bukan jaminan terkirim.',
    configured: 'Sudah diatur',
    unconfigured: 'Belum diatur',
    enabled: 'Aktif',
    disabled: 'Nonaktif',
    variables: 'Variabel',
    variablesHelp:
      'Penanda yang diganti dengan nilai sebenarnya saat notifikasi dikirim.',
    language: 'Bahasa',
    synthetic: 'Memakai data contoh fiktif dan tidak pernah mengirim.',
    preview: 'Pratinjau',
    technical: 'Detail teknis',
    templateId: 'ID templat',
    package: 'Paket',
    channelTypes: {
      inApp: 'Pesan dalam aplikasi',
      email: 'Email',
    },
    loading: 'Memuat…',
    failed: 'Templat tidak dapat dimuat.',
    forbidden: 'Anda tidak memiliki izin untuk melihat templat notifikasi.',
    notFound: 'Templat ini sudah tidak ada.',
    retry: 'Coba lagi',
    empty: 'Belum ada templat notifikasi.',
    noResults: 'Tidak ada templat yang cocok dengan filter ini.',
    allCategories: 'Semua kategori',
    allChannels: 'Semua kanal',
    builtIn: 'Memakai teks bawaan',
    customized: 'Memakai teks kustom',
    discard: 'Buang perubahan',
    discardOnClose: 'Perubahan teks akan hilang jika ditutup.',
    discardOnChannel:
      'Perubahan yang belum disimpan akan hilang jika Anda beralih kanal.',
    discardOnLanguage:
      'Perubahan yang belum disimpan akan hilang saat berganti bahasa.',
    discardTitle: 'Buang perubahan yang belum disimpan?',
    editForbidden: 'Perlu izin kelola untuk mengubah teks ini.',
    insertVariable: 'Sisipkan variabel:',
    keepEditing: 'Lanjut mengedit',
    kind: 'Jenis notifikasi',
    noChannel: 'Tanpa kanal',
    notEditable:
      'Teks jenis ini berasal dari kode plugin dan tidak dapat diubah di sini.',
    reload: 'Muat ulang',
    restore: 'Pulihkan teks bawaan',
    restoreDescription:
      'Judul dan isi kustom dalam {{language}} dihapus dan teks bawaan dipakai lagi.',
    restoreTitle: 'Pulihkan teks bawaan?',
    restored: 'Teks bawaan dipulihkan.',
    saveFailed: 'Teks tidak dapat disimpan.',
    saved: 'Teks disimpan.',
    text: 'Teks',
    unknownVariables:
      'Variabel tidak dikenal {{variables}}. Perbaiki sebelum menyimpan.',
    unsaved: 'Ada perubahan belum disimpan',
  },
  logs: {
    deliveryOperations: 'Operasi pengiriman',
    recipeDescription:
      'Lacak setiap handoff saluran dan setiap upaya penyedia.',
    redacted: 'Badan pesan, penerima, dan token sewa disunting.',
    providerAttempts: 'Upaya penyedia',
    eyebrow: 'Notifikasi',
    title: 'Log pemberitahuan',
    description:
      'Lacak pengiriman notifikasi dan setiap upaya penyedia. Badan pesan, penerima, dan token sewa disunting.',
    refreshing: 'Menyegarkan…',
    refresh: 'Segarkan',
    deliveriesShown: 'Pengiriman ditampilkan',
    needAttention: 'Perlu perhatian',
    unavailable: 'Log tidak tersedia',
    recent: 'Pemberitahuan terkini',
    loading: 'Memuat riwayat pengiriman…',
    emptyTitle: 'Belum ada pengiriman',
    emptyDescription:
      'Catatan pengiriman akan muncul di sini setelah pemberitahuan dikirim.',
    expand: 'Perluas pemberitahuan',
    collapse: 'Tutup pemberitahuan',
    noDeliveries: 'Tidak ada pengiriman yang tercatat.',
    noAttempts: 'Tidak ada upaya yang tercatat.',
    columns: {
      source: 'Sumber',
      notificationId: 'ID Pemberitahuan',
      status: 'Status',
      deliveries: 'Pengiriman',
      created: 'Dibuat',
      channel: 'Saluran',
      provider: 'Penyedia',
      attempts: 'Upaya',
      updated: 'Diperbarui',
    },
  },
  status: {
    pending: 'tertunda',
    processing: 'pemrosesan',
    completed: 'selesai',
    partial: 'sebagian',
    failed: 'gagal',
    unknown: 'tidak diketahui',
    preparing: 'bersiap',
    submitting: 'mengirimkan',
    retrying: 'mencoba lagi',
    accepted: 'diterima',
  },
  errors: {
    requestFailed: 'Permintaan pemberitahuan gagal.',
    inAppRecipientNotFound: 'Penerima notifikasi dalam aplikasi tidak ada.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Notifikasi',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Pesan',
    title: 'Notifikasi',
    read: 'Lihat',
    manage: 'Kelola',
  },
  settings: {
    title: 'Notifikasi',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized: 'Sesi Anda telah berakhir. Masuk lagi untuk melanjutkan.',
      network:
        'Tidak dapat menghubungi server. Periksa koneksi Anda lalu coba lagi.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} gagal',
    refresh: 'Muat ulang',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Cara menambah atau mengubah kanal',
    promptTitle: 'Prompt untuk agen pengembangan',
    copied: 'Prompt copied.',
    manualCopy: 'Gagal menyalin. Pilih teks lalu salin secara manual.',
    agentPrompt:
      'Konfigurasikan kanal notifikasi "{{type}}" di aplikasi NocoBase ini. Pastikan dulu plugin penyedianya terdaftar, lalu atur {{fields}} melalui konfigurasi aplikasi. Petakan rahasia secara eksplisit dari lingkungan deployment dan simpan kredensial di luar repositori. Setelah itu sebutkan file yang diubah dan variabel lingkungan yang dibutuhkan, serta jelaskan cara memulai ulang, cara menguji, dan siapa penerima pesan uji.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '{{count}} pengiriman gagal dalam 24 jam terakhir.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Percobaan ulang',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Lihat pengiriman gagal',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Percobaan ulang: tidak ada setelah gagal',
      retryValue:
        'Percobaan ulang: hingga {{count}} kali setelah gagal, jeda {{seconds}} dtk',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Tambahkan kanal di notification.channels pada config.yml lalu mulai ulang aplikasi. Hanya jenis kanal dari plugin terpasang yang ditampilkan; simpan rahasia di variabel lingkungan.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Uji diterima · catatan {{id}}. Hitungan 24 jam terakhir diperbarui.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· diterima',
    attention: 'Perlu perhatian',
    builtinBadge: 'Bawaan',
    config: {
      audience: 'Penerima',
      description:
        'Dari notification.channels.{{name}} di config.yml, hanya baca. Perubahan berlaku setelah dimulai ulang.',
      disabled: 'Nonaktif (enabled: false)',
      enabled: 'Aktif',
      howToChange: 'Cara mengubah',
      name: 'Nama kanal',
      secretHint:
        'Rahasia hanya menunjukkan sudah diatur atau belum, tanpa isinya.',
      set: 'Sudah diatur',
      settings: 'Pengaturan',
      status: 'Status',
      type: 'Jenis',
      unset: 'Belum diatur',
    },
    configured: 'Kanal terkonfigurasi',
    configuredHint:
      'Dari notification.channels di config.yml; perubahan berlaku setelah dimulai ulang',
    copy: 'Salin',
    emptyHint:
      'Email, bot grup, SMS, dan push browser ditambahkan di notification.channels pada config.yml dan muncul di sini setelah dimulai ulang.',
    emptyTitle: 'Belum ada kanal lain',
    howToAdd: 'Cara menambahkan kanal',
    noFailures: 'Tidak ada kegagalan',
    pendingCount: 'Menunggu/mencoba ulang {{count}}',
    showDeliveries: 'Lihat log pengiriman',
    testDisabled: 'Kanal dinonaktifkan di config.yml.',
    testSending: 'Mengirim…',
    testToEmail:
      'Mengirim satu email uji hanya ke alamat email akun Anda. Email muncul di log pengiriman.',
    testToInbox:
      'Mengirim satu pesan uji ke kotak masuk aplikasi Anda sendiri. Pesan muncul di log pengiriman.',
    testToPhone:
      'Mengirim satu SMS uji hanya ke nomor terverifikasi Anda. SMS muncul di log pengiriman.',
    testUnsupported: 'Jenis kanal ini tidak dapat mengirim uji.',
    unknownCount: 'Hasil tidak diketahui {{count}}',
    viewConfig: 'Lihat konfigurasi {{channel}}',
    yamlCopied: 'Contoh konfigurasi disalin.',
    yamlTitle: 'Contoh config.yml',
  },
  kinds: {
    policies: {
      sender: 'Dipilih oleh pengirim',
      required: 'Selalu',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Dapat diubah pengguna',
    notAdjustableShort: 'Tidak dapat diubah',
    policyHint:
      'Selalu: tidak dapat dimatikan. Aktif atau nonaktif bawaan: dapat diubah di Pengaturan pribadi › Notifikasi. Plugin yang mendaftarkan setiap jenis menetapkan kebijakan kanalnya.',
    senderSelects:
      'Pengirim memilih kanal dan mengirim langsung ke kanal terkonfigurasi',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Penerima, ID notifikasi atau sumber (persis)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Percobaan',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Semua kanal',
    allKinds: 'Semua jenis notifikasi',
    clearFilters: 'Hapus filter',
    clearSearch: 'Hapus pencarian',
    copied: 'Disalin.',
    copy: 'Salin {{value}}',
    deliveryId: 'ID pengiriman',
    notificationId: 'ID notifikasi',
    emptyHint: 'Pengiriman muncul di sini setelah notifikasi dikirim.',
    emptyTitle: 'Belum ada pengiriman',
    noResults: 'Tidak ada pengiriman yang cocok dengan filter.',
    reasonPlaceholder: 'Contoh: kata sandi SMTP diperbarui',
    recipientLabel: 'ke',
    retried: 'Pengiriman diajukan ulang.',
    total: 'Total {{count}}',
  },
  preferences: {
    title: 'Notifikasi',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'Cara Anda menerima notifikasi',
      inApp: 'Aktif',
      inAppDetail: 'Lonceng di bilah atas dan halaman kotak masuk',
      noEmail: 'Belum ada alamat email',
      emailDetail: 'Email akun',
    },
    tableTitle: 'Preferensi notifikasi',
    tableDescription:
      'Setiap sakelar disimpan sendiri tanpa memengaruhi yang lain.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Saluran terkunci “Selalu dikirim” ditetapkan oleh kebijakan notifikasi dan tidak dapat dimatikan.',
    notSent: 'Tidak dikirim melalui saluran ini',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Notifikasi dari plugin terpasang yang salurannya dapat Anda pilih akan muncul di sini. Notifikasi yang salurannya dipilih pengirim, seperti undangan anggota, tidak tercantum.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Sesi Anda telah berakhir. Masuk lagi untuk melihat pengaturan notifikasi.',
      forbidden: 'Anda tidak diizinkan melihat pengaturan notifikasi Anda.',
      notFound: 'Aplikasi ini tidak menyediakan pengaturan notifikasi pribadi.',
      network:
        'Tidak dapat menghubungi server. Periksa koneksi Anda lalu coba lagi.',
      failed: 'Tidak dapat memuat pengaturan notifikasi. Coba lagi.',
    },
  },
  dataTable: {
    firstPage: 'Halaman pertama',
    lastPage: 'Halaman terakhir',
    nextPage: 'Halaman berikutnya',
    previousPage: 'Halaman sebelumnya',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    rowsPerPage: 'Baris per halaman',
    selectedCount: '{{selected}} dari {{total}} baris dipilih.',
  },
  configForms: {
    section: {
      title: 'Saluran notifikasi',
      description:
        'Saluran tempat notifikasi dikirim; kotak masuk dalam aplikasi sudah bawaan',
      channels: 'Saluran notifikasi',
    },
    builtIn: {
      title: 'Saluran bawaan',
      description: 'Selalu tersedia. Tidak dapat diubah atau dihapus di sini.',
      protected: 'Bawaan dan dilindungi',
      plugin: 'Disediakan plugin dan diatur di bagiannya sendiri',
      view: 'Lihat',
    },
    variants: {
      email: {
        title: 'Email',
        description: 'Mengirim melalui pengirim email sistem',
        hint: 'Pilih pengirim dari Pengirim email sistem (mailers). Pengirim ditambahkan dan diubah di bagian itu; saluran ini hanya merujuk salah satunya.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Server SMTP sendiri',
        hint: 'Untuk saluran dengan server SMTP sendiri. Bila beberapa fitur mengirim email, sebaiknya gunakan saluran Email dengan pengirim bersama.',
      },
      resend: {
        title: 'Resend',
        description: 'API email Resend',
        hint: 'Buat kunci API di dasbor Resend dan verifikasi domain alamat pengirim.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS Alibaba Cloud atau Tencent Cloud',
        hint: 'Pilih layanannya, lalu isi kredensialnya di aliyun atau tencent. Setiap jenis notifikasi memerlukan templat yang disetujui: atur templates.<kind>.templateId, dan templates.<kind>.params.<name> untuk parameternya.',
      },
      'feishu-webhook': {
        title: 'Webhook Feishu',
        description: 'Bot grup Feishu',
        hint: 'Tambahkan bot kustom ke grup Feishu dan tempel URL webhook-nya. Atur rahasia tanda tangan bila verifikasi tanda tangan aktif.',
      },
      'dingtalk-webhook': {
        title: 'Webhook DingTalk',
        description: 'Robot grup DingTalk',
        hint: 'Tambahkan robot kustom ke grup DingTalk dan tempel URL webhook-nya. Atur rahasia tanda tangan bila robot memakai tanda tangan.',
      },
      'wecom-webhook': {
        title: 'Webhook WeCom',
        description: 'Robot grup WeCom',
        hint: 'Tambahkan robot grup di WeCom dan tempel URL webhook yang diawali https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Aktif',
        description: 'Notifikasi dikirim melalui saluran ini.',
      },
      mailer: {
        title: 'Pengirim email',
        description: 'Entri pengirim email sistem yang dipakai saluran ini.',
      },
      from: {
        title: 'Dari',
        description: 'Misalnya NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Balas ke',
      },
      host: {
        title: 'Host SMTP',
      },
      port: {
        title: 'Port SMTP',
      },
      secure: {
        title: 'TLS langsung',
        description: 'Terhubung dengan TLS sejak awal, biasanya di port 465.',
      },
      authUser: {
        title: 'Nama pengguna',
      },
      authPass: {
        title: 'Kata sandi',
        description:
          'Disimpan terenkripsi. Saat mengedit, kosongkan untuk mempertahankan yang sekarang.',
      },
      apiKey: {
        title: 'Kunci API',
        description:
          'Disimpan terenkripsi. Saat mengedit, kosongkan untuk mempertahankan yang sekarang.',
      },
      service: {
        title: 'Layanan SMS',
        description: 'aliyun atau tencent; isi kredensial yang sesuai.',
      },
      signName: {
        title: 'Tanda tangan',
        description: 'Tanda tangan SMS yang disetujui.',
      },
      templateId: {
        title: 'ID templat',
        description: 'Templat yang disetujui untuk jenis notifikasi ini.',
      },
      templateParam: {
        title: 'Parameter templat',
        description: 'Mengisi parameter templat dengan nilai dari notifikasi.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Rahasia AccessKey Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Region Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SdkAppId SMS',
        description: 'ID aplikasi SMS di konsol Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint Tencent Cloud',
      },
      tencentRegion: {
        title: 'Region Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL webhook',
        description: 'Disimpan terenkripsi karena memuat token bot.',
      },
      secret: {
        title: 'Rahasia tanda tangan',
        description: 'Hanya bila bot memverifikasi tanda tangan.',
      },
    },
  },
};

export default idID;
