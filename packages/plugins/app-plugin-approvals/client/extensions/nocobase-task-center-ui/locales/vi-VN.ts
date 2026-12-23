import type { TaskCenterUiLocale } from './en-US.js';

const viVN: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Nguồn tác vụ',
      search: 'Tìm loại tác vụ',
      noMatches: 'Không có loại tác vụ nào khớp',
      clearSearch: 'Xóa tìm kiếm',
      expand: 'Mở rộng {{name}}',
      collapse: 'Thu gọn {{name}}',
      subjects: 'Các loại tác vụ của {{name}}',
      pending: '{{count}} việc cần xử lý',
    },
    tabs: {
      pending: 'Cần xử lý',
      closed: 'Đã xong',
      all: 'Tất cả',
    },
    groups: {
      today: 'Hôm nay',
      yesterday: 'Hôm qua',
      earlier: 'Trước đó',
    },
    time: {
      received: 'Nhận {{time}}',
      closed: 'Kết thúc {{time}}',
    },
    selection: {
      select: 'Chọn “{{name}}”',
      lockedTask:
        'Không thể chọn “{{name}}”: đang chọn {{type}} và chỉ có thể chọn cùng lúc các tác vụ cùng loại',
      otherType:
        'Đang chọn {{type}}; chỉ có thể chọn cùng lúc các tác vụ cùng loại',
      unsupportedTask: '“{{name}}” không có thao tác hàng loạt',
      unsupported: 'Tác vụ loại này được xử lý từng mục một',
    },
    bulk: {
      label: 'Thao tác hàng loạt',
      selected: 'Đã chọn {{count}}',
      clear: 'Bỏ chọn',
      cancel: 'Hủy',
      skipped:
        '{{count}} tác vụ khác đã chọn không hỗ trợ thao tác này và sẽ giữ nguyên.',
    },
    empty: {
      pending: {
        title: 'Đã xử lý hết',
        description: 'Không có việc nào ở đây đang chờ bạn.',
      },
      closed: {
        title: 'Chưa có việc nào hoàn thành',
        description:
          'Các tác vụ bạn đã hoàn thành hoặc đã bị hủy sẽ xuất hiện ở đây.',
      },
      all: {
        title: 'Không có tác vụ',
        description:
          'Tác vụ loại này sẽ xuất hiện ở đây khi được chuyển đến bạn.',
      },
      showAll: 'Hiện tất cả',
    },
    loading: 'Đang tải tác vụ',
    pagination: {
      label: 'Trang',
      summary: 'Trang {{page}}/{{pages}}, {{total}} tác vụ',
      previous: 'Trước',
      next: 'Tiếp',
    },
  },
};

export default viVN;
