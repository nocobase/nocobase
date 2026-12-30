import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const idID: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Disk lokal',
      description:
        'Direktori di server. Jika ada beberapa server, direktori ini harus dipakai bersama.',
      hint: 'File disimpan di storage/uploads/{{name}}.',
    },
    s3: {
      label: 'Penyimpanan kompatibel S3',
      description:
        'Amazon S3, MinIO, Cloudflare R2, dan layanan kompatibel lainnya.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Penyimpanan objek dari Alibaba Cloud.',
      accessKeys: 'Kunci akses',
      ramRole: 'Peran RAM server ECS',
    },
    units: { ms: 'md' },
    fields: {
      bucket: 'Bucket',
      accessKeyId: 'ID kunci akses',
      supportsACL: 'Atur akses per file (ACL)',
      supportsACLHelp: 'Nonaktifkan jika bucket atau layanan menolak ACL.',
      url: 'Alamat publik',
      urlHelp:
        'Alamat tempat server web menyajikan direktori ini. Jika kosong, file diunduh melalui aplikasi.',
      region: 'Wilayah',
      regionHelp:
        'Layanan kompatibel tanpa wilayah biasanya memakai us-east-1 atau auto.',
      endpoint: 'Endpoint',
      endpointHelp:
        'Hanya untuk layanan kompatibel. Kosongkan untuk Amazon S3.',
      serverCredentials:
        'Kosongkan kedua kunci untuk memakai peran cloud server.',
      secretAccessKey: 'Kunci akses rahasia',
      cdnUrl: 'Alamat unduhan publik',
      cdnUrlHelp:
        'CDN atau domain di depan bucket, dipakai untuk tautan ke file publik.',
      forcePathStyle: 'Alamat dengan bucket di jalur',
      forcePathStyleHelp:
        'Aktifkan untuk MinIO dan layanan lain yang menaruh bucket di jalur.',
      encryption: 'Enkripsi sisi server',
      encryptionHelp:
        'Metode yang dipakai penyimpanan untuk mengenkripsi file baru.',
      credentials: 'Kredensial',
      accessKeySecret: 'Rahasia kunci akses',
      roleName: 'Nama peran',
      roleNameHelp:
        'Jika kosong, peran yang terpasang pada server dicari otomatis.',
      domain: 'Domain kustom',
      domainHelp: 'Domain HTTPS yang terhubung ke bucket.',
      internal: 'Gunakan jaringan internal',
      internalHelp: 'Hanya untuk server di wilayah Alibaba Cloud yang sama.',
      timeout: 'Batas waktu permintaan',
    },
    errors: {
      ossRegion: 'Gunakan bentuk oss-<region>.',
      httpsOrigin: 'Masukkan alamat https tanpa jalur.',
      publicAddress:
        'Masukkan alamat http atau https tanpa nama pengguna dan kata sandi, atau jalur yang diawali /.',
      keyPair:
        'Isi kedua kunci, atau kosongkan keduanya untuk memakai peran cloud server.',
      webAddress:
        'Masukkan alamat http atau https tanpa nama pengguna dan kata sandi.',
    },
  },
  disk: {
    visibility: 'Visibilitas',
    private: 'Privat: diunduh dengan izin',
    public: 'Publik: siapa pun yang memiliki tautan dapat mengunduh',
    maxFileSize: 'Ukuran file maks.',
    megabytes: 'MB',
  },
  errors: {
    required: 'Masukkan nilai.',
    type: 'Nilai ini tidak valid.',
    option: 'Pilih salah satu opsi.',
    min: 'Masukkan {{min}} atau lebih.',
    max: 'Masukkan {{max}} atau kurang.',
    immutable: 'Ini tidak dapat diubah setelah disk dibuat.',
    deployment:
      'Nilai ini diatur oleh deployment sehingga hanya dapat diubah di sana.',
  },
};

export default idID;
