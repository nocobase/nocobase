---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Thông báo DingTalk"
description: "Gửi thông báo công việc từ NocoBase qua DingTalk, chẳng hạn như báo cho người yêu cầu khi đơn hàng được phê duyệt."
keywords: "DingTalk,Thông báo DingTalk,NocoBase,ActionCard,Markdown"
---

# Thông báo DingTalk

Gửi thông báo công việc từ NocoBase qua DingTalk, chẳng hạn như báo cho người yêu cầu khi đơn hàng được phê duyệt.

## Cấu hình kênh

1. Bật plugin DingTalk và plugin quản lý thông báo. Làm theo hướng dẫn [Xác thực DingTalk](../../auth-verification/auth-dingtalk/index.md) để cấu hình và bật trình xác thực. Nhập Client ID, Client Secret và Agent ID của cùng một ứng dụng DingTalk.
2. Trong phần quản lý thông báo, thêm kênh DingTalk, chọn trình xác thực rồi lưu.

NocoBase ưu tiên tài khoản đã liên kết với trình xác thực đã chọn. Nếu chưa có liên kết, NocoBase kiểm tra trường định danh đã cấu hình và tên người dùng. Nếu bạn chọn `mobile`, hệ thống cũng kiểm tra số điện thoại. Nếu NocoBase xác định được `userid` của DingTalk, người nhận không cần đăng nhập qua DingTalk trước.

## Gửi thông báo trong quy trình làm việc

Trong nút thông báo, chọn kênh DingTalk, thêm người nhận rồi chọn mẫu tin nhắn.

- **Văn bản** — Gửi văn bản thuần túy dài tối đa 500 ký tự.
- **Markdown** — Nhập tiêu đề và nội dung Markdown. Bạn có thể thêm hình ảnh và liên kết.
- **ActionCard** — Đặt một liên kết cho cả thẻ hoặc một URL riêng cho từng nút.
- **Form (OA)** — Hiển thị các cặp khóa và giá trị như mã đơn hàng và số tiền. Bạn có thể đặt liên kết riêng cho điện thoại và máy tính.

![Gửi thông báo trong quy trình làm việc — Văn bản](https://static-docs.nocobase.com/20260513232435.png)

![Gửi thông báo trong quy trình làm việc — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Liên kết liên quan

- [Xác thực DingTalk](../../auth-verification/auth-dingtalk/index.md)
- [Đồng bộ dữ liệu người dùng từ DingTalk](../../users-permissions/sync/sources/dingtalk.md)
