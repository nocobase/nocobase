import type { MailPagesResource } from './pages.en-US.js';

const pagesIdID: MailPagesResource = {
  navigation: {
    mail: 'Kotak surat',
    mailTeam: 'Kotak surat tim',
    mailAccounts: 'Pengaturan email',
    mailAccountsDescription:
      'Hubungkan kotak surat Anda dan kelola tanda tangan, templat, dan label.',
    mailSettings: 'Kotak surat',
    mailAdministration: 'Administrasi email',
    mailSettingsDescription:
      'Penyedia surat, status setiap akun, log sinkronisasi dan log pengiriman.',
  },
  access: {
    denied: 'Anda tidak memiliki izin untuk melihat data email ini.',
    workspace: {
      title: 'Kotak surat',
      actions: { use: 'Gunakan kotak surat', send: 'Kirim email' },
    },
    section: 'Kotak surat',
    team: {
      title: 'Kotak surat tim',
      description:
        'Surat anggota yang telah disinkronkan, kecuali draf yang belum dikirim.',
      actions: {
        view: 'Lihat',
        process: 'Proses',
        processDescription:
          'Tandai telah atau belum dibaca, beri bintang, arsipkan; pindahkan atau hapus melalui API',
      },
    },
    settings: {
      title: 'Kotak surat',
      actions: {
        read: 'Lihat',
        manage: 'Kelola',
        manageDescription:
          'Coba lagi dan batalkan sinkronisasi serta pengiriman anggota',
      },
    },
    configuration: {
      title: 'Konfigurasi kotak surat',
      actions: {
        manage: 'Ubah pengaturan',
        manageDescription: 'Ubah penyedia dan pengaturan runtime',
      },
    },
  },
  pages: {
    loading: 'Memuat…',
    empty: 'Tidak ada yang ditampilkan.',
    member: 'Anggota',
    allMembers: 'Semua anggota',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} harus dihubungkan kembali: sampai saat itu, tidak ada sinkronisasi atau pengiriman.',
      reauthorize: 'Hubungkan kembali di Pengaturan email',
      needsReauthorization: 'Perlu otorisasi ulang',
    },
    accounts: {
      title: 'Pengaturan email',
      description:
        'Hubungkan kotak surat Anda untuk mengirim dan menerima surat. Anggota yang dapat melihat Kotak surat tim dapat membaca surat Anda yang telah disinkronkan, kecuali draf yang belum dikirim. Anggota yang dapat memprosesnya juga dapat mengubah status baca dan bintang, mengarsipkan surat, serta memindahkan atau menghapusnya melalui API.',
      reauthorizationNotice:
        'Otorisasi {{addresses}} tidak lagi diterima: tidak ada sinkronisasi atau pengiriman sampai Anda menghubungkannya kembali dengan penyedia yang sama.',
      reauthorize: 'Hubungkan kembali',
      tabs: {
        accounts: 'Akun',
        signatures: 'Tanda tangan',
        templates: 'Templat',
        labels: 'Label',
        activity: 'Aktivitas',
      },
    },
    activity: {
      sends: 'Pengiriman',
      syncs: 'Sinkronisasi',
      emptySends: 'Belum ada pengiriman',
      emptySendsHint:
        'Pesan yang Anda kirim dari aplikasi ini muncul di sini beserta hasilnya.',
      emptySyncs: 'Belum ada sinkronisasi',
      emptySyncsHint:
        'Setiap sinkronisasi akun Anda muncul di sini beserta hasilnya.',
    },
    logs: {
      started: 'Dimulai',
      time: 'Waktu',
      account: 'Akun',
      accountMember: 'Akun · anggota',
      mode: 'Mode',
      initial: 'Sinkronisasi pertama',
      incremental: 'Inkremental',
      result: 'Hasil',
      allResults: 'Semua hasil',
      detail: 'Detail',
      reason: 'Alasan',
      processed_one: '{{count}} pesan',
      processed_other: '{{count}} pesan',
      subject: 'Subjek',
      recipients: 'Penerima',
      recipientCount: 'Penerima',
      bulk: 'Pengiriman massal',
      bulkCount: '{{count}} (massal)',
      showRecipients: 'Tampilkan penerima',
      hideRecipients: 'Sembunyikan penerima',
      scheduled: 'Dijadwalkan',
      retry: 'Coba lagi',
      cancel: 'Batal',
      window: 'Waktu',
      windows: {
        day: '24 jam terakhir',
        week: '7 hari terakhir',
        month: '30 hari terakhir',
        all: 'Sepanjang waktu',
      },
    },
    team: {
      anyFolder: 'Semua folder',
      anyReadState: 'Sudah dan belum dibaca',
      attachments: 'Lampiran ({{count}})',
      batchActions: 'Tindakan untuk pesan terpilih',
      cancel: 'Batal',
      cc: 'Cc',
      clearSelection: 'Hapus pilihan',
      confirmArchive_one: 'Arsipkan {{count}} pesan?',
      confirmArchive_other: 'Arsipkan {{count}} pesan?',
      confirmDescription:
        'Ini mengubah kotak surat anggota. Perubahan langsung dikirim ke penyedia email mereka.',
      confirmMarkRead_one: 'Tandai {{count}} pesan sebagai sudah dibaca?',
      confirmMarkRead_other: 'Tandai {{count}} pesan sebagai sudah dibaca?',
      download: 'Unduh {{name}}',
      folder: 'Folder',
      from: 'Dari',
      hasAttachments: 'Memiliki lampiran',
      nextMessage: 'Pesan berikutnya',
      participantInvalid:
        'Masukkan alamat email lengkap atau @domain. Daftar tidak difilter sampai valid.',
      position: '{{index}} dari {{total}}',
      previousMessage: 'Pesan sebelumnya',
      read: 'Sudah dibaca',
      readState: 'Status baca',
      received: 'Diterima',
      resetFilters: 'Atur ulang filter',
      filter: 'Filter',
      removeFilter: 'Hapus filter {{value}}',
      selectedCount: '{{count}} dipilih',
      sent: 'Terkirim',
      starredOnly: 'Hanya berbintang',
      to: 'Kepada',
      unread: 'Belum dibaca',
      title: 'Kotak surat tim',
      description:
        'Baca surat yang telah disinkronkan anggota, untuk serah terima dan pemeriksaan kepatuhan. Membuka pesan tidak menandainya telah dibaca dan Anda tidak dapat membalas.',
      account: 'Akun',
      allAccounts: 'Semua akun',
      participant: 'Alamat atau @domain',
      keyword: 'Kata kunci subjek',
      memberAccount: 'Anggota · akun',
      counterpart: 'Dengan',
      selectAll: 'Pilih semua di halaman ini',
      empty: 'Tidak ada surat tersinkron yang cocok',
      readOnly: 'Hanya baca. Membukanya tidak menandainya telah dibaca.',
      applied: '{{succeeded}} diperbarui, {{failed}} gagal.',
      actions: {
        markUnread: 'Tandai belum dibaca',
        unstar: 'Hapus bintang',
        markRead: 'Tandai telah dibaca',
        star: 'Beri bintang',
        archive: 'Arsipkan',
      },
    },
    settings: {
      title: 'Kotak surat',
      description:
        'Penyedia surel yang dapat dihubungkan anggota, beserta status koneksi, sinkronisasi, dan pengiriman setiap akun. Isi pesan tidak ditampilkan di sini.',
      refresh: 'Muat ulang',
      retry: 'Coba lagi',
      close: 'Tutup',
      copy: 'Salin',
      copied: 'Tersalin',
      copyItem: 'Salin {{item}}',
      callbackUrl: 'URL pengalihan OAuth',
      copyCallbackUrl: 'Salin URL pengalihan OAuth',
      howToChange: 'Cara mengubah',
      set: 'Sudah diatur',
      notSet: 'Belum diatur',
      on: 'Aktif',
      off: 'Nonaktif',
      clearSearch: 'Hapus pencarian',
      clearFilters: 'Hapus filter',
      locked:
        'Ditetapkan oleh deployment, jadi hanya dapat diubah di konfigurasinya.',
      noMatches: 'Tidak ada yang cocok',
      tabs: {
        providers: 'Penyedia',
        accounts: 'Akun',
        syncRuns: 'Log sinkronisasi',
        submissions: 'Log pengiriman',
        runtime: 'Konfigurasi runtime',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com dan Hotmail tidak lagi menerima kata sandi melalui IMAP/SMTP. Untuk menghubungkannya, pilih tipe Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          '{{count}} akun perlu diotorisasi ulang dan tidak akan menyinkronkan atau mengirim sampai anggotanya menghubungkan ulang',
        reauthorization_other:
          '{{count}} akun perlu diotorisasi ulang dan tidak akan menyinkronkan atau mengirim sampai anggotanya menghubungkan ulang',
        syncFailures_one: '{{count}} sinkronisasi gagal dalam 24 jam terakhir',
        syncFailures_other:
          '{{count}} sinkronisasi gagal dalam 24 jam terakhir',
        sendFailures_one: '{{count}} pengiriman gagal dalam 24 jam terakhir',
        sendFailures_other: '{{count}} pengiriman gagal dalam 24 jam terakhir',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'Lihat akun',
        showSyncFailures: 'Lihat sinkronisasi gagal',
        showSendFailures: 'Lihat pengiriman gagal',
        dismiss: 'Tutup pemberitahuan kegagalan',
      },
      notes: {
        certificateCheckOff:
          'Verifikasi sertifikat TLS dimatikan (rejectUnauthorized: false). Gunakan hanya untuk sertifikat swa-tanda tangan di jaringan internal; jika tidak, koneksi dapat disadap.',
        reauthorization_one:
          '{{count}} akun perlu diotorisasi ulang oleh anggotanya.',
        reauthorization_other:
          '{{count}} akun perlu diotorisasi ulang oleh anggotanya.',
        disabledWithAccounts_one:
          'Dinonaktifkan; {{count}} akun terhubung berhenti menyinkronkan dan mengirim.',
        disabledWithAccounts_other:
          'Dinonaktifkan; {{count}} akun terhubung berhenti menyinkronkan dan mengirim.',
        secretMissing:
          '{{secret}} belum diatur, sehingga anggota tidak dapat terhubung.',
        noPushTopic:
          'Tanpa pushTopicName: surel baru diperiksa pada interval sinkronisasi.',
      },
      providers: {
        disabled: 'Dinonaktifkan',
        accountCount_one: '{{count}} akun',
        accountCount_other: '{{count}} akun',
        view: 'Lihat',
        howToAdd: 'Cara menambah penyedia',
        emptyTitle: 'Belum ada penyedia surel',
        add: 'Tambah penyedia',
        search: 'Cari penyedia',
        allTypes: 'Semua jenis',
        allStatuses: 'Semua status',
        actionsFor: 'Tindakan untuk {{name}}',
        edit: 'Edit',
        enable: 'Aktifkan',
        disable: 'Nonaktifkan',
        delete: 'Hapus',
        saved: '{{name}} disimpan',
        enabledDone: '{{name}} diaktifkan',
        disabledDone: '{{name}} dinonaktifkan',
        deleted: '{{name}} dihapus',
        disableTitle: 'Nonaktifkan {{name}}?',
        deleteTitle: 'Hapus {{name}}?',
        deleteDescription:
          'Anggota tidak dapat lagi menghubungkan kotak surat melaluinya.',
        inUseTitle: '{{name}} sedang digunakan',
        disableDescription_one:
          '{{count}} akun terhubung berhenti menyinkronkan dan mengirim sampai Anda mengaktifkannya lagi.',
        disableDescription_other:
          '{{count}} akun terhubung berhenti menyinkronkan dan mengirim sampai Anda mengaktifkannya lagi.',
        inUseDescription_one:
          'Masih ada {{count}} akun terhubung. Anggota harus menghapusnya terlebih dahulu.',
        inUseDescription_other:
          'Masih ada {{count}} akun terhubung. Anggota harus menghapusnya terlebih dahulu.',
        emptyHint:
          'Anggota dapat menghubungkan kotak surat setelah penyedia ditambahkan.',
      },
      provider: {
        title: 'Konfigurasi penyedia',
        name: 'Nama',
        type: 'Jenis',
        status: 'Status',
        enabled: 'Aktif',
        accounts: 'Akun terhubung',
        settings: 'Pengaturan',
        capabilities: 'Kemampuan',
        key: 'Kunci konfigurasi',
        copyKey: 'Salin kunci konfigurasi',
        sentCopyServer: 'Disimpan oleh server surel',
        sentCopyClient: 'Disimpan oleh aplikasi ke {{folder}}',
        noPushTopic:
          'Belum diatur; surel baru diperiksa pada interval sinkronisasi',
        quotaPerUser_one: '{{count}} unit per pengguna per menit',
        quotaPerUser_other: '{{count}} unit per pengguna per menit',
        quotaPerProject_one: '{{count}} unit per proyek per menit',
        quotaPerProject_other: '{{count}} unit per proyek per menit',
        defaultQuota: 'Bawaan Gmail',
        noSettings: 'Penyedia ini tidak memiliki pengaturan untuk ditampilkan.',
        fields: {
          imap: 'Server IMAP',
          smtp: 'Server SMTP',
          certificateCheck: 'Verifikasi sertifikat',
          sentCopy: 'Salinan terkirim',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: 'Topik push',
          quota: 'Kuota',
          tenant: 'Tenant',
          password: 'Kata sandi',
          apiKey: 'Kunci API',
          secret: 'Rahasia',
        },
      },
      guide: {
        title: 'Konfigurasi di config.yml',
        description:
          'Pengaturan di config.yml berlaku setelah aplikasi dimulai ulang.',
        configYml: 'config.yml',
        environment: 'Variabel lingkungan',
        prompt: 'Prompt untuk agen pengembang',
        'imap-smtp': {
          step1:
            'Cari alamat, port, dan enkripsi server IMAP dan SMTP layanan surel Anda.',
          step2:
            'Tambahkan instans di mail.providers pada config.yml seperti contoh di bawah lalu mulai ulang aplikasi.',
          step3:
            'Anggota terhubung dengan alamat dan kata sandi mereka sendiri di Kotak surat › Pengaturan email; tidak ada rahasia bersama yang disimpan di sini.',
          prompt:
            'Tambahkan penyedia surel IMAP / SMTP ke aplikasi NocoBase 3 ini:\n- Tambahkan instans di mail.providers pada config.yml dengan type: imap-smtp\n- Isi host, port, dan secure untuk imap dan smtp sesuai layanan surel kami, dan biarkan verifikasi sertifikat aktif\n- Jika server SMTP tidak menyimpan surel terkirim, atur sentCopyMode: client dan sentFolder\nSetelah itu, pastikan konfigurasi lolos validasi saat mulai.',
        },
        gmail: {
          step1:
            'Di Google Cloud Console, aktifkan Gmail API dan buat klien OAuth berjenis "Aplikasi web".',
          step2:
            'Daftarkan URL pengalihan OAuth di bawah sebagai URI pengalihan yang diizinkan.',
          step3:
            'Tulis Client ID dan Client Secret langsung ke config.yml seperti di bawah, lalu mulai ulang aplikasi. config.yml adalah berkas server privat: jangan commit ke repositori.',
          prompt:
            'Tambahkan Gmail sebagai penyedia surel di aplikasi NocoBase 3 ini:\n- Tambahkan instans gmail di bawah mail.providers dalam config.yml dengan type: gmail\n- Tulis nilai clientId dan clientSecret langsung ke config.yml; berkas ini adalah berkas server privat, jadi jangan pernah commit ke repositori. Jika aplikasi ini menyimpan pengaturan server dengan cara lain, petakan nilainya melalui mekanisme tersebut\n- Beri tahu saya URL pengalihan OAuth yang harus didaftarkan di Google Cloud Console: {{callbackUrl}}\n- Untuk push real-time, jelaskan cara mengatur pushTopicName dan mail.pushWebhookUrl\nSetelah itu, periksa bahwa konfigurasi lolos validasi saat aplikasi dimulai.',
        },
        microsoft: {
          step1:
            'Di pusat admin Microsoft Entra, daftarkan aplikasi dan tambahkan platform Web.',
          step2:
            'Daftarkan URL pengalihan OAuth di bawah sebagai URI pengalihan, lalu buat rahasia klien.',
          step3:
            'Tulis ID Aplikasi (klien) dan rahasianya langsung ke config.yml seperti di bawah, lalu mulai ulang aplikasi. config.yml adalah berkas server privat: jangan commit ke repositori.',
          prompt:
            'Tambahkan Microsoft 365 sebagai penyedia surel di aplikasi NocoBase 3 ini:\n- Tambahkan instans microsoft di bawah mail.providers dalam config.yml dengan type: microsoft\n- Tulis nilai clientId dan clientSecret langsung ke config.yml; berkas ini adalah berkas server privat, jadi jangan pernah commit ke repositori. Jika aplikasi ini menyimpan pengaturan server dengan cara lain, petakan nilainya melalui mekanisme tersebut\n- Atur tenant ke common, organizations, atau ID direktori (tenant) kami\n- Beri tahu saya URL pengalihan OAuth yang harus didaftarkan di Microsoft Entra: {{callbackUrl}}\nSetelah itu, periksa bahwa konfigurasi lolos validasi saat aplikasi dimulai.',
        },
        runtime: {
          step1:
            'Atur konfigurasi runtime langsung di bawah mail pada config.yml atau dengan variabel lingkungan MAIL_* di bawah; variabel lingkungan lebih diutamakan daripada config.yml.',
          step2: 'Simpan rahasia push hanya di variabel lingkungan.',
          step3: 'Mulai ulang aplikasi agar perubahan berlaku.',
          prompt:
            'Sesuaikan konfigurasi runtime surel aplikasi NocoBase 3 ini:\n- Ubah pengaturan di bawah mail pada config.yml atau variabel lingkungan MAIL_* yang sesuai\n- Simpan rahasia seperti MAIL_PUSH_WEBHOOK_SECRET hanya di variabel lingkungan\nSetelah itu, pastikan konfigurasi lolos validasi saat mulai dan daftarkan apa saja yang berubah.',
        },
        custom: {
          step1:
            '{{title}} didaftarkan oleh plugin aplikasi ini. Lihat dokumentasi plugin tersebut untuk pengaturannya.',
          step2:
            'Tambahkan instans di mail.providers pada config.yml dengan type: {{type}} lalu mulai ulang aplikasi.',
          step3: '',
          prompt:
            'Tambahkan penyedia surel berjenis {{type}} ({{title}}) di aplikasi NocoBase 3 ini:\n- Tambahkan instans di bawah mail.providers dalam config.yml dengan type: {{type}}\n- Isi pengaturan yang diwajibkan plugin yang mendaftarkannya; config.yml adalah berkas server privat, jadi jangan pernah commit ke repositori\nSetelah itu, periksa bahwa konfigurasi lolos validasi saat aplikasi dimulai.',
        },
      },
      accounts: {
        filter: {
          all: 'Semua',
        },
        statuses: {
          active: 'Aktif',
          reauthorizationRequired: 'Perlu otorisasi ulang',
          connecting: 'Menghubungkan',
          suspended: 'Dinonaktifkan',
          revoked: 'Otorisasi dicabut',
          removing: 'Menghapus',
          removalFailed: 'Gagal menghapus',
        },
        provider: 'Penyedia',
        allProviders: 'Semua penyedia',
        search: 'Anggota atau alamat',
        lastSynced: 'Sinkronisasi terakhir',
        status: 'Status',
        showRuns: 'Log sinkronisasi',
        showRunsOf: 'Log sinkronisasi {{address}}',
        empty: 'Belum ada anggota yang menghubungkan akun',
        note: 'Administrator tidak dapat mengotorisasi atau menghapus akun anggota. Anggota menghubungkan ulang akunnya sendiri di Kotak surat › Pengaturan email.',
        emptyHint:
          'Akun muncul di sini setelah anggota menghubungkan kotak suratnya.',
      },
      logs: {
        accountFilter: 'Akun: {{address}}',
        removeAccountFilter: 'Hapus filter akun',
        asOf: 'Per {{time}}; tidak berubah saat berpindah halaman',
        empty: 'Tidak ada catatan pada periode ini',
        keep: 'Kembali',
        retrySyncTitle: 'Coba lagi sinkronisasi ini?',
        retrySyncDescription:
          'Sinkronisasi baru dimulai untuk akun anggota ini.',
        retrySyncDone: 'Sinkronisasi dimulai lagi.',
        cancelSyncTitle: 'Batalkan sinkronisasi ini?',
        cancelSyncDescription:
          'Proses berhenti. Pesan yang sudah diimpor tetap disimpan, dan sinkronisasi otomatis berikutnya melanjutkan dari sana.',
        cancelSync: 'Batalkan sinkronisasi',
        cancelSyncDone: 'Sinkronisasi dibatalkan.',
        retrySendTitle: 'Kirim ulang pesan ini?',
        retrySendDescription:
          'Pesan diserahkan lagi ke penyedia dari akun anggota ini.',
        retryUnknownDescription:
          'Tidak diketahui apakah penyedia menerima percobaan pertama, sehingga penerima mungkin menerima pesan ini dua kali.',
        retrySend: 'Kirim ulang',
        retrySendDone: 'Pesan dimasukkan lagi ke antrean pengiriman.',
        cancelSendTitle: 'Batalkan pengiriman ini?',
        cancelSendDescription:
          'Pesan tidak dikirim. Anggota tetap dapat melihatnya di riwayat pengiriman.',
        cancelSend: 'Batalkan pengiriman',
        cancelSendDone: 'Pengiriman dibatalkan.',
        emptyHint:
          'Pilih rentang waktu yang lebih panjang untuk melihat catatan sebelumnya.',
      },
      runtime: {
        groups: {
          sync: 'Sinkronisasi dan log',
          oauth: 'Menghubungkan Gmail dan Microsoft 365',
          push: 'Email baru seketika',
        },
        automaticSyncInterval: 'Interval sinkronisasi otomatis',
        automaticSyncIntervalEffect:
          'Seberapa sering setiap kotak surat diperiksa.',
        syncBatchSize: 'Pesan per batch sinkronisasi',
        syncBatchSizeEffect:
          'Jumlah pesan yang diambil sekali jalan. Kurangi jika penyedia membatasi permintaan.',
        logRetention: 'Retensi log',
        logRetentionEffect:
          'Berapa lama log sinkronisasi dan pengiriman disimpan; 0 berarti selamanya. Email tidak pernah dihapus.',
        oauthCallbackUrl: 'URL pengalihan OAuth',
        oauthCallbackUrlEffect:
          'Masukkan di konsol Google atau Microsoft saat menambahkan penyedia Gmail atau Microsoft 365.',
        oauthReturnUrl: 'Halaman setelah terhubung',
        oauthReturnUrlEffect:
          'Halaman yang dilihat anggota setelah menghubungkan kotak surat.',
        minutes_one: '{{count}} menit',
        minutes_other: '{{count}} menit',
        days_one: '{{count}} hari',
        days_other: '{{count}} hari',
        keepForever: 'Disimpan selamanya',
        minutesUnit: 'menit',
        messagesUnit: 'pesan',
        daysUnit: 'hari',
        saved: 'Pengaturan disimpan',
        push: 'Terima email baru seketika',
        pushEffect:
          'Gmail dan Microsoft 365 langsung memberi tahu email baru tanpa menunggu pemeriksaan berikutnya. Memerlukan alamat HTTPS publik.',
        pushAddress: 'Alamat penerima pemberitahuan',
        pushGmailAddress: 'Alamat untuk dimasukkan di Google Cloud',
        pushGmailTokenHint:
          'Gunakan sebagai endpoint langganan push Pub/Sub yang diautentikasi dan ditandatangani oleh akun layanan yang dikonfigurasi.',
        pushGmailHint:
          'Salin ke langganan push Pub/Sub sebelum menyimpan; alamat ini tidak ditampilkan lagi.',
        pushGmailTopic:
          '{{name}} juga memerlukan topik push, di bagian Lanjutan saat mengeditnya.',
        pushRegenerate: 'Buat alamat baru',
        pushGmailNeedsAddress:
          'Masukkan alamat yang valid di atas untuk mendapatkan alamat Google Cloud.',
        copyPushGmailAddress: 'Salin alamat untuk {{name}}',
        copyPushAddress: 'Salin alamat yang menerima notifikasi',
        setByEnvironment: 'Diatur oleh variabel lingkungan {{name}}',
      },
      change: {
        reverted:
          'Kolom yang dikosongkan memakai nilai yang ditetapkan saat deployment.',
        shadowed:
          'Belum berlaku: variabel lingkungan {{name}} lebih diutamakan.',
        overridden: 'Belum berlaku: konfigurasi deployment lebih diutamakan.',
        restart: 'Berlaku setelah aplikasi dimulai ulang.',
      },
      form: {
        addTitle: 'Tambah penyedia',
        editTitle: 'Edit penyedia',
        save: 'Simpan',
        discard: 'Buang perubahan',
        unsaved: 'Perubahan belum disimpan',
        cancel: 'Batal',
        keepSecret: 'Tidak berubah',
        conflict:
          'Orang lain mengubah konfigurasi lebih dulu. Konfigurasi sudah dimuat ulang; simpan sekali lagi untuk menerapkan perubahan Anda.',
        preset: 'Templat',
        presetCustom: 'Kustom',
        presetHints: {
          'gmail-imap':
            'Anggota mengaktifkan Verifikasi 2 Langkah dan terhubung dengan sandi aplikasi. Untuk tim atau Google Workspace, sebaiknya pilih tipe Gmail (OAuth).',
          'yahoo-mail':
            'Anggota terhubung dengan sandi aplikasi yang dibuat di pengaturan keamanan akun Yahoo.',
          'icloud-mail':
            'SMTP hanya berfungsi di port 587 dengan STARTTLS, yang sudah diisi. Anggota terhubung dengan kata sandi khusus app dari Apple.',
          'zoho-mail':
            'Ini adalah server untuk akun AS (.com). Untuk akun di Uni Eropa, India, atau Tiongkok, ubah akhiran host menjadi .eu, .in, atau .com.cn.',
          fastmail:
            'Anggota terhubung dengan sandi aplikasi pihak ketiga yang dibuat di pengaturan Fastmail.',
          'tencent-exmail':
            'Anggota terlebih dahulu mengaktifkan IMAP/SMTP di webmail, lalu terhubung dengan kode otorisasi atau kata sandi khusus klien.',
          'aliyun-qiye':
            'Anggota terlebih dahulu mengaktifkan IMAP/SMTP di webmail, lalu terhubung dengan kode otorisasi atau kata sandi khusus klien.',
          'qq-mail':
            'Anggota terlebih dahulu mengaktifkan IMAP/SMTP di webmail, lalu terhubung dengan kode otorisasi atau kata sandi khusus klien.',
          custom:
            'Masukkan alamat server, port, dan enkripsi dari layanan email Anda.',
        },
        typeFixed: 'Jenis tidak dapat diubah setelah ditambahkan.',
        advanced: 'Lanjutan',
        port: 'Port',
        encryption: 'Enkripsi',
        sentCopyServer: 'Disimpan oleh server email',
        sentCopyClient: 'Disimpan oleh aplikasi',
        sentFolder: 'Folder terkirim',
        verifyCertificate: 'Verifikasi sertifikat server',
        quotaProject: 'Proyek kuota',
        quotaPerUser: 'Unit per pengguna per menit',
        quotaPerProject: 'Unit per proyek per menit',
        errors: {
          required: 'Kolom ini wajib diisi.',
          nameTaken: 'Nama ini sudah digunakan.',
          port: 'Masukkan port dari 1 hingga 65535.',
          positiveInteger: 'Masukkan bilangan bulat di atas 0.',
          range: 'Masukkan bilangan bulat dari {{min}} hingga {{max}}.',
          https: 'Masukkan alamat publik yang diawali https://.',
          returnPage:
            'Masukkan path seperti /main/mailboxes/accounts atau alamat lengkap.',
          tooLong: 'Masukkan paling banyak {{max}} karakter.',
          secretMissing:
            'Belum ada Client Secret yang disimpan, sehingga anggota tidak dapat terhubung. Masukkan satu.',
        },
      },
    },
  },
};

export default pagesIdID;
