---
pkg: "@nocobase/plugin-ai"
title: "Karyawan AI Mengintegrasikan MCP"
description: "Mengintegrasikan layanan MCP untuk Karyawan AI, menguji ketersediaan layanan MCP, dan mengelola Permission pemanggilan tools MCP."
keywords: "Skills Karyawan AI,MCP,Model Context Protocol,tools"
---

# Integrasi MCP

Karyawan AI dapat mengintegrasikan layanan MCP yang mengikuti protokol Model Context Protocol (MCP), setelah mengintegrasikan layanan MCP, Karyawan AI dapat menggunakan tools yang disediakan layanan MCP untuk menyelesaikan tugas.


## Konfigurasi MCP

Masuk ke modul konfigurasi MCP, di sini dapat menambahkan layanan MCP baru, memelihara layanan MCP yang sudah diintegrasikan.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Menambahkan layanan MCP jarak jauh

Di pengaturan MCP, klik **Tambah**. Masukkan nama unik, judul tampilan, dan deskripsi jika perlu. Pilih HTTP (Streamable) atau SSE, masukkan URL layanan, lalu tambahkan header yang diperlukan. Antarmuka dan API hanya menerima nilai tetap `http` dan `sse` untuk `transport`.

Hanya URL dan nilai header yang mendukung variabel. Anda dapat menggunakan variabel lingkungan. Jika Anda mengaktifkan opsi ketergantungan pada pengguna saat ini, Anda juga dapat menggunakan variabel pengguna tersebut dan permintaan NocoBase. Nama header dan jenis transport harus tetap.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Test Ketersediaan

Jalankan uji ketersediaan untuk memeriksa koneksi. Jika layanan bergantung pada pengguna saat ini, pengujian menggunakan akun Anda dan permintaan saat ini.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Menyiapkan dan memigrasikan layanan Stdio

:::warning
Setelah pembaruan, layanan Stdio lama bertanda **Migration required** hanya dapat dilihat. Sebelum migrasi selesai, Anda tidak dapat menguji atau mengaktifkannya dan karyawan AI tidak dapat menggunakan alatnya.
:::

Minta administrator yang mengelola instalasi untuk meninjau perintah, argumen, dan variabel lingkungan, lalu menambahkan layanan ke `storage/ai/mcp/servers.json`. Jika `STORAGE_PATH` sudah ditetapkan, gunakan `$STORAGE_PATH/ai/mcp/servers.json`. Berkas berisi array JSON. Contoh ini mengasumsikan layanan sudah terpasang di `/opt/mcp/catalog` dalam lingkungan tempat NocoBase berjalan.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "/opt/mcp/catalog"
  }
]
```

Setiap layanan memerlukan `name` yang unik. Saat migrasi, pertahankan `name` asli. Kolom `command` wajib diisi, sedangkan `args` dan `env` bersifat opsional. NocoBase menggunakan nilai ini apa adanya tanpa memproses templat. Jangan sertakan `enabled` atau `fromFile`.

Simpan berkas lalu mulai ulang NocoBase. Menyegarkan halaman atau membangun ulang koneksi tidak memuat ulang berkas. Pastikan tanda **Migration required** sudah hilang di pengaturan MCP. Layanan bernama sama mempertahankan status aktif sebelumnya. Layanan yang sebelumnya aktif dapat langsung berjalan saat NocoBase dimulai ulang.

Anda dapat menguji, mengaktifkan, dan menonaktifkan layanan ini di antarmuka. Untuk mengubah koneksi, edit berkas dan mulai ulang NocoBase. Menghapus entri dari berkas tetap menyisakan layanan yang tersimpan. Jika ingin menghentikannya, nonaktifkan dahulu di antarmuka.

## Melihat Layanan MCP

Klik tombol `Lihat` pada daftar layanan MCP untuk melihat daftar tools yang disediakan layanan MCP.

Pada daftar tools layanan MCP juga dapat mengatur konfigurasi Permission penggunaan tool tersebut oleh Karyawan AI, saat Permission tool diatur sebagai `Ask`, akan tanya apakah mengizinkan pemanggilan sebelum dipanggil; saat diatur sebagai `Allow`, akan langsung memanggil tool saat dibutuhkan.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Menggunakan Layanan MCP

Setelah mengaktifkan layanan MCP yang akan digunakan di modul konfigurasi MCP, saat berdialog dengan Karyawan AI, Karyawan AI akan secara otomatis menggunakan tools yang disediakan layanan MCP untuk menyelesaikan tugas.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
