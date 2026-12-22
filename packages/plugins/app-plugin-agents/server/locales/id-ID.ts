import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Bersihkan berkas keterampilan',
      description: 'Hapus berkas tanpa referensi setelah masa tenggang.',
    },
    runs: {
      title: 'Bersihkan data eksekusi',
      description:
        'Hapus data proses kedaluwarsa dari eksekusi agen yang selesai.',
    },
    archived: {
      title: 'Hapus percakapan yang diarsipkan',
      description: 'Hapus percakapan yang diarsipkan setelah masa retensi.',
    },
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'Agen dan keterampilan',
        description: 'Agen tim dan keterampilan yang mereka gunakan.',
        actions: {
          edit: {
            title: 'Ubah Agent dan keterampilan',
            description:
              'Mengubah pengaturan Agent, keterampilan dan variabel, mengarsipkan, memulihkan dan menghapusnya, dan mengedit keterampilan. Seorang Agent tidak diberikan kemampuan selain kemampuan editor',
            related:
              'Agent perubahan dan keterampilan (Agent yang mereka miliki dan keterampilan yang mereka ciptakan)',
            relatedLabel:
              'Agen yang saya miliki dan keterampilan yang saya buat',
            relatedHint:
              'Agen yang saya miliki, dan keterampilan yang saya ciptakan',
            all: 'Agent perubahan dan keterampilan (semua)',
          },
        },
      },
      cli: {
        title: 'CLI Aplikasi',
        description:
          'Pasang dan gunakan CLI aplikasi dari agen pemrograman eksternal.',
        actions: {
          use: {
            title: 'Gunakan di agen eksternal',
            description:
              'Unduh CLI aplikasi dan masuk dari agen pemrograman eksternal.',
            all: 'Gunakan CLI aplikasi',
          },
        },
      },
      mcpClient: {
        title: 'Klien MCP',
        description: 'Hubungkan klien AI eksternal dengan kunci API.',
        actions: {
          use: {
            title: 'Gunakan MCP',
            description:
              'Hubungkan klien AI eksternal ke aplikasi melalui akses MCP, terbatas pada izin pengguna tersebut.',
            all: 'Gunakan MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agen',
        runners: 'Lingkungan runtime',
        prices: 'Penggunaan',
        services: 'Layanan model',
        skills: 'Keterampilan',
        mcp: 'Akses MCP',
      },
    },
    mcpSettings: { read: 'Lihat pengaturan', manage: 'Kelola pengaturan' },
    actions: { read: 'Lihat', manage: 'Kelola' },
    humanOnly: {
      servicesManage:
        'Mengelola layanan model menulis kunci penyedia; hanya orang yang boleh melakukannya.',
      cliUse:
        'Memasang CLI aplikasi memerlukan pengguna yang masuk; kunci API tidak dapat membuat token unduhan.',
      mcpManage:
        'Mengubah apa yang dibuka Server MCP memerlukan orang yang masuk; kunci API tidak dapat melakukannya.',
    },
    keyScopes: {
      agents: {
        title: 'Agen',
        description:
          'Lihat Agent, keterampilan, dan lari; ubah Agent dan keterampilan, batalkan dan coba lagi.',
      },
      runners: {
        title: 'Lingkungan runtime',
        description: 'Lihat runner dan token pendaftaran; mengelola runner.',
      },
      prices: {
        title: 'Penggunaan',
        description:
          'Lihat penggunaan semua eksekusi dan harga model yang dipakai untuk memperkirakan biaya, serta ubah harga tersebut.',
      },
      services: {
        title: 'Layanan model',
        description:
          'Lihat layanan model dan model yang mereka tawarkan, bukan kuncinya.',
      },
    },
  },
  runnerConversation: {
    title: 'Percakapan: {{title}}',
    other: 'Percakapan orang lain',
    untitled: 'Percakapan baru',
  },
};

export default idID;
