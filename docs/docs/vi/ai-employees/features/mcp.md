---
pkg: "@nocobase/plugin-ai"
title: "Tích hợp MCP cho Nhân viên AI"
description: "Tích hợp dịch vụ MCP cho Nhân viên AI, kiểm tra tính khả dụng của dịch vụ MCP, và quản lý quyền gọi Tool MCP."
keywords: "Skills Nhân viên AI,MCP,Model Context Protocol,tools"
---

# Tích hợp MCP

Nhân viên AI có thể tích hợp dịch vụ MCP tuân theo giao thức Model Context Protocol (MCP), sau khi tích hợp dịch vụ MCP, Nhân viên AI có thể sử dụng các Tool do dịch vụ MCP cung cấp để hoàn thành tác vụ.


## Cấu hình MCP

Vào module cấu hình MCP, ở đây bạn có thể thêm dịch vụ MCP mới, bảo trì các dịch vụ MCP đã tích hợp.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Thêm dịch vụ MCP từ xa

Trong phần cấu hình MCP, nhấp vào **Thêm**. Nhập tên duy nhất, tiêu đề hiển thị và mô tả nếu cần. Chọn HTTP (Streamable) hoặc SSE, nhập URL dịch vụ rồi thêm các tiêu đề yêu cầu cần thiết. Giao diện và API chỉ chấp nhận hai giá trị cố định `http` và `sse` cho `transport`.

Chỉ URL và giá trị của tiêu đề yêu cầu hỗ trợ biến. Bạn có thể dùng biến môi trường. Khi bật tùy chọn phụ thuộc vào người dùng hiện tại, bạn còn có thể dùng biến của người dùng đó và của yêu cầu NocoBase. Tên tiêu đề và phương thức truyền phải là giá trị cố định.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Kiểm tra tính khả dụng

Chạy kiểm tra tính khả dụng để xác minh kết nối. Nếu dịch vụ phụ thuộc vào người dùng hiện tại, hệ thống sẽ dùng tài khoản của bạn và yêu cầu hiện tại để kiểm tra.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Triển khai và di chuyển dịch vụ Stdio

:::warning Cần di chuyển

Sau khi nâng cấp, các dịch vụ Stdio cũ có nhãn **Migration required** sẽ bị tắt. Trước khi di chuyển, bạn chỉ có thể chọn **View configuration** và **View tools**. Danh sách công cụ được hiển thị mà không kết nối đến dịch vụ và chỉ bao gồm các công cụ có quyền đã lưu. Vì vậy, danh sách có thể trống hoặc không đầy đủ. Bạn không thể kiểm tra, bật, chỉnh sửa, xóa dịch vụ hay thay đổi quyền của công cụ. Nhân viên AI cũng không thể gọi các công cụ này.

:::

Hãy nhờ quản trị viên phụ trách triển khai kiểm tra lệnh, đối số và biến môi trường rồi thêm dịch vụ vào `storage/ai/mcp/servers.json`. Nếu đã đặt `STORAGE_PATH`, hãy dùng đường dẫn `$STORAGE_PATH/ai/mcp/servers.json`. Tệp chứa một mảng JSON. Đặt biến môi trường `CATALOG_PATH` của NocoBase thành đường dẫn đến tệp thực thi, ví dụ `/opt/mcp/catalog`.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "{{ $env.CATALOG_PATH }}"
  }
]
```

Mỗi dịch vụ cần một `name` duy nhất. Khi di chuyển, hãy giữ nguyên `name` ban đầu. Trường `command` là bắt buộc, còn `args` và `env` là tùy chọn. Không ghi `enabled` hoặc `fromFile` vào tệp.

Khi kiểm tra hoặc thiết lập kết nối, NocoBase chỉ thay thế các biến `$env` trong `command`, từng phần tử của `args` và các giá trị của `env`. Các khóa của `env` và giá trị `transport` được giữ nguyên. Stdio không hỗ trợ biến của người dùng hiện tại hoặc của yêu cầu. Nếu thiếu một biến và biến đó không có giá trị mặc định, kết nối đến dịch vụ sẽ thất bại.

Lưu tệp rồi khởi động lại NocoBase. Thao tác làm mới trang hoặc tạo lại kết nối không tải lại tệp. Kiểm tra xem nhãn **Migration required** đã biến mất trong phần cấu hình MCP chưa. Dịch vụ vẫn ở trạng thái tắt sau khi di chuyển. Hãy bật dịch vụ theo cách thủ công để xem tất cả công cụ. Các dịch vụ vốn được quản lý qua tệp vẫn giữ trạng thái bật hoặc tắt trước đó.

Bạn có thể kiểm tra, bật và tắt các dịch vụ này trên giao diện. Để thay đổi kết nối, hãy chỉnh sửa tệp rồi khởi động lại NocoBase. Xóa mục khỏi tệp vẫn giữ lại dịch vụ đã lưu. Nếu muốn ngừng sử dụng, hãy tắt dịch vụ trên giao diện trước.

## Xem dịch vụ MCP

Nhấp nút `Xem` trên danh sách dịch vụ MCP để xem danh sách Tool do dịch vụ MCP cung cấp.

Trong danh sách Tool của dịch vụ MCP còn có thể thiết lập cấu hình quyền sử dụng Tool đó của Nhân viên AI, khi quyền Tool được thiết lập là `Ask`, sẽ hỏi có cho phép gọi hay không trước khi gọi; khi thiết lập là `Allow`, sẽ trực tiếp gọi Tool khi cần thiết.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Sử dụng dịch vụ MCP

Sau khi kích hoạt dịch vụ MCP cần sử dụng trong module cấu hình MCP, khi trò chuyện với Nhân viên AI, Nhân viên AI sẽ tự động sử dụng các Tool do dịch vụ MCP cung cấp để hoàn thành tác vụ.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
