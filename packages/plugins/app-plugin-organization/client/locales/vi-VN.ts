import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const viVN: OrganizationClientResource = {
  recordAccess: accessLabels['vi-VN'],
  permissions: {
    organization: 'Tổ chức',
    actions: {
      read: 'Xem phòng ban và thành viên',
      manage: 'Quản lý phòng ban và thành viên',
    },
  },
  navigation: {
    organization: 'Tổ chức',
    departments: 'Phòng ban',
    members: 'Thành viên',
  },
  actions: {
    loading: 'Đang tải',
    close: 'Đóng',
    cancel: 'Hủy',
    retry: 'Thử lại',
    create: 'Tạo',
    save: 'Lưu',
    delete: 'Xóa',
    rename: 'Đổi tên',
    createRoot: 'Tạo phòng ban gốc',
    createChild: 'Thêm phòng ban con',
  },
  tree: {
    check: 'Chọn {{name}}',
    title: 'Phòng ban',
    expand: 'Mở rộng {{name}}',
    collapse: 'Thu gọn {{name}}',
    dropHint: 'Thả để chuyển {{name}} vào {{target}}.',
    dragHint: 'Kéo một phòng ban thả vào phòng ban khác để chuyển nó vào đó.',
  },
  departments: {
    title: 'Phòng ban',
    description:
      'Xây dựng cây phòng ban. Thêm người vào phòng ban trên trang Thành viên.',
    search: 'Tìm phòng ban',
    empty: {
      title: 'Bắt đầu xây dựng cơ cấu tổ chức',
      description:
        'Hãy tạo phòng ban gốc. Sau đó bạn có thể thêm phòng ban cấp dưới, sắp xếp thành viên và chỉ định người phụ trách.',
      readOnly:
        'Cơ cấu tổ chức chưa được thiết lập. Hãy liên hệ quản trị viên có quyền quản lý tổ chức để tạo.',
    },
    createChild: 'Thêm phòng ban con',
    createChildDescription: 'Phòng ban mới sẽ nằm dưới {{parent}}.',
    rename: 'Đổi tên phòng ban',
    deleteTitle: 'Xóa {{name}}?',
    deleteDescription: 'Phòng ban sẽ bị xóa vĩnh viễn.',
  },
  setup: {
    label: 'Thiết lập tổ chức',
    members:
      'Cơ cấu tổ chức chưa được thiết lập. Hãy tạo phòng ban để sắp xếp thành viên.',
    action: 'Đi tới Phòng ban',
  },
  details: {
    title: 'Chi tiết phòng ban',
    memberCount:
      '{{direct}} trong phòng ban này · {{total}} tính cả phòng ban con',
    separator: ', ',
    viewMembers: 'Xem thành viên',
    viewMembersOf: 'Xem thành viên của {{name}}',
  },
  fields: {
    name: 'Tên',
    parent: 'Phòng ban cấp trên',
    head: 'Trưởng phòng ban',
    members: 'Thành viên',
    children: 'Phòng ban con',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'Phòng ban gốc đại diện cho toàn tổ chức và không thể xóa.',
      HAS_CHILDREN:
        'Phòng ban này có phòng ban con. Hãy di chuyển hoặc xóa chúng trước khi xóa phòng ban này.',
      HAS_MEMBERS:
        'Phòng ban này có thành viên. Hãy gỡ họ trên trang Thành viên trước khi xóa phòng ban này.',
      HAS_DELETED_ACCOUNTS:
        'Phòng ban này vẫn còn phân công của các tài khoản đã bị xóa nên không thể xóa.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'Không thể di chuyển phòng ban gốc.',
      INVALID_PARENT:
        'Không thể chuyển một phòng ban vào chính nó hoặc vào một phòng ban con của nó.',
      DEPARTMENT_NAME_TAKEN: 'Nơi đến đã có một phòng ban con trùng tên.',
      SAME_PARENT: 'Phòng ban đã ở vị trí đó.',
    },
  },
  toasts: {
    created: 'Đã tạo {{name}}',
    renamed: 'Đã đổi tên thành {{name}}',
    moved: 'Đã chuyển {{name}} vào {{parent}}',
    deleted: 'Đã xóa {{name}}',
    added: 'Đã thêm {{added}} vào {{department}}',
    addedSkipped:
      'Đã thêm {{added}} vào {{department}}; {{skipped}} đã thuộc phòng ban này',
    departmentsSaved: 'Đã lưu phòng ban của {{name}}',
    transferred:
      'Đã đổi phòng ban chính của {{count}} người; bỏ qua {{skipped}}',
    versioned: '{{title}} · phiên bản tổ chức {{version}}',
  },
  search: {
    noDepartments: 'Không có phòng ban phù hợp.',
    empty: 'Không có phòng ban hoặc người phù hợp.',
    departments: 'Phòng ban',
    people: 'Người',
    noDepartment: 'Không thuộc phòng ban nào',
  },
  members: {
    title: 'Thành viên',
    description:
      'Xem tất cả mọi người, chọn phòng ban, phòng ban chính và trưởng phòng ban cho từng người, và thêm người vào phòng ban.',
    search: 'Tìm phòng ban, họ tên hoặc tên đăng nhập',
    personTitle: '{{name}} trong tổ chức',
    clearPerson: 'Xóa',
    refreshing:
      'Đang làm mới danh sách sau khi lưu. Có thể chọn và đổi phòng ban sau khi tải xong.',
    refreshFailed:
      'Không thể tải lại các phòng ban đã lưu. Hãy thử lại trước khi thay đổi.',
    add: 'Thêm thành viên',
    addTitle: 'Thêm thành viên vào “{{name}}”',
    addDescription:
      'Chọn người để thêm vào {{name}}. Những người đã thuộc phòng ban sẽ được bỏ qua.',
    searchPeople: 'Tìm theo tên, tên đăng nhập hoặc email',
    people: 'Người',
    chosen: 'Người đã chọn',
    unchoose: 'Bỏ {{name}} khỏi danh sách đã chọn',
    noPeople: 'Không có người phù hợp.',
    alreadyMember: 'Đã ở trong phòng ban này',
    addSubmit: 'Thêm ({{count}})',
    empty: {
      title: 'Không có thành viên',
      description: 'Chưa có ai ở đây.',
      readOnly: 'Chưa có ai thuộc phòng ban này.',
    },
    includeDescendants: 'Bao gồm phòng ban con',
    headBadge: 'Trưởng',
    total: 'Tổng: {{count}}',
    allPeople: 'Tất cả mọi người',
    unassigned: 'Chưa có phòng ban',
    tabs: {
      all: 'Tất cả',
      own: 'Chỉ phòng ban này',
    },
    scope: 'Hiển thị',
    searchTitle: 'Tìm “{{q}}”',
    picked: 'Đã chọn {{count}}',
    clearPicked: 'Bỏ chọn',
    pick: 'Chọn {{name}}',
    pickPage: 'Chọn tất cả trên trang này',
    moreHint:
      'Đang hiển thị {{count}} người đầu tiên trong {{total}} người. Hãy tìm kiếm để thu hẹp danh sách.',
    joinsMain: '{{name}}: tham gia làm phòng ban chính',
    joinsOther:
      '{{name}}: tham gia làm phòng ban khác; phòng ban chính không đổi',
  },
  columns: {
    name: 'Tên',
    username: 'Tên đăng nhập',
    actions: 'Thao tác',
    mainDepartment: 'Phòng ban chính',
    otherDepartments: 'Phòng ban khác',
  },
  pagination: {
    previous: 'Trang trước',
    next: 'Trang sau',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Đã xảy ra lỗi. Vui lòng thử lại.',
    AUTHORIZATION_DENIED: 'Bạn không có quyền thực hiện thao tác này.',
    DEPARTMENT_NOT_FOUND:
      'Phòng ban không còn tồn tại. Hãy làm mới để xem danh sách phòng ban mới nhất.',
    ROOT_DEPARTMENT_EXISTS: 'Tổ chức đã có phòng ban gốc.',
    ROOT_DEPARTMENT_LOCKED: 'Không thể di chuyển hoặc xóa phòng ban gốc.',
    DEPARTMENT_NAME_TAKEN: 'Đã có phòng ban khác cùng cấp trên mang tên này.',
    INVALID_PARENT:
      'Không thể chuyển một phòng ban vào chính nó hoặc vào một phòng ban con của nó.',
    INVALID_DEPARTMENT_NAME: 'Nhập tên dài từ 1 đến 100 ký tự.',
    DEPARTMENT_NOT_EMPTY:
      'Hãy gỡ các thành viên và phòng ban con trước khi xóa phòng ban này.',
    HEAD_POSITION_MISSING: 'Phòng ban này không thể có trưởng phòng ban.',
    MEMBER_POSITION_MISSING: 'Không thể thêm người vào phòng ban này.',
    NOT_A_MEMBER: 'Người này không còn thuộc phòng ban.',
    USER_NOT_FOUND:
      'Một tài khoản đã chọn không còn tồn tại hoặc không thể tham gia phòng ban.',
    ORGANIZATION_BUSY:
      'Người khác đang thay đổi tổ chức. Vui lòng thử lại sau giây lát.',
    PRIMARY_REQUIRED: 'Hãy chọn đúng một phòng ban chính.',
    VALIDATION_FAILED: 'Thay đổi vi phạm quy tắc của tổ chức:',
  },
  changes: {
    after: 'Sau khi lưu:',
    chooseDepartment: 'Chọn phòng ban…',
    noDepartmentMatches: 'Không có phòng ban phù hợp',
    edit: 'Điều chỉnh phòng ban',
    editFor: 'Điều chỉnh phòng ban của {{name}}',
    editTitle: 'Phòng ban của {{name}}',
    editAccount: 'Tài khoản: {{account}}',
    editDescription:
      'Một người có thể thuộc nhiều phòng ban và phải chọn một phòng ban chính. Gỡ bỏ một phòng ban không xóa tài khoản của người đó.',
    departmentRow: 'Phòng ban {{index}}',
    head: 'Trưởng phòng ban',
    main: 'Phòng ban chính',
    remove: 'Gỡ bỏ',
    removeRow: 'Gỡ phòng ban {{index}}',
    addRow: 'Thêm phòng ban',
    noRows: 'Không có phòng ban. Khi lưu, người này sẽ rời mọi phòng ban.',
    missingDepartment: 'Có một dòng chưa chọn phòng ban.',
    missingMain: 'Chưa có phòng ban chính: hãy chọn một ở cột Phòng ban chính.',
    nothing: 'Chưa có thay đổi nào.',
    batchTitle: 'Điều chỉnh phòng ban hàng loạt',
    batchDescription:
      'Đổi phòng ban chính của {{count}} người đã chọn sang cùng một phòng ban.',
    newMain: 'Phòng ban chính mới',
    previousMain: 'Phòng ban chính trước đây',
    previous: {
      end: 'Gỡ bỏ',
      keep: 'Giữ làm phòng ban khác',
    },
  },
  business: {
    departments: 'Phòng ban',
    allDepartments: 'Tất cả phòng ban',
    search: 'Tìm phòng ban',
    expand: 'Mở rộng {{name}}',
    collapse: 'Thu gọn {{name}}',
    expandAll: 'Mở rộng tất cả',
    collapseAll: 'Thu gọn tất cả',
    includeDescendants: 'Bao gồm phòng ban cấp dưới',
    clear: 'Xóa',
    clearSelection: 'Bỏ chọn',
    selectedCount: 'Đã chọn: {{n}}',
    loading: 'Đang tải phòng ban…',
    empty: 'Không có phòng ban khả dụng',
    noMatches: 'Không có phòng ban phù hợp',
    failed: 'Không thể tải phòng ban.',
    busy: 'Tổ chức đang thay đổi. Hãy thử lại.',
    forbidden: 'Bạn không có quyền truy cập các phòng ban này.',
    signedOut: 'Hãy đăng nhập lại để tải phòng ban.',
    retry: 'Thử lại',
    loadMore: 'Tải thêm ({{shown}} / {{total}})',
    placeholder: 'Chọn phòng ban',
    placeholderMultiple: 'Chọn các phòng ban',
    primary: 'Chính',
    revoked: 'Đã giải thể',
    unavailable: 'Phòng ban không khả dụng',
  },
};

export default viVN;
