import accessIdID from '../../shared/locales/access.id-ID.js';
import notificationsIdID from '../../shared/locales/notifications.id-ID.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.id-ID.js';
import flowView from './flow-view.id-ID.js';
import versionPage from './version-page.id-ID.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.id-ID.js';

const idID: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessIdID,
  ...notificationsIdID,
  delivery: {
    pending: 'Menunggu pengaktifan pertama',
    unpublished: 'V{{no}} belum diterbitkan',
  },
  nav: {
    center: 'Persetujuan',
    groupApprovals: 'Persetujuan',
    admin: 'Persetujuan',
    administration: 'Administrasi persetujuan',
    adminDescription:
      'Tinjau persetujuan yang diajukan dan kelola alur persetujuan.',
  },
  center: {
    ...center,
    filters: { ...center.filters, searchApprovals: 'Saring persetujuan' },
    statusTabs: { ...center.statusTabs, draft: 'Draf' },
    list: { ...center.list, retry: 'Coba lagi' },
    dialog: { ...center.dialog, cancel: 'Batal' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Versi ini sudah digunakan untuk pengajuan dan tidak dapat diubah. Ubah persetujuan di repositori aplikasi, lalu kirimkan kembali.',
      rebuildApproval:
        'Pulihkan alur persetujuan ini ke repositori dan bangun ulang aplikasi sebelum menggunakan versi ini.',
      ENV_MISSING:
        'Penanggung jawab yang diperlukan belum ada. Tetapkan sebelum menggunakan versi ini.',
      VERSION_ACTIVE:
        'Agen tidak dapat mengedit versi aktif. Salin, ganti versi, atau nonaktifkan persetujuan.',
      refreshForm: 'Muat ulang formulir',
      fieldsInvalid: 'Perbaiki kolom yang ditandai, lalu coba lagi.',
    },
    steps: { ...center.steps, branch: 'Cabang' },
    copy: {
      markRead: 'Tandai sudah dibaca',
      markUnread: 'Tandai belum dibaca',
      round: 'Pengajuan {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'mengalihkannya ke {{name}}',
      transferFromTo: 'mengalihkan tugas {{from}} ke {{to}}',
      moreSeats_one: 'Anda masih punya {{count}} tugas di persetujuan ini.',
      moreSeats_other: 'Anda masih punya {{count}} tugas di persetujuan ini.',

      read: 'menandai sudah dibaca',
      unread: 'menandai belum dibaca',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Periksa pengajuan saat ini. Nilai awal tidak dapat diverifikasi.',
      uncertain:
        'Permintaan mungkin berhasil. Periksa status atau coba lagi dengan nilai awal.',
      check: 'Periksa status',
      retrySubmit: 'Kirim ulang permintaan awal',
      retrySave: 'Ulangi penyimpanan awal',
      noReceipt:
        'Belum ada hasil. Periksa lagi sebelum membuat permintaan baru.',
      restore: 'Pulihkan nilai awal atau periksa status.',
      reviewDraft: 'Periksa draf sebelum menyimpan perubahan.',
      confirmed:
        'Pengajuan #{{id}} ({{status}}). Perubahan berikutnya masih ada di halaman ini.',
      dropped:
        'Persetujuan telah berubah. Kolom berikut tidak akan dikirim: {{fields}}',
      restoreRow: 'Pulihkan baris',
      rowState: {
        added: 'Ditambahkan',
        modified: 'Diubah',
        removed: 'Dilepas',
      },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Ada orang aktif lain yang juga bernama {{name}}. Pastikan Anda memilih orang yang tepat sebelum melanjutkan.',
      namesakeTag: 'Nama sama',
      typeToSearch: 'Ketik nama untuk mencari',
      withUsername: '{{name}} ({{username}})',
      userId: 'ID pengguna {{id}}',
      selectAll: 'Masukkan semua rekaman',
      scopeChanged:
        'Cakupan pilihan berubah. Tinjau rekaman dari cakupan sebelumnya sebelum mengirim.',
      removeEarlierSelection: 'Hapus pilihan sebelumnya',
      chooseDependency: 'Pilih nilai terkait terlebih dahulu.',
      replaceRecord: 'Ganti rekaman yang dipilih?',
      replaceHint:
        'Pertahankan perubahan Anda atau gunakan nilai dari rekaman baru.',
      keepEdits: 'Pertahankan perubahan',
      useNewValues: 'Gunakan nilai rekaman baru',
      recordsFailed: 'Rekaman tidak dapat dimuat.',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Anda belum dapat melihat apa pun di sini',
      deniedHint:
        'Minta izin “Lihat alur persetujuan” atau “Lihat semua pengajuan” kepada administrator.',
    },
    designer: {
      ...admin.designer,
      back: 'Kembali ke persetujuan',
      notFound: 'Persetujuan ini tidak ada',
      failed: 'Persetujuan tidak dapat dimuat',
    },
    people: {
      ...admin.people,
      none: 'Belum ada yang dipilih',
    },
    versionPage,
    flowView,
    designerView,
    documents: {
      ...admin.documents,
      denied: 'Anda tidak dapat melihat pengajuan persetujuan',
      deniedHint:
        'Melihat semua pengajuan memerlukan izin “Lihat semua pengajuan”.',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'Pilih berkas',
      personPicker: 'Pemilih orang',
      kind: {
        text: 'Teks satu baris',
        textarea: 'Teks beberapa baris',
        phone: 'Nomor telepon',
        email: 'Email',
        url: 'URL',
        integer: 'Bilangan bulat',
        decimal: 'Desimal',
        money: 'Mata uang',
        percent: 'Persentase',
        select: 'Pilihan tunggal',
        multiSelect: 'Pilihan ganda',
        boolean: 'Ya / tidak',
        date: 'Tanggal',
        datetime: 'Tanggal dan waktu',
        time: 'Waktu',
        user: 'Orang',
        record: 'Rekaman tertaut',
        subtable: 'Subtabel',
        file: 'File',
        json: 'JSON',
      },
    },
    list: {
      ...admin.list,
      open: 'Buka',
      denied: 'Anda tidak dapat melihat alur persetujuan',
      deniedHint: 'Halaman ini memerlukan izin “Lihat alur persetujuan”.',
    },
    events: {
      ...admin.events,
      refKey: 'Atur kunci referensi',
    },
  },
  timeControl: { hour: 'Jam', minute: 'Menit' },
  actions: { close: 'Tutup', done: 'Selesai' },
  status: { loading: 'Memuat' },
};

const resource: ApprovalFlowsResource = {
  ...idID,
  admin: mergeMessages(idID.admin, versionDetail),
};

export default resource;
