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

**AI + NocoBase. Xây dựng hệ thống nghiệp vụ đáng tin cậy.**

NocoBase là nền tảng mã nguồn mở giúp doanh nghiệp xây dựng và vận hành hệ thống nghiệp vụ cùng AI. Con người xác định yêu cầu và ra quyết định; agent viết code và thực thi; NocoBase giữ cho hệ thống ổn định và quy trình trong tầm kiểm soát.

Kho mã này chứa mã nguồn của **NocoBase Core**, nền móng ứng dụng mã nguồn mở được thiết kế cho phát triển bằng AI. Mỗi ứng dụng mới khởi tạo đều có sẵn hơn 30 khối chức năng nền tảng, một kiến trúc thống nhất và năng lực AI tích hợp, giúp coding agent tập trung vào logic nghiệp vụ của bạn và hệ thống sau khi phát hành chạy độc lập.

https://github.com/user-attachments/assets/2db83c71-e6e1-4ca4-a8b4-3afe746e4dc9

[Trang web](https://www.nocobase.com/vi-VN/) · [Tổng quan Core](https://www.nocobase.com/vi-VN/core/) · [Tài liệu](https://docs.nocobase.com/) · [Bắt đầu nhanh](#bắt-đầu-nhanh) · [Studio](https://www.nocobase.com/vi-VN/studio/) · [Ứng dụng mã nguồn mở](https://www.nocobase.com/vi-VN/solutions/) · [Cộng đồng](https://forum.nocobase.com/)

> Bạn đang tìm nền tảng no-code NocoBase 2? Xem [nhánh `2.0`](https://github.com/nocobase/nocobase/tree/2.0) và [nocode.nocobase.com](https://nocode.nocobase.com/).

## Vì sao cần NocoBase Core

**AI viết code rất nhanh. Xây dựng hệ thống nghiệp vụ đáng tin cậy vẫn không hề dễ.**

Ngay cả khi đội ngũ của bạn đã dùng Claude Code, Codex, Cursor, OpenCode hay Antigravity, việc biến tốc độ sinh code thành hệ thống nghiệp vụ chạy thật trong production vẫn vấp phải ba vấn đề kỹ thuật lặp đi lặp lại:

- **Xây lại các mô-đun nền tảng từ đầu**

  Phân quyền, xác thực, workflow engine, phê duyệt và lưu trữ tệp tin đều phức tạp, nhiều trường hợp biên và tốn kém để kiểm chứng nếu AI phải tạo lại từ đầu cho mỗi dự án. **NocoBase Core** cung cấp và duy trì sẵn hơn 30 khối chức năng đã qua kiểm chứng, để coding agent chỉ viết logic nghiệp vụ của bạn và việc kiểm thử tập trung vào tính năng riêng.

- **Kiến trúc trôi dạt mất kiểm soát**

  Đổi lập trình viên, đổi model, thậm chí chỉ đổi phiên làm việc là AI lại tự ứng biến theo cách khác, khiến mã nguồn ngày càng khó bảo trì theo thời gian. **NocoBase Core** đi kèm một cấu trúc dự án thống nhất, quy tắc kiến trúc trong `AGENTS.md` và bộ kỹ năng phát triển được quản lý phiên bản đồng bộ theo mỗi lần nâng cấp, giữ hệ thống nhất quán suốt nhiều năm.

- **Trợ lý AI phổ thông đứng ngoài hệ thống nghiệp vụ**

  Trợ lý AI tách rời không thể đọc dữ liệu nghiệp vụ trực tiếp một cách an toàn, thiếu phạm vi phân quyền và nhật ký kiểm toán, nên chỉ trả lời câu hỏi thay vì xử lý công việc vận hành. **NocoBase Core** tích hợp sẵn dịch vụ model, điều phối business agent và kho tri thức AI có quản lý phiên bản, cho phép business agent làm việc ngay trong ứng dụng 24/7 theo quyền của chủ sở hữu và xin xác nhận của con người ở các thao tác quan trọng.

Mã nguồn nghiệp vụ nằm trọn trong kho Git của bạn, và ứng dụng sau khi phát hành chạy độc lập không phụ thuộc vào nền tảng.

## Bắt đầu nhanh

Yêu cầu Node.js 24+ và pnpm 11. Người dùng Windows hãy sử dụng WSL. Các bước bên dưới dùng SQLite theo mặc định nên không cần cài máy chủ cơ sở dữ liệu riêng.

### 1. Tạo và khởi chạy ứng dụng

**Dùng coding agent (khuyến nghị):** Mở Claude Code, Codex, Cursor, OpenCode, Antigravity hoặc bất kỳ coding agent nào trong một thư mục trống rồi gửi:

```text
Đọc https://docs.nocobase.com/getting-started/develop-your-first-app/ và tạo một ứng dụng NocoBase 3 chạy cục bộ trong thư mục trống này bằng mẫu mặc định và SQLite. Khởi chạy ứng dụng rồi gửi cho tôi URL cục bộ cùng thông tin đăng nhập ban đầu.
```

<details>
<summary>Hoặc tạo thủ công từ terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Đăng nhập

Mở URL `Local:` do coding agent trả về hoặc do `pnpm dev` in ra (ví dụ `http://127.0.0.1:13000/main/`) và đăng nhập bằng tài khoản quản trị mặc định: tên đăng nhập `nocobase`, mật khẩu `admin123`.

Sau khi đăng nhập, trang chủ liệt kê các khối chức năng có sẵn của Core kèm các prompt mẫu có thể sao chép ngay:

![Trang chủ NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Mở **System settings** (Cài đặt hệ thống) ở thanh bên góc dưới bên trái để xem các tính năng nền tảng có sẵn ngay khi khởi tạo, gồm người dùng và phân quyền vai trò, phương thức đăng nhập, workflow, thông báo, dịch vụ AI model, lưu trữ tệp tin, trình duyệt cơ sở dữ liệu và plugin:

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Vai trò và phân quyền"><br>
      <sub><b>Vai trò &amp; phân quyền</b>: quy tắc truy cập trang, thao tác và dữ liệu</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Xác thực"><br>
      <sub><b>Xác thực</b>: mật khẩu, đăng nhập CLI, API key, OIDC SSO, 2FA, passkey</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Dịch vụ model"><br>
      <sub><b>Dịch vụ model</b>: kết nối model đám mây và model tự triển khai qua một giao diện thống nhất</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugin"><br>
      <sub><b>Plugin</b>: các năng lực dạng mô-đun bật và quản lý qua CLI</sub>
    </td>
  </tr>
</table>

### 3. Xây dựng tính năng nghiệp vụ đầu tiên

Tại thư mục gốc của ứng dụng, gửi một yêu cầu nghiệp vụ cho coding agent:

```text
Xây dựng tính năng quản lý khách hàng. Mỗi khách hàng có tên, thông tin liên hệ, ghi chú, nhân viên kinh doanh phụ trách, ngày chăm sóc tiếp theo và trạng thái (tiềm năng, đang theo dõi, hoặc đã chốt).
Người dùng có thể tạo, xem, sửa, xóa khách hàng, tìm theo tên và lọc theo trạng thái.
Trưởng nhóm kinh doanh quản lý toàn bộ khách hàng; nhân viên kinh doanh chỉ xem được khách hàng mình phụ trách và cập nhật trạng thái; người dùng chỉ đọc xem được toàn bộ khách hàng nhưng không được chỉnh sửa.
```

Bạn chỉ cần mô tả quy tắc nghiệp vụ. Coding agent dùng các Skill đồng bộ của Core để xây dựng migration cơ sở dữ liệu, API route, phân quyền theo vai trò, giao diện trang, đa ngôn ngữ và kiểm thử trên một kiến trúc thống nhất.

Xem [hướng dẫn Bắt đầu nhanh](https://docs.nocobase.com/getting-started/develop-your-first-app/) để cấu hình PostgreSQL, MySQL, SQL Server, Oracle và triển khai production bằng Docker hoặc PM2.

## So sánh NocoBase Core

| Tiêu chí                       | Chỉ dùng công cụ lập trình (vibe coding)                                          | Nền tảng low-code truyền thống                                                        | NocoBase Core + công cụ lập trình                                                         |
| ------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Mô-đun nền tảng**            | AI phải xây lại phân quyền, xác thực, workflow và phê duyệt từ đầu cho từng dự án | Có mô-đun dựng sẵn nhưng gắn chặt với cấu hình runtime độc quyền                      | Hơn 30 khối chức năng mã nguồn mở đã kiểm chứng, dùng được ngay và liên tục bảo trì       |
| **Kiến trúc theo thời gian**   | Cấu trúc trôi dạt khi đổi lập trình viên, model hoặc phiên làm việc               | Bị giới hạn bởi schema dựng sẵn và trần mở rộng                                       | Một cấu trúc dự án thống nhất, chuẩn `AGENTS.md` và bộ Skills theo phiên bản đi cùng Core |
| **Trần năng lực**              | Cao, nhưng chi phí kỹ thuật tăng nhanh với hệ thống phức tạp                      | Phải dùng cách vòng khi gặp quy tắc nghiệp vụ phức tạp, UI tùy biến hoặc tích hợp sâu | Mã nguồn TypeScript tiêu chuẩn, không bị giới hạn bởi khung độc quyền                     |
| **Quyền sở hữu mã & vận hành** | Bạn sở hữu mã nguồn                                                               | Phụ thuộc vào metadata độc quyền và runtime của nền tảng                              | Mã nguồn nghiệp vụ nằm trong kho Git của bạn và chạy độc lập sau phát hành                |
| **Vận hành AI hằng ngày**      | Phải tự xây tích hợp model, phân quyền agent và nhật ký kiểm toán                 | Tạo ra phần mềm truyền thống vẫn phải vận hành thủ công bởi con người                 | Tích hợp sẵn dịch vụ model, business agent chạy theo quyền chủ sở hữu và kho tri thức AI  |

## Core bao gồm những gì

Mỗi ứng dụng khởi tạo đều đi kèm các khối chức năng dùng được ngay, được cung cấp bởi các gói và plugin dạng mô-đun trong kho mã này:

| Nhóm                                       | Các khối chức năng có sẵn                                                                                                                                                                                                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Người dùng và truy cập**                 | Đăng nhập và phiên làm việc (mật khẩu, đặt lại mật khẩu, OIDC, SSO doanh nghiệp, 2FA, passkey, đăng nhập thiết bị CLI qua Better Auth), quản lý người dùng, phân quyền RBAC cho trang và thao tác, quy tắc truy cập dữ liệu (phạm vi mặc định, quy tắc chia sẻ, quy tắc hạn chế), API key và mã xác minh dùng một lần |
| **Dữ liệu và tệp tin**                     | Mô hình dữ liệu và migration (`@nocobase/db`) trên SQLite, PostgreSQL, MySQL, SQL Server và Oracle, trình duyệt cơ sở dữ liệu chỉ đọc, lưu trữ tệp tin hỗ trợ tải lên/xem trước/ACL, in theo mẫu Office, trích xuất văn bản tài liệu cục bộ, sao lưu và khôi phục cơ sở dữ liệu/tệp tin                               |
| **Workflow và tự động hóa**                | Vòng đời bản ghi dạng khai báo và phê duyệt nhiều bước kèm lịch sử kiểm toán đầy đủ, tác vụ theo lịch, hàng đợi bền vững và tác vụ định kỳ (in-process hoặc BullMQ), message broker có giao dịch (outbox/inbox) và khóa đồng thời                                                                                     |
| **Nhắn tin và thời gian thực**             | Runtime thông báo kèm nhật ký gửi, hộp thư trong ứng dụng có xác thực, kênh tích hợp sẵn (SMTP, Resend, Feishu, DingTalk), Web Push trình duyệt, đồng bộ và gửi hộp thư có hỗ trợ tiếp tục khi gián đoạn, và các chủ đề WebSocket thời gian thực có kiểm tra quyền                                                    |
| **AI tích hợp sẵn**                        | Dịch vụ model thống nhất cho model đám mây hoặc tự triển khai, điều phối business agent và lịch sử chạy theo quyền chủ sở hữu, kho tri thức AI Markdown có quản lý phiên bản kèm tìm kiếm và đề xuất chỉnh sửa, và phiên làm việc Agent Client Protocol (ACP)                                                         |
| **UI, vận hành và trải nghiệm phát triển** | Khung trang tái sử dụng và thư viện thành phần UI (bảng dữ liệu, sơ đồ luồng, trình soạn thảo văn bản phong phú, biểu đồ, giao diện sáng/tối), đa ngôn ngữ i18n, mã hóa và xoay vòng bí mật AES-256-GCM có phiên bản, nhật ký kiểm toán yêu cầu, bộ nhớ đệm, chế độ demo, cùng CLI để build/triển khai/rollback       |

<details>
<summary>Khám phá cấu trúc kho mã</summary>

| Thư mục               | Nội dung                                                                                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime ứng dụng (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                     |
| `packages/plugins/`   | Các plugin tính năng sản phẩm (xác thực, phân quyền, người dùng, tệp tin, thông báo, thư điện tử, bộ lập lịch, agent, tri thức, phát hành, v.v.)                                        |
| `packages/libs/`      | Các thư viện độc lập (`db` + 5 dialect SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, v.v.) |
| `packages/templates/` | Các mẫu ứng dụng khởi đầu chạy được do `create-app` tạo (`app-template-default`, `app-template-examples`)                                                                               |
| `packages/examples/`  | Các plugin tham khảo dễ đọc minh họa từng khối chức năng của Core                                                                                                                       |
| `packages/tools/`     | Công cụ khởi tạo, kiểm thử, triển khai và build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                           |
| `ui-library/`         | Thư viện thành phần React UI dùng chung xây dựng trên Tailwind CSS và Base UI / shadcn                                                                                                  |
| `skills/`             | Các agent skill toàn cục (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                           |

</details>

## Kiến trúc và công nghệ

Core xây dựng trên nền tảng TypeScript chuẩn, phổ biến rộng rãi, hoàn toàn không khóa chặt vào ngôn ngữ hay metadata độc quyền:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (tầng truy vấn và migration dựa trên Knex cho SQLite, PostgreSQL, MySQL, SQL Server và Oracle)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table và Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Chất lượng và triển khai**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2 và `@nocobase/app-installer`

Mỗi ứng dụng tạo ra đều bắt đầu với một bố cục gọn gàng để cả con người lẫn coding agent có thể đọc hiểu ngay:

```text
my-app/
├── AGENTS.md                 # Quy tắc kiến trúc dự án được coding agent tự động đọc
├── .agents/skills/           # Các skill phát triển, plugin, nâng cấp và triển khai theo phiên bản Core
├── client/                   # Trang React, thành phần giao diện, bản dịch và giao diện
├── server/                   # Hono API route, logic nghiệp vụ và plugin
├── database/                 # Migration lược đồ và dữ liệu khởi tạo (lịch sử bất biến)
├── cli/                      # Lệnh CLI riêng của ứng dụng
└── tests/                    # Kiểm thử đơn vị, kiểm thử phân quyền API và kiểm thử trình duyệt Playwright
```

Khi Core có phiên bản mới, lệnh `pnpm nocobase skills sync` cập nhật các skill đi kèm và skill `nocobase-app-upgrade` hợp nhất thay đổi của mẫu ứng dụng mà không ghi đè mã nghiệp vụ hay các migration đã chạy của bạn.

## Đi xa hơn cùng NocoBase

Bạn có thể bắt đầu ngay với Core và vận hành độc lập các ứng dụng nghiệp vụ trên production. Khi cần mở rộng cho nhiều đội nhóm hoặc bắt đầu từ một ứng dụng hoàn chỉnh, các phần còn lại của nền tảng NocoBase kết nối liền mạch:

- **[NocoBase Studio](https://www.nocobase.com/vi-VN/studio/)** (bàn làm việc phát triển theo nhóm)

  Khi số lượng dự án tăng lên và bạn cần cộng tác nhóm, quản trị và cổng kiểm soát chất lượng tự động, Studio gom Claude Code, Codex, OpenCode và các công cụ lập trình khác trên máy cá nhân và máy chủ nhóm thành một đội agent làm việc 24/7. Người dùng nghiệp vụ và trưởng nhóm kỹ thuật gửi yêu cầu, kiểm tra môi trường thử nghiệm trực tiếp và phê duyệt phát hành trên máy tính hoặc điện thoại. Studio Community Edition miễn phí để bắt đầu, và ứng dụng Core sau khi phát hành vẫn chạy độc lập không đi qua Studio trong luồng yêu cầu.

- **[NocoBase Solution](https://www.nocobase.com/vi-VN/solutions/)** (ứng dụng nghiệp vụ mã nguồn mở)

  Dòng ứng dụng doanh nghiệp mã nguồn mở miễn phí xây dựng trên Core, gồm NocoCRM, NocoITAM và NocoReach. Business agent xử lý phần thực thi thường nhật còn con người đưa ra quyết định then chốt. Cài đặt và dùng ngay, hoặc tùy biến bằng công cụ lập trình của bạn hay trong Studio.

## Cộng đồng, đóng góp và giấy phép

- Đặt câu hỏi và chia sẻ kinh nghiệm trên [diễn đàn cộng đồng](https://forum.nocobase.com/).
- Báo lỗi có thể tái hiện và đề xuất cải tiến tại [GitHub Issues](https://github.com/nocobase/nocobase/issues).
- Đọc [tài liệu](https://docs.nocobase.com/) để xem hướng dẫn cài đặt, tham chiếu tính năng và bài hướng dẫn.

Chúng tôi hoan nghênh mọi đóng góp. Trước khi chỉnh sửa kho mã này, hãy đọc [AGENTS.md](./AGENTS.md) và hướng dẫn phát triển liên quan đến thay đổi của bạn.

NocoBase Core miễn phí và mã nguồn mở theo [Thỏa thuận Giấy phép NocoBase](./LICENSE.txt), sẵn sàng cho môi trường production và bàn giao cho khách hàng. Xem [Phiên bản & Bảng giá](https://www.nocobase.com/vi-VN/pricing/) và [Giấy phép](https://www.nocobase.com/vi-VN/license/) để biết chi tiết về các phiên bản Community, Professional và Enterprise.
