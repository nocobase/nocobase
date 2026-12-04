<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Lisensi"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Dokumentasi"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Forum Komunitas"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | Bahasa Indonesia | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**AI + NocoBase. Bangun sistem bisnis yang andal.**

NocoBase adalah platform open source bagi perusahaan untuk membangun dan menjalankan sistem bisnis bersama AI. Manusia menentukan kebutuhan dan mengambil keputusan; agen menulis kode dan mengeksekusi pekerjaan; NocoBase menjaga sistem tetap andal dan proses tetap terkendali.

Repositori ini berisi kode sumber **NocoBase Core**, fondasi aplikasi open source yang dirancang untuk pengembangan berbasis AI. Setiap aplikasi baru diinisialisasi dengan lebih dari 30 komponen dasar siap pakai, satu arsitektur yang konsisten, dan kapabilitas AI bawaan, sehingga agen pemrograman fokus pada logika bisnis Anda dan sistem yang dirilis dapat berjalan secara mandiri.

https://github.com/user-attachments/assets/27366b33-d8b8-4b6f-afdd-88b947852f2d

[Situs web](https://www.nocobase.com/id-ID/) · [Ringkasan Core](https://www.nocobase.com/id-ID/core/) · [Dokumentasi](https://docs.nocobase.com/) · [Mulai cepat](#mulai-cepat) · [Studio](https://www.nocobase.com/id-ID/studio/) · [Aplikasi Open Source](https://www.nocobase.com/id-ID/solutions/) · [Komunitas](https://forum.nocobase.com/)

> Mencari platform no-code NocoBase 2? Lihat [branch `2.0`](https://github.com/nocobase/nocobase/tree/2.0) dan [nocode.nocobase.com](https://nocode.nocobase.com/).

## Mengapa NocoBase Core

**AI menulis kode dengan cepat. Membangun sistem bisnis yang andal tetap tidak mudah.**

Bahkan ketika tim Anda sudah mengembangkan dengan Claude Code, Codex, Cursor, OpenCode, atau Antigravity, mengubah pembuatan kode yang cepat menjadi sistem bisnis siap produksi menghadapi tiga masalah rekayasa yang berulang:

- **Membangun ulang modul fondasi dari nol**

  Izin akses, autentikasi, mesin alur kerja, persetujuan, dan penyimpanan file itu kompleks, penuh kasus tepi, dan mahal untuk diverifikasi jika selalu dihasilkan dari nol oleh AI pada setiap proyek. **NocoBase Core** menyediakan dan memelihara lebih dari 30 komponen dasar yang teruji dan siap pakai, sehingga agen pemrograman hanya menulis logika bisnis Anda dan pengujian tetap terfokus pada fitur Anda sendiri.

- **Arsitektur melenceng tak terkendali**

  Ganti developer, model, atau bahkan sesi, dan AI cenderung berimprovisasi secara berbeda setiap kali, sehingga basis kode makin sulit dipelihara dari waktu ke waktu. **NocoBase Core** menyertakan satu struktur proyek, aturan arsitektur `AGENTS.md`, dan Skills pengembangan berversi yang tersinkronisasi di setiap pembaruan, menjaga sistem Anda tetap konsisten selama bertahun-tahun.

- **Asisten AI umum berada di luar sistem bisnis**

  Asisten AI yang berdiri sendiri tidak dapat membaca data bisnis aktual secara aman, tidak memiliki cakupan izin akses maupun catatan audit, dan hanya bisa menjawab pertanyaan alih-alih menangani pekerjaan operasional. **NocoBase Core** menyertakan layanan model, orkestrasi agen bisnis, dan basis pengetahuan AI berversi, sehingga agen bisnis dapat bekerja di dalam aplikasi Anda 24/7 di bawah izin pemiliknya dan meminta konfirmasi manusia untuk tindakan penting.

Kode sumber bisnis Anda tetap berada di repositori Git milik Anda sendiri, dan aplikasi yang dirilis berjalan secara mandiri tanpa ketergantungan pada platform.

## Mulai cepat

Memerlukan Node.js 24+ dan pnpm 11. Pengguna Windows perlu menggunakan WSL. Langkah di bawah menggunakan SQLite secara default, sehingga tidak memerlukan server basis data terpisah.

### 1. Buat dan jalankan aplikasi

**Dengan agen pemrograman (direkomendasikan):** Buka Claude Code, Codex, Cursor, OpenCode, Antigravity, atau agen pemrograman lainnya di direktori kosong, lalu kirim:

```text
Baca https://docs.nocobase.com/getting-started/develop-your-first-app/ dan buat aplikasi NocoBase 3 lokal di direktori kosong ini menggunakan template default dan SQLite. Jalankan aplikasi lalu bagikan URL lokal beserta kredensial login awalnya.
```

<details>
<summary>Atau buat secara manual melalui terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Masuk ke aplikasi

Buka URL `Local:` yang diberikan oleh agen pemrograman atau dicetak oleh `pnpm dev` (misalnya `http://127.0.0.1:13000/main/`), lalu masuk dengan akun administrator default: nama pengguna `nocobase`, kata sandi `admin123`.

Setelah masuk, halaman beranda menampilkan daftar komponen dasar bawaan Core beserta prompt awal yang siap disalin:

![Halaman beranda NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Buka **System settings** di sudut kiri bawah sidebar untuk menjelajahi kemampuan bawaan yang siap pakai, termasuk pengguna dan izin peran, metode login, alur kerja, notifikasi, layanan model AI, penyimpanan file, penjelajah basis data, dan plugin:

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Peran dan izin akses"><br>
      <sub><b>Peran &amp; izin akses</b>: aturan akses halaman, tindakan, dan data</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Autentikasi"><br>
      <sub><b>Autentikasi</b>: kata sandi, login CLI, kunci API, OIDC SSO, 2FA, passkey</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Layanan model"><br>
      <sub><b>Layanan model</b>: model cloud dan lokal dalam satu antarmuka</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugin"><br>
      <sub><b>Plugin</b>: kapabilitas modular yang diaktifkan dan dikelola via CLI</sub>
    </td>
  </tr>
</table>

### 3. Bangun fitur bisnis pertama Anda

Di direktori root aplikasi, kirim kebutuhan bisnis ke agen pemrograman Anda:

```text
Bangun fitur manajemen pelanggan. Setiap pelanggan memiliki nama, detail kontak, catatan, sales yang ditugaskan, tanggal tindak lanjut berikutnya, dan status (prospek, sedang diproses, atau berhasil).
Pengguna dapat membuat, melihat, mengedit, dan menghapus pelanggan, mencari berdasarkan nama, serta menyaring berdasarkan status.
Manajer penjualan mengelola semua pelanggan; staf penjualan hanya dapat melihat pelanggan yang ditugaskan kepada mereka dan memperbarui statusnya; pengguna baca-saja dapat melihat semua pelanggan tanpa mengubahnya.
```

Cukup jelaskan aturan bisnisnya. Agen pemrograman Anda menggunakan Skills Core yang tersinkronisasi untuk membangun migrasi basis data, rute API, izin berbasis peran, halaman UI, pelokalan, dan pengujian pada satu arsitektur yang konsisten.

Lihat [panduan Mulai cepat](https://docs.nocobase.com/getting-started/develop-your-first-app/) untuk PostgreSQL, MySQL, SQL Server, Oracle, serta deployment produksi dengan Docker atau PM2.

## Perbandingan NocoBase Core

| Dimensi                            | Alat pemrograman saja (vibe coding)                                                                  | Platform low-code tradisional                                                    | NocoBase Core + alat pemrograman                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Modul fondasi**                  | AI membangun ulang izin akses, autentikasi, alur kerja, dan persetujuan dari nol untuk setiap proyek | Modul siap pakai terikat pada konfigurasi runtime milik vendor                   | Lebih dari 30 komponen dasar open source yang teruji, siap pakai, dan terus dipelihara   |
| **Arsitektur dari waktu ke waktu** | Struktur melenceng saat developer, model, atau sesi berganti                                         | Terbatas oleh skema bawaan dan batasan ekstensi                                  | Satu struktur proyek, standar `AGENTS.md`, dan Skills berversi yang dikirim bersama Core |
| **Batas kapabilitas**              | Tinggi, tetapi beban rekayasa cepat membengkak pada sistem yang kompleks                             | Harus mencari akal pada aturan bisnis kustom, UI khusus, atau integrasi mendalam | Kode sumber TypeScript standar tanpa batasan milik vendor                                |
| **Kepemilikan kode dan runtime**   | Anda memiliki kode sumbernya                                                                         | Bergantung pada metadata dan runtime milik platform                              | Kode sumber bisnis tetap di repositori Git Anda dan berjalan mandiri setelah rilis       |
| **Operasional AI sehari-hari**     | Harus membangun integrasi model, izin agen, dan jejak audit secara manual                            | Menghasilkan perangkat lunak konvensional yang dioperasikan manual oleh manusia  | Layanan model bawaan, agen bisnis di bawah izin pemilik, dan basis pengetahuan AI        |

## Yang tersedia di dalam Core

Setiap aplikasi yang diinisialisasi hadir dengan komponen dasar siap pakai yang didukung paket dan plugin modular di repositori ini:

| Area                           | Komponen dasar yang disertakan                                                                                                                                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pengguna dan akses**         | Login dan sesi (kata sandi, reset, OIDC, SSO perusahaan, 2FA, passkey, login perangkat CLI melalui Better Auth), manajemen pengguna, RBAC untuk halaman dan tindakan, aturan akses data (cakupan default, aturan berbagi, aturan pembatasan), kunci API, dan kode verifikasi sekali pakai               |
| **Data dan file**              | Model data dan migrasi (`@nocobase/db`) pada SQLite, PostgreSQL, MySQL, SQL Server, dan Oracle, penjelajah basis data baca-saja, penyimpanan file dengan unggah/pratinjau/ACL, pencetakan template Office, ekstraksi teks dokumen lokal, serta pencadangan dan pemulihan basis data/file                |
| **Alur kerja dan otomatisasi** | Siklus hidup data deklaratif dan persetujuan multi-tahap dengan riwayat audit lengkap, tugas terjadwal, antrean persisten dan tugas berulang (in-process atau BullMQ), broker pesan transaksional (outbox/inbox), serta kunci konkurensi                                                                |
| **Pesan dan realtime**         | Runtime notifikasi dengan log pengiriman, kotak masuk terautentikasi dalam aplikasi, kanal bawaan (SMTP, Resend, Feishu, DingTalk), Web Push browser, sinkronisasi dan pengiriman kotak surat yang dapat dilanjutkan, serta topik realtime WebSocket yang terotorisasi                                  |
| **AI bawaan**                  | Layanan model terpadu untuk model cloud maupun lokal, orkestrasi agen bisnis dan riwayat eksekusi di bawah izin pemilik, basis pengetahuan AI berbasis Markdown berversi dengan pencarian dan usulan perubahan, serta sesi Agent Client Protocol (ACP)                                                  |
| **UI, operasional, dan devex** | Kerangka halaman siap pakai ulang dan pustaka komponen UI (tabel data, diagram alur, teks kaya, grafik, tema terang/gelap), internasionalisasi multi-bahasa (i18n), enkripsi dan rotasi rahasia AES-256-GCM berversi, log audit permintaan, caching, mode demo, serta build/deploy/rollback melalui CLI |

<details>
<summary>Jelajahi struktur repositori</summary>

| Direktori             | Isi                                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime aplikasi (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                      |
| `packages/plugins/`   | Plugin fitur produk (autentikasi, otorisasi, pengguna, file, notifikasi, email, penjadwal, agen, basis pengetahuan, rilis, dan lainnya)                                                  |
| `packages/libs/`      | Pustaka mandiri (`db` + 5 dialek SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, dan lainnya) |
| `packages/templates/` | Template awal siap jalan yang dibuat oleh `create-app` (`app-template-default`, `app-template-examples`)                                                                                 |
| `packages/examples/`  | Plugin referensi yang mudah dibaca untuk mendemonstrasikan masing-masing komponen dasar Core                                                                                             |
| `packages/tools/`     | Perkakas scaffolding, pengujian, deployment, dan build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                     |
| `ui-library/`         | Registri komponen UI React bersama yang dibangun di atas Tailwind CSS dan Base UI / shadcn                                                                                               |
| `skills/`             | Skills agen global (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                  |

</details>

## Arsitektur dan stack teknologi

Core dibangun di atas stack TypeScript standar yang dikenal luas tanpa bahasa milik vendor ataupun ketergantungan metadata:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (lapisan kueri dan migrasi berbasis Knex untuk SQLite, PostgreSQL, MySQL, SQL Server, dan Oracle)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table dan Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Kualitas dan deployment**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, dan `@nocobase/app-installer`

Setiap aplikasi yang dihasilkan dimulai dengan satu tata letak rapi yang langsung mudah dipahami baik oleh manusia maupun agen pemrograman:

```text
my-app/
├── AGENTS.md                 # Aturan arsitektur proyek yang dimuat oleh agen pemrograman
├── .agents/skills/           # Skills Core berversi untuk pengembangan, plugin, pembaruan, dan deployment
├── client/                   # Halaman React, komponen, file bahasa, dan tema
├── server/                   # Rute API Hono, logika bisnis, dan plugin
├── database/                 # Migrasi skema dan seed (riwayat tidak dapat diubah)
├── cli/                      # Perintah CLI milik aplikasi
└── tests/                    # Pengujian unit, izin API, dan browser Playwright
```

Saat versi baru Core dirilis, `pnpm nocobase skills sync` memperbarui Skills bawaan dan Skill `nocobase-app-upgrade` menggabungkan pembaruan template tanpa menimpa kode bisnis Anda maupun migrasi yang sudah dijalankan.

## Melangkah lebih jauh dengan NocoBase

Anda dapat langsung memulai dengan Core dan menjalankan aplikasi bisnis di produksi secara mandiri. Saat Anda siap memperluas kolaborasi antar tim atau memulai dari aplikasi yang sudah jadi, bagian lain dari platform NocoBase terhubung dengan mulus:

- **[NocoBase Studio](https://www.nocobase.com/id-ID/studio/)** (lingkungan pengembangan tim)

  Saat jumlah proyek bertambah dan Anda membutuhkan kolaborasi tim, tata kelola, dan gerbang kualitas otomatis, Studio menyatukan Claude Code, Codex, OpenCode, dan alat pemrograman lainnya di komputer pribadi maupun server tim menjadi satu tim agen yang bekerja 24/7. Pengguna bisnis dan pimpinan teknis mengajukan permintaan, memeriksa lingkungan pengujian langsung, dan menyetujui rilis dari desktop atau ponsel. Studio Community Edition gratis untuk memulai, dan aplikasi Core yang dirilis berjalan secara mandiri tanpa Studio di jalur permintaan.

- **[NocoBase Solution](https://www.nocobase.com/id-ID/solutions/)** (aplikasi bisnis open source)

  Rangkaian aplikasi bisnis gratis dan open source yang dibangun di atas Core, termasuk NocoCRM, NocoITAM, dan NocoReach. Agen bisnis menangani eksekusi rutin dan manusia mengambil keputusan penting. Pasang dan gunakan langsung, atau sesuaikan dengan alat pemrograman Anda sendiri maupun di Studio.

## Komunitas, kontribusi, dan lisensi

- Ajukan pertanyaan dan bagikan pola implementasi di [forum komunitas](https://forum.nocobase.com/).
- Laporkan bug yang dapat direproduksi dan usulkan peningkatan di [GitHub Issues](https://github.com/nocobase/nocobase/issues).
- Baca [dokumentasi](https://docs.nocobase.com/) untuk panduan penyiapan, referensi kapabilitas, dan tutorial.

Kontribusi selalu diterima. Sebelum mengubah repositori ini, baca [AGENTS.md](./AGENTS.md) dan petunjuk pengembangan yang relevan dengan perubahan Anda.

NocoBase Core gratis dan open source di bawah [NocoBase License Agreement](./LICENSE.txt), siap untuk produksi dan penyerahan ke klien. Lihat [Edisi & Harga](https://www.nocobase.com/id-ID/pricing/) dan [Lisensi](https://www.nocobase.com/id-ID/license/) untuk detail edisi Community, Professional, dan Enterprise.
