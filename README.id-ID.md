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

**Bangun dengan AI. Di atas NocoBase.**

NocoBase adalah fondasi sumber terbuka untuk membangun perangkat lunak bisnis dengan AI. Dengan lebih dari 30 fitur enterprise siap pakai — termasuk autentikasi, izin akses, struktur organisasi, dan persetujuan — agen coding dapat langsung membangun di atas modul yang teruji sehingga pengiriman lebih cepat dan sistem lebih andal.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Situs Web](https://www.nocobase.com/id-ID/) · [Fitur](https://www.nocobase.com/id-ID/features/) · [Dokumentasi](https://docs.nocobase.com/) · [Mulai Cepat](#mulai-cepat) · [NocoBase Studio](https://www.nocobase.com/id-ID/studio/) · [Aplikasi Open Source](https://www.nocobase.com/id-ID/solutions/) · [Edisi & Harga](https://www.nocobase.com/id-ID/pricing/) · [Komunitas](https://forum.nocobase.com/)

> Mencari platform no-code NocoBase 2? Lihat [branch `2.0`](https://github.com/nocobase/nocobase/tree/2.0) dan [nocode.nocobase.com](https://nocode.nocobase.com/).

## Mengapa mulai dari NocoBase

**AI menulis kode dengan cepat. Mengapa membangun ulang fondasinya setiap kali?**

- **Fungsi dasar sulit dibuat dari nol**

  Autentikasi, izin akses terperinci, persetujuan, dan struktur organisasi penuh dengan kasus tepi. Meminta AI membuat ulang semuanya beserta antarmuka adminnya dari nol sangat rentan terhadap celah tersembunyi. NocoBase menyediakan modul-modul ini sebagai fondasi open source yang dirawat berkelanjutan, sehingga agen coding cukup berfokus pada logika bisnis Anda.

- **Arsitektur berubah saat tim atau model berganti**

  Setiap pengembang dan model memiliki gaya kode sendiri. Setelah beberapa kali iterasi, struktur kode mudah berantakan dan sulit diuji atau diserahterimakan. NocoBase menyediakan struktur proyek yang seragam, aturan `AGENTS.md`, serta Skills yang tersinkron dengan versi agar arsitektur tetap konsisten dalam jangka panjang.

- **Arsitektur sementara membatasi pertumbuhan**

  Saat satu aplikasi berkembang menjadi sistem lintas departemen, banyak aplikasi, atau pengiriman ke banyak pelanggan, arsitektur sementara jarang mampu bertahan. NocoBase mendukung pengambilalihan kode per halaman atau API (`eject`), serta multi-portal, multi-aplikasi, multi-tenant, dan ketersediaan tinggi agar sistem tumbuh tanpa harus ditulis ulang.

Seluruh kode sumber bisnis tetap berada di repositori Git Anda sendiri. Setelah diterapkan, setiap aplikasi berjalan mandiri tanpa bergantung pada alat coding AI maupun Studio.

## Lebih dari 30 fitur perusahaan siap pakai

| Kategori                         | Fitur bawaan                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identitas & Akses**            | [Autentikasi](https://www.nocobase.com/id-ID/features/authentication/) (OIDC, login sosial, LDAP, 2FA, passkey, kunci API), [Izin akses](https://www.nocobase.com/id-ID/features/permissions/) (halaman, aksi, tingkat baris, dan kolom), [Organisasi](https://www.nocobase.com/id-ID/features/organization/), [Log audit](https://www.nocobase.com/id-ID/features/audit/)                                                 |
| **Alur Kerja & Kolaborasi**      | [Persetujuan](https://www.nocobase.com/id-ID/features/approvals/) (alur berbasis kode dan desainer visual, pemungutan suara, delegasi, pratinjau agen), [Siklus hidup rekaman](https://www.nocobase.com/id-ID/features/lifecycles/), [Notifikasi](https://www.nocobase.com/id-ID/features/notifications/) (dalam aplikasi, email, SMS, Feishu, DingTalk, Web Push), [Email](https://www.nocobase.com/id-ID/features/mail/) |
| **Data & File**                  | [Database](https://www.nocobase.com/id-ID/features/database/) (multi-koneksi, migrasi berversi dan rollback), [Penyimpanan file](https://www.nocobase.com/id-ID/features/storage/) (lokal dan S3/OSS, pratinjau browser, akses tingkat rekaman), [Pencetakan templat](https://www.nocobase.com/id-ID/features/printing/) (Word / Excel / PowerPoint)                                                                       |
| **AI**                           | [Agen bisnis](https://www.nocobase.com/id-ID/features/agents/) (model cloud dan lokal, pewarisan izin, konfirmasi manusia), [Basis pengetahuan](https://www.nocobase.com/id-ID/features/knowledge/) (versi dan tinjauan, pencarian teks penuh & semantik, kutipan sumber)                                                                                                                                                  |
| **Pengembangan & Ekstensi**      | [Basis kode siap agen](https://www.nocobase.com/id-ID/features/agent-ready/) (struktur seragam, konvensi, Skills, dan CLI), [Plugin & Ambil Alih](https://www.nocobase.com/id-ID/features/plugins/) (`eject` per halaman atau API), [Tugas & Pesan](https://www.nocobase.com/id-ID/features/jobs/) (tugas terjadwal, antrean persisten, pesan transaksional)                                                               |
| **Multi-Aplikasi & Operasional** | [Deployment & Upgrade](https://www.nocobase.com/id-ID/features/deployment/) (upgrade terstandar dan auto-rollback), [Multi-Portal & Multi-Aplikasi](https://www.nocobase.com/id-ID/features/multi-app/), [Multi-tenant](https://www.nocobase.com/id-ID/features/multi-tenant/), [Ketersediaan tinggi](https://www.nocobase.com/id-ID/features/high-availability/)                                                          |

**Tanpa ketergantungan pada alat coding, model, atau database:**

- **Agen coding**: Claude Code, Codex, OpenCode, Cursor, dan 20+ lainnya
- **Model**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (lokal), serta API apa pun yang kompatibel dengan OpenAI
- **Database**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, ditambah Dameng, KingbaseES, dan OceanBase

## Mulai cepat

Memerlukan **Node.js 24+**, **pnpm 11.11+**, dan Git. Pengguna Windows disarankan menggunakan WSL (Ubuntu). Langkah di bawah memakai SQLite secara default, jadi Anda tidak perlu menyiapkan server database terpisah.

### 1. Buat dan jalankan aplikasi

**Dengan agen coding (direkomendasikan):** Buka Claude Code, Codex, Cursor, OpenCode, atau agen coding lainnya di direktori kosong lalu kirimkan:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Atau buat secara manual melalui terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Masuk dan bangun fitur bisnis pertama Anda

Buka URL yang diberikan agen atau `pnpm dev` (misalnya `http://127.0.0.1:13000/main/`, pertahankan akhiran `/main/`) dan masuk dengan akun administrator bawaan: nama pengguna `nocobase`, kata sandi `admin123`.

Lalu, di direktori root proyek, kirimkan kebutuhan bisnis Anda ke agen coding:

```text
Bangun manajemen pelanggan. Setiap pelanggan memiliki nama, detail kontak, catatan, tenaga penjualan penanggung jawab, tanggal tindak lanjut berikutnya, dan status (prospek, diproses, atau berhasil).
Pengguna dapat membuat, melihat, mengedit, dan menghapus pelanggan, mencari berdasarkan nama, serta memfilter berdasarkan status.
Manajer penjualan mengelola semua pelanggan; tenaga penjualan hanya dapat melihat pelanggan yang ditugaskan kepadanya dan memperbarui statusnya; pengguna hanya-baca dapat melihat semua pelanggan tanpa mengubahnya.
```

Cukup jelaskan aturan bisnisnya. Agen coding akan memanfaatkan Skills bawaan proyek untuk membangun migrasi database, rute API, izin akses, halaman UI, dan pengujian di atas satu arsitektur yang konsisten. Lihat [panduan mulai cepat](https://docs.nocobase.com/manual/start/create-and-start/) untuk database lain dan deployment produksi (Docker / PM2).

## Stack teknologi dan struktur proyek

NocoBase dibangun dengan stack TypeScript full-stack standar tanpa bahasa khusus atau metadata tertutup:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (lapisan data berbasis Knex dan migrasi berversi)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Kualitas & deployment**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Setiap aplikasi yang dibuat langsung memiliki struktur rapi yang mudah dipahami manusia maupun agen coding:

```text
my-app/
├── AGENTS.md                 # Aturan arsitektur dan pengembangan yang dibaca agen coding
├── .agents/skills/           # Skills tersinkron versi untuk pengembangan, plugin, upgrade, dan deployment
├── client/                   # Halaman React, komponen, lokalisasi, dan tema
├── server/                   # Rute API Hono, logika bisnis, dan plugin
├── database/                 # Migrasi skema dan data awal (riwayat tidak diubah)
├── cli/                      # Perintah CLI milik aplikasi
└── tests/                    # Tes unit, tes izin API, dan tes browser Playwright
```

Saat versi baru dirilis, `pnpm nocobase skills sync` memperbarui Skills bawaan dan menggabungkan pembaruan templat tanpa menimpa kode bisnis maupun migrasi yang sudah dijalankan.

<details>
<summary>Jelajahi struktur repositori ini</summary>

| Direktori             | Isi                                                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime aplikasi (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                      |
| `packages/plugins/`   | Plugin fitur produk (autentikasi, otorisasi, organisasi, persetujuan, file, notifikasi, email, penjadwal, agen, basis pengetahuan, rilis, dan lainnya)                                   |
| `packages/libs/`      | Pustaka mandiri (`db` dan dialek SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, dan lainnya) |
| `packages/templates/` | Templat awal yang dibuat oleh `create-app` (`app-template-default`)                                                                                                                      |
| `packages/examples/`  | Plugin referensi yang menunjukkan penggunaan tiap fitur bawaan                                                                                                                           |
| `packages/tools/`     | Alat scaffolding, pengujian, instalasi, dan build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                          |
| `ui-library/`         | Pustaka komponen React UI bersama berbasis Tailwind CSS dan Base UI / shadcn                                                                                                             |
| `skills/`             | Skills agen global (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                                  |

</details>

## NocoBase Studio dan aplikasi open source

Anda dapat membangun, menerapkan, dan menjalankan sistem produksi secara mandiri hanya dengan NocoBase. Jika dibutuhkan, NocoBase terhubung mulus dengan:

- **[NocoBase Studio](https://www.nocobase.com/id-ID/studio/)** — Platform pengembangan dan pengiriman aplikasi AI tingkat perusahaan yang dipasang terpusat dan sepenuhnya opsional. Tim IT cukup sekali menyiapkan lingkungan, izin, standar kualitas, dan kebijakan rilis agar setiap departemen dapat menyampaikan kebutuhan dalam bahasa sehari-hari dari desktop atau ponsel, meninjau pratinjau langsung, lalu merilis otomatis setelah disetujui. Alat coding bekerja paralel 24/7 dengan pengujian otomatis dan tinjauan lintas model; sekalipun Studio dimatikan, aplikasi yang sudah diterapkan tetap berjalan mandiri. Lihat [instalasi Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/id-ID/solutions/)** — Aplikasi bisnis sumber terbuka dengan AI, siap pakai dan dapat disesuaikan dengan alat coding Anda atau Studio:
  - [NocoCRM](https://www.nocobase.com/id-ID/solution-crm/) (penjualan dan pelanggan)
  - [NocoITAM](https://www.nocobase.com/id-ID/solution-itam/) (manajemen aset TI)
  - [NocoSupport](https://www.nocobase.com/id-ID/solution-support/) (dukungan pelanggan dan tiket)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (konten dan pertumbuhan)

## Edisi, komunitas, dan lisensi

NocoBase Community gratis dan open source di bawah [Perjanjian Lisensi NocoBase](./LICENSE.txt), tanpa batas pengguna atau aplikasi — siap digunakan untuk sistem produksi internal maupun proyek klien. Saat Anda memerlukan persetujuan visual, login perusahaan, multi-tenant, ketersediaan tinggi, atau dukungan resmi, Professional dan Enterprise menawarkan lisensi permanen sekali bayar. Lihat [Edisi & Harga](https://www.nocobase.com/id-ID/pricing/) dan [Lisensi](https://www.nocobase.com/license/).

- **Dokumentasi**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Forum komunitas**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Laporan bug & saran**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Kontribusi**: Bacalah [AGENTS.md](./AGENTS.md) sebelum melakukan perubahan pada repositori ini
