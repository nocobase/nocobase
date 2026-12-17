import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot nhóm Feishu',
    dingtalkWebhook: 'Bot nhóm DingTalk',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Dịch vụ gửi thư',
    server: 'Máy chủ',
    encryption: 'Mã hóa',
    username: 'Tên đăng nhập',
    password: 'Mật khẩu',
    sender: 'Người gửi',
    apiKey: 'Khóa API',
    webhook: 'Webhook',
    signingSecret: 'Khóa ký',
    service: 'Nhà cung cấp',
    signName: 'Chữ ký',
    templates: 'Mẫu',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: 'Điểm truy cập',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Khu vực',
  },
  fields: {
    replyTo: 'Địa chỉ trả lời',
    mailerEffect:
      'Dịch vụ thư trong Cài đặt › Thư dùng để gửi. Để trống sẽ dùng dịch vụ mặc định.',
    host: 'Máy chủ SMTP',
    port: 'Cổng',
    secure: 'Dùng TLS',
    secureEffect:
      'Bật với cổng 465; tắt với cổng 587, cổng này mã hóa qua STARTTLS.',
    signingSecretEffect: 'Khóa ký của robot, khi robot bật xác thực chữ ký.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID mẫu thông báo',
    notificationTemplateEffect:
      'Mẫu đã được duyệt có biến title và body, dùng cho thông báo và kiểm tra.',
  },
  issues: {
    emailOrigin:
      'Đặt app.publicOrigin hoặc APP_PUBLIC_ORIGIN để thêm liên kết đến ứng dụng này vào email.',
    dingtalkSecret:
      'Chưa đặt khóa ký. Robot DingTalk bật ký sẽ từ chối mọi tin nhắn không có khóa: hãy đặt secret là khóa ký của robot, hoặc bảo vệ robot bằng từ khóa hay danh sách IP được phép.',
    smsNoPhoneDirectory:
      'Chưa có nguồn số điện thoại người dùng: hãy bật plugin Xác minh, nơi lưu số đã xác minh. Trước đó kênh chỉ gửi đến số ghi trong tin nhắn và không gửi thử được.',
    smsNoNotificationTemplate:
      'Chưa có mẫu tên notification. Hãy thêm một mẫu dùng biến title và body trong templates để gửi thông báo cho người dùng và thử kênh này.',
  },
};

export default viVN;
