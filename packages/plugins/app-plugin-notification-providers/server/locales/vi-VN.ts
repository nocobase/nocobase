import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Bot nhóm Feishu',
    dingtalkWebhook: 'Bot nhóm DingTalk',
    wecomWebhook: 'Bot nhóm WeCom',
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
    signatureVerificationSecret: 'Khóa ký',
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
    provider: 'Dịch vụ gửi',
    defaultMailer: 'Đặt làm dịch vụ gửi mặc định',
    replyTo: 'Địa chỉ trả lời',
    host: 'Máy chủ SMTP',
    port: 'Cổng',
    secure: 'Dùng TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'ID mẫu thông báo',
  },
  usedBy: {
    passwordReset: 'Đặt lại mật khẩu',
    emailVerification: 'Xác minh email',
    invitations: 'Lời mời người dùng',
  },
  issues: {
    emailOrigin:
      'Đặt app.publicOrigin hoặc APP_PUBLIC_ORIGIN để thêm liên kết đến ứng dụng này vào email.',
    dingtalkSecret:
      'Chưa đặt khóa ký. Bot DingTalk bật chữ ký sẽ từ chối mọi yêu cầu không có chữ ký hợp lệ: hãy đặt secret là khóa ký của bot, hoặc bảo vệ bot bằng từ khóa hay danh sách IP được phép.',
    smsNoPhoneDirectory:
      'Chưa có nguồn số điện thoại người dùng: hãy bật plugin Xác minh, nơi lưu số đã xác minh. Trước đó kênh chỉ gửi đến số ghi trong tin nhắn và không gửi thử được.',
    smsNoNotificationTemplate:
      'Chưa có mẫu tên notification. Hãy thêm một mẫu dùng biến title và body trong templates để gửi thông báo cho người dùng và thử kênh này.',
  },
};

export default viVN;
