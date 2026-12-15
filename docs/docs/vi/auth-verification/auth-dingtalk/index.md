---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Xác thực: DingTalk"
description: "Đăng nhập DingTalk NocoBase: hỗ trợ đăng nhập bằng tài khoản DingTalk, cấu hình Client ID, Client Secret, callback URL, mở quyền số điện thoại cá nhân và danh bạ."
keywords: "DingTalk,đăng nhập DingTalk,OAuth,Client ID,callback URL,NocoBase"
---

# Xác thực: DingTalk

## Giới thiệu

Plugin Xác thực: DingTalk hỗ trợ người dùng đăng nhập NocoBase bằng tài khoản DingTalk.

## Kích hoạt plugin

![](https://static-docs.nocobase.com/20260513231045.png)

## Đăng ký quyền API trên DingTalk Developer Console

Tham khảo <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">DingTalk Open Platform - Hiện thực đăng nhập website bên thứ ba</a>, tạo một ứng dụng.

Vào trang quản lý ứng dụng, mở quyền "Thông tin số điện thoại cá nhân" và "Quyền đọc thông tin cá nhân từ danh bạ".

![](https://static-docs.nocobase.com/202406120006620.png)

## Lấy key từ DingTalk Developer Console

Copy Client ID và Client Secret.

![](https://static-docs.nocobase.com/202406120000595.png)

## Thêm xác thực DingTalk trên NocoBase

Vào trang quản lý plugin xác thực người dùng.

![](https://static-docs.nocobase.com/202406112348051.png)

Thêm - DingTalk

![](https://static-docs.nocobase.com/202406112349664.png)

### Cấu hình

![](https://static-docs.nocobase.com/20260513231225.png)

- Tự động đăng ký nếu người dùng chưa tồn tại — Tạo người dùng khi không tìm thấy tài khoản nào khớp theo liên kết tài khoản, tên người dùng hoặc số điện thoại.
- Client ID và Client Secret - Điền thông tin đã copy ở bước trước.
- Redirect URL - Callback URL, copy và chuyển sang bước tiếp theo.

### Đăng nhập tự động

Bật đăng nhập tự động trong trình xác thực DingTalk, chọn chế độ rồi lưu. Thao tác này sẽ tắt đăng nhập tự động ở các trình xác thực DingTalk khác. Khi bạn mở liên kết ứng dụng trong DingTalk, NocoBase sẽ thử đăng nhập tự động. Trong trình duyệt thông thường, hãy chọn DingTalk trên trang đăng nhập.

- **OAuth** — Chọn chuyển hướng OAuth và cấu hình URL gọi lại ở bước tiếp theo. Sau khi cấp quyền, bạn sẽ trở lại trang ban đầu. Bạn không cần cấu hình trang chủ của ứng dụng nhỏ.
- **Ứng dụng nhỏ DingTalk** — Nhập `Corp ID` của tổ chức và đặt URL NocoBase mà DingTalk truy cập được làm trang chủ của ứng dụng nhỏ. Khi bạn mở ứng dụng, NocoBase lấy `authCode` qua JSAPI của DingTalk để đăng nhập.

## Cấu hình callback URL trên DingTalk Developer Console

Điền callback URL đã copy vào DingTalk Developer Console.

![](https://static-docs.nocobase.com/202406120012221.png)

## Đăng nhập

Truy cập trang đăng nhập, click nút bên dưới form đăng nhập để bắt đầu đăng nhập bên thứ ba.

![](https://static-docs.nocobase.com/202406120014539.png)
