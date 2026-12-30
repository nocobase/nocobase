import type { NotificationServerResource } from './en-US.js';

const viVN: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Mẫu không hợp lệ hoặc có biến không xác định.',
    templateChanged: 'Mẫu này đã thay đổi. Hãy tải lại trước khi lưu.',
    logNotFound: 'Không tìm thấy nhật ký thông báo.',
    kindNotFound: 'Không tìm thấy mẫu thông báo.',
    channelNotFound: 'Không có kênh thông báo đang bật nào tên “{{name}}”.',
    channelTestUnsupported: 'Kênh “{{name}}” không thể gửi tin nhắn thử.',
    channelNoRecipient:
      'Kênh “{{name}}” không có địa chỉ hoặc thiết bị của bạn.',
    deliveryNotFound: 'Không tìm thấy lần gửi.',
    deliveryNotRetryable:
      'Không thể thử lại lần gửi này: chỉ lần gửi thất bại có kênh không đổi mới thử lại được.',
    retryReasonRequired: 'Hãy nhập lý do thử lại.',
    preferenceUnknown: 'Thông báo này không có kênh đó.',
    preferenceRequired:
      'Thông báo này luôn được gửi qua kênh này; không thể tắt.',
    channelUnavailable:
      'Kênh “{{name}}” đã tắt hoặc không thể khởi động. Hãy kiểm tra cấu hình và nhật ký máy chủ.',
    deliveryChannelUnavailable:
      'Kênh của lần gửi này đã bị tắt hoặc không thể khởi động, nên hiện không thể thử lại.',
    rateLimited:
      'Quá nhiều yêu cầu. Hãy thử lại sau {{retryAfterSeconds}} giây.',
    settingsReadOnly: 'Không thể thay đổi cấu hình của ứng dụng này tại đây.',
    settingInvalid: '“{{field}}” không phải giá trị hợp lệ.',
    settingRequired: 'Hãy điền “{{field}}”.',
    channelEntryTaken: 'Đã có dịch vụ gửi tên “{{name}}”. Hãy chọn tên khác.',
    channelEntryInUse:
      '“{{entry}}” vẫn được dùng bởi {{users}}, nên không thể xóa kênh. Hãy chuyển các mục này sang dịch vụ gửi khác trước.',
    channelNameTaken: 'Đã có kênh tên “{{name}}”.',
    channelNotDeletable:
      'Kênh “{{name}}” đến từ config.yml hoặc mã ứng dụng nên chỉ có thể tắt.',
    smtpConfigLoadFailed:
      'Không thể tải cấu hình hiện tại nên tạm thời không thể thay đổi máy chủ thư. Hãy kiểm tra nhật ký máy chủ, sửa cấu hình rồi thử lại.',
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
    previewTemplate: 'Xem trước mẫu thông báo',
    updateKindTemplate: 'Cập nhật nội dung mẫu thông báo',
    resetTemplate: 'Khôi phục nội dung tích hợp của mẫu thông báo',
  },
  test: {
    title: 'Thông báo thử',
    body: 'Đây là thông báo thử từ Cài đặt hệ thống › Thông báo cho kênh “{{channel}}”.',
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
    usedByChannel: 'Kênh thông báo {{name}}',
    runtime: {
      groups: {
        delivery: 'Gửi',
        logs: 'Nhật ký gửi',
        rateLimits: 'Giới hạn tần suất',
      },
      maxAttempts: 'Số lần thử mỗi lần gửi',
      attemptsUnit: 'lần',
      retryInterval: 'Khoảng cách giữa các lần thử',
      secondsUnit: 'giây',
      jobs: 'Hàng đợi tác vụ',
      retentionDays: 'Giữ bản ghi trong',
      retentionDaysHint:
        'Thông báo đã hoàn tất cũ hơn mức này sẽ tự động bị xóa. Nhập 0 để giữ mãi mãi.',
      daysUnit: 'ngày',
      pruneBatchSize: 'Số thông báo bị xóa mỗi đợt',
      pruneBatchSizeHint:
        'Giảm giá trị này nếu việc dọn dẹp làm chậm cơ sở dữ liệu.',
      rateLimits: {
        channelTest: 'Gửi thử kênh',
        deliveryRetry: 'Gửi lại',
        kindPreview: 'Xem trước mẫu',
        preferencesUpdate: 'Thay đổi tùy chọn',
      },
    },
  },
};

export default viVN;
