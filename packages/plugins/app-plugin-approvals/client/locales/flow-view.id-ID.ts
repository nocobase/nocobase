import type admin from './admin.en-US.js';

const flowView: (typeof admin)['flowView'] = {
  diagram: {
    label: 'Diagram alur',
    zoom: 'Zoom',
    zoomIn: 'Perbesar',
    zoomOut: 'Perkecil',
    zoomReset: 'Atur ulang zoom',
    fit: 'Sesuaikan',
    applicant: 'Pemohon',
    initiators: 'Yang dapat memulai:',
    ccTo: 'Dikirim ke',
    approvers: 'Penyetuju',
    handlers: 'Penangan',
    end: 'Selesai',
    emptyBranch: 'Tidak ada yang perlu dilakukan di cabang ini',
    priority: 'Prioritas {{n}}',
    fallback: 'Cabang default',
    fallbackSummary: 'Tidak ada kondisi lain yang cocok',
  },
  nodeTypes: {
    start: 'Mulai',
    approve: 'Setujui',
    handle: 'Tangani',
    branch: 'Kondisi',
    cc: 'Tembusan',
  },
  people: {
    allUsers: 'Semua pengguna',
    missing: 'Belum ada',
    roleEmpty: 'Peran ini tidak memiliki anggota',
    rolesCount_one: '{{count}} peran',
    rolesCount_other: '{{count}} peran',
    usersCount_one: '{{count}} pengguna',
    usersCount_other: '{{count}} pengguna',
    role: 'Peran “{{role}}”',
    specific: 'Dipilih: {{names}}',
    applicant: 'Pemohon',
    subject: 'pemohon',
    andMore_one: '{{names}} dan {{count}} lainnya',
    andMore_other: '{{names}} dan {{count}} lainnya',
    separator: ', ',
  },
  modes: {
    any: 'Salah satu',
    all: 'Semua orang',
    seq: 'Bulat, berurutan',
  },
  tags: {
    draft: 'Draf diizinkan',
    return: 'Dapat dikembalikan',
  },
  details: {
    branches: 'Cabang',
    condition: 'Kondisi',
    steps_one: '{{count}} langkah',
    steps_other: '{{count}} langkah',
    noSteps: 'Tidak ada langkah',
  },
  fields: {
    empty: 'Versi ini tidak memiliki kolom formulir.',
  },
  notifications: {
    title: 'Notifikasi',
    description:
      'Siapa yang diberi tahu tentang apa, dan saluran yang dipakai jika aplikasi sudah mengaturnya.',
    event: 'Peristiwa',
    recipients: 'Penerima',
    channels: 'Saluran',
    customized:
      'Versi ini menetapkan salurannya sendiri di notifications.json atau pada langkahnya. Saluran itu berlaku dengan Approvals Pro; sampai saat itu, saluran di bawah yang dipakai.',
    events: {
      todo: 'Ada tugas menunggu',
      cc: 'Persetujuan ditembuskan',
      approved: 'Disetujui',
      rejected: 'Ditolak',
      returned: 'Dikembalikan',
    },
    eventRecipients: {
      todo: 'Penanggung jawab langkah',
      cc: 'Orang yang ditembuskan',
      approved: 'Pemohon',
      rejected: 'Pemohon',
      returned: 'Pemohon',
    },
    channelNames: {
      'in-app': 'Pesan dalam aplikasi',
      email: 'Email',
      'web-push': 'Web push',
    },
  },
};

export default flowView;
