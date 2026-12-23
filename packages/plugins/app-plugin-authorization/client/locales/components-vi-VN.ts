import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Đóng',
    done: 'Xong',
  },
  dataTable: {
    noResults: 'Không có kết quả',
    sortAscending: 'Tăng dần',
    sortDescending: 'Giảm dần',
    sort: 'Sắp xếp',
    sortBy: 'Sắp xếp theo',
    filters: 'Bộ lọc',
    filtersApplied: 'Bộ lọc ({{count}})',
    selectPage: 'Chọn tất cả trên trang này',
    hideColumn: 'Ẩn',
    view: 'Hiển thị',
    toggleColumns: 'Ẩn hoặc hiện cột',
    selectedCount: 'Đã chọn {{selected}}/{{total}} dòng',
    rowsPerPage: 'Số dòng mỗi trang',
    pageOf: 'Trang {{page}}/{{pageCount}}',
    firstPage: 'Đến trang đầu',
    previousPage: 'Đến trang trước',
    nextPage: 'Đến trang sau',
    lastPage: 'Đến trang cuối',
  },
  formFeedback: {
    required: 'Hãy điền vào trường này.',
    invalidValue: 'Hãy kiểm tra giá trị này.',
    field: 'Giá trị này không được chấp nhận. Hãy kiểm tra và thử lại.',
    invalid: 'Hãy kiểm tra các trường được đánh dấu rồi thử lại.',
    failed: 'Không lưu được. Nội dung bạn nhập vẫn được giữ. Hãy thử lại.',
    network:
      'Không kết nối được. Hãy kiểm tra kết nối và thử lại. Nội dung bạn nhập vẫn được giữ.',
    denied:
      'Quyền hiện tại của bạn không cho phép gửi biểu mẫu này. Nội dung bạn nhập vẫn được giữ.',
  },
  listFeedback: {
    loading: 'Đang tải',
    empty: 'Chưa có dữ liệu',
    noResults: 'Không có kết quả',
    forbidden: 'Không có quyền truy cập',
    unauthenticated: 'Phiên đăng nhập đã hết hạn',
    failed: 'Không tải được danh sách',
    refreshFailed: 'Không làm mới được; đang hiển thị dữ liệu trước đó',
    retry: 'Thử lại',
    retrying: 'Đang thử lại…',
    clear: 'Xóa bộ lọc',
    signIn: 'Đăng nhập',
  },
  status: {
    loading: 'Đang tải',
    refreshing: 'Đang làm mới',
  },
  pendingFeedback: {
    working: 'Đang xử lý…',
    longWait: 'Quá trình này lâu hơn bình thường. Bạn có thể tiếp tục chờ.',
  },
};

export default components;
