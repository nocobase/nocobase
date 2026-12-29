import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessViVN: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Chỉ có hiệu lực khi cài Approvals Pro. Quyền này được giữ lại để các vai trò được cấp nó khi Approvals Pro còn cài đặt vẫn tải được; hãy tắt nó nếu bạn sẽ không cài lại Approvals Pro.',
    businesses: {
      flows: {
        title: 'Quy trình phê duyệt',
        description:
          'Định nghĩa quy trình phê duyệt, bản nháp, phiên bản và cài đặt.',
        actions: {
          view: {
            title: 'Xem quy trình phê duyệt',
          },
          manage: {
            title: 'Quản lý quy trình phê duyệt',
            description:
              'Tạo và thiết kế quy trình, chạy thử nghiệm và nhập phiên bản ứng viên không có mã.',
          },
          code: {
            title: 'Chỉnh sửa mã phê duyệt',
            description:
              'Viết hoặc nhập trang tùy chỉnh và hook có quyền truy cập cơ sở dữ liệu cấp hệ thống.',
          },
          publish: {
            title: 'Xuất bản quy trình phê duyệt',
            description:
              'Chuyển phiên bản, bật hoặc tắt quy trình và cho phép chỉnh sửa trực tiếp phiên bản đang hoạt động.',
          },
          configure: {
            title: 'Cấu hình người tham gia phê duyệt',
          },
          delete: {
            title: 'Xóa quy trình phê duyệt',
          },
        },
      },
      documents: {
        title: 'Yêu cầu phê duyệt',
        description:
          'Mọi yêu cầu phê duyệt được gửi từ mọi quy trình và các thao tác quản trị trên chúng.',
        actions: {
          view: {
            title: 'Xem mọi yêu cầu phê duyệt',
          },
          manage: {
            title: 'Quản lý yêu cầu phê duyệt',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Bàn giao việc phê duyệt' },
        },
      },
    },
  },
};

export default accessViVN;
