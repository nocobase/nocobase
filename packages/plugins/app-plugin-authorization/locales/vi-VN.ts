import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Tạo bộ quyền',
      assignPermissionSet: 'Gán bộ quyền',
      unassignPermissionSet: 'Hủy gán bộ quyền',
      updatePermissionSet: 'Chỉnh sửa bộ quyền',
      deletePermissionSet: 'Xóa bộ quyền',
    },
  },
  sections: {
    pages: 'Truy cập trang',
    page: 'Trang',
    business: 'Thao tác nghiệp vụ',
    administration: 'Hệ thống và công cụ',
    other: 'Khác',
  },
  options: {
    roles: {
      title: 'Vai trò và quyền',
      view: 'Xem',
      create: 'Tạo',
      edit: 'Chỉnh sửa',
      delete: 'Xóa',
      assign: 'Gán thành viên',
      humanOnly:
        'Thay đổi vai trò cũng thay đổi quyền của các thành viên, nên chỉ người dùng đã đăng nhập mới được thực hiện.',
    },
    defaultAndSharing: 'Dùng phạm vi dữ liệu mặc định',
    actions: {
      assign: 'Quản lý việc gán quyền',
      configure: 'Cấu hình',
      read: 'Đọc',
      create: 'Tạo',
      update: 'Cập nhật',
      delete: 'Xóa',
      access: 'Truy cập',
    },
    settingsModules: {
      authorization: 'Phân quyền',
    },
    pages: {
      all: 'Tất cả các trang',
      allDescription:
        'Cho phép truy cập vào mọi trang, kể cả những trang được thêm sau.',
    },
    settings: {
      'permission-sets': 'Bộ quyền',
      'authentication-settings': 'Đăng nhập và xác thực',
    },
    subjectTypes: {
      authenticated: 'Tất cả người dùng đã đăng nhập',
      authenticatedDescription:
        'Áp dụng cho mọi người dùng có phiên đăng nhập hợp lệ.',
      user: 'Người dùng',
    },
    recordAccessPolicies: {
      allRecords: 'Tất cả bản ghi',
      recordsIOwn: 'Bản ghi tôi sở hữu',
      recordsICreated: 'Bản ghi do tôi tạo',
      customFilter: 'Bộ lọc tùy chỉnh',
      customFilterHint: 'Chọn bản ghi theo điều kiện lọc tùy chỉnh.',
    },
  },
};

export default viVN;
