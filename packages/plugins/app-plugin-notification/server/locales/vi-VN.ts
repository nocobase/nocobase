import type { NotificationServerResource } from './en-US.js';

const viVN: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Mẫu không hợp lệ hoặc có biến không xác định.',
    templateChanged: 'Mẫu đã thay đổi. Hãy tải lại.',
    logNotFound: 'Không tìm thấy nhật ký thông báo.',
    kindNotFound: 'Không tìm thấy mẫu thông báo.',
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
      'Kênh "{{name}}" đã tắt hoặc không thể khởi động. Hãy kiểm tra cấu hình và nhật ký máy chủ.',
    deliveryChannelUnavailable:
      'Kênh của lần gửi này đã bị tắt hoặc không thể khởi động, nên hiện không thể thử lại.',
    rateLimited:
      'Quá nhiều yêu cầu. Hãy thử lại sau {{retryAfterSeconds}} giây.',
    settingsReadOnly: 'Không thể thay đổi cấu hình của ứng dụng này tại đây.',
    settingInvalid: '"{{field}}" không phải giá trị hợp lệ.',
    settingRequired: 'Hãy điền "{{field}}".',
    channelNameTaken: 'Đã có kênh tên "{{name}}".',
    channelNotDeletable:
      'Kênh "{{name}}" đến từ config.yml hoặc mã ứng dụng nên chỉ có thể tắt.',
    settingsChanged:
      'Cấu hình đã thay đổi kể từ khi bạn mở. Đã tải giá trị mới nhất; hãy xem lại và lưu lần nữa.',
    settingsStoreDisabled: 'Ứng dụng này đã tắt việc lưu cấu hình tại đây.',
    settingsSecretsUnavailable:
      'Không thể lưu giá trị này tại đây vì ứng dụng chưa thể lưu bí mật. Hãy đặt trong config.yml hoặc biến môi trường.',
    settingsLocked:
      'Giá trị này được đặt bởi config.yml hoặc biến môi trường nên không thể thay đổi tại đây.',
    settingsRejected: 'Không thể lưu cấu hình.',
  },
  audit: {
    updateKindTemplate: 'Cập nhật nội dung mẫu thông báo',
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
    configure: 'Cấu hình',
  },
  channelIssues: {
    unknownType:
      'Không có plugin nào đã cài cung cấp loại kênh này. Hãy cài plugin cung cấp nó hoặc sửa loại.',
    startFailed:
      'Kênh không thể khởi động với cấu hình hiện tại. Hãy kiểm tra cấu hình và nhật ký máy chủ.',
    restartToStart:
      'Đã lưu. Kênh bắt đầu hoạt động sau khi khởi động lại ứng dụng.',
    restartToApply:
      'Thay đổi đã lưu có hiệu lực sau khi khởi động lại ứng dụng.',
    restartToRemove: 'Đã xóa. Kênh biến mất sau khi khởi động lại ứng dụng.',
  },
  settings: {
    runtime: {
      groups: {
        delivery: 'Gửi',
        rateLimits: 'Giới hạn tần suất',
      },
      maxAttempts: 'Số lần thử mỗi lượt gửi',
      maxAttemptsEffect:
        'Bao gồm lần đầu. 1 nghĩa là lượt gửi thất bại không được thử lại.',
      attemptsUnit: 'lần',
      retryInterval: 'Khoảng cách giữa các lần thử',
      retryIntervalEffect:
        'Thời gian một lượt gửi thất bại chờ trước khi thử lại.',
      secondsUnit: 'giây',
      jobs: 'Hàng đợi tác vụ',
      jobsEffect:
        'Cấu hình tác vụ nền để chạy việc gửi. Để trống sẽ dùng cấu hình mặc định.',
      rateLimitsEffect:
        'Tần suất một người có thể thực hiện mỗi thao tác; vượt quá sẽ phải chờ.',
      rateLimits: {
        channelTest: 'Kiểm tra kênh',
        deliveryRetry: 'Gửi lại',
        kindPreview: 'Xem trước mẫu',
        preferencesUpdate: 'Thay đổi tùy chọn',
      },
    },
  },
};

export default viVN;
