import accessViVN from '../../shared/locales/access.vi-VN.js';
import notificationsViVN from '../../shared/locales/notifications.vi-VN.js';
import taskCenterUiViVN from '../extensions/nocobase-task-center-ui/locales/vi-VN.js';
import adminViVN from './admin.vi-VN.js';
import centerViVN from './center.vi-VN.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const viVN: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiViVN, {
    label: 'Nguồn việc cần xử lý',
    search: 'Tìm phê duyệt',
    noMatches: 'Không có phê duyệt nào khớp',
    subjects: 'Phê duyệt trong {{name}}',
    summary: 'Trang {{page}}/{{pages}}, {{total}} yêu cầu phê duyệt',
  }),
  ...accessViVN,
  ...notificationsViVN,
  delivery: {
    pending: 'Chưa từng bật',
    unpublished: 'V{{no}} chưa xuất bản',
  },
  fileUsage: 'Tệp đính kèm phê duyệt',
  nav: {
    center: 'Phê duyệt',
    groupApprovals: 'Phê duyệt',
    admin: 'Phê duyệt',
    administration: 'Quản lý phê duyệt',
    adminDescription: 'Xem các yêu cầu đã gửi và quản lý quy trình phê duyệt.',
  },
  center: centerViVN,
  admin: adminViVN,
  timeControl: {
    hour: 'Giờ',
    minute: 'Phút',
  },
  actions: {
    close: 'Đóng',
    done: 'Xong',
  },
  status: {
    loading: 'Đang tải',
  },
};

export default viVN;
