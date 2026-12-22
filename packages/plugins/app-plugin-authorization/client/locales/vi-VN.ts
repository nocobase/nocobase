import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: 'Hãy điền vào trường này.',
    invalidValue: 'Hãy kiểm tra giá trị này.',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: 'Vai trò này chỉ có thể gán cho: {{types}}.',
      typeNotAllowed: 'Không thể gán vai trò này cho: {{type}}.',
    },
  },
  permissionSets: {
    builtIn: {
      root: 'Quản trị viên hệ thống',
      member: 'Thành viên',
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
    roles: auditLabels.options.roles,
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
