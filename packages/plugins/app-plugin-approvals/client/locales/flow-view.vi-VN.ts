import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Sơ đồ quy trình',
    zoom: 'Thu phóng',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    zoomReset: 'Đặt lại thu phóng',
    fit: 'Vừa khung',
    applicant: 'Người đề nghị',
    initiators: 'Ai có thể khởi tạo:',
    ccTo: 'Đồng gửi cho',
    approvers: 'Người duyệt',
    handlers: 'Người xử lý',
    end: 'Kết thúc',
    emptyBranch: 'Nhánh này không có việc gì',
    priority: 'Ưu tiên {{n}}',
    fallback: 'Nhánh mặc định',
    fallbackSummary: 'Không điều kiện nào khác khớp',
  },
  nodeTypes: {
    start: 'Khởi tạo',
    approve: 'Phê duyệt',
    handle: 'Xử lý',
    branch: 'Điều kiện',
    cc: 'Đồng gửi',
  },
  people: {
    allUsers: 'Tất cả người dùng',
    missing: 'Chưa có ai',
    roleEmpty: 'Vai trò chưa có thành viên',
    rolesCount_one: '{{count}} vai trò',
    rolesCount_other: '{{count}} vai trò',
    usersCount_one: '{{count}} người dùng',
    usersCount_other: '{{count}} người dùng',
    role: 'Vai trò “{{role}}”',
    specific: 'Đã chọn: {{names}}',
    applicant: 'Người đề nghị',
    subject: 'người đề nghị',
    andMore_one: '{{names}} và {{count}} người khác',
    andMore_other: '{{names}} và {{count}} người khác',
    separator: ', ',
  },
  modes: {
    any: 'Một người bất kỳ',
    all: 'Tất cả mọi người',
    seq: 'Tất cả đồng ý, theo thứ tự',
  },
  tags: {
    draft: 'Cho phép bản nháp',
    return: 'Có thể trả lại',
  },
  details: {
    branches: 'Nhánh',
    condition: 'Điều kiện',
    steps_one: '{{count}} bước',
    steps_other: '{{count}} bước',
    noSteps: 'Không có bước',
  },
  fields: {
    empty: 'Phiên bản này không có trường biểu mẫu.',
  },
  notifications: {
    title: 'Thông báo',
    description:
      'Ai được báo về việc gì, và các kênh được dùng khi ứng dụng đã thiết lập.',
    event: 'Sự kiện',
    recipients: 'Người nhận',
    channels: 'Kênh',
    customized:
      'Phiên bản này đặt kênh riêng trong notifications.json hoặc trên các bước. Chúng có hiệu lực khi cài Approvals Pro; trước đó, các kênh dưới đây được dùng.',
    events: {
      todo: 'Có việc cần xử lý',
      cc: 'Có yêu cầu được đồng gửi',
      approved: 'Đã phê duyệt',
      rejected: 'Đã từ chối',
      returned: 'Đã trả lại',
    },
    eventRecipients: {
      todo: 'Người xử lý của bước',
      cc: 'Những người được đồng gửi',
      approved: 'Người đề nghị',
      rejected: 'Người đề nghị',
      returned: 'Người đề nghị',
    },
    channelNames: {
      'in-app': 'Thông báo trong ứng dụng',
      email: 'Email',
      'web-push': 'Thông báo web',
    },
  },
};

export default flowView;
