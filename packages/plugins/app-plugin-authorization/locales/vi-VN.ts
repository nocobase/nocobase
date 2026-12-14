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
    pages: 'Quyền của trang',
    page: 'Trang',
    business: 'Quyền kinh doanh',
    administration: 'Hành chính',
    other: 'Khác',
  },
  options: {
    roles: {
      title: 'Vai trò & quyền',
      view: 'Xem',
      create: 'Tạo',
      edit: 'Sửa',
      delete: 'Xóa',
      assign: 'Gán thành viên',
      humanOnly:
        'Thay đổi vai trò làm thay đổi những gì thành viên được làm, nên chỉ người đã đăng nhập mới được thực hiện.',
    },
    defaultAndSharing: 'Sử dụng phạm vi dữ liệu mặc định',
    actions: {
      assign: 'Quản lý bài tập',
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
      allRecords: 'Tất cả hồ sơ',
      recordsIOwn: 'Hồ sơ tôi sở hữu',
      recordsICreated: 'Bản ghi tôi đã tạo',
      customFilter: 'Bộ lọc tùy chỉnh',
      customFilterHint: 'Chọn bản ghi có điều kiện lọc tùy chỉnh.',
    },
  },
};

export default viVN;
