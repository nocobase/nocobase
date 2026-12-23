import type { AuditLocaleResource } from './en-US.js';

const viVN: AuditLocaleResource = {
  authenticator: {
    label: 'Khóa API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Tạo khóa API cá nhân',
      rotatePersonalKey: 'Xoay vòng khóa API cá nhân',
      revokePersonalKey: 'Thu hồi khóa API cá nhân',
      revokeMemberKey: 'Thu hồi khóa API cá nhân của thành viên',
      updateRules: 'Cập nhật quy tắc khóa API',
      createSystemKey: 'Tạo khóa API hệ thống',
      updateSystemKey: 'Chỉnh sửa khóa API hệ thống',
      replaceSystemKeyPermissions: 'Thay thế quyền của khóa API hệ thống',
      rotateSystemKey: 'Xoay vòng khóa API hệ thống',
      disableSystemKey: 'Vô hiệu hóa khóa API hệ thống',
      enableSystemKey: 'Bật khóa API hệ thống',
      deleteSystemKey: 'Xóa khóa API hệ thống',
    },
  },
};

export default viVN;
