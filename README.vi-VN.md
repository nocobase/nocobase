<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Giấy phép"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Tài liệu"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Diễn đàn cộng đồng"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | Tiếng Việt | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Phát triển với AI. Dựa trên NocoBase.**

NocoBase là nền móng mã nguồn mở để xây dựng phần mềm doanh nghiệp với AI. Tích hợp sẵn hơn 30 tính năng doanh nghiệp như xác thực, phân quyền, cơ cấu tổ chức và phê duyệt, giúp coding agent phát triển trực tiếp trên các mô-đun đã được kiểm chứng để bàn giao nhanh hơn và vận hành đáng tin cậy hơn.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Trang chủ](https://www.nocobase.com/vi-VN/) · [Tính năng](https://www.nocobase.com/vi-VN/features/) · [Tài liệu](https://docs.nocobase.com/) · [Bắt đầu nhanh](#bắt-đầu-nhanh) · [NocoBase Studio](https://www.nocobase.com/vi-VN/studio/) · [Ứng dụng mã nguồn mở](https://www.nocobase.com/vi-VN/solutions/) · [Phiên bản & Giá](https://www.nocobase.com/vi-VN/pricing/) · [Cộng đồng](https://forum.nocobase.com/)

> Bạn đang tìm nền tảng no-code NocoBase 2? Hãy xem [nhánh `2.0`](https://github.com/nocobase/nocobase/tree/2.0) và [nocode.nocobase.com](https://nocode.nocobase.com/).

## Vì sao bắt đầu với NocoBase

**AI viết mã rất nhanh. Vì sao phải xây lại nền móng mỗi lần?**

- **Khó xây dựng các chức năng chung từ đầu**

  Xác thực, phân quyền chi tiết, phê duyệt và cơ cấu tổ chức chứa rất nhiều trường hợp biên. Để AI viết lại từ đầu cùng giao diện quản trị và kiểm chứng hết các lỗ hổng ẩn là điều rất tốn kém. NocoBase cung cấp sẵn những mô-đun này như một nền móng mã nguồn mở được bảo trì liên tục để coding agent tập trung vào logic nghiệp vụ của bạn.

- **Kiến trúc thay đổi theo người và mô hình**

  Mỗi lập trình viên và mỗi mô hình AI lại viết theo một kiểu khác nhau. Sau vài vòng chỉnh sửa, mã nguồn mất tính nhất quán, khó kiểm thử hồi quy và khó bàn giao. NocoBase chuẩn hóa cấu trúc dự án, quy ước trong `AGENTS.md` và bộ Skills đồng bộ theo từng phiên bản để giữ kiến trúc đồng nhất dài lâu.

- **Kiến trúc tạm thời khó mở rộng**

  Khi một ứng dụng đơn lẻ phát triển sang nhiều phòng ban, nhiều ứng dụng hoặc bàn giao cho nhiều khách hàng, kiến trúc chắp vá ban đầu thường buộc phải viết lại từ đầu. NocoBase hỗ trợ tách mã nguồn cục bộ theo từng trang hoặc API (`eject`), cùng đa cổng, đa ứng dụng, đa khách thuê và tính sẵn sàng cao để hệ thống mở rộng tự nhiên.

Toàn bộ mã nguồn nghiệp vụ nằm trong kho Git của riêng bạn. Khi đã triển khai, ứng dụng chạy độc lập và không phụ thuộc vào công cụ lập trình AI hay Studio.

## Hơn 30 tính năng doanh nghiệp sẵn dùng

| Nhóm                       | Tính năng tích hợp sẵn                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Danh tính & Phân quyền** | [Xác thực](https://www.nocobase.com/vi-VN/features/authentication/) (OIDC, đăng nhập mạng xã hội, LDAP, 2FA, passkey, khóa API), [Phân quyền](https://www.nocobase.com/vi-VN/features/permissions/) (theo trang, thao tác, dòng và trường), [Cơ cấu tổ chức](https://www.nocobase.com/vi-VN/features/organization/), [Nhật ký kiểm toán](https://www.nocobase.com/vi-VN/features/audit/)                                         |
| **Quy trình & Cộng tác**   | [Phê duyệt](https://www.nocobase.com/vi-VN/features/approvals/) (định nghĩa bằng mã nguồn và trình thiết kế trực quan, biểu quyết, ủy quyền, agent rà soát trước), [Vòng đời bản ghi](https://www.nocobase.com/vi-VN/features/lifecycles/), [Thông báo](https://www.nocobase.com/vi-VN/features/notifications/) (trong ứng dụng, email, SMS, Feishu, DingTalk, Web Push), [Email](https://www.nocobase.com/vi-VN/features/mail/) |
| **Dữ liệu & Tệp tin**      | [Cơ sở dữ liệu](https://www.nocobase.com/vi-VN/features/database/) (đa kết nối, migration có phiên bản và hoàn tác), [Lưu trữ tệp tin](https://www.nocobase.com/vi-VN/features/storage/) (cục bộ và S3/OSS, xem trước trên trình duyệt, phân quyền theo bản ghi), [In theo mẫu](https://www.nocobase.com/vi-VN/features/printing/) (Word / Excel / PowerPoint)                                                                   |
| **AI**                     | [Agent nghiệp vụ](https://www.nocobase.com/vi-VN/features/agents/) (mô hình đám mây và cục bộ, kế thừa quyền, xác nhận thủ công), [Kho tri thức](https://www.nocobase.com/vi-VN/features/knowledge/) (phiên bản và duyệt sửa, tìm kiếm toàn văn & ngữ nghĩa, trích dẫn nguồn)                                                                                                                                                    |
| **Phát triển & Mở rộng**   | [Mã nguồn sẵn sàng cho agent](https://www.nocobase.com/vi-VN/features/agent-ready/) (cấu trúc thống nhất, quy ước, Skills và CLI), [Plugin & Tách mã nguồn](https://www.nocobase.com/vi-VN/features/plugins/) (`eject` theo trang hoặc API), [Tác vụ & Truyền tin](https://www.nocobase.com/vi-VN/features/jobs/) (tác vụ định kỳ, hàng đợi bền vững, truyền tin theo giao dịch)                                                 |
| **Đa ứng dụng & Vận hành** | [Triển khai & Nâng cấp](https://www.nocobase.com/vi-VN/features/deployment/) (nâng cấp chuẩn hóa và tự động hoàn tác), [Đa cổng & Đa ứng dụng](https://www.nocobase.com/vi-VN/features/multi-app/), [Đa khách thuê](https://www.nocobase.com/vi-VN/features/multi-tenant/), [Tính sẵn sàng cao](https://www.nocobase.com/vi-VN/features/high-availability/)                                                                      |

**Không bị ràng buộc vào công cụ lập trình, model hay cơ sở dữ liệu:**

- **Coding agent**: Claude Code, Codex, OpenCode, Cursor và hơn 20 công cụ khác
- **Mô hình**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (cục bộ) và mọi API tương thích OpenAI
- **Cơ sở dữ liệu**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, cùng Dameng, KingbaseES và OceanBase

## Bắt đầu nhanh

Yêu cầu **Node.js 24+**, **pnpm 11.11+** và Git. Người dùng Windows nên dùng WSL (Ubuntu). Các bước dưới đây chạy mặc định với SQLite nên không cần cài đặt máy chủ cơ sở dữ liệu riêng.

### 1. Tạo và khởi chạy ứng dụng

**Dùng coding agent (khuyên dùng):** Mở Claude Code, Codex, Cursor, OpenCode hoặc bất kỳ coding agent nào trong một thư mục trống rồi gửi:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Hoặc tạo thủ công bằng dòng lệnh</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Đăng nhập và xây dựng tính năng nghiệp vụ đầu tiên

Mở đường dẫn do agent hoặc `pnpm dev` in ra (ví dụ `http://127.0.0.1:13000/main/`, giữ nguyên phần `/main/` ở cuối) và đăng nhập bằng tài khoản quản trị mặc định: tên đăng nhập `nocobase`, mật khẩu `admin123`.

Tiếp theo, tại thư mục gốc của dự án, gửi yêu cầu nghiệp vụ cho coding agent:

```text
Hãy xây dựng tính năng quản lý khách hàng. Mỗi khách hàng có tên, thông tin liên hệ, ghi chú, nhân viên kinh doanh phụ trách, ngày chăm sóc tiếp theo và trạng thái (tiềm năng, đang trao đổi, đã chốt).
Người dùng có thể thêm, xem, sửa, xóa khách hàng, tìm theo tên và lọc theo trạng thái.
Trưởng nhóm kinh doanh quản lý toàn bộ khách hàng; nhân viên kinh doanh chỉ xem được khách hàng mình phụ trách và cập nhật trạng thái; người dùng chỉ đọc xem được tất cả khách hàng nhưng không thể chỉnh sửa.
```

Bạn chỉ cần mô tả quy tắc nghiệp vụ. Coding agent sẽ dùng bộ Skills tích hợp sẵn để tạo migration cơ sở dữ liệu, API, phân quyền, giao diện và kiểm thử trên cùng một kiến trúc. Xem [hướng dẫn bắt đầu nhanh](https://docs.nocobase.com/manual/start/create-and-start/) để dùng cơ sở dữ liệu khác và triển khai production (Docker / PM2).

## Công nghệ và cấu trúc dự án

NocoBase sử dụng stack TypeScript full-stack phổ biến, không dùng ngôn ngữ độc quyền hay metadata đóng:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (tầng dữ liệu trên nền Knex và migration có phiên bản)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Chất lượng & triển khai**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Mỗi ứng dụng tạo mới đều có bố cục rõ ràng để cả lập trình viên lẫn coding agent nắm bắt ngay:

```text
my-app/
├── AGENTS.md                 # Quy tắc kiến trúc và phát triển mà coding agent tự động nạp
├── .agents/skills/           # Bộ Skills đồng bộ theo phiên bản cho phát triển, plugin, nâng cấp và triển khai
├── client/                   # Trang React, component, đa ngôn ngữ và giao diện
├── server/                   # Định tuyến API Hono, logic nghiệp vụ và plugin
├── database/                 # Migration lược đồ và dữ liệu khởi tạo (lịch sử bất biến)
├── cli/                      # Lệnh CLI riêng của ứng dụng
└── tests/                    # Kiểm thử đơn vị, kiểm thử phân quyền API và kiểm thử trình duyệt Playwright
```

Khi có phiên bản mới, `pnpm nocobase skills sync` cập nhật Skills đi kèm và hợp nhất thay đổi từ mẫu mà không ghi đè mã nghiệp vụ hay các migration đã chạy.

<details>
<summary>Khám phá cấu trúc kho mã nguồn</summary>

| Thư mục               | Nội dung                                                                                                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime ứng dụng (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                    |
| `packages/plugins/`   | Các plugin tính năng (xác thực, phân quyền, tổ chức, phê duyệt, tệp tin, thông báo, email, lập lịch, agent, kho tri thức, phát hành, v.v.)                                             |
| `packages/libs/`      | Thư viện độc lập (`db` và các dialect SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, v.v.) |
| `packages/templates/` | Mẫu khởi tạo ứng dụng cho `create-app` (`app-template-default`)                                                                                                                        |
| `packages/examples/`  | Các plugin tham chiếu minh họa từng tính năng tích hợp                                                                                                                                 |
| `packages/tools/`     | Công cụ khởi tạo, kiểm thử, cài đặt và đóng gói (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                          |
| `ui-library/`         | Thư viện component React UI dùng chung trên nền Tailwind CSS và Base UI / shadcn                                                                                                       |
| `skills/`             | Skills toàn cục cho agent (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                         |

</details>

## NocoBase Studio và ứng dụng mã nguồn mở

Bạn hoàn toàn có thể xây dựng, triển khai và vận hành hệ thống production độc lập chỉ với NocoBase. Khi cần mở rộng quy mô, NocoBase kết hợp liền mạch với:

- **[NocoBase Studio](https://www.nocobase.com/vi-VN/studio/)** — Nền tảng phát triển và bàn giao ứng dụng AI triển khai tập trung cho doanh nghiệp (hoàn toàn tùy chọn). Bộ phận IT chỉ cần thiết lập một lần về môi trường, phân quyền, tiêu chuẩn chất lượng và quy trình phát hành để mọi phòng ban gửi yêu cầu bằng ngôn ngữ thường ngày trên máy tính hoặc điện thoại, nghiệm thu trực tiếp và tự động đưa lên production. Các công cụ lập trình chạy song song 24/7 kèm kiểm thử tự động và rà soát chéo mô hình; ngay cả khi tắt Studio, các ứng dụng đã triển khai vẫn vận hành độc lập. Xem [cài đặt Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/vi-VN/solutions/)** — Các ứng dụng doanh nghiệp mã nguồn mở tích hợp AI, sẵn sàng sử dụng và có thể tùy chỉnh tiếp bằng công cụ lập trình hoặc Studio:
  - [NocoCRM](https://www.nocobase.com/vi-VN/solution-crm/) (bán hàng và khách hàng)
  - [NocoITAM](https://www.nocobase.com/vi-VN/solution-itam/) (quản lý tài sản CNTT)
  - [NocoSupport](https://www.nocobase.com/vi-VN/solution-support/) (hỗ trợ khách hàng và ticket)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (nội dung và tăng trưởng)

## Phiên bản, cộng đồng và giấy phép

NocoBase Community miễn phí và mã nguồn mở theo [Thỏa thuận Giấy phép NocoBase](./LICENSE.txt), không giới hạn người dùng hay số ứng dụng — sẵn sàng cho hệ thống nội bộ chạy production và bàn giao cho khách hàng. Khi cần phê duyệt trực quan, đăng nhập doanh nghiệp, đa khách thuê, tính sẵn sàng cao hoặc hỗ trợ chính thức, Professional và Enterprise cung cấp giấy phép vĩnh viễn mua một lần. Xem [Phiên bản & Giá](https://www.nocobase.com/vi-VN/pricing/) và [Giấy phép](https://www.nocobase.com/license/).

- **Tài liệu**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Diễn đàn cộng đồng**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Báo lỗi & đề xuất**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Đóng góp**: Vui lòng đọc [AGENTS.md](./AGENTS.md) trước khi chỉnh sửa kho mã nguồn này
