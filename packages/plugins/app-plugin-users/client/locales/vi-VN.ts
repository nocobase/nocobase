import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  actions: {
    close: 'Đóng',
  },
  dataTable: {
    filters: 'Bộ lọc',
    filtersApplied: 'Bộ lọc · {{count}}',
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
    sortDescending: 'Giảm dần',
    toggleColumns: 'Ẩn/hiện cột',
    view: 'Hiển thị',
  },
  formFeedback: {
    denied:
      'Bạn không thể gửi biểu mẫu này với quyền truy cập hiện tại. Dữ liệu bạn nhập đã được giữ lại.',
    failed: 'Không thể lưu. Dữ liệu bạn nhập đã được giữ lại. Hãy thử lại.',
    field: 'Giá trị này bị từ chối. Hãy kiểm tra và thử lại.',
    invalid: 'Hãy kiểm tra các trường được đánh dấu rồi thử lại.',
    network:
      'Không thể kết nối. Hãy kiểm tra kết nối rồi thử lại. Dữ liệu bạn nhập đã được giữ lại.',
  },
  listFeedback: {
    clear: 'Xóa bộ lọc',
    loading: 'Đang tải',
    refreshFailed: 'Làm mới thất bại; đang hiển thị dữ liệu cũ',
    retry: 'Thử lại',
    retrying: 'Đang thử lại…',
    signIn: 'Đăng nhập',
    empty: 'Chưa có dữ liệu',
    noResults: 'Không có kết quả',
    forbidden: 'Bị từ chối truy cập',
    unauthenticated: 'Phiên đã hết hạn',
    failed: 'Không thể tải danh sách',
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
  management: {
    actions: 'Thao tác',
    actionsFor: 'Thao tác cho {{name}}',
    all: 'Tất cả trạng thái',
    allRoles: 'Tất cả vai trò',
    assignedRoles: 'Vai trò được gán',
    backToSource: 'Quay lại trang trước',
    cancel: 'Hủy',
    clear: 'Xóa bộ lọc',
    confirm: 'Xác nhận',
    conflict:
      'Yêu cầu xung đột với dữ liệu hiện tại. Hãy xem bản ghi mới nhất trước khi thử lại.',
    create: 'Tạo',
    created: 'Đã tạo người dùng "{{name}}"',
    denied: 'Bạn không có quyền truy cập. Hãy liên hệ quản trị viên.',
    disable: 'Vô hiệu hóa',
    disableHint:
      'Người dùng này sẽ không thể đăng nhập và các phiên hiện có sẽ kết thúc.',
    disableTitle: 'Vô hiệu hóa người dùng "{{name}}"?',
    disabled: 'Đã vô hiệu hóa',
    discardHint: 'Các thay đổi chưa lưu sẽ bị mất.',
    discardTitle: 'Hủy bỏ thay đổi?',
    editUser: 'Sửa người dùng',
    email: 'Email',
    enable: 'Kích hoạt',
    enableHint: 'Người dùng này sẽ có thể đăng nhập lại.',
    enableTitle: 'Kích hoạt người dùng "{{name}}"?',
    enabled: 'Đã kích hoạt',
    failed: 'Không thể hoàn tất yêu cầu. Hãy thử lại.',
    identityConflict: 'Email hoặc tên đăng nhập này đã được sử dụng.',
    invalidEmail: 'Nhập địa chỉ email hợp lệ',
    invalidRequest:
      'Một số giá trị không hợp lệ. Hãy kiểm tra dữ liệu nhập hoặc bộ lọc rồi thử lại.',
    listChanged: 'Danh sách đã thay đổi. Vui lòng thử lại.',
    loading: 'Đang tải',
    missing: 'Bản ghi này không tồn tại hoặc đã bị xóa.',
    name: 'Tên',
    newUser: 'Người dùng mới',
    noAssignedRoles: 'Chưa gán vai trò',
    noRoleAccess:
      'Người dùng này vẫn có thể đăng nhập và dùng các chức năng cơ bản của tài khoản. Vai trò không cấp quyền truy cập nghiệp vụ nào.',
    noRolesFound: 'Không tìm thấy vai trò.',
    password: 'Mật khẩu ban đầu',
    passwordPolicy: 'Mật khẩu không đáp ứng chính sách mật khẩu hiện tại.',
    required: 'Hãy nhập giá trị cho trường này',
    retry: 'Thử lại',
    revokeHint: 'Người dùng này sẽ cần đăng nhập lại.',
    revokeRoleHint:
      'Quyền truy cập do các vai trò được liệt kê cấp sẽ bị gỡ bỏ.',
    revokeRoleTitle: 'Thu hồi vai trò của "{{name}}"?',
    revokeSessions: 'Thu hồi phiên',
    revokeTitle: 'Thu hồi các phiên của "{{name}}"?',
    roleFilter: 'Lọc theo vai trò',
    roleFilterIncomplete:
      'Hãy chọn cả phạm vi vai trò và vai trò, hoặc xóa bộ lọc.',
    save: 'Lưu',
    saved: 'Đã lưu "{{name}}"',
    saving: 'Đang lưu…',
    searchRoles: 'Tìm vai trò',
    selectRoles: 'Chọn vai trò',
    sessionEnded: 'Phiên của bạn đã kết thúc. Hãy đăng nhập lại.',
    signInAgain: 'Đăng nhập lại',
    status: 'Trạng thái',
    total_one: '{{count}} người dùng',
    total_other: '{{count}} người dùng',
    userActionSaved: {
      disable: 'Đã vô hiệu hóa người dùng "{{name}}"',
      enable: 'Đã kích hoạt người dùng "{{name}}"',
      revokeSessions: 'Đã thu hồi các phiên đang hoạt động của "{{name}}"',
    },
    userSearch: 'Tìm theo tên, tên đăng nhập hoặc email',
    username: 'Tên đăng nhập',
    users: 'Người dùng',
    usersDescription:
      'Quản lý tài khoản, quyền truy cập và các phiên đang hoạt động.',
  },
  humanOnly: {
    manageAccounts:
      'Chỉ con người mới quản lý tài khoản: không khóa API nào được làm việc này.',
  },
  page: {
    roles: 'Vai trò',
    loading: 'Đang tải',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Người dùng',
      category: 'Tài khoản',
      name: 'Lời mời người dùng',
      trigger:
        'Quản trị viên mời ai đó, hoặc gửi lại lời mời, với tùy chọn email được chọn.',
      recipients: 'Người được mời, tại địa chỉ email đã nhập cho họ.',
      businessRule:
        'Được gửi mỗi khi tạo hoặc gửi lại lời mời với tùy chọn email được chọn. Không có công tắc riêng để tắt.',
      languagePolicy:
        'Được viết bằng một ngôn ngữ, chọn khi mời: mặc định là ngôn ngữ giao diện của người mời, trừ khi chọn ngôn ngữ khác. Gửi lại vẫn giữ ngôn ngữ đó. Nếu ngôn ngữ đó chưa có nội dung email, email dùng ngôn ngữ mặc định của ứng dụng và tiếng Anh.',
      channel: 'Người gửi email mời',
      variables: {
        app: 'Tên ứng dụng',
        inviter: 'Tên người đã gửi lời mời',
        items: 'Vai trò hoặc quyền truy cập mà lời mời cấp',
        date: 'Thời điểm lời mời hết hạn, theo ngôn ngữ của email và theo giờ UTC',
        url: 'Liên kết để chấp nhận lời mời; bản xem trước dùng liên kết giả',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    types: {
      users: 'Người dùng cụ thể',
      role: 'Người dùng có vai trò',
    },
    conditions: 'Điều kiện',
    conditionLabel: 'Điều kiện {{position}}: {{title}}',
    empty:
      'Chưa có điều kiện nào. Thêm một điều kiện để chọn những ai được bao gồm.',
    addCondition: 'Thêm điều kiện',
    or: 'hoặc',
    anyCondition:
      'Bất kỳ ai khớp với một điều kiện bất kỳ đều được chọn; người khớp nhiều điều kiện chỉ được tính một lần.',
    moveUp: 'Di chuyển {{label}} lên',
    moveDown: 'Di chuyển {{label}} xuống',
    remove: 'Xóa {{label}}',
    unknownType:
      'Loại điều kiện “{{type}}” không có trong ứng dụng này. Hãy xóa nó hoặc cài plugin cung cấp loại này.',
    preview: 'Xem trước người dùng',
    previewing: 'Đang xem trước…',
    previewResult: 'Kết quả xem trước',
    previewRefused:
      'Không thể phân giải một điều kiện. Hãy sửa điều kiện được đánh dấu rồi xem trước lại.',
    resolvedCount_one: '{{count}} người dùng',
    resolvedCount_other: '{{count}} người dùng',
    andMore_one: 'và {{count}} người khác',
    andMore_other: 'và {{count}} người khác',
    searchUsers: 'Tìm người dùng theo tên',
    searchUsersFor: 'Tìm người dùng cho {{label}}',
    unavailableUser: 'Người dùng không khả dụng',
    loading: 'Đang tải…',
    searching: 'Đang tìm kiếm…',
    loadMore: 'Tải thêm ({{shown}} / {{total}})',
    noUsersFound: 'Không tìm thấy người dùng',
    loadUsersFailed: 'Không thể tải người dùng.',
    searchRoles: 'Tìm vai trò',
    searchRolesFor: 'Tìm vai trò cho {{label}}',
    roleScopeFor: 'Loại vai trò cho {{label}}',
    multipleRoles: 'Nhiều vai trò',
    noRolesFound: 'Không tìm thấy vai trò',
    loadRolesFailed: 'Không thể tải vai trò.',
    missingRole: 'Vai trò đã xóa: {{role}}',
    missingRoleScope: 'Loại vai trò “{{scope}}” không còn tồn tại.',
    invalidCondition:
      'Thiết lập đã lưu của điều kiện này không hợp lệ. Hãy đặt lại hoặc xóa nó.',
    resetCondition: 'Đặt lại điều kiện',
    errors: {
      incomplete: 'Hãy hoàn thành hoặc xóa điều kiện này.',
      typeNotFound: 'Máy chủ không có loại điều kiện này.',
      subjectRequired:
        'Điều kiện này phụ thuộc vào người bắt đầu công việc và không có người nào để xem trước.',
      referenceNotFound:
        'Thứ mà điều kiện này tham chiếu không còn tồn tại, chẳng hạn vai trò đã bị xóa. Hãy cập nhật hoặc xóa điều kiện.',
      invalidParams: 'Điều kiện này chưa đầy đủ hoặc không hợp lệ.',
      previewFailed: 'Không thể xem trước người dùng. Hãy thử lại.',
    },
  },
  accept: {
    title: 'Chấp nhận lời mời',
    language: 'Ngôn ngữ',
    description: '{{inviter}} đã mời bạn.',
    summary: 'Bạn cũng sẽ tham gia: {{items}}',
    loading: 'Đang tải lời mời…',
    email: 'Email',
    name: 'Tên',
    username: 'Tên người dùng (không bắt buộc)',
    usernameHint: 'Bạn có thể dùng tên người dùng này để đăng nhập.',
    password: 'Mật khẩu',
    nameRequired: 'Nhập tên của bạn.',
    passwordTooShort: 'Mật khẩu cần ít nhất ký tự {{min}}.',
    submit: 'Tạo tài khoản và tham gia',
    join: 'Chấp nhận lời mời',
    submitting: 'Tham gia…',
    signedIn:
      'Bạn đã đăng nhập với tên {{name}}. Đăng xuất để chấp nhận lời mời này bằng tài khoản mới.',
    signOut: 'Đăng xuất',
    signOutFailed: 'Không thể đăng xuất.',
    existingAccount:
      'Địa chỉ này đã có tài khoản. Đăng nhập bằng nó để tiếp tục.',
    alreadyHaveAccount: 'Đã có tài khoản? Đăng nhập',
    goToLogin: 'Vào đăng nhập',
    errors: {
      notFound: 'Liên kết lời mời này không hợp lệ.',
      expired: 'Lời mời này đã hết hạn. Yêu cầu một cái mới.',
      accepted: 'Lời mời này đã được chấp nhận.',
      revoked: 'Lời mời này đã bị thu hồi.',
      password: 'Mật khẩu không đáp ứng yêu cầu.',
      usernameConflict:
        'Tên này đã được dùng làm tên người dùng hoặc email. Hãy chọn tên khác.',
      accountConflict: 'Không thể tạo tài khoản có địa chỉ này.',
      failed: 'Đã xảy ra lỗi. Vui lòng thử lại.',
    },
  },
};

export default viVN;
