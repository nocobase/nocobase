import type { NotificationServerResource } from './en-US.js';

const viVN: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Mẫu không hợp lệ hoặc có biến không xác định.',
    templateChanged: 'Mẫu đã thay đổi. Hãy tải lại.',
    logNotFound: 'Không tìm thấy nhật ký thông báo.',
    kindNotFound: 'Không tìm thấy loại thông báo.',
    channelNotFound: 'Không có kênh thông báo đang bật nào tên "{{name}}".',
    channelTestUnsupported: 'Kênh "{{name}}" không thể gửi tin nhắn thử.',
    channelNoRecipient:
      'Kênh "{{name}}" không có địa chỉ hoặc thiết bị của bạn.',
    deliveryNotFound: 'Không tìm thấy lượt gửi.',
    deliveryNotRetryable:
      'Không thể thử lại lượt gửi này: chỉ lượt gửi thất bại có kênh không đổi mới thử lại được.',
    retryReasonRequired: 'Hãy nhập lý do thử lại.',
    preferenceUnknown: 'Thông báo này không có kênh đó.',
    preferenceRequired:
      'Thông báo này luôn được gửi qua kênh này; không thể tắt.',
    channelUnavailable:
      'Kênh "{{name}}" đã bị tắt hoặc không thể khởi động. Hãy kiểm tra cấu hình của kênh trong config.yml và nhật ký máy chủ.',
    deliveryChannelUnavailable:
      'Kênh của lần gửi này đã bị tắt hoặc không thể khởi động, nên hiện không thể thử lại.',
    rateLimited:
      'Quá nhiều yêu cầu. Hãy thử lại sau {{retryAfterSeconds}} giây.',
  },
  audit: {
    updateKindTemplate: 'Cập nhật nội dung của loại thông báo',
  },
  test: {
    title: 'Thông báo thử',
    body: 'Đây là thông báo thử từ Cài đặt › Thông báo cho kênh "{{channel}}".',
  },
  authorization: {
    section: 'Tin nhắn',
    title: 'Thông báo',
    read: 'Xem',
    manage: 'Quản lý',
  },
  channelIssues: {
    unknownType:
      'Không có plugin đã cài nào cung cấp loại kênh này. Hãy cài plugin cung cấp nó hoặc sửa loại trong config.yml.',
    startFailed:
      'Kênh không khởi động được với cấu hình hiện tại. Hãy kiểm tra cài đặt trong config.yml và nhật ký máy chủ.',
  },
};

export default viVN;
