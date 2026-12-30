import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Tài khoản của tôi',
    myDepartment: 'Phòng ban của tôi',
    nonProtected: 'Tài khoản không được bảo vệ (trừ lãnh đạo)',
  },
  actions: {
    close: 'Đóng',
    done: 'Xong',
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
    sortDescending: 'Giảm dần',
    toggleColumns: 'Ẩn/hiện cột',
    view: 'Hiển thị',
  },
  formFeedback: {
    required: 'Hãy điền vào trường này.',
    invalidValue: 'Hãy kiểm tra giá trị này.',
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
    forbidden: 'Bị từ chối truy cập',
    unauthenticated: 'Phiên đã hết hạn',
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
    noMatch: 'Không có người dùng nào khớp với tìm kiếm hoặc bộ lọc.',
    loadFailed: 'Không thể tải người dùng',
    outcomeRetryRefused:
      'Lần thử lại lần lưu gần nhất đã bị từ chối vì lý do bên dưới, nên vẫn chưa biết lần lưu trước có thành công hay không. Hãy kiểm tra danh sách Người dùng trước. Nếu không có, hãy chọn “Chưa lưu, tiếp tục” để sửa biểu mẫu và lưu lại.',
    assignRoleRequired:
      'Tạo người dùng cũng đặt vai trò cho họ, nhưng bạn không có quyền gán vai trò. Hãy đề nghị quản trị viên cấp quyền đó.',
    createdAt: 'Ngày tạo',
    delete: 'Xóa',
    deleteHint:
      'Tài khoản sẽ bị xóa và không thể đăng nhập nữa. Không thể hoàn tác thao tác này.',
    deleteTitle: 'Xóa người dùng "{{name}}"?',
    edit: 'Sửa',
    hidePassword: 'Ẩn mật khẩu',
    moreRoles: '+{{count}}',
    newPassword: 'Mật khẩu mới',
    noRoleDefaultAccess:
      'Chưa chọn vai trò. Người dùng này vẫn có quyền truy cập mà mọi người dùng đã đăng nhập đều có.',
    passwordHint: 'Từ {{min}} đến {{max}} ký tự.',
    refresh: 'Làm mới',
    resetPassword: 'Đặt lại mật khẩu',
    resetPasswordRetry:
      'Lần thử trước chưa hoàn tất. Xác nhận để gửi lại cùng mật khẩu.',
    resetPasswordHint:
      'Đặt mật khẩu mới và chia sẻ an toàn với người dùng này. Mật khẩu hiện tại sẽ không còn dùng được.',
    resetPasswordTitle: 'Đặt lại mật khẩu của "{{name}}"?',
    showPassword: 'Hiện mật khẩu',
    errors: {
      roleScopeRequired: 'Hãy chọn vai trò cho từng phạm vi vai trò bắt buộc.',
      invalidRoleScopeValue:
        'Một trong các vai trò đã chọn không thể gán tại đây. Hãy tải lại trang và chọn lại.',
      roleScopeNotFound:
        'Một phạm vi vai trò không còn tồn tại. Hãy tải lại trang và thử lại.',
      deletionNotConfigured:
        'Ứng dụng này không hỗ trợ xóa người dùng. Hãy vô hiệu hóa tài khoản thay vào đó.',
      emailConflict: 'Email này đã được một tài khoản khác sử dụng.',
      invalidInvitation:
        'Không thể mời một hoặc nhiều địa chỉ. Hãy kiểm tra và thử lại.',
      invitationClosed:
        'Lời mời này đã được chấp nhận hoặc thu hồi. Hãy làm mới danh sách.',
      invitationLinkForbidden:
        'Chỉ người gửi lời mời mới lấy được liên kết. Hãy gửi lại qua email thay vào đó.',
      lastAssignment:
        'Đây là tài khoản cuối cùng giữ một vai trò luôn phải có người giữ. Hãy gán vai trò đó cho tài khoản khác trước.',
      precondition:
        'Không thể thực hiện thao tác này ở trạng thái hiện tại của tài khoản.',
      protectedRole: 'Vai trò này được bảo vệ, không thể gán hoặc gỡ ở đây.',
      selfDelete: 'Bạn không thể xóa tài khoản của chính mình.',
      serviceAccountPassword:
        'Tài khoản dịch vụ không có mật khẩu; nó chỉ truy cập bằng khóa API.',
      invalidUsername:
        'Tên đăng nhập này không đúng quy tắc: 3–30 ký tự, chỉ chữ cái Latinh không dấu, chữ số, dấu gạch dưới (_) và dấu chấm (.).',
      usernameCharacters:
        'Tên đăng nhập chỉ được chứa chữ cái Latinh không dấu, chữ số, dấu gạch dưới (_) và dấu chấm (.), không có khoảng trắng, dấu gạch ngang hay ký tự khác.',
      usernameLength: 'Tên đăng nhập phải dài từ 3 đến 30 ký tự.',
      usernameConflict:
        'Tên người dùng này đã được một tài khoản khác sử dụng.',
    },
    actions: 'Thao tác',
    actionsFor: 'Thao tác cho {{name}}',
    all: 'Tất cả trạng thái',
    allRoles: 'Tất cả vai trò',
    assignedRoles: 'Vai trò được gán',
    backToSource: 'Quay lại trang trước',
    cancel: 'Hủy',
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
    keepEditing: 'Tiếp tục chỉnh sửa',
    discardChanges: 'Hủy bỏ thay đổi',
    editUser: 'Sửa người dùng',
    userDetails: 'Chi tiết người dùng',
    close: 'Đóng',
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
    revokeHint:
      'Tài khoản này sẽ bị đăng xuất trên mọi trình duyệt và thiết bị. Người dùng cần đăng nhập lại để tiếp tục.',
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
      resetPassword: 'Đã đặt lại mật khẩu của "{{name}}"',
      delete: 'Đã xóa người dùng "{{name}}"',
      disable: 'Đã vô hiệu hóa người dùng "{{name}}"',
      enable: 'Đã kích hoạt người dùng "{{name}}"',
      revokeSessions: 'Đã thu hồi các phiên đang hoạt động của "{{name}}"',
    },
    userSearch: 'Tìm theo tên, tên đăng nhập hoặc email',
    clearSearch: 'Xóa tìm kiếm',
    outcomeUnresolved:
      'Không rõ kết quả của lần lưu trước từ biểu mẫu này, và dữ liệu đã nhập không còn ở đây. Hãy kiểm tra danh sách người dùng trước xem đã lưu chưa. Nếu chưa, chọn “Chưa lưu, tiếp tục” để điền lại biểu mẫu.',
    outcomeNotSaved: 'Chưa lưu, tiếp tục',
    username: 'Tên đăng nhập',
    usernameHint:
      '3–30 ký tự: chỉ chữ cái Latinh không dấu, chữ số, dấu gạch dưới (_) và dấu chấm (.).',
    outcomeUnknown:
      'Không rõ kết quả của lần lưu gần nhất; dữ liệu bạn nhập vẫn được giữ lại. Thử lại để gửi lại đúng nội dung đó, hoặc kiểm tra danh sách người dùng xem đã lưu chưa.',
    users: 'Người dùng',
    usersDescription:
      'Quản lý tài khoản, quyền truy cập và các phiên đang hoạt động.',
  },
  invitations: {
    tooManyEmails: 'Mỗi lần chỉ mời tối đa {{max}} địa chỉ.',
    assignRoleRequired:
      'Tài khoản mới phải có vai trò, nhưng bạn không có quyền gán vai trò. Hãy đề nghị quản trị viên cấp quyền này.',
    actionFailed: 'Không thể cập nhật lời mời',
    actionsFor: 'Thao tác cho lời mời gửi {{email}}',
    copyLink: 'Sao chép liên kết',
    copyManually:
      'Không thể tự động sao chép. Liên kết đã được chọn, hãy tự sao chép.',
    done: 'Xong',
    emails: 'Địa chỉ email',
    emailsPlaceholder: 'Mỗi dòng một địa chỉ, hoặc phân tách bằng dấu phẩy',
    emailsRequired: 'Nhập ít nhất một địa chỉ email.',
    expired: 'Đã hết hạn',
    expiredAt: 'Hết hạn lúc {{date}}',
    expiresAt: 'Hết hạn {{date}}',
    invalidEmails: 'Địa chỉ email không hợp lệ: {{emails}}',
    invite: 'Mời người dùng',
    inviteHint:
      'Mỗi địa chỉ sẽ nhận lời mời tạo tài khoản. Địa chỉ đã có tài khoản sẽ được bỏ qua.',
    inviteTitle: 'Mời người dùng',
    invitedBy: 'Người mời: {{name}}',
    inviting: 'Đang mời…',
    loadingRoles: 'Đang tải các vai trò mà lời mời có thể gán…',
    linkCopied: 'Đã sao chép liên kết',
    linkFor: 'Liên kết mời cho {{email}}',
    linkHint:
      'Liên kết mới này thay thế liên kết trước, liên kết cũ không còn hoạt động.',
    linkTitle: 'Liên kết mời cho {{email}}',
    newLink: 'Sao chép liên kết mới',
    notSent: 'Không gửi được email mời tới {{email}}. Hãy thử lại sau.',
    outcome: {
      emailSent: 'Đã gửi email mời.',
      existingUser: 'Đã có tài khoản; không tạo lời mời.',
      linkOnly:
        'Chưa gửi email. Hãy sao chép liên kết và chia sẻ với người này.',
    },
    pending: 'Đang chờ',
    resend: 'Gửi lại email',
    resent: 'Đã gửi lại lời mời tới {{email}}',
    results: 'Kết quả mời',
    resultsHint: 'Kết quả cho từng địa chỉ:',
    revoke: 'Thu hồi',
    revokeHint:
      'Liên kết của lời mời sẽ ngừng hoạt động. Bạn có thể mời lại địa chỉ này sau.',
    revokeTitle: 'Thu hồi lời mời gửi {{email}}?',
    revoked: 'Đã thu hồi lời mời gửi {{email}}',
    send: 'Gửi lời mời',
    title: 'Lời mời ({{count}})',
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
    loadNamesFailed: 'Không thể tải một số người đã chọn.',
    types: {
      users: 'Người dùng cụ thể',
      role: 'Người dùng có vai trò',
    },
    conditions: 'Những người đã chọn',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'Chưa chọn ai. Bạn có thể chỉ định người dùng cụ thể hoặc thêm người theo vai trò, phòng ban, v.v.',
    addCondition: 'Thêm người',
    anyCondition:
      'Tất cả những người dưới đây đều được chọn; người trùng lặp chỉ được tính một lần.',
    reorder: 'Sắp xếp lại {{label}}',
    remove: 'Xóa {{label}}',
    unknownType:
      'Cách chọn người “{{type}}” không có trong ứng dụng này. Hãy xóa mục này hoặc cài plugin cung cấp cách chọn này.',
    preview: 'Xem trước người dùng',
    previewing: 'Đang xem trước…',
    previewResult: 'Kết quả xem trước',
    subject: 'người liên quan',
    previewFor: 'Xem trước cho',
    previewForPlaceholder: 'Tìm người theo tên',
    trace: {
      title: 'Cách xác định',
      separator: ', ',
      more: 'và {{count}} người khác',
      nobody: 'không có ai',
      withheld: 'Bạn không có quyền xem những người và phòng ban của mục này.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'Không thể xác định người dùng cho một mục. Hãy sửa mục được đánh dấu rồi xem trước lại.',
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
      'Thiết lập đã lưu của mục này không hợp lệ. Hãy đặt lại hoặc xóa mục này.',
    resetCondition: 'Đặt lại mục này',
    errors: {
      incomplete: 'Hãy hoàn thành hoặc xóa mục này.',
      unavailable: 'Không thể dùng cách chọn người này ở đây.',
      typeNotFound: 'Máy chủ không có cách chọn người này.',
      subjectRequired:
        'Mục này phụ thuộc vào người được xét và chưa có ai được chọn.',
      referenceNotFound:
        'Nội dung mà mục này tham chiếu không còn tồn tại, chẳng hạn vai trò đã bị xóa. Hãy cập nhật hoặc xóa mục này.',
      invalidParams: 'Mục này chưa đầy đủ hoặc không hợp lệ.',
      previewFailed: 'Không thể xem trước người dùng. Hãy thử lại.',
      previewForbidden: 'Cần quyền xem người dùng để xem trước người dùng.',
      previewForForbidden:
        'Xem trước cho người khác cần quyền chỉnh sửa người dùng đó.',
      previewSubjectMissing:
        'Người dùng này không còn tồn tại. Hãy chọn người khác.',
    },
  },
  accept: {
    passwordTooLong: 'Mật khẩu có tối đa {{max}} ký tự.',
    signInFailed:
      'Tài khoản của bạn đã được tạo nhưng đăng nhập không thành công.',
    summarySeparator: ', ',
    title: 'Chấp nhận lời mời',
    language: 'Ngôn ngữ',
    description: '{{inviter}} đã mời bạn.',
    summary: 'Bạn cũng sẽ tham gia: {{items}}',
    loading: 'Đang tải lời mời…',
    email: 'Email',
    name: 'Tên',
    username: 'Tên người dùng (không bắt buộc)',
    outcomeUnknown:
      'Không xác nhận được tài khoản của bạn đã được tạo hay chưa. Dữ liệu bạn nhập vẫn được giữ lại. Thử lại để gửi lại đúng thông tin đó; việc này không bao giờ tạo tài khoản thứ hai.',
    usernameHint:
      'Bạn có thể dùng tên người dùng này để đăng nhập. 3–30 ký tự: chỉ chữ cái Latinh không dấu, chữ số, dấu gạch dưới (_) và dấu chấm (.).',
    password: 'Mật khẩu',
    nameRequired: 'Nhập tên của bạn.',
    passwordTooShort: 'Mật khẩu cần có ít nhất {{min}} ký tự.',
    submit: 'Tạo tài khoản và tham gia',
    join: 'Chấp nhận lời mời',
    submitting: 'Đang tham gia…',
    signedIn:
      'Bạn đã đăng nhập với tên {{name}}. Đăng xuất để chấp nhận lời mời này bằng tài khoản mới.',
    signOut: 'Đăng xuất',
    signOutFailed: 'Không thể đăng xuất.',
    existingAccount:
      'Địa chỉ này đã có tài khoản. Hãy đăng nhập bằng tài khoản đó để tiếp tục.',
    alreadyHaveAccount: 'Đã có tài khoản? Đăng nhập',
    goToLogin: 'Đến trang đăng nhập',
    signOutAndSignIn: 'Đăng xuất và đến trang đăng nhập',
    verifyEmail:
      'Tài khoản của bạn đã được tạo. Email xác minh đã được gửi đến {{email}}. Hãy mở liên kết trong email rồi đăng nhập.',
    resendVerification: 'Gửi lại email xác minh',
    verificationResent:
      'Email xác minh đã được gửi lại đến {{email}}. Hãy mở liên kết trong email rồi đăng nhập.',
    accountCreated: 'Tài khoản của bạn đã được tạo. Hãy đăng nhập để tiếp tục.',
    errors: {
      notFound: 'Liên kết lời mời này không hợp lệ.',
      expired: 'Lời mời này đã hết hạn. Hãy yêu cầu một lời mời mới.',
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
