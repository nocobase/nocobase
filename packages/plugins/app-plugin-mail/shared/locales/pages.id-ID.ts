import type { MailPagesResource } from './pages.en-US.js';

const pagesIdID: MailPagesResource = {
  navigation: {
    mail: 'Surat',
    mailTeam: 'Surat tim',
    mailAccounts: 'Akun surat',
    mailAccountsDescription:
      'Hubungkan kotak surat Anda dan kelola tanda tangan, templat, dan label.',
    mailSettings: 'Koneksi kotak surat',
    mailSettingsDescription:
      'Penyedia surat, status setiap akun, log sinkronisasi dan log pengiriman.',
  },
  access: {
    denied: 'Anda tidak memiliki izin untuk melihat data email ini.',
    workspace: {
      title: 'Ruang kerja email',
      actions: { use: 'Gunakan kotak surat', send: 'Kirim email' },
    },
    section: 'Surat',
    team: {
      title: 'Surat tim',
      description: 'Surat anggota yang telah disinkronkan, hanya baca.',
      actions: {
        view: 'Lihat',
        process: 'Proses (tandai telah dibaca, beri bintang, arsipkan)',
      },
    },
    settings: {
      sessionRequired: 'Pengelolaan tugas email memerlukan sesi masuk.',
      title: 'Koneksi kotak surat',
      actions: {
        read: 'Lihat',
        manage:
          'Kelola (coba lagi dan batalkan sinkronisasi serta pengiriman anggota)',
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
      reauthorize: 'Hubungkan kembali di Akun surat',
      needsReauthorization: 'perlu otorisasi ulang',
    },
    accounts: {
      title: 'Akun surat',
      description:
        'Hubungkan kotak surat Anda untuk mengirim dan menerima di Surat. Hanya Anda yang dapat melihat surat Anda; orang dengan akses Surat tim dapat membacanya tanpa mengubahnya.',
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
      processed: '{{count}} pesan',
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
      confirmArchive: 'Arsipkan {{count}} pesan?',
      confirmDescription:
        'Ini mengubah kotak surat anggota, dan penyedia email mereka pada sinkronisasi berikutnya.',
      confirmMarkRead: 'Tandai {{count}} pesan sebagai sudah dibaca?',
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
      title: 'Surat tim',
      description:
        'Baca surat yang telah disinkronkan anggota, untuk serah terima dan pemeriksaan kepatuhan. Membuka pesan tidak menandainya telah dibaca dan Anda tidak dapat membalas.',
      account: 'Akun',
      allAccounts: 'Semua akun',
      participant: 'Alamat atau @domain',
      keyword: 'Kata kunci subjek',
      memberAccount: 'Anggota · akun',
      counterpart: 'Dengan',
      selectAll: 'Pilih semua di halaman ini',
      empty: 'Tidak ada surat tersinkron yang cocok.',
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
      title: 'Koneksi kotak surat',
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
      noMatches: 'Tidak ada yang cocok',
      tabs: {
        providers: 'Penyedia',
        accounts: 'Akun',
        syncRuns: 'Log sinkronisasi',
        submissions: 'Log pengiriman',
        runtime: 'Konfigurasi runtime',
      },
      sources: {
        environment: 'Variabel lingkungan',
        config: 'config.yml',
        default: 'Bawaan',
        code: 'Kode',
        unknown: 'Tidak diketahui',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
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
        attention: 'Perlu perhatian',
        disabled: 'Dinonaktifkan',
        accountCount_one: '{{count}} akun',
        accountCount_other: '{{count}} akun',
        reauthorization: '{{count}} perlu otorisasi ulang',
        allHealthy: 'Semua normal',
        view: 'Lihat',
        viewNamed: 'Lihat {{name}}',
        howTo: 'Cara menambah atau mengubah penyedia',
        howToAdd: 'Cara menambah penyedia',
        emptyTitle: 'Belum ada penyedia surel',
        emptyDescription:
          'Anggota memerlukan penyedia sebelum dapat menghubungkan kotak surat di Pengaturan pribadi › Akun surat. Tambahkan penyedia di mail.providers pada config.yml lalu mulai ulang aplikasi.',
      },
      provider: {
        title: 'Konfigurasi penyedia',
        description:
          'Hanya baca. Untuk mengubahnya, edit config.yml lalu mulai ulang aplikasi.',
        name: 'Nama instans',
        type: 'Jenis',
        status: 'Status',
        enabled: 'Aktif',
        source: 'Sumber',
        accounts: 'Akun terhubung',
        settings: 'Pengaturan',
        capabilities: 'Kemampuan',
        sentCopyServer: 'Disimpan oleh server surel',
        sentCopyClient: 'Disimpan oleh aplikasi ke {{folder}}',
        noPushTopic:
          'Belum diatur; surel baru diperiksa pada interval sinkronisasi',
        quotaPerUser: '{{count}} unit per pengguna per menit',
        quotaPerProject: '{{count}} unit per proyek per menit',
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
        title: 'Cara menambah atau mengubah penyedia',
        description:
          'Penyedia dan konfigurasi runtime hanya dikelola di config.yml dan berlaku setelah aplikasi dimulai ulang.',
        configYml: 'config.yml',
        environment: 'Variabel lingkungan',
        prompt: 'Prompt untuk agen pengembang',
        'imap-smtp': {
          step1:
            'Cari alamat, port, dan enkripsi server IMAP dan SMTP layanan surel Anda.',
          step2:
            'Tambahkan instans di mail.providers pada config.yml seperti contoh di bawah lalu mulai ulang aplikasi.',
          step3:
            'Anggota terhubung dengan alamat dan kata sandi mereka sendiri di Pengaturan pribadi › Akun surat; tidak ada rahasia bersama yang disimpan di sini.',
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
        noMatches: 'Tidak ada akun yang cocok dengan filter ini.',
        empty: 'Belum ada anggota yang menghubungkan akun.',
        note: 'Administrator tidak dapat mengotorisasi atau menghapus akun anggota. Anggota menghubungkan ulang akunnya sendiri di Pengaturan pribadi › Akun surat.',
      },
      logs: {
        accountFilter: 'Akun: {{address}}',
        removeAccountFilter: 'Hapus filter akun',
        asOf: 'Per {{time}}; tidak berubah saat berpindah halaman',
        empty: 'Tidak ada catatan pada periode ini.',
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
      },
      runtime: {
        groups: {
          sync: 'Sinkronisasi dan log',
          oauth: 'OAuth dan pengalihan',
          push: 'Push real-time dan antrean tugas',
        },
        automaticSyncInterval: 'Interval sinkronisasi otomatis',
        automaticSyncIntervalEffect:
          'Seberapa sering akun tanpa notifikasi push diperiksa untuk surel baru.',
        syncBatchSize: 'Pesan per batch sinkronisasi',
        syncBatchSizeEffect:
          'Batch yang lebih besar menyelesaikan sinkronisasi pertama lebih cepat, tetapi lebih mudah mencapai batas laju penyedia.',
        logRetention: 'Retensi log',
        logRetentionEffect:
          'Sinkronisasi dan pengiriman yang selesai dan lebih lama dari ini dihapus otomatis.',
        oauthCallbackUrl: 'URL pengalihan OAuth',
        oauthCallbackUrlEffect:
          'Daftarkan di konsol pengembang Google atau Microsoft.',
        oauthReturnUrl: 'Halaman setelah otorisasi',
        oauthReturnUrlEffect:
          'Tempat pengguna kembali setelah menghubungkan akun OAuth.',
        pushWebhook: 'Webhook push',
        pushWebhookEffect:
          'Tanpanya, Gmail dan Microsoft 365 juga diperiksa pada interval sinkronisasi.',
        pushSecret: 'Rahasia push',
        pushSecretEffect:
          'Rahasia bersama untuk memverifikasi permintaan push; nilainya tidak pernah ditampilkan.',
        jobs: 'Tugas latar belakang',
        jobsEffect:
          'Deployment dengan beberapa instans memerlukan antrean bersama.',
        credentialVault: 'Penyimpanan kredensial',
        credentialVaultEffect:
          'Tempat token OAuth dan kata sandi akun terhubung disimpan.',
        minutes: '{{count}} menit',
        days: '{{count}} hari',
        keepForever: 'Disimpan selamanya',
        notConfigured: 'Belum dikonfigurasi',
        jobsDefault: 'Mengikuti jobs.default',
        vaultBuiltin: 'Bawaan, di basis data aplikasi',
        vaultApplication: 'Didaftarkan oleh aplikasi',
        readOnly:
          'Hanya baca: pengaturan ini berasal dari config.yml dan variabel lingkungan MAIL_* serta berlaku setelah dimulai ulang.',
      },
    },
  },
};

export default pagesIdID;
