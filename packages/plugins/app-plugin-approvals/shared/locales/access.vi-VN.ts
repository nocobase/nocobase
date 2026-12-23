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
              'Tạo và thiết kế quy trình phê duyệt, viết mã, chạy kiểm thử, nhập phiên bản và chọn phiên bản để dùng. Người được cấp quyền, hoặc tác nhân thay mặt họ, có thể viết hook chạy trong giao dịch phê duyệt với quyền cơ sở dữ liệu cấp hệ thống và có thể đọc, ghi mọi bảng ngoại trừ các bảng riêng của phê duyệt. Quyền này tương đương quản trị viên hệ thống: chỉ cấp cho quản trị viên hệ thống.',
          },
          configure: {
            title: 'Cấu hình người tham gia phê duyệt',
          },
          delete: {
            title: 'Xóa quy trình phê duyệt',
            humanOnly: 'Không thể hoàn tác việc xóa quy trình phê duyệt.',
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
            humanOnly:
              'Chấm dứt một phê duyệt và các thao tác quản trị khác ảnh hưởng đến công việc của người khác nên phải do chính người dùng thực hiện.',
          },
        },
      },
    },
  },
};

export default accessViVN;
