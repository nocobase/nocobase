import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Quy trình',
  },
  enable: 'Bật',
  flowSwitch: 'Bật quy trình phê duyệt',
  invalidVersion: 'Phiên bản “{{version}}” không tồn tại',
  versionFailed: 'Không thể tải phiên bản này',
  noVersion: 'Phê duyệt này chưa có phiên bản',
  noVersionHint: 'Nhập định nghĩa từ kho mã nguồn để tạo phiên bản đầu tiên.',
  versions: {
    activate: 'Dùng phiên bản này',
    activated: 'V{{no}} hiện là phiên bản hiện tại',
    history: 'Lịch sử phiên bản',
    viewing: 'Đang xem',
    view: 'Xem',
    actionsOf: 'Thao tác của V{{no}}',
    remove: 'Xóa phiên bản',
    deleteCurrent: 'Hãy dùng phiên bản khác trước khi xóa phiên bản này.',
  },
};

export default versionPage;
