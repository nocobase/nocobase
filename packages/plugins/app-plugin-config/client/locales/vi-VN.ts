import type { ConfigClientResource } from './en-US.js';

const viVN: ConfigClientResource = {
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
    invalid: 'Hãy kiểm tra các giá trị này: {{settings}}',
    conflict:
      'Người khác đã thay đổi cấu hình trước. Thay đổi của bạn vẫn được giữ; hãy lưu lại để áp dụng.',
    save: 'Lưu',
  },
  draft: { discard: 'Hủy bỏ' },
  save: { saving: 'Đang lưu…', failed: 'Không thể lưu các thay đổi.' },
  sections: { client: { title: 'Giao diện' } },
  clientPanel: {
    preview: {
      label: 'Xem trước trực tiếp',
      unsaved: 'Bao gồm thay đổi chưa lưu',
      settings: 'Cài đặt hệ thống',
      inHeader: 'Cài đặt',
    },
    basics: { title: 'Thông tin cơ bản' },
    brand: {
      title: 'Thương hiệu',
      logo: 'Logo',
      appTitle: 'Tên ứng dụng',
      favicon: 'Biểu tượng tab trình duyệt',
      imagePlaceholder: '/logo.svg hoặc https://…',
      watermark: 'Hiện hình mờ thương hiệu',
      logos: {
        light: 'Logo (chế độ sáng)',
        dark: 'Logo (chế độ tối)',
        mark: 'Biểu tượng logo (chế độ sáng)',
        markDark: 'Biểu tượng logo (chế độ tối)',
      },
    },
    appearance: {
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
        none: { title: 'Ẩn', description: 'Chỉ mở bằng địa chỉ' },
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
