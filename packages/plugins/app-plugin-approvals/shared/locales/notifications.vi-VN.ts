import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsViVN: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Phê duyệt',
    category: 'Phê duyệt',
    todo: {
      name: 'Tác vụ phê duyệt',
      trigger:
        'Có yêu cầu phê duyệt đang chờ bạn hoặc có tác vụ cần người xử lý.',
    },
    cc: {
      name: 'Đồng gửi phê duyệt',
      trigger: 'Một yêu cầu phê duyệt được đồng gửi cho bạn.',
    },
    result: {
      name: 'Kết quả phê duyệt',
      trigger:
        'Yêu cầu của bạn được phê duyệt, bị từ chối, trả lại hoặc chấm dứt.',
    },
    recipients:
      'Người xử lý, người được đồng gửi hoặc người đề nghị; quản trị viên đối với tác vụ không tìm được người xử lý.',
    businessRule:
      'Mỗi tác vụ hoặc kết quả được thông báo một lần qua các kênh do quản trị viên phê duyệt chọn.',
    languagePolicy: 'Mỗi người nhận được thông báo bằng ngôn ngữ họ ưu tiên.',
    variables: {
      title: 'Tóm tắt sự kiện',
      body: 'Nội dung thông báo',
    },
  },
  audit: {
    operations: {
      executeAction: 'Thực hiện thao tác phê duyệt tùy chỉnh',
      terminate: 'Chấm dứt yêu cầu phê duyệt',
      handover: 'Bàn giao tác vụ phê duyệt',
      publish: 'Xuất bản quy trình phê duyệt',
      createVersion: 'Tạo phiên bản phê duyệt',
      editVersion: 'Sửa phiên bản phê duyệt',
      deleteVersion: 'Xóa phiên bản phê duyệt',
      activate: 'Dùng phiên bản phê duyệt',
      rollback: 'Khôi phục quy trình phê duyệt',
      deleteFlow: 'Xóa quy trình phê duyệt',
      settings: 'Thay đổi cài đặt quy trình phê duyệt',
      copyVersion: 'Sao chép phiên bản phê duyệt',
      versionEnv: 'Đặt người cho phiên bản phê duyệt',
      importPackages: 'Nhập gói phê duyệt',
      retryExternalSync: 'Thử lại đồng bộ phê duyệt với hệ thống ngoài',
    },
  },
};

export default notificationsViVN;
