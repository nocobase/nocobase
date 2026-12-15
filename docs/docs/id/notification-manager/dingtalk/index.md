---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Notifikasi DingTalk"
description: "Kirim notifikasi kerja dari NocoBase melalui DingTalk, misalnya untuk memberi tahu pemohon saat pesanan disetujui."
keywords: "DingTalk,Notifikasi DingTalk,NocoBase,ActionCard,Markdown"
---

# Notifikasi DingTalk

Kirim notifikasi kerja dari NocoBase melalui DingTalk, misalnya untuk memberi tahu pemohon saat pesanan disetujui.

## Mengatur saluran

1. Aktifkan plugin DingTalk dan pengelola notifikasi. Ikuti panduan [Autentikasi DingTalk](../../auth-verification/auth-dingtalk/index.md) untuk mengatur dan mengaktifkan autentikator. Masukkan Client ID, Client Secret, dan Agent ID dari aplikasi DingTalk yang sama.
2. Di pengelola notifikasi, tambahkan saluran DingTalk, pilih autentikator, lalu simpan.

NocoBase mengutamakan akun yang tertaut ke autentikator yang dipilih. Jika akun belum tertaut, NocoBase memeriksa kolom identitas yang dikonfigurasi dan nama pengguna. Jika Anda memilih `mobile`, nomor telepon juga diperiksa. Jika NocoBase dapat menemukan `userid` DingTalk, penerima tidak perlu login melalui DingTalk terlebih dahulu.

## Mengirim notifikasi dalam alur kerja

Pada simpul notifikasi, pilih saluran DingTalk, tambahkan penerima, lalu pilih templat.

- **Teks** — Kirim teks biasa hingga 500 karakter.
- **Markdown** — Masukkan judul dan isi dalam Markdown. Anda dapat menambahkan gambar dan tautan.
- **ActionCard** — Tetapkan satu tautan untuk seluruh kartu atau URL terpisah untuk setiap tombol.
- **Form (OA)** — Tampilkan pasangan kunci dan nilai seperti nomor dan total pesanan. Anda dapat mengatur tautan berbeda untuk ponsel dan komputer.

![Mengirim notifikasi dalam alur kerja — Teks](https://static-docs.nocobase.com/20260513232435.png)

![Mengirim notifikasi dalam alur kerja — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Tautan terkait

- [Autentikasi DingTalk](../../auth-verification/auth-dingtalk/index.md)
- [Menyinkronkan data pengguna dari DingTalk](../../users-permissions/sync/sources/dingtalk.md)
