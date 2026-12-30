import type { ConfigClientResource } from './en-US.js';

const viVN: ConfigClientResource = {
  fileUsage: 'Hình ảnh thương hiệu',
  access: {
    settings: { appearance: 'Giao diện' },
    actions: { read: 'Xem', manage: 'Thay đổi' },
  },
  common: { loading: 'Đang tải' },
  workspace: {
    leaveTitle: 'Bỏ các thay đổi chưa lưu?',
    stay: 'Tiếp tục chỉnh sửa',
  },
  page: {
    retry: 'Thử lại',
    noStore: {
      description:
        'Thay đổi config.yml hoặc biến môi trường rồi khởi động lại. Để cho phép thay đổi khi ứng dụng đang chạy, hãy đặt config.store.type: database.',
    },
  },
  item: {
    reset: 'Khôi phục mặc định',
    willReset: 'Sẽ khôi phục thành {{value}}',
  },
  settings: {
    shorthand:
      'config.yml đặt {{setting}} thành {{value}}. Xóa mục này trong config.yml để thay đổi tại đây.',
    leaveDescription: 'Các thay đổi chưa lưu sẽ bị mất.',
    leave: 'Bỏ và rời đi',
    loadFailed: 'Không thể tải cài đặt.',
    saved: 'Đã lưu.',
    savedReloading: 'Đã lưu. Đang tải lại trang để áp dụng thay đổi…',
    savedRestart:
      'Đã lưu. Thay đổi có hiệu lực sau khi ứng dụng khởi động lại.',
    pendingRestart:
      'Một số thay đổi đã lưu sẽ có hiệu lực sau khi ứng dụng khởi động lại.',
    valueRefused: 'Giá trị này không được chấp nhận.',
    invalid: 'Hãy kiểm tra các giá trị này: {{settings}}',
    conflict:
      'Người khác đã thay đổi cấu hình trước. Thay đổi của bạn vẫn được giữ; hãy lưu lại để áp dụng.',
    save: 'Lưu',
  },
  draft: { discard: 'Hủy bỏ' },
  save: { saving: 'Đang lưu…', failed: 'Không thể lưu các thay đổi.' },
  sections: {
    client: {
      title: 'Giao diện',
      description:
        'Đặt tên ứng dụng, hình ảnh thương hiệu, giao diện mặc định và bố cục điều hướng.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Bảng màu xem trước',
      sidebar: 'Thanh bên xem trước',
      expanded: 'Mở rộng',
      collapsed: 'Thu gọn',
      label: 'Xem trước trực tiếp',
      unsaved: 'Bao gồm thay đổi chưa lưu',
      settings: 'Cài đặt hệ thống',
      inHeader: 'Cài đặt',
    },
    basics: { title: 'Thông tin cơ bản' },
    brand: {
      hint: 'Tải ảnh lên, hoặc nhập đường dẫn bắt đầu bằng / trong public/ hay liên kết https://',
      hintNoUploads:
        'Nhập đường dẫn bắt đầu bằng / trong public/ hoặc liên kết https://. Tải ảnh lên cần một ổ lưu trữ tệp mặc định.',
      darkPreview: 'Xem trên nền tối',
      watermarkBuiltin: 'Mặc định: NocoBase',
      watermarkNone: 'Để trống: không có hình mờ',
      watermarkHide: 'Ẩn hình mờ',
      fallbacks: {
        dark: 'Logo chế độ sáng',
        mark: 'Logo chế độ sáng',
        markDark: 'Biểu tượng chế độ sáng',
      },
      image: {
        upload: 'Tải lên',
        invalid:
          'Đường dẫn cục bộ bắt đầu bằng /, ví dụ /logo.svg, hoặc dùng liên kết https://',
        failed: 'Không tải được ảnh. Hãy kiểm tra địa chỉ.',
        type: 'Hãy dùng ảnh PNG, JPEG, WebP, SVG hoặc ICO.',
        size: 'Ảnh tối đa 2 MB.',
        uploadFailed: 'Không tải ảnh lên được. Hãy thử lại.',
      },
      title: 'Thương hiệu',
      logo: 'Logo',
      appTitle: 'Tên ứng dụng',
      favicon: 'Biểu tượng tab trình duyệt',
      imagePlaceholder: '/logo.svg hoặc https://…',
      watermark: 'Hình mờ thương hiệu',
      logos: {
        light: 'Logo (chế độ sáng)',
        dark: 'Logo (chế độ tối)',
        mark: 'Biểu tượng logo (chế độ sáng)',
        markDark: 'Biểu tượng logo (chế độ tối)',
      },
    },
    appearance: {
      hint: 'Tùy chọn cá nhân được ưu tiên hơn các giá trị mặc định này.',
      preferences: 'Mở Tùy chọn',
      title: 'Chế độ màu và giao diện',
      scheme: 'Chế độ màu mặc định',
      schemes: {
        system: { title: 'Theo hệ thống' },
        light: { title: 'Sáng' },
        dark: { title: 'Tối' },
      },
      theme: 'Giao diện mặc định',
      themes: { default: { title: 'Rộng rãi' }, compact: { title: 'Gọn' } },
    },
    layout: {
      openModeHint: 'Cách mở cài đặt cá nhân từ menu tài khoản',
      title: 'Điều hướng và bố cục',
      sidebar: 'Kiểu thanh bên',
      sidebars: {
        sidebar: { title: 'Sát cạnh' },
        floating: { title: 'Nổi' },
        inset: { title: 'Lồng vào' },
      },
      entry: 'Lối vào cài đặt hệ thống',
      entries: {
        sidebar: { title: 'Thanh bên, góc dưới trái' },
        header: { title: 'Thanh trên cùng, cạnh ảnh đại diện' },
        none: {
          title: 'Ẩn',
          description: 'Hãy lưu địa chỉ cài đặt hệ thống trước khi ẩn lối vào.',
        },
      },
      openModes: { page: 'Trang', dialog: 'Hộp thoại' },
      footer: 'Chân thanh bên',
      footerTitle: 'Tiêu đề',
      footerSubtitle: 'Phụ đề',
      footerHref: 'Liên kết',
    },
  },
  panel: { readOnly: 'Chỉ đọc' },
  catalog: {
    defaultLocale: { title: 'Ngôn ngữ mặc định' },
    personalSettingsOpenMode: { title: 'Cách mở cài đặt cá nhân' },
    sidebarFooterTitle: { title: 'Tiêu đề chân thanh bên' },
    sidebarFooterSubtitle: { title: 'Phụ đề chân thanh bên' },
    sidebarFooterHref: { title: 'Liên kết chân thanh bên' },
  },
};

export default viVN;
