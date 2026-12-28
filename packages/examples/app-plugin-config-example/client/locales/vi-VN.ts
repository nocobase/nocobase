import type { ConfigExampleResource } from './en-US.js';

const viVN: ConfigExampleResource = {
  navigation: {
    title: 'Ví dụ cấu hình',
    description: 'Ví dụ cấu hình máy chủ và máy khách không cần tệp mẫu',
  },
  access: {
    resourceTitle: 'Cấu hình ví dụ',
    resourceDescription:
      'Quản lý giới hạn ví dụ, khóa bí mật máy chủ và nhà cung cấp có tên.',
    actions: {
      read: 'Xem cấu hình ví dụ',
      manage: 'Quản lý cấu hình ví dụ',
    },
  },
  page: {
    title: 'Ví dụ cấu hình',
    subtitle:
      'Minh họa cấu hình plugin không cần tệp mẫu, cập nhật trực tiếp, khóa bí mật mã hóa, nhà cung cấp có tên và hook máy khách.',
    loading: 'Đang tải cấu hình...',
    loadError: 'Không thể tải cài đặt.',
    refresh: 'Làm mới',
    storeBadge: 'Kho lưu trữ: {{name}}',
    storeDisabledNotice:
      'Kho cấu hình thời gian chạy đang tắt ({{name}}). Hãy chỉnh sửa config.yml hoặc biến môi trường.',
    tabs: {
      basic: 'Cài đặt cơ bản',
      providers: 'Nhà cung cấp có tên',
    },
  },
  server: {
    title: 'Cấu hình máy chủ',
    revision: 'Phiên bản {{rev}}',
    timeoutLabel: 'Thời gian chờ yêu cầu (ms)',
    restartRequired: 'Cần khởi động lại',
    enabledLabel: 'Bật tính năng ví dụ',
    publicLive: 'Công khai, trực tiếp',
    pageSizeLabel: 'Số mục mỗi trang (1 đến 100)',
    apiSecretLabel: 'Khóa bí mật API',
    serverSecret: 'Bí mật máy chủ',
    apiSecretRedacted: '[redacted] Nhập khóa bí mật mới để thay đổi',
    apiSecretPlaceholder: 'Nhập khóa bí mật API',
    reset: 'Đặt lại',
    defaultProviderLabel: 'Nhà cung cấp mặc định',
    defaultProviderNone: 'Không có (trong bộ nhớ)',
    save: 'Lưu cài đặt',
    saving: 'Đang lưu...',
    sourceBadge: 'Nguồn: {{source}}',
  },
  client: {
    title: 'Cấu hình máy khách',
    customFormatter: 'Định dạng tùy chỉnh',
    defaultFormatter: 'Định dạng mặc định',
    publicSection: 'Giá trị công khai từ máy chủ',
    clientSection: 'Giá trị cấu hình máy khách',
    queryLabel: 'Truy vấn xem trước',
    previewButton: 'Xem trước',
    running: 'Đang chạy...',
    minLengthError: 'Vui lòng nhập ít nhất {{count}} ký tự.',
    resultSummary:
      'Nhà cung cấp: {{provider}}, khớp {{total}}, hiển thị {{shown}}',
  },
  providers: {
    title: 'Nhà cung cấp có tên',
    activeCount: 'Đang hoạt động: {{count}}',
    empty: 'Chưa có nhà cung cấp nào được cấu hình.',
    secretBadge: 'Đã đặt bí mật',
    delete: 'Xóa',
    nameLabel: 'Tên nhà cung cấp',
    typeLabel: 'Loại nhà cung cấp',
    prefixLabel: 'Tiền tố khóa',
    endpointLabel: 'URL điểm cuối',
    apiKeyLabel: 'Khóa API (tùy chọn)',
    enabledLabel: 'Đã bật',
    saveProvider: 'Lưu nhà cung cấp',
  },
  toasts: {
    saved: 'Đã lưu cài đặt',
    savedDescription: 'Áp dụng ngay lập tức ({{mode}}).',
    secretCleared: 'Đã xóa khóa bí mật API',
    invalidPageSize: 'Số mục mỗi trang phải là số nguyên từ 1 đến 100.',
    missingProviderName: 'Vui lòng nhập tên nhà cung cấp trước.',
    providerSaved: 'Đã lưu nhà cung cấp "{{name}}"',
    providerDeleted: 'Đã xóa nhà cung cấp "{{name}}"',
    saveFailed: 'Lưu cài đặt thất bại.',
    clearFailed: 'Xóa khóa bí mật thất bại.',
    providerSaveFailed: 'Lưu nhà cung cấp "{{name}}" thất bại.',
    providerDeleteFailed: 'Xóa nhà cung cấp "{{name}}" thất bại.',
    previewFailed: 'Chạy xem trước thất bại.',
  },
};

export default viVN;
