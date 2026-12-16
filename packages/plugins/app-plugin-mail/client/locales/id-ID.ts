import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesIdID from '../../shared/locales/pages.id-ID.js';

const idID: LocaleResource<typeof enUS> = {
  ...pagesIdID,
  content: {
    memberSyncPending:
      'Isi pesan belum selesai diunduh. Isi dapat dibaca setelah sinkronisasi anggota berikutnya.',
    tooLarge:
      'Tubuh melebihi batas tampilan 16 MiB. Buka di kotak surat asli Anda. Lampiran masih dapat diunduh.',
    deferred:
      'Hanya detail pesan yang disinkronkan. Unduh tubuh bila diperlukan.',
    failed:
      'Isi pesan tidak dapat disinkronkan. Pesan lain terus disinkronkan.',
    size: 'Ukuran pesan: {{size}} MiB',
    retry: 'Muat isi pesan',
    loading: 'Memuat…',
    retryFailed: 'Konten tidak dapat dimuat. Anda dapat mencoba lagi.',
  },
  pagination: {
    label: 'Paginasi',
    page: 'Halaman {{page}} · {{pageSize}} per halaman',
    total: 'Catatan {{count}}',
    pageSize: 'Baris per halaman',
    perPage: '{{count}} per halaman',
    selectPage: 'Halaman {{page}}',
    jumpTo: 'Buka halaman',
    go: 'Pergi',
    pageOf: 'Halaman {{page}} dari {{pageCount}}',
    firstPage: 'Halaman pertama',
    lastPage: 'Halaman terakhir',
  },
  logs: {
    pagination: 'Penomoran halaman log',
    page: 'Halaman {{page}} · {{pageSize}} per halaman',
  },
  nav: {
    myAccounts: 'Kotak surat saya',
    mail: 'Kotak surat',
    unread: '{{count}} pesan yang belum dibaca',
    syncLogs: 'Sinkronisasi log',
    sendLogs: 'Kirim log',
    devAccounts: 'Kotak surat saya',
    devBulkSend: 'Pengiriman massal',
  },
  actions: {
    refresh: 'Segarkan',
  },
  workspace: {
    pagination: 'Halaman pesan',
    pageNumber: 'Halaman {{page}}',
    pageRange: '{{start}}-{{end}} dari {{total}}',
    noResults: '0 hasil',
    accountOfMessage: 'Akun',
    clearSearch: 'Hapus pencarian',
    filter: 'Filter',
    loadingConversation: 'Memuat percakapan…',
    noMatchingAccounts: 'Tidak ada akun yang cocok',
    participantHint: 'Menampilkan email yang dikirim atau diterima orang ini.',
    participantDomainHint:
      'Masukkan alamat lengkap, atau @domain untuk semua orang di domain itu.',
    removeParticipantFilter: 'Hapus filter peserta {{value}}',
    selectMessageHint:
      'Pilih percakapan dari daftar, atau gunakan Filter untuk mempersempitnya.',
    batch: {
      actions: 'Tindakan untuk pesan terpilih',
      addLabel: 'Tambahkan label',
      clear: 'Hapus pilihan',
      deleteConfirm: 'Hapus {{count}} percakapan terpilih?',
      deleteDescription:
        'Pesan dipindahkan ke Sampah; pesan yang sudah di Sampah dihapus permanen.',
      result: 'Berhasil: {{succeeded}}. Gagal: {{failed}}.',
      select: 'Pilih {{subject}}',
      selectAll: 'Pilih semua di halaman ini',
      selected: '{{count}} dipilih',
    },
    imapSourceRequired:
      'Buka folder sumber sebelum memindahkan atau menghapus pesan ini.',
    imapTrashMissing:
      'Akun ini tidak memiliki folder Sampah. Gunakan aplikasi email Anda.',
    deleteUnsupported:
      'Akun ini tidak mendukung penghapusan. Gunakan aplikasi email Anda.',
    imapScheduled: 'Batalkan pengiriman terjadwal sebelum menghapus draf ini.',
    invalidRecipient:
      'Perbaiki alamat email atau nama tampilan: {{value}}. Gunakan maksimal 100 penerima per kolom.',
    senderLabel: 'Dari',
    attachmentNumber: 'Lampiran {{number}}',
    pendingDelivery:
      'Permintaan pengiriman ini tidak dapat dikonfirmasi. Konten mereka disimpan di sini.',
    reconcileDelivery: 'Lanjutkan permintaan pengiriman awal',
    pendingDeliveryOffline:
      'Tidak dapat menghubungi layanan surat. Permintaan awal masih dipertahankan.',
    sentContent: 'Isi pesan',
    deleteImage: 'Hapus gambar',
    scheduledSaved: 'Dijadwalkan. Lihat atau batalkan di Draf.',
    scheduledCancelFailed:
      'Pengiriman telah dimulai atau status telah berubah. Segarkan untuk memeriksa status pengiriman.',
    scheduledPending: 'Dijadwalkan',
    scheduledPendingCompact: 'Dijadwalkan',
    cancelScheduled: 'Batalkan pengiriman terjadwal',
    cancelScheduledEdit: 'Batalkan jadwal dan edit',
    reviewDeliveryBeforeSending:
      'Periksa hasil pengiriman dan hapus penerima yang sudah diterima sebelum mengirim lagi.',
    deliveryReviewed: 'Saya memeriksa pengiriman dan mengoreksi penerima',
    resizeImage: 'Ubah ukuran gambar',
    quotedContent: 'Konten yang dikutip',
    removeQuote: 'Hapus konten yang dikutip',
    restoreQuote: 'Kembalikan konten yang dikutip',
    quotedMessage: 'Pesan yang dikutip',
    uploadImage: 'Unggah gambar',
    invalidImageType: 'Pilih gambar PNG, JPEG, GIF atau WebP.',
    inlineImagesFailed:
      'Beberapa gambar tidak dapat dilampirkan dan tetap tersemat di pesan, yang tidak ditampilkan oleh sebagian aplikasi email.',
    previousPage: 'Halaman sebelumnya',
    nextPage: 'Halaman selanjutnya',
    submissionUnknown:
      'Hasil pengiriman tidak dapat dikonfirmasi. Periksa kotak surat Anda dengan penyedia sebelum mengirim lagi.',
    submissionPartial:
      'Penyedia menolak penerima berikut: {{recipients}}. Mengirim permintaan untuk penerima lain diterima. Kirim ulang hanya ke alamat yang ditolak.',
    submissionFailed:
      'Satu atau lebih pesan tidak dapat dikirim. Periksa hasil pengiriman sebelum mencoba lagi.',
    keepEditing: 'Teruslah mengedit',
    closeDraftTitle: 'Tutup pesan ini?',
    discardChanges: 'Buang perubahan yang belum disimpan',
    dismiss: 'Singkirkan',
    accepted: 'Pesan antri untuk dikirim.',
    loadedCount: '{{count}} dimuat',
    mailboxNavigation: 'Kotak surat dan folder',
    backToMessages: 'Kembali ke daftar pesan',
    closeNavigation: 'Tutup navigasi kotak surat',
    retry: 'Coba lagi',
    noAccountsTitle: 'Hubungkan kotak surat pertama Anda',
    connectAccount: 'Hubungkan akun email',
    title: 'Kotak surat',
    allAccounts: 'Semua akun',
    allMail: 'Semua surat',
    search: 'Cari email',
    participant: 'Peserta',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid:
      'Masukkan alamat email lengkap atau @domain yang valid.',
    unreadOnly: 'Belum dibaca',
    starredOnly: 'Berbintang',
    folders: 'Folder',
    accounts: 'Akun',
    defaultFolders: {
      inbox: 'Kotak masuk',
      sent: 'Terkirim',
      drafts: 'Draf',
      trash: 'Sampah',
      junk: 'Spam',
      archive: 'Arsipkan',
    },
    systemFolders: {
      allMail: 'Semua Surat',
      chat: 'Obrolan',
      important: 'Penting',
      starred: 'Berbintang',
      unread: 'Belum dibaca',
      personal: 'Pribadi',
      social: 'Sosial',
      promotions: 'Promosi',
      updates: 'Pembaruan',
      forums: 'Forum',
    },
    noAccounts:
      'Hubungkan kotak surat di Kotak surat saya untuk melihat pesan yang disinkronkan.',
    empty: 'Tidak ada pesan yang cocok dengan tampilan kotak surat ini.',
    selectMessage: 'Pilih pesan untuk membacanya.',
    conversation: 'Pesan {{count}} dalam percakapan ini',
    subjectCount: 'Pesan {{count}} dalam percakapan ini',
    attachmentCount: 'Lampiran {{count}}',
    unknownSender: 'Pengirim tidak diketahui',
    noSubject: '(tanpa subjek)',
    loadEarlier: 'Muat pesan sebelumnya',
    loading: 'Memuat surat…',
    syncAll: 'Sinkronkan semua kotak surat',
    incrementalRefresh: 'Sinkronkan kotak surat',
    syncing: 'Menyinkronkan…',
    archive: 'Arsipkan',
    delete: 'Hapus',
    permanentlyDelete: 'Hapus secara permanen',
    permanentlyDeleteConfirm:
      'Hapus pesan ini secara permanen? Tindakan ini tidak dapat dibatalkan.',
    download: 'Unduh',
    downloadOriginal: 'Unduh pesan asli',
    downloadOriginalFailed: 'Pesan asli tidak dapat diunduh.',
    downloadFailed: 'Tidak dapat mengunduh lampiran.',
    markRead: 'Tandai telah dibaca',
    markUnread: 'Tandai belum dibaca',
    star: 'Bintang',
    unstar: 'Hapus bintang',
    collapseMessage: 'Ciutkan pesan',
    expandMessage: 'Perluas pesan',
    compose: 'Tulis email',
    composerTitle: 'Pesan baru',
    replyLatest: 'Membalas pesan terbaru',
    forwardLatest: 'Meneruskan pesan terbaru',
    composer: {
      new: 'Pesan baru',
      reply: 'Balas',
      forward: 'Teruskan',
      edit: 'Edit draf',
    },
    closeComposer: 'Tutup editor email',
    to: 'Kepada',
    cc: 'CC',
    bcc: 'SM',
    showCc: 'CC',
    showBcc: 'SM',
    from: 'Dari alamat',
    noSenders: 'Tidak ada alamat pengirim yang tersedia',
    collapseRecipients: 'Ciutkan penerima',
    expandRecipients: 'Perluas penerima',
    subject: 'Subjek',
    messageBody: 'Tulis pesan…',
    messageBodyLabel: 'Badan pesan',
    forwardedMessage: 'Pesan yang diteruskan',
    editor: {
      toolbar: 'Pemformatan',
      bold: 'Berani',
      italic: 'Miring',
      underline: 'Garis bawahi',
      bulletList: 'Daftar berpoin',
      numberedList: 'Daftar bernomor',
      undo: 'Batalkan',
      redo: 'Ulangi',
      clearFormatting: 'Hapus pemformatan',
      fontSize: 'Ukuran huruf',
      heading: 'Tingkat pos',
      link: 'Sisipkan tautan',
      image: 'Sisipkan gambar',
      normal: 'Biasa',
      heading1: 'Pos 1',
      heading2: 'Pos 2',
      heading3: 'Pos 3',
      heading4: 'Pos 4',
      heading5: 'Pos 5',
      heading6: 'Pos 6',
      fontSizeSmall: 'Kecil',
      fontSizeNormal: 'Biasa',
      fontSizeLarge: 'Besar',
      linkAddress: 'Alamat tautan',
      imageAddress: 'Alamat gambar',
      insert: 'Sisipkan',
      removeLink: 'Hapus tautan',
      invalidAddress: 'Masukkan alamat yang diawali https://.',
    },
    scheduledAt: 'Kirim nanti (opsional)',
    scheduleSendToggle: 'Jadwalkan pengiriman',
    scheduledAtRequired: 'Pilih waktu pengiriman.',
    cancel: 'Batal',
    send: 'Kirim',
    sending: 'Mengirim…',
    scheduleSend: 'Jadwalkan pengiriman',
    saveDraft: 'Simpan draf',
    draftSaving: 'Menyimpan…',
    draftSaved: 'Draf disimpan',
    draftPending: 'Perubahan yang belum disimpan',
    draftSaveFailed: 'Draf tidak disimpan',
    draftConflict: {
      title: 'Draf jarak jauh berubah saat Anda mengedit.',
      remoteSummary: 'Versi jarak jauh: {{subject}}',
      viewRemote: 'Lihat versi jarak jauh',
      attachments: 'Lampiran jarak jauh {{count}}',
      useRemote: 'Buang perubahan lokal dan gunakan jarak jauh',
    },
    unsavedChangesConfirm:
      'Pesan ini memiliki perubahan yang belum disimpan. Tetap tutup?',
    recoveryAvailable: 'Pesan yang belum selesai dapat dipulihkan.',
    restoreDraft: 'Pulihkan',
    discardRecovery: 'Buang',
    recipientRequired: 'Tambahkan setidaknya satu penerima.',
    emptySubjectConfirm: 'Kirim pesan ini tanpa subjek?',
    messageRequired: 'Tambahkan isi pesan.',
    reply: 'Balas',
    forward: 'Teruskan',
    editDraft: 'Edit draf',
    applyTemplate: 'Terapkan templat',
    uploadingAttachment: 'Mengunggah…',
    addAttachment: 'Tambahkan lampiran',
    removeAttachment: 'Hapus {{fileName}}',
    labels: 'Label',
    note: 'Catatan',
    notePlaceholder: 'Tambahkan catatan pribadi…',
    more: 'Lebih banyak tindakan',
    saveNote: 'Simpan catatan',
    todo: 'Yang harus dilakukan',
    markTodo: 'Tandai apa yang harus dilakukan',
    cancelTodo: 'Hapus tanda agenda',
    completeTodo: 'Tandai sudah selesai',
    editNote: 'Sunting catatan',
    addLabel: 'Tambahkan label',
    signature: 'Tanda tangan',
    template: 'Templat',
    defaultSignature: 'Tanda tangan bawaan',
    noSignature: 'Tidak ada tanda tangan',
    templateReplaceConfirm:
      'Ini menggantikan subjek dan isi pesan yang ada. Melanjutkan?',
  },
  templates: {
    list: 'Templat',
    loading: 'Memuat templat…',
    empty: 'Belum ada templat.',
    emptyHint: 'Buat templat untuk digunakan kembali di editor email.',
    formEyebrow: 'Penyiapan templat',
    new: 'Templat baru',
    edit: 'Edit templat',
    name: 'Nama templat',
    delete: 'Hapus templat',
    deleteTitle: 'Hapus templat?',
    deleteDescription:
      'Ini menghapus template secara permanen. Tindakan ini tidak dapat dibatalkan.',
    deleting: 'Menghapus…',
    close: 'Tutup',
    deleteAction: 'Hapus {{name}}',
    add: 'Tambahkan templat',
    save: 'Simpan templat',
    cancel: 'Batal',
    saving: 'Menyimpan…',
    variablesHelp:
      'Untuk mengisi detail catatan tempat Anda menulis, seperti nama pelanggan, ketik kolomnya dalam kurung kurawal ganda: {{record.customer.name}}. Detail yang tidak dimiliki catatan tetap seperti yang diketik.',
  },
  labels: {
    list: 'Label',
    loading: 'Memuat label…',
    empty: 'Belum ada label.',
    emptyHint: 'Buat satu untuk mengatur pesan secara visual.',
    formEyebrow: 'Pengaturan label',
    new: 'Label baru',
    edit: 'Sunting label',
    name: 'Nama label',
    namePlaceholder: 'mis. Pelanggan',
    color: 'Warna',
    colorOption: 'Pilih {{color}}',
    preview: 'Pratinjau',
    previewName: 'Nama label',
    add: 'Tambahkan label',
    save: 'Simpan label',
    cancel: 'Batal',
    adding: 'Menambahkan label…',
    saving: 'Menyimpan…',
    deleting: 'Menghapus…',
    delete: 'Hapus label',
    editAction: 'Sunting {{name}}',
    deleteAction: 'Hapus {{name}}',
    deleteTitle: 'Hapus label?',
    deleteDescription:
      'Ini akan menghapus label dan menghapusnya dari semua pesan. Pesan-pesan tersebut tidak akan dihapus.',
    close: 'Tutup',
    colors: {
      slate: 'Batu Tulis',
      red: 'Merah',
      orange: 'Oranye',
      amber: 'Kuning',
      green: 'Hijau',
      sky: 'Langit',
      blue: 'Biru',
      violet: 'Ungu',
      pink: 'Merah Muda',
    },
  },
  personal: {
    discardTitle: 'Buang perubahan yang belum disimpan?',
    discardDescription:
      'Perubahan Anda belum disimpan. Jika dilanjutkan, perubahan akan hilang.',
    keepEditing: 'Lanjutkan mengedit',
    discard: 'Buang perubahan',
    clearSearch: 'Hapus pencarian',
    searchSignatures: 'Cari tanda tangan',
    searchTemplates: 'Cari templat',
    searchLabels: 'Cari label',
    signatureSaved: 'Tanda tangan disimpan',
    templateSaved: 'Templat disimpan',
    labelSaved: 'Label disimpan',
    defaultSignature: 'Jadikan tanda tangan default',
    defaultSignatureHint:
      'Ditambahkan ke pesan baru yang ditulis dari akun ini. Setiap akun memiliki satu tanda tangan default.',
    imageTooLarge: 'Pilih gambar berukuran 512 KB atau kurang.',
    imageUnsupported: 'Pilih gambar PNG, JPEG, GIF, atau WebP.',
    goToMail: 'Buka Kotak surat',
    goToMailSettings: 'Buka pengaturan kotak surat',
    goToAccounts: 'Buka Akun',
    signaturesNeedAccount:
      'Tanda tangan dimiliki oleh akun email. Hubungkan akun terlebih dahulu.',
    moreActions: 'Tindakan lainnya',
    showPassword: 'Tampilkan kata sandi',
    hidePassword: 'Sembunyikan kata sandi',
  },
  settings: {
    eyebrow: 'Komunikasi',
    loading: 'Memuat konfigurasi email…',
    authorizationSuccess:
      'Akun terhubung. Pilih folder yang disinkronkan untuk mulai mengimpor pesan. Sinkronisasi awal mungkin memerlukan waktu; lihat progresnya di log sinkronisasi.',
    authorizationFailure: 'Akun email tidak dapat dihubungkan. Coba lagi.',
    initialSync: {
      title: 'Tanggal sinkronisasi awal',
      description:
        'Pilih tanggal mulai sinkronisasi awal untuk akun baru. Tanggal penyimpanan setiap akun ditampilkan dalam daftar akun.',
      receivedAfter: 'Impor pesan yang diterima setelahnya',
      pickDate: 'Pilih tanggal',
    },
    syncFolders: {
      title: 'Konfirmasi cakupan sinkronisasi',
      descriptionFirst:
        'Akun terhubung. Konfirmasi cakupan untuk memulai sinkronisasi pertama.',
      description:
        'Konfirmasi folder yang disinkronkan. Sinkronisasi otomatis akan memakai cakupan yang sama.',
      scope: 'Cakupan sinkronisasi',
      allFolders: 'Seluruh kotak surat',
      allFoldersHint:
        'Menyinkronkan semua folder, termasuk folder yang dibuat nanti.',
      someFolders: 'Folder tertentu',
      someFoldersHint:
        'Hanya menyinkronkan folder yang dicentang; tambahkan folder baru secara manual.',
      loading: 'Memuat folder…',
      listingFailed: 'Daftar folder tidak dapat dibaca dari server email.',
      retry: 'Coba lagi',
      waiting: 'Mengambil daftar folder dari server email…',
      selectedCount: '{{count}} dari {{total}} folder dipilih',
      selectAll: 'Pilih semua',
      clearAll: 'Batalkan semua',
      emptySelection: 'Pilih minimal satu folder.',
      sentHint:
        'Terkirim tidak dipilih, sehingga balasan Anda sendiri mungkin tidak muncul di percakapan. Pengiriman email tetap berfungsi.',
      removeTitle: 'Hapus pesan lokal di luar cakupan?',
      removeDescription:
        'Perubahan ini menghapus {{count}} pesan lokal beserta data lokalnya. Pesan di server email tidak dihapus, dan pesan yang masih ada di folder terpilih tetap disimpan.',
      back: 'Kembali',
      confirm: 'Hapus pesan lokal dan sinkronkan',
      saving: 'Menyimpan…',
      cancel: 'Batal',
      submit: 'Konfirmasi dan sinkronkan',
      outcomeInitial: 'Menyinkronkan pesan sejak {{date}}.',
      outcomeIncremental:
        'Menyinkronkan pesan baru dan yang berubah sejak sinkronisasi terakhir.',
      outcomeRescan:
        'Menyinkronkan ulang dengan cakupan baru; pesan yang ada tidak ditambahkan dua kali.',
      pending: 'Pilih folder untuk mulai menyinkronkan',
    },
    providers: {
      title: 'Hubungkan kotak surat',
      description:
        'Pilih jenis akun, lalu otorisasi atau masukkan kredensial kotak surat. Setelah terhubung, pilih folder yang disinkronkan; pesan diimpor mulai dari tanggal sinkronisasi awal. Sinkronisasi awal mungkin memerlukan waktu, tergantung jumlah pesan dan kondisi jaringan. Lihat progres di log sinkronisasi.',
      accountType: 'Jenis akun email',
      chooseAccountType: 'Pilih jenis akun',
      emptyTitle: 'Tidak ada penyedia email yang dikonfigurasi',
      emptyDescription:
        'Minta administrator untuk mengonfigurasi penyedia Gmail, Microsoft, atau IMAP/SMTP.',
      connect: 'Hubungkan akun',
      connecting: 'Menghubungkan…',
      connected: '{{count}} terhubung',
      configurationRequired:
        'Minta administrator untuk mengkonfigurasi penyedia email ini terlebih dahulu',
      emailAddress: 'Alamat email',
      username: 'Nama Pengguna (opsional)',
      usernameDescription:
        'Biasanya alamat email Anda. Biarkan kosong untuk menggunakan alamat email yang Anda masukkan.',
      password: 'Kata sandi',
      displayName: 'Nama pengirim (opsional)',
    },
    accounts: {
      emptyTitle: 'Tidak ada akun yang terhubung',
      sync: 'Sinkronisasi',
      syncProgress: 'Pesan {{messages}} dalam batch {{pages}}',
      deactivate: 'Nonaktifkan',
      deactivateTitle: 'Nonaktifkan akun email?',
      deactivateDescription:
        'Akun ini akan berhenti menyinkronkan dan mengirim email serta disembunyikan dari Kotak surat. Email yang sudah disinkronkan tetap tersedia di Kotak surat tim. Anda dapat mengaktifkan kembali akun ini nanti.',
      deactivateCancel: 'Batal',
      deactivateConfirm: 'Nonaktifkan akun',
      deactivating: 'Menonaktifkan…',
      activate: 'Aktifkan',
      remove: 'Hapus akun',
      removalFailed: 'Penghapusan gagal; mencoba lagi secara otomatis',
      removing: 'Menghapus…',
      removeTitle: 'Hapus akun email?',
      removeDescription:
        'Ini akan menghapus email, folder, tanda tangan, catatan sinkronisasi, dan data otorisasi yang disinkronkan yang disimpan di aplikasi ini. Itu tidak akan menghapus email dari penyedia Anda.',
      removeLocalDataNotice:
        'Hanya data akun lokal aplikasi ini yang akan dihapus.',
      removeCancel: 'Batal',
      removeConfirm: 'Hapus akun',
    },
    identities: {
      title: 'Tanda tangan akun',
      list: 'Tanda tangan',
      loading: 'Memuat tanda tangan…',
      empty: 'Belum ada tanda tangan.',
      emptyHint: 'Buat satu untuk akun email yang terhubung.',
      formEyebrow: 'Pengaturan tanda tangan',
      new: 'Tanda tangan baru',
      edit: 'Edit tanda tangan',
      cancel: 'Batal',
      account: 'Akun surat',
      chooseAccount: 'Pilih akun email',
      signatureFor: 'Teks tanda tangan',
      signaturePlaceholder: 'Tanda tangan ditambahkan ke pesan keluar',
      saving: 'Menyimpan…',
      save: 'Simpan tanda tangan',
      name: 'Nama tanda tangan',
      add: 'Tambahkan tanda tangan',
      default: 'Default',
      clearDefault: 'Hapus default',
      makeDefault: 'Jadikan default',
      delete: 'Hapus tanda tangan',
      deleteTitle: 'Hapus tanda tangan?',
      deleteDescription:
        'Ini menghapus tanda tangan secara permanen. Tindakan ini tidak dapat dibatalkan.',
      deleting: 'Menghapus…',
      close: 'Tutup',
    },
    sendLogs: {
      eyebrow: 'Kotak surat',
      title: 'Kirim log',
      description: 'Tinjau pengiriman dan hasil pengiriman surat terkini.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Kirim secara terpisah',
      bulkNoCopies:
        'Pengiriman terpisah tidak mendukung Cc atau Bcc. Hapus untuk dikirim secara terpisah.',
      bulkHelp:
        'Kirim secara terpisah membuat pesan independen untuk setiap penerima (hingga 100); alamat duplikat dihapus.',
      compose: 'Tulis email',
      bulk: 'Pengiriman massal',
      bulkSubmitted: 'Batch dikirimkan. Lihat kemajuan pengiriman di log Mail.',
    },
    eyebrow: 'Alat pengembangan',
    title: 'Taman bermain surat',
    description:
      'Latihan pengiriman dan sinkronisasi API terhadap akun yang terhubung. Rute ini dikecualikan dari pembangunan produksi.',
    accountsTitle: 'Kotak surat saya',
    accountsDescription:
      'Hubungkan dan kelola akun email Anda dan pilih kapan akan mulai menyinkronkan pesan.',
    connectedAccountsTitle: 'Akun terhubung',
    connectedAccountsDescription:
      'Kelola akun email dan tanggal sinkronisasi awal yang disimpan.',
    connectedAccountsEmptyDescription:
      'Pilih Hubungkan akun untuk menghubungkan kotak surat pertama Anda.',
    associateAccount: 'Hubungkan akun',
    templateManagement: 'Templat',
    labelManagement: 'Label',
    templateManagementTitle: 'Manajemen templat',
    templateManagementDescription:
      'Kelola templat email yang dapat digunakan kembali.',
    labelManagementTitle: 'Manajemen label',
    labelManagementDescription: 'Kelola label surat.',
    closePanel: 'Tutup',
    accountColumn: 'Akun',
    providerColumn: 'Penyedia',
    statusColumn: 'Status',
    initialSyncColumn: 'Tanggal mulai sinkronisasi awal',
    actionsColumn: 'Tindakan',
    signatureManagement: 'Tanda tangan',
    signatureManagementTitle: 'Manajemen tanda tangan',
    signatureManagementDescription:
      'Kelola tanda tangan untuk setiap akun yang terhubung.',
    syncLogsCategory: 'Riwayat waktu proses',
    sendLogsCategory: 'Riwayat pengiriman',
    management: {
      pageSize: 'Pesan per halaman',
      perPage: '{{count}} per halaman',
      providerMessageId: 'ID pesan penyedia',
      loadMore: 'Muat lebih banyak pesan',
    },
    bulkSend: {
      previousLogs: 'Halaman sebelumnya',
      nextLogs: 'Halaman selanjutnya',
      category: 'Operasi',
      description:
        'Buat satu penyerahan independen untuk setiap penerima dan tinjau setiap hasilnya.',
      title: 'Pengiriman massal',
      sender: 'Dari alamat',
      noSenders: 'Tidak ada alamat pengirim yang tersedia',
      recipients: 'Penerima',
      clearRecipients: 'Bersihkan',
      recipientPlaceholder:
        'Satu alamat per baris, atau pisahkan dengan koma atau titik koma',
      duplicatesRemoved: 'duplikat dihapus',
      removeRecipient: 'Hapus penerima',
      body: 'Badan pesan',
      bodyPlaceholder: 'Tulis pesan untuk setiap penerima.',
      review: 'Tinjau penerima',
      signatureSelected: 'Tanda tangan: {{name}}',
      accountRequired: 'Pilih akun dan alamat pengirim.',
      recipientRequired: 'Tambahkan setidaknya satu penerima yang valid.',
      invalidRecipient:
        'Hapus atau perbaiki alamat penerima yang tidak valid terlebih dahulu.',
      tooManyRecipients: 'Pengiriman massal mendukung maksimal 100 penerima.',
      contentRequired: 'Tambahkan subjek dan isi pesan terlebih dahulu.',
      templateConfirm:
        'Ini menggantikan subjek dan isi pesan yang ada. Melanjutkan?',
      reviewTitle: 'Tinjau pengiriman massal',
      attachments: 'Lampiran',
      sendNow: 'Kirim sekarang',
      back: 'Kembali mengedit',
      confirm: 'Konfirmasikan dan kirim',
      sending: 'Mengirimkan…',
      resultsTitle: 'Hasil pengiriman',
      recipient: 'Penerima',
    },
    sendPageTitle: 'Kirim email',
    sendCategory: 'Operasi',
    sendPageDescription:
      'Latihan pengiriman surat API terhadap akun yang terhubung dan alamat utamanya.',
    account: 'Akun',
    send: {
      title: 'Kirim pesan',
      description:
        'Setiap kiriman menerima kunci idempotensi baru dan dijalankan melalui operasi pengiriman Email.',
      to: 'Kepada',
      toPlaceholder: 'alice@example.com, bob@example.com',
      from: 'Dari alamat',
      noSenders: 'Tidak ada alamat pengirim yang tersedia',
      subject: 'Subjek',
      subjectPlaceholder: 'Tes surat NocoBase',
      body: 'Badan teks biasa',
      bodyPlaceholder:
        'Pesan ini dikirim dari halaman pengembangan NocoBase Mail.',
      sending: 'Mengirimkan…',
      submit: 'Kirim pesan',
      accepted: 'Penyerahan',
      templateConfirm:
        'Ini menggantikan subjek dan isi pesan yang ada. Melanjutkan?',
    },
    sync: {
      title: 'Sinkronisasi kotak surat',
      description:
        'Gunakan sinkronisasi awal terbatas untuk akun baru. Gunakan sinkronisasi tambahan setelah kursor garis dasar ada.',
      mode: 'Modus',
      initial: 'Awal',
      incremental: 'Tambahan',
      receivedAfter: 'Impor pesan yang diterima setelahnya',
      start: 'Mulai sinkronisasi',
      run: 'Sinkronisasi berjalan',
    },
    messages: {
      title: 'Pesan yang disinkronkan',
      empty:
        'Tidak ada pesan lokal yang tersedia. Jalankan sinkronisasi terlebih dahulu.',
      noSubject: '(tanpa subjek)',
      unknownSender: 'Pengirim tidak diketahui',
    },
  },
  capabilities: {
    receive: 'Terima',
    send: 'Kirim',
    incrementalSync: 'Sinkronisasi tambahan',
    pushNotifications: 'Pemberitahuan push',
    folders: 'Folder',
    labels: 'Label penyedia',
    drafts: 'Draf',
    moveMessage: 'Pindahkan pesan',
    aliases: 'Alias',
    downloadOriginal: 'Unduh asli',
  },
  status: {
    account: {
      connecting: 'Menghubungkan',
      active: 'Aktif',
      reauthorizationRequired: 'Diperlukan otorisasi ulang',
      suspended: 'Dinonaktifkan',
      revoked: 'Dicabut',
      removalFailed: 'Penghapusan gagal; mencoba lagi secara otomatis',
      removing: 'Menghapus',
    },
    sync: {
      partial: 'Selesai sebagian',
      pending: 'Tertunda',
      running: 'Sedang berjalan',
      completed: 'Selesai',
      failed: 'Gagal',
      cancelled: 'Dibatalkan',
    },
    syncPhase: {
      preparing: 'Mempersiapkan',
      history: 'Menyinkronkan riwayat',
      catchUp: 'Mengejar',
      incremental: 'Sinkronisasi tambahan',
      completed: 'Selesai',
    },
    submission: {
      partial: 'Diterima sebagian oleh penyedia',
      cancelled: 'Dibatalkan',
      pending: 'Tertunda',
      submitting: 'Mengirimkan',
      accepted: 'Diterima oleh penyedia',
      failed: 'Gagal',
      unknown: 'Tidak diketahui',
    },
  },
  errors: {
    messageNotFound: 'Pesan email tidak ditemukan.',
    requestFailed: 'Permintaan surat gagal.',
    authorizationFailed: 'Tidak dapat memulai otorisasi email.',
    syncFailed: 'Tidak dapat memulai sinkronisasi kotak surat.',
    sendFailed: 'Tidak dapat mengirimkan pesan.',
    gmailRateLimitExceeded:
      'Gmail untuk sementara membatasi permintaan untuk kotak surat ini. Tunggu sebelum mencoba lagi; menghubungkan kembali tidak akan membantu.',
    gmailUserRateLimitExceeded:
      'Kotak surat ini telah mencapai batas permintaan per pengguna Gmail. Tunggu sebelum mencoba lagi; menghubungkan kembali tidak akan menyelesaikan batas.',
    gmailDailyLimitExceeded:
      'Kuota harian Gmail API telah tercapai. Tunggu hingga kuota disetel ulang atau minta administrator Google Workspace Anda untuk meninjau kuota proyek.',
    gmailDomainPolicy:
      'Administrator Google Workspace Anda memblokir operasi Gmail ini. Minta mereka meninjau kebijakan domain untuk aplikasi ini.',
    gmailInsufficientPermissions:
      'Akun Google ini belum memberikan izin Gmail yang diperlukan. Hubungkan kembali dan setujui akses yang diminta.',
    gmailAuthError:
      'Google menolak kredensial kotak surat. Hubungkan kembali akun Google dan coba lagi.',
    gmailApiNotEnabled:
      'Gmail API tidak diaktifkan untuk proyek Google ini. Minta administrator aplikasi untuk mengaktifkannya.',
    authentication:
      'Otorisasi akun email tidak valid atau kedaluwarsa. Hubungkan kembali akun dan coba lagi.',
    configuration:
      'Konfigurasi penyedia email tidak lengkap atau tidak valid. Minta administrator email untuk memeriksa pengaturan akun.',
    recipient:
      'Penyedia email menolak satu atau lebih penerima. Periksa alamat dan kebijakan penerima.',
    content:
      'Penyedia menolak isi pesan. Periksa ukuran pesan, format, dan lampiran.',
    rateLimit:
      'Penyedia email untuk sementara membatasi permintaan. Tunggu sebelum mencoba lagi; menghubungkan kembali tidak akan menyelesaikan batas.',
    network:
      'Layanan surat tidak dapat dihubungi. Periksa koneksi jaringan dan coba lagi.',
    timeout:
      'Layanan surat tidak merespons tepat waktu. Periksa status kotak surat sebelum mencoba lagi.',
    provider:
      'Penyedia surat menolak operasi tersebut. Periksa pengaturan penyedia dan kode kesalahan di bawah.',
    unknown:
      'Operasi email gagal karena alasan yang tidak terduga. Bagikan kode kesalahan di bawah ini kepada administrator email.',
  },
  configForms: {
    section: {
      title: 'Kotak surat',
      description:
        'Penyedia email yang dipakai anggota untuk menghubungkan kotak surat, dan cara email disinkronkan',
      providers: 'Penyedia email',
    },
    callback: {
      title: 'URL pengalihan OAuth',
      description:
        'Daftarkan URL ini di Google Cloud Console atau Microsoft Entra ID sebelum menambahkan penyedia Gmail atau Microsoft 365.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail atau Google Workspace, melalui Google OAuth',
        hint: 'Buat klien OAuth berjenis Aplikasi web di Google Cloud Console dan tambahkan URL pengalihan OAuth yang tampil di atas daftar penyedia ke URI pengalihan yang diizinkan. Lalu salin ID klien dan rahasia kliennya ke sini.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online, melalui Microsoft Entra ID',
        hint: 'Daftarkan aplikasi di Microsoft Entra ID, tambahkan URL pengalihan OAuth yang tampil di atas daftar penyedia sebagai URI pengalihan Web, buat rahasia klien, lalu salin ID aplikasi (klien) dan rahasianya ke sini.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Layanan email apa pun dengan IMAP dan SMTP, seperti server email perusahaan',
        hint: 'Di sini hanya disimpan alamat server, jadi tidak perlu rahasia. Anggota memasukkan alamat dan kata sandi atau kata sandi aplikasinya sendiri saat menghubungkan kotak surat.',
      },
    },
    fields: {
      enabled: {
        title: 'Aktif',
        description:
          'Anggota dapat menghubungkan kotak surat baru melalui penyedia ini.',
      },
      clientId: {
        title: 'ID klien',
      },
      clientSecret: {
        title: 'Rahasia klien',
        description:
          'Disimpan terenkripsi. Saat mengedit, kosongkan untuk mempertahankan yang sekarang.',
      },
      scopes: {
        title: 'Cakupan',
        description:
          'Cakupan OAuth yang diminta sebagai pengganti cakupan default.',
      },
      pushTopicName: {
        title: 'Topik Pub/Sub',
        description:
          'Topik Google Cloud Pub/Sub untuk sinkronisasi waktu nyata, seperti projects/<project>/topics/<topic>. Atur juga URL webhook push.',
      },
      tenant: {
        title: 'Tenant',
        description: 'common, organizations, atau ID direktori (tenant) Anda.',
      },
      imapHost: {
        title: 'Host IMAP',
      },
      imapPort: {
        title: 'Port IMAP',
      },
      imapSecure: {
        title: 'IMAP lewat TLS',
        description: 'Terhubung dengan TLS sejak awal, biasanya di port 993.',
      },
      smtpHost: {
        title: 'Host SMTP',
      },
      smtpPort: {
        title: 'Port SMTP',
      },
      smtpSecure: {
        title: 'SMTP lewat TLS',
        description: 'Terhubung dengan TLS sejak awal, biasanya di port 465.',
      },
      sentCopyMode: {
        title: 'Salinan terkirim',
        description:
          'server: server email menyimpan email terkirim. client: aplikasi menyimpan salinan ke folder Terkirim, untuk server yang tidak melakukannya.',
      },
      automaticSyncIntervalMs: {
        title: 'Interval sinkronisasi otomatis (ms)',
        description:
          'Seberapa sering kotak surat yang terhubung disinkronkan; minimal 60000.',
      },
      syncBatchSize: {
        title: 'Pesan per batch sinkronisasi',
        description: 'Dari 1 sampai 200.',
      },
      logRetentionDays: {
        title: 'Retensi log (hari)',
        description:
          'Berapa lama sinkronisasi dan pengiriman yang selesai disimpan; 0 menyimpannya selamanya.',
      },
      oauthCallbackUrl: {
        title: 'Jalur pengalihan OAuth',
        description:
          'Tujuan Google dan Microsoft kembali setelah otorisasi. Atur di config.yml atau dengan MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Halaman setelah otorisasi',
        description: 'Tujuan anggota setelah menghubungkan kotak surat.',
      },
      pushEnabled: {
        title: 'Push aktif',
        description:
          'Mengaktifkan atau menonaktifkan penerimaan surel baru secara instan. Juga memerlukan URL dan rahasia webhook push.',
      },
      pushWebhookUrl: {
        title: 'URL webhook push',
        description: 'URL publik penerima notifikasi push Gmail.',
      },
      pushWebhookSecret: {
        title: 'Rahasia webhook push',
        description:
          'Memastikan notifikasi push berasal dari langganan Pub/Sub Anda.',
      },
      jobs: {
        title: 'Konfigurasi tugas',
        description:
          'Konfigurasi tugas tempat sinkronisasi dan pengiriman terjadwal berjalan; kosong mengikuti jobs.default.',
      },
    },
  },
};

export default idID;
