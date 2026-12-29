import type { UserSyncClientLocale } from './en-US.js';

const viVN: UserSyncClientLocale = {
  title: 'Đồng bộ người dùng',
  description: 'Đồng bộ người dùng và phòng ban từ thư mục bên ngoài.',
  permission: {
    title: 'Đồng bộ người dùng',
    manage: 'Quản lý đồng bộ người dùng',
    manageDescription:
      'Có thể tạo và liên kết tài khoản, thay đổi mọi phòng ban.',
  },
  sources: {
    add: 'Thêm nguồn',
    list: 'Nguồn đồng bộ',
    total: 'Tổng: {{count}}',
    columns: {
      name: 'Nguồn',
      type: 'Loại nguồn',
      mode: 'Cách kết nối',
      scope: 'Nội dung đồng bộ',
      result: 'Kết quả',
      lastRun: 'Lần đồng bộ gần nhất',
    },
    never: 'Chưa đồng bộ',
    syncing: 'Đang đồng bộ',
    writing: 'Nguồn này đang được đồng bộ. Hãy thử lại khi hoàn tất.',
    moreOf: 'Thao tác với {{name}}',
    readOnly:
      'Ứng dụng này không thể lưu cài đặt nên không thể thêm, sửa hoặc xóa nguồn tại đây.',
    readOnlyShort: 'Ứng dụng này không thể lưu cài đặt.',
    emptyTitle: 'Chưa có nguồn đồng bộ',
    emptyDescription:
      'Thêm nguồn để đồng bộ người dùng và phòng ban của nguồn đó.',
  },
  empty: {
    title: 'Không có nguồn đồng bộ khả dụng',
    description:
      'Trước tiên hãy bật một plugin hỗ trợ đồng bộ người dùng, ví dụ plugin LDAP.',
    plugins: 'Đến trang plugin',
    docs: 'Xem tài liệu',
  },
  mode: {
    authenticator: 'Liên kết phương thức đăng nhập sẵn có',
    authenticatorHint:
      'Dùng lại cài đặt kết nối trong phần Xác thực. Người dùng đã đồng bộ có thể đăng nhập bằng phương thức này.',
    standalone: 'Cấu hình riêng',
    standaloneHint:
      'Dùng cài đặt kết nối riêng. Chỉ đồng bộ người dùng và phòng ban, không gắn với phương thức đăng nhập.',
    recommended: 'Khuyên dùng',
    linkedTo: 'Phương thức đăng nhập - {{name}}',
  },
  scope: {
    both: 'Người dùng và phòng ban',
    users: 'Chỉ người dùng',
    departments: 'Chỉ phòng ban',
  },
  result: {
    success: 'Thành công',
    partial: 'Thành công một phần',
    failed: 'Thất bại',
  },
  problem: {
    of: 'Vấn đề của {{name}}',
    pluginDisabled: 'Plugin của nguồn đồng bộ chưa được bật',
    authenticatorMissing: 'Phương thức đăng nhập đã bị gỡ bỏ',
    parentMissing: 'Phòng ban cấp trên đã bị xóa. Hãy chọn lại trong cài đặt.',
    departmentPluginOff:
      'Plugin phòng ban chưa được bật. Bạn có thể tắt "Đồng bộ phòng ban" trong cài đặt.',
    departmentPluginOffOnly: 'Plugin phòng ban chưa được bật',
  },
  form: {
    addTitle: 'Thêm nguồn đồng bộ',
    editTitle: 'Sửa nguồn đồng bộ',
    connection: 'Nguồn và kết nối',
    scope: 'Phạm vi',
    name: 'Tên nguồn',
    type: 'Loại nguồn',
    typeFixed: 'Không thể đổi loại nguồn sau khi đã thêm.',
    mode: 'Cách kết nối',
    authenticator: 'Phương thức đăng nhập',
    choose: 'Chọn',
    chooseAuthenticator: 'Chọn phương thức đăng nhập',
    disabledOption: '{{label}} (đã tắt)',
    manageAuthenticator: 'Quản lý kết nối trong Xác thực',
    goToAuth: 'Đến phần Xác thực',
    noAuthenticator:
      'Không có phương thức đăng nhập khả dụng. Hãy thêm trong phần Xác thực rồi quay lại đây.',
    identityLocked: 'Đã ghi dữ liệu nên không thể thay đổi mục này.',
    secretKept: 'Đã đặt. Để trống để giữ nguyên.',
    secretDefault:
      'Phương thức đăng nhập có giá trị này nhưng không thể hiển thị. Hãy nhập tại đây.',
    onePerLine: 'Mỗi dòng một mục.',
    connectionFormFailed: 'Không thể tải biểu mẫu kết nối.',
    users: 'Đồng bộ người dùng',
    linkByUsername: 'Liên kết theo tên đăng nhập',
    linkByUsernameHint:
      'Tự động liên kết tài khoản sẵn có khi cả tên đăng nhập và họ tên trùng khớp; nếu không, bạn xác nhận trước khi đồng bộ.',
    linkByEmail: 'Liên kết theo email',
    linkByEmailHint:
      'Tự động liên kết tài khoản sẵn có khi cả email và họ tên trùng khớp; nếu không, bạn xác nhận trước khi đồng bộ.',
    createAccounts: 'Tạo tài khoản cho người dùng mới',
    createAccountsHint: 'Khi tắt, chỉ cập nhật các tài khoản sẵn có.',
    createAccountsLocked: 'Luôn bật khi cả hai cách liên kết đều tắt.',
    departments: 'Đồng bộ phòng ban',
    departmentsUnavailable:
      'Không thể đồng bộ phòng ban vì plugin phòng ban chưa được bật.',
    parent: 'Phòng ban cấp trên',
    parentHint: 'Nếu không chọn, các phòng ban đã đồng bộ nằm ở cấp cao nhất.',
    createDepartment: 'Tạo phòng ban',
    createDepartmentHint:
      'Khi bật, lần đồng bộ đầu tiên sẽ tạo phòng ban này dưới phòng ban cấp trên và đặt các phòng ban của nguồn bên dưới.',
    createDepartmentNeedsParent: 'Trước tiên hãy chọn phòng ban cấp trên.',
    departmentName: 'Tên phòng ban',
    save: 'Lưu',
    saving: 'Đang lưu',
    saved: 'Đã lưu "{{name}}"',
    added: 'Đã thêm "{{name}}"',
    loadFailed: 'Không thể tải cài đặt.',
    pluginDisabled:
      'Plugin của nguồn đồng bộ chưa được bật nên không thể xem hoặc thay đổi cài đặt. Cài đặt sẽ có hiệu lực trở lại sau khi bật.',
  },
  test: {
    action: 'Kiểm tra kết nối',
    running: 'Đang kiểm tra',
    succeeded: 'Kết nối thành công',
  },
  parent: {
    title: 'Chọn phòng ban cấp trên',
    choose: 'Chọn phòng ban cấp trên',
    clear: 'Bỏ chọn phòng ban cấp trên',
    missing: 'Phòng ban đã xóa',
    search: 'Tìm phòng ban',
    noMatch: 'Không có phòng ban phù hợp',
    empty: 'Chưa có phòng ban',
    failed: 'Không thể tải phòng ban.',
    expand: 'Mở rộng {{name}}',
    collapse: 'Thu gọn {{name}}',
    syncedBySource:
      'Do nguồn này đồng bộ nên không thể làm phòng ban cấp trên.',
  },
  validation: {
    required: 'Hãy nhập {{label}}.',
    nothingToSync: 'Hãy bật "Đồng bộ người dùng" hoặc "Đồng bộ phòng ban".',
  },
  delete: {
    title: 'Xóa "{{name}}"?',
    description:
      'Chỉ xóa cài đặt và liên kết. Người dùng, phòng ban đã đồng bộ và lịch sử vẫn được giữ lại.',
    done: 'Đã xóa "{{name}}"',
  },
  errors: {
    failed: 'Đã xảy ra lỗi. Hãy thử lại.',
    denied: 'Bạn không có quyền quản lý đồng bộ người dùng.',
    invalid: 'Một số cài đặt không hợp lệ. Hãy kiểm tra rồi thử lại.',
  },
  actions: {
    close: 'Đóng',
    done: 'Xong',
  },
  common: {
    actions: 'Thao tác',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    delete: 'Xóa',
    discard: 'Bỏ',
    discardConfirm: 'Bỏ các thay đổi chưa lưu?',
    discardHint: 'Các thay đổi chưa lưu sẽ bị mất.',
    edit: 'Sửa',
    loading: 'Đang tải',
    refresh: 'Làm mới',
    view: 'Xem',
  },
  dataTable: {
    filters: 'Bộ lọc',
    filtersApplied: 'Bộ lọc ({{count}})',
    firstPage: 'Đến trang đầu',
    hideColumn: 'Ẩn',
    lastPage: 'Đến trang cuối',
    nextPage: 'Đến trang sau',
    pageOf: 'Trang {{page}} / {{pageCount}}',
    previousPage: 'Đến trang trước',
    rowsPerPage: 'Số hàng mỗi trang',
    selectPage: 'Chọn tất cả trên trang này',
    selectedCount: 'Đã chọn {{selected}} / {{total}} hàng.',
    sort: 'Sắp xếp',
    sortAscending: 'Tăng dần',
    sortBy: 'Sắp xếp theo',
    sortDefault: 'Thứ tự mặc định',
    sortDescending: 'Giảm dần',
  },
  listFeedback: {
    clear: 'Xóa bộ lọc',
    forbidden: 'Bị từ chối truy cập',
    unauthenticated: 'Phiên đã hết hạn',
    listChanged: 'Danh sách đã thay đổi. Vui lòng thử lại.',
    loading: 'Đang tải',
    refreshFailed: 'Làm mới thất bại; đang hiển thị dữ liệu cũ',
    retry: 'Thử lại',
    retrying: 'Đang thử lại…',
    signIn: 'Đăng nhập',
  },
  pendingFeedback: {
    longWait: 'Việc này đang lâu hơn bình thường. Bạn có thể tiếp tục chờ.',
    working: 'Đang xử lý…',
  },
  routeOverlay: {
    close: 'Đóng',
  },
  status: {
    loading: 'Đang tải',
    refreshing: 'Đang làm mới',
  },
};

export default viVN;
