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
  errors: {
    channelsLink: 'Kênh thông báo',
    sms: {
      signatureInvalid: {
        summary: 'Chữ ký SMS không tồn tại hoặc chưa được duyệt',
        action:
          'Kiểm tra trong bảng điều khiển của nhà cung cấp SMS rằng chữ ký đã được duyệt, rồi nhập vào kênh đúng như hiển thị ở đó.',
      },
      templateInvalid: {
        summary: 'Mẫu SMS không tồn tại hoặc chưa được duyệt',
        action:
          'Kiểm tra trong bảng điều khiển của nhà cung cấp SMS rằng mẫu đã được duyệt và thuộc tài khoản này, rồi sửa ID mẫu trong kênh.',
      },
      paramsInvalid: {
        summary: 'Biến của mẫu SMS bị thiếu hoặc không được chấp nhận',
        action:
          'So sánh các biến của mẫu trong bảng điều khiển của nhà cung cấp SMS với tham số mẫu của kênh, đồng thời kiểm tra độ dài và nội dung cho phép của từng biến.',
      },
      invalidPhone: {
        summary: 'Nhà cung cấp SMS không chấp nhận số điện thoại này',
        action:
          'Kiểm tra số điện thoại và mã quốc gia. Nếu đúng, hãy hỏi nhà cung cấp SMS xem số này có bị chặn không.',
      },
      authFailed: {
        summary: 'Nhà cung cấp SMS từ chối khóa truy cập',
        action:
          'Kiểm tra khóa truy cập và secret trong kênh, đồng thời bảo đảm khóa đang hoạt động và được phép gửi SMS.',
      },
      regionNotAllowed: {
        summary: 'Không được phép gửi SMS đến quốc gia hoặc khu vực này',
        action:
          'Cho phép quốc gia hoặc khu vực này trong bảng điều khiển của nhà cung cấp SMS, và dùng chữ ký cùng mẫu đã được duyệt cho nơi đó.',
      },
      endpointInvalid: {
        summary: 'Địa chỉ endpoint SMS không đúng',
        action:
          'Sửa endpoint của kênh, hoặc xóa đi để dùng địa chỉ mặc định của nhà cung cấp.',
      },
      insufficientBalance: {
        summary: 'Tài khoản SMS đã hết số dư hoặc gói SMS',
        action:
          'Nạp tiền hoặc mua gói SMS trong bảng điều khiển của nhà cung cấp, rồi thử gửi lại.',
      },
      rateLimited: {
        summary: 'Nhà cung cấp SMS đã giới hạn tần suất gửi',
        action:
          'Chờ một lúc rồi thử lại. Nếu thường xuyên xảy ra, hãy tăng giới hạn tần suất trong bảng điều khiển của nhà cung cấp SMS.',
      },
      providerUnavailable: {
        summary:
          'Không thể kết nối với nhà cung cấp SMS hoặc không nhận được phản hồi',
        action:
          'Kiểm tra máy chủ có truy cập được API của nhà cung cấp SMS không. Hãy xem nhật ký gửi của nhà cung cấp trước khi gửi lại vì tin nhắn có thể đã được gửi.',
      },
      aborted: {
        summary: 'Yêu cầu SMS kết thúc trước khi nhà cung cấp phản hồi',
        action:
          'Hãy xem nhật ký gửi của nhà cung cấp SMS trước khi gửi lại vì tin nhắn có thể đã được gửi.',
      },
      rejected: {
        summary: 'Nhà cung cấp SMS từ chối tin nhắn',
        action:
          'Tìm số điện thoại này trong nhật ký gửi của nhà cung cấp SMS để xem lý do.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: 'Kiểm tra chữ ký của bot nhóm thất bại',
        action:
          'Sao chép lại khóa bí mật ký của bot vào kênh, và kiểm tra đồng hồ máy chủ có đúng không.',
      },
      keywordMissing: {
        summary: 'Tin nhắn không chứa từ khóa nào của bot nhóm',
        action:
          'Trong cài đặt bảo mật của bot, thêm một từ khóa có trong mọi tin nhắn, hoặc dùng cài đặt bảo mật khác thay cho từ khóa.',
      },
      ipNotAllowed: {
        summary:
          'Địa chỉ IP của máy chủ không có trong danh sách cho phép của bot nhóm',
        action:
          'Thêm địa chỉ IP đi ra của máy chủ vào danh sách cho phép trong cài đặt bảo mật của bot.',
      },
      securityCheck: {
        summary: 'Tin nhắn không đáp ứng cài đặt bảo mật của bot nhóm',
        action:
          'Kiểm tra khóa bí mật ký, từ khóa và danh sách IP cho phép trong cài đặt bảo mật của bot.',
      },
      webhookInvalid: {
        summary:
          'Địa chỉ webhook không hợp lệ hoặc bot nhóm không còn khả dụng',
        action:
          'Kiểm tra bot vẫn ở trong nhóm và đang bật, rồi sao chép lại địa chỉ webhook của bot vào kênh.',
      },
      refused: {
        summary: 'Bot nhóm từ chối yêu cầu',
        action: 'Kiểm tra địa chỉ webhook và khóa bí mật ký trong kênh.',
      },
      messageInvalid: {
        summary: 'Bot nhóm không chấp nhận định dạng hoặc nội dung tin nhắn',
        action: 'Rút ngắn tin nhắn, kiểm tra định dạng rồi gửi lại.',
      },
      rateLimited: {
        summary: 'Tin nhắn được gửi đến bot nhóm quá thường xuyên',
        action:
          'Chờ một phút rồi thử lại, và gửi ít tin nhắn hơn đến nhóm này.',
      },
      rejected: {
        summary: 'Dịch vụ bot nhóm không chấp nhận tin nhắn',
        action:
          'Tra mã lỗi trong tài liệu của nền tảng và kiểm tra cài đặt của bot. Nếu dịch vụ đang gián đoạn, hãy thử lại sau.',
      },
      unreachable: {
        summary:
          'Không thể kết nối với dịch vụ bot nhóm hoặc dịch vụ không phản hồi kịp thời',
        action:
          'Kiểm tra mạng, DNS, proxy và tường lửa của máy chủ, đồng thời bảo đảm mở được địa chỉ webhook qua HTTPS.',
      },
    },
    email: {
      authFailed: {
        summary: 'Máy chủ email từ chối tên người dùng hoặc mật khẩu',
        action:
          'Kiểm tra tên người dùng và mật khẩu của người gửi. Một số dịch vụ email yêu cầu mật khẩu ứng dụng hoặc phải bật SMTP trong cài đặt hộp thư.',
      },
      connectionFailed: {
        summary: 'Không thể kết nối với máy chủ email',
        action:
          'Kiểm tra máy chủ SMTP, cổng và cài đặt TLS (cổng 465 dùng TLS, cổng 587 thường không), và tường lửa có cho phép kết nối không.',
      },
      timeout: {
        summary: 'Máy chủ email không phản hồi kịp thời',
        action:
          'Kiểm tra máy chủ SMTP, cổng và cài đặt TLS. Nguyên nhân thường gặp là cổng bị chặn hoặc cài đặt TLS sai.',
      },
      tlsFailed: {
        summary: 'Kết nối bảo mật với máy chủ email thất bại',
        action:
          'Kiểm tra cài đặt TLS có khớp với cổng không, và chứng chỉ của máy chủ email có hợp lệ cho máy chủ SMTP này không.',
      },
      hostNotFound: {
        summary: 'Không tìm thấy tên máy chủ email',
        action:
          'Kiểm tra chính tả của máy chủ SMTP và cài đặt DNS của máy chủ.',
      },
      addressRefused: {
        summary: 'Máy chủ email từ chối địa chỉ người gửi hoặc người nhận',
        action:
          'Kiểm tra người nhận có tồn tại không, và địa chỉ người gửi có thuộc tài khoản đăng nhập hoặc tên miền đã xác minh không.',
      },
      contentRefused: {
        summary: 'Dịch vụ email từ chối nội dung email',
        action:
          'Kiểm tra dung lượng, liên kết và tệp đính kèm của email, và xem dịch vụ email có đánh dấu là thư rác không.',
      },
      resendKeyInvalid: {
        summary: 'Resend từ chối khóa API',
        action:
          'Tạo khóa API có quyền gửi trong Resend rồi nhập vào cài đặt của người gửi.',
      },
      resendDomain: {
        summary: 'Resend từ chối địa chỉ người gửi hoặc email',
        action:
          'Xác minh tên miền của người gửi trong Resend và dùng địa chỉ thuộc tên miền đó. Trước khi xác minh, Resend chỉ gửi đến địa chỉ của chính bạn.',
      },
      quotaExceeded: {
        summary: 'Hạn mức gửi của Resend đã hết',
        action: 'Chờ hạn mức được đặt lại, hoặc nâng cấp gói trong Resend.',
      },
      rateLimited: {
        summary: 'Quá nhiều email được gửi cùng lúc',
        action:
          'Chờ một lúc rồi thử lại. Nếu thường xuyên xảy ra, hãy tăng giới hạn gửi của dịch vụ email hoặc chia nhỏ các đợt gửi lớn.',
      },
      resendUnreachable: {
        summary: 'Không thể kết nối với Resend',
        action:
          'Kiểm tra máy chủ có mở được https://api.resend.com qua mạng, proxy và tường lửa không.',
      },
      unavailable: {
        summary: 'Dịch vụ email không khả dụng hoặc đã từ chối email',
        action: 'Kiểm tra trạng thái của dịch vụ email và thử lại sau.',
      },
    },
  },
};

export default viVN;
