import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Đặt lại dữ liệu mẫu',
      description:
        'Kiểm tra lịch đặt lại hằng ngày và khôi phục dữ liệu mẫu đúng giờ.',
    },
  },
  authorization: {
    title: 'Dữ liệu demo',
    read: 'Xem',
    manage: 'Tạo và xóa',
    configuration: 'Cấu hình demo',
    configure: 'Cấu hình',
  },
  errors: {
    readOnly: 'Đây là bản demo. Không thể lưu thay đổi.',
  },
};
export default resource;
