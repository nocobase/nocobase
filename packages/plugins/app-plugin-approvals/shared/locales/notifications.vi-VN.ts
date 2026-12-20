import type notificationsEnUS from './notifications.en-US.js';

const notificationsViVN: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Phê duyệt',
    category: 'Phê duyệt',
    todo: {
      name: 'Việc phê duyệt',
      trigger:
        'Có yêu cầu phê duyệt chờ bạn, có người nhắc bạn hoặc có việc cần người xử lý.',
    },
    cc: {
      name: 'Bản sao phê duyệt',
      trigger: 'Một yêu cầu phê duyệt được gửi bản sao cho bạn.',
    },
    result: {
      name: 'Kết quả phê duyệt',
      trigger: 'Yêu cầu của bạn được duyệt, bị từ chối, trả lại hoặc chấm dứt.',
    },
    recipients:
      'Người xử lý, người nhận bản sao hoặc người đề nghị; quản trị viên với việc không tìm được người xử lý.',
    businessRule:
      'Mỗi nhiệm vụ hoặc kết quả được thông báo một lần qua các kênh do quản trị viên phê duyệt chọn.',
    languagePolicy: 'Gửi bằng ngôn ngữ ưu tiên của từng người nhận.',
    variables: {
      title: 'Điều đã xảy ra',
      body: 'Nội dung thông báo',
    },
  },
  audit: {
    operations: {
      retryExternalSync: 'Thử lại đồng bộ phê duyệt với hệ thống ngoài',
      executeAction: 'Thực hiện thao tác phê duyệt tùy chỉnh',
      terminate: 'Chấm dứt yêu cầu phê duyệt',
      handover: 'Bàn giao việc phê duyệt',
      publish: 'Xuất bản quy trình phê duyệt',
      createVersion: 'Tạo phiên bản phê duyệt',
      editVersion: 'Sửa phiên bản phê duyệt',
      deleteVersion: 'Xóa phiên bản phê duyệt',
      activate: 'Kích hoạt phiên bản phê duyệt',
      rollback: 'Khôi phục quy trình phê duyệt',
      deleteFlow: 'Xóa quy trình phê duyệt',
      settings: 'Thay đổi cài đặt quy trình phê duyệt',
      versionEnv: 'Đặt người cho phiên bản phê duyệt',
      importPackages: 'Nhập gói phê duyệt',
    },
  },
};

export default notificationsViVN;
