---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Autentikasi: DingTalk"
description: "Login DingTalk NocoBase: mendukung login akun DingTalk, mengkonfigurasi Client ID, Client Secret, callback URL, mengaktifkan izin nomor telepon pribadi dan kontak."
keywords: "DingTalk,login DingTalk,OAuth,Client ID,callback URL,NocoBase"
---

# Autentikasi: DingTalk

## Pengantar

Plugin Autentikasi: DingTalk mendukung pengguna untuk login ke NocoBase menggunakan akun DingTalk.

## Mengaktifkan Plugin

![](https://static-docs.nocobase.com/20260513231045.png)

## Mendaftar Izin Antarmuka di DingTalk Developer Backend

Lihat <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">DingTalk Open Platform - Implementasi Login Situs Web Pihak Ketiga</a>, lalu buat sebuah aplikasi.

Masuk ke aplikasi backend, aktifkan "Informasi Nomor Telepon Pribadi" dan "Izin Baca Informasi Pribadi Kontak".

![](https://static-docs.nocobase.com/202406120006620.png)

## Mendapatkan Kunci dari DingTalk Developer Backend

Salin Client ID dan Client Secret.

![](https://static-docs.nocobase.com/202406120000595.png)

## Menambahkan Autentikasi DingTalk di NocoBase

Masuk ke halaman manajemen plugin autentikasi pengguna.

![](https://static-docs.nocobase.com/202406112348051.png)

Tambahkan - DingTalk

![](https://static-docs.nocobase.com/202406112349664.png)

### Konfigurasi

![](https://static-docs.nocobase.com/20260513231225.png)

- Daftar otomatis jika pengguna belum ada — Buat pengguna jika tidak ada akun yang cocok berdasarkan tautan akun, nama pengguna, atau nomor telepon.
- Client ID dan Client Secret - Isi dengan informasi yang disalin pada langkah sebelumnya.
- Redirect URL - Callback URL, salin dan masuk ke langkah berikutnya.

### Login otomatis

Aktifkan login otomatis pada autentikator DingTalk, pilih mode, lalu simpan. Login otomatis pada autentikator DingTalk lainnya akan dinonaktifkan. NocoBase mencoba masuk secara otomatis saat pengguna membuka tautan aplikasi di dalam DingTalk. Di peramban biasa, pilih DingTalk pada halaman login.

- **OAuth** — Pilih pengalihan OAuth dan atur URL callback pada langkah berikutnya. Setelah otorisasi, pengguna kembali ke halaman semula. Anda tidak perlu mengatur beranda aplikasi mikro.
- **Aplikasi mikro DingTalk** — Masukkan `Corp ID` organisasi dan gunakan URL NocoBase yang dapat diakses dari DingTalk sebagai beranda aplikasi mikro. Saat aplikasi dibuka, NocoBase memperoleh `authCode` melalui JSAPI DingTalk untuk login.

## Mengkonfigurasi Callback URL di DingTalk Developer Backend

Isi callback URL yang disalin ke DingTalk developer backend.

![](https://static-docs.nocobase.com/202406120012221.png)

## Login

Akses halaman login, klik tombol di bawah formulir login untuk memulai login pihak ketiga.

![](https://static-docs.nocobase.com/202406120014539.png)
