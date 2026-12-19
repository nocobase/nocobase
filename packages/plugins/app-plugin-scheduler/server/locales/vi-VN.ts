import type { SchedulerResource } from './en-US.js';

const viVN: SchedulerResource = {
  nav: {
    automation: 'Tự động hóa',
  },
  authorization: {
    title: 'Lịch trình',
    read: 'Đọc',
    manage: 'Quản lý',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Dọn lịch sử chạy theo lịch',
      description:
        'Xóa các lần chạy cũ hơn số ngày lưu giữ và giữ mỗi lịch trong giới hạn số lần chạy; các lần chạy thất bại được giữ suốt thời gian lưu giữ.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Bật lịch chạy',
      disableSchedule: 'Tắt lịch chạy',
      runSchedule: 'Chạy lịch ngay',
      retryOccurrence: 'Chạy lại một lần chạy',
      updateConfig: 'Thay đổi cài đặt bộ lập lịch',
    },
  },
};

export default viVN;
