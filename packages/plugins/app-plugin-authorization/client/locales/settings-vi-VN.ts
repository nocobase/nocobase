import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Vai trò và quyền',
  refresh: 'Làm mới',
  permissionManagementDescription:
    'Thiết lập những trang mỗi vai trò có thể mở, những thao tác được thực hiện và dữ liệu được xem.',
  rolesDescription:
    'Chọn các trang và thao tác mà mỗi vai trò được phép sử dụng.',
  createRoleAction: 'Tạo',
  deleteRole: 'Xóa vai trò',
  deleteRoleHint:
    'Xóa vai trò “{{name}}”? Thành viên sẽ mất các quyền chỉ do vai trò này cấp.',
  roleKeyHint: 'Không thể thay đổi mã vai trò sau khi tạo.',
  editRole: 'Chỉnh sửa vai trò',
  dataRules: 'Quy tắc dữ liệu',
  chooseRecords: 'Chọn bản ghi cụ thể',
  recordsRequired: 'Chọn ít nhất một bản ghi.',
  noRecords: 'Không có bản ghi nào để chọn',
  moreRecords: 'Tải thêm bản ghi',
  wideDefault:
    'Phạm vi truy cập mặc định của {{name}} đã bao gồm tất cả bản ghi. Thu hẹp phạm vi của vai trò không làm giảm quyền truy cập này. Hãy dùng quy tắc hạn chế để giới hạn.',
  wideRoleDefault:
    'Phạm vi truy cập mặc định đã bao gồm tất cả bản ghi cho thao tác này. Thu hẹp phạm vi của vai trò không làm giảm quyền truy cập.',
  dataRulesDescription:
    'Phạm vi truy cập mặc định, phạm vi của vai trò và quy tắc chia sẻ được gộp lại, sau đó loại trừ các bản ghi bị hạn chế. Mỗi thao tác vẫn cần được cấp quyền riêng.',
  noDataRules: 'Ứng dụng này chưa cài đặt quy tắc dữ liệu nào',
  listChanged: 'Danh sách đã thay đổi. Hãy thử lại.',
  defaultAccess: {
    title: 'Phạm vi truy cập mặc định',
    scopeHint:
      'Mọi người được phép thực hiện một thao tác đều truy cập được các bản ghi chọn cho thao tác đó tại đây.',
    kindBusiness: 'thao tác nghiệp vụ',
    kindTable: 'bảng dữ liệu',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Được điền theo tên quy tắc. Bạn có thể thay đổi.',
    keyFromResource: 'Được điền theo đối tượng nghiệp vụ. Bạn có thể thay đổi.',
    noResourcesShort: 'Không có đối tượng nào để cấu hình',
    scopeInvalid:
      'Hãy chọn phạm vi dữ liệu hợp lệ hoặc hoàn tất các điều kiện lọc.',
    deleteChanged:
      'Quy tắc này đã thay đổi hoặc bị xóa. Danh sách đã được làm mới; hãy xem lại trước khi xóa.',
    filterDescription:
      'Áp dụng điều kiện vào bản nháp của quy tắc, sau đó lưu quy tắc để điều kiện có hiệu lực.',
    fieldLabels: {
      name: 'Tên',
      id: 'ID',
    },
    delete: 'Xóa',
    description:
      'Bổ sung dữ liệu được truy cập cho người đã có quyền thao tác, gộp với phạm vi do vai trò cấp và chịu sự giới hạn của quy tắc hạn chế.',
    new: 'Tạo phạm vi mặc định',
    edit: 'Chi tiết phạm vi mặc định',
    resource: 'Đối tượng nghiệp vụ',
    chooseResource: 'Chọn đối tượng nghiệp vụ',
    scopesAfterResource:
      'Chọn đối tượng nghiệp vụ để đặt phạm vi dữ liệu cho từng thao tác.',
    action: 'Thao tác',
    scope: 'Phạm vi dữ liệu',
    scopes: 'Thao tác và phạm vi dữ liệu',
    none: 'Không có phạm vi mặc định',
    all: 'Tất cả bản ghi',
    custom: 'Bộ lọc tùy chỉnh',
    records: 'Bản ghi đã chọn ({{count}})',
    retained: 'Giữ cấu hình hiện có',
    search: 'Tìm đối tượng nghiệp vụ hoặc mã',
    noResources:
      'Mọi đối tượng nghiệp vụ đều đã có quy tắc mặc định, hoặc chưa có đối tượng nào để cấu hình.',
    unsupported:
      'Quy tắc này có cấu hình không còn trong danh mục plugin hiện tại. Cấu hình được giữ nguyên và chỉ hiển thị để xem.',
    changed:
      'Quy tắc này đã thay đổi hoặc bị xóa trong khi bạn chỉnh sửa. Hãy tải lại trước khi lưu. Bản nháp của bạn chưa được lưu.',
    duplicate:
      'Mã hoặc đối tượng nghiệp vụ này đã có quy tắc mặc định. Hãy dùng mã khác hoặc chỉnh sửa quy tắc hiện có.',
    invalid:
      'Cấu hình không được chấp nhận. Hãy kiểm tra đối tượng nghiệp vụ, thao tác và phạm vi dữ liệu.',
    keyRequired: 'Nhập mã khác với options, subjects hoặc records.',
    resourceRequired: 'Hãy chọn một đối tượng nghiệp vụ.',
    reload: 'Tải lại quy tắc',
    saved: 'Đã lưu phạm vi mặc định “{{name}}”',
    deleted: 'Đã xóa phạm vi mặc định “{{name}}”',
    deleteTitle: 'Xóa phạm vi mặc định “{{name}}”?',
    deleteHint:
      'Phạm vi truy cập mặc định do quy tắc này cung cấp sẽ bị gỡ bỏ. Các quyền do vai trò cấp và quy tắc khác vẫn giữ nguyên. Không thể hoàn tác thao tác này.',
    back: 'Quay lại danh sách phạm vi mặc định',
    open: 'Xem / chỉnh sửa',
    emptyTitle: 'Chưa có phạm vi truy cập mặc định',
    emptyHint:
      'Thêm một mục để mọi người có quyền thao tác truy cập được các bản ghi bạn chọn.',
  },
  sharingRules: {
    title: 'Quy tắc chia sẻ',
    description:
      'Cho một số người truy cập thêm một số bản ghi, ngoài những gì vai trò của họ cho phép. Quy tắc chia sẻ không bao giờ chia sẻ toàn bộ bản ghi.',
    new: 'Tạo quy tắc chia sẻ',
    edit: 'Quy tắc chia sẻ',
    search: 'Tìm quy tắc, đối tượng hoặc người',
    rule: 'Quy tắc',
    sentenceHeader: 'Tóm tắt',
    sentence: 'Chia sẻ {{resource}} ({{scopes}}) với {{subjects}}',
    none: 'Không chia sẻ',
    nobody: 'chưa có ai',
    name: 'Tên quy tắc',
    namePlaceholder: 'Ví dụ: “Quản lý bán hàng xem khách hàng của nhóm”',
    scope: 'Bản ghi được chia sẻ',
    scopeHint:
      'Chọn các thao tác cần chia sẻ và bản ghi cho từng thao tác. Để “Không chia sẻ” với thao tác bạn muốn bỏ qua.',
    subjects: 'Chia sẻ với',
    subjectsRequired: 'Chọn ít nhất một người, vai trò hoặc nhóm.',
    reason: 'Lý do (không bắt buộc)',
    reasonPlaceholder: 'Vì sao những người này cần các bản ghi này',
    noResources: 'Không có đối tượng nghiệp vụ nào có thể chia sẻ',
    saved: 'Đã lưu quy tắc chia sẻ “{{name}}”',
    deleted: 'Đã xóa quy tắc chia sẻ “{{name}}”',
    deleteTitle: 'Xóa quy tắc chia sẻ “{{name}}”?',
    deleteHint:
      'Những người trong quy tắc sẽ không còn truy cập được các bản ghi đã chia sẻ, trừ khi vai trò hoặc quy tắc khác vẫn cho phép. Không thể hoàn tác thao tác này.',
    changed:
      'Quy tắc này đã thay đổi hoặc bị xóa trong khi bạn chỉnh sửa. Hãy tải lại trước khi lưu. Bản nháp của bạn chưa được lưu.',
    duplicate: 'Mã này đã được sử dụng. Hãy dùng mã khác.',
    emptyTitle: 'Chưa có quy tắc chia sẻ',
    emptyHint:
      'Thêm một quy tắc để chia sẻ cho những người cụ thể các bản ghi ngoài phạm vi vai trò của họ.',
  },
  restrictionRules: {
    title: 'Quy tắc hạn chế',
    description:
      'Đặt giới hạn truy cập tối đa cho một số người, bất kể vai trò và các quy tắc khác cho phép những gì.',
    new: 'Tạo quy tắc hạn chế',
    edit: 'Quy tắc hạn chế',
    search: 'Tìm quy tắc, đối tượng hoặc người',
    rule: 'Quy tắc',
    sentenceHeader: 'Tóm tắt',
    sentence:
      '{{subjects}} chỉ được truy cập tối đa {{scopes}} của {{resource}}',
    none: 'Không giới hạn',
    nobody: 'Chưa có ai',
    name: 'Tên quy tắc',
    namePlaceholder:
      'Ví dụ: “Thực tập sinh không xem được hợp đồng đã lưu trữ”',
    scope: 'Vẫn được phép',
    scopeHint:
      'Chọn phạm vi mà mỗi thao tác vẫn được truy cập. Mọi thứ ngoài phạm vi đó đều bị từ chối, kể cả khi vai trò hoặc quy tắc khác cho phép.',
    subjects: 'Áp dụng cho',
    subjectsRequired: 'Chọn ít nhất một người, vai trò hoặc nhóm.',
    reason: 'Lý do (không bắt buộc)',
    reasonPlaceholder: 'Vì sao những người này bị giới hạn',
    noResources: 'Không có đối tượng nghiệp vụ nào có thể hạn chế',
    saved: 'Đã lưu quy tắc hạn chế “{{name}}”',
    deleted: 'Đã xóa quy tắc hạn chế “{{name}}”',
    deleteTitle: 'Xóa quy tắc hạn chế “{{name}}”?',
    deleteHint:
      'Những người trong quy tắc sẽ lại truy cập được mọi thứ mà vai trò và các quy tắc khác cho phép. Không thể hoàn tác thao tác này.',
    changed:
      'Quy tắc này đã thay đổi hoặc bị xóa trong khi bạn chỉnh sửa. Hãy tải lại trước khi lưu. Bản nháp của bạn chưa được lưu.',
    duplicate: 'Mã này đã được sử dụng. Hãy dùng mã khác.',
    emptyTitle: 'Chưa có quy tắc hạn chế',
    emptyHint:
      'Thêm một quy tắc để giới hạn các bản ghi mà những người cụ thể có thể truy cập.',
  },
  permissionCheck: {
    key: {
      title: 'Khóa API',
      step: 'Khóa',
      disabled: 'Khóa này đã tắt: mọi yêu cầu dùng khóa đều bị từ chối.',
      expired: 'Khóa này đã hết hạn: mọi yêu cầu dùng khóa đều bị từ chối.',
      unbounded:
        'Khóa được làm mọi việc mà vai trò của người giữ khóa cho phép, trừ việc truy cập trang.',
      bounded:
        'Số thao tác khóa cho phép: {{count}}. Khóa chỉ truy cập được những gì mà vai trò của người giữ khóa và quy tắc dữ liệu cũng cho phép.',
      personless:
        'Khóa không đại diện cho ai: các bản ghi tính theo “tôi” trong phạm vi truy cập mặc định và quy tắc chia sẻ không được thêm cho khóa. Quy tắc hạn chế vẫn áp dụng.',
      objects: '{{business}}: giới hạn ở các bản ghi đã chọn ({{count}}).',
      stepUnbounded:
        'Khóa không thu hẹp gì; vai trò của người giữ khóa quyết định.',
      stepMissing: 'Khóa không bao gồm thao tác này nên bị từ chối.',
      stepHumanOnly:
        'Chỉ người dùng mới được thực hiện thao tác này; không khóa nào làm được, dù khóa có những quyền gì.',
      stepSkipped:
        'Chưa kiểm tra: khóa đã từ chối thao tác trước khi xét vai trò và quy tắc dữ liệu.',
      stepCovers: 'Khóa có bao gồm thao tác này.',
      configured: 'Được cấu hình cho {{scope}}: {{records}}.',
      reached: 'Hiện truy cập được: {{records}}.',
      recordsFailed:
        'Không xác định được khóa hiện truy cập được bản ghi nào trong số này. Hãy thử lại.',
      leftOut: 'Bị vai trò và quy tắc dữ liệu bên dưới loại trừ: {{records}}.',
      intersection:
        'Khóa chỉ truy cập được những bản ghi mà cả khóa lẫn vai trò và quy tắc dữ liệu bên dưới đều cho phép.',
      allRecords: 'tất cả bản ghi',
      noRecords: 'không có bản ghi nào',
      roles: 'Vai trò của người giữ khóa',
      unrestricted:
        'Người giữ khóa có vai trò không giới hạn; khóa vẫn chỉ thực hiện được những thao tác nó bao gồm.',
      noRoles: 'Người giữ khóa không có vai trò nào.',
      ownSet: 'bộ quyền riêng của khóa',
      ownSetTitle: 'Bộ quyền riêng của khóa',
      ownSetHint:
        'Khóa được cấp quyền qua một bộ quyền tạo cùng với khóa. Đây không phải là vai trò và không xuất hiện trong mục Vai trò.',
      stepRoleNone:
        'Không vai trò nào của người giữ khóa cho phép thao tác này.',
      chosen: 'các bản ghi đã chọn ({{count}}): {{ids}}',
    },
    subjectKind: 'Đối tượng kiểm tra',
    member: 'Thành viên',
    title: 'Kiểm tra quyền',
    description:
      'Kiểm tra những gì một thành viên hoặc khóa API được làm, và xem cấu hình quyền có nhất quán không.',
    user: 'Người dùng',
    searchUser: 'Tìm người dùng theo tên hoặc email',
    noUsers: 'Không có người dùng nào phù hợp',
    changeUser: 'Chọn người dùng khác',
    pickUser: 'Chọn một người dùng để xem quyền của họ.',
    mode: 'Nội dung kiểm tra',
    all: 'Tất cả quyền',
    one: 'Kiểm tra một trang hoặc thao tác',
    roles: 'Vai trò',
    noRoles: 'Người dùng này không có vai trò nào',
    unrestricted:
      'Người dùng này có vai trò không giới hạn: mọi kiểm tra đều đạt.',
    withinScope: 'Trong phạm vi dữ liệu',
    scopeTitle: 'Bản ghi truy cập được',
    scopeConditions: 'Điều kiện:',
    fromRoles: 'từ {{roles}}',
    object: 'Đối tượng',
    chooseObject: 'Chọn đối tượng',
    action: 'Thao tác',
    chooseAction: 'Chọn thao tác',
    can: 'Được “{{action}}” trên {{object}}',
    canWithin: 'Được “{{action}}” trên {{object}}, trong phạm vi dữ liệu',
    cannot: 'Không được “{{action}}” trên {{object}}',
    stepRole: 'Vai trò',
    stepRoleBy: 'Được cho phép bởi',
    openRole: 'Mở vai trò này',
    stepRoleNone: 'Không vai trò nào của người dùng này cho phép thao tác này.',
    step: {
      defaultAccess: 'Phạm vi mặc định bổ sung',
      sharingRules: 'Quy tắc chia sẻ bổ sung',
      restrictionRules: 'Quy tắc hạn chế thu hẹp',
    },
    noRules: 'Không có quy tắc nào áp dụng',
    notInstalled: 'Chưa được cài đặt trong ứng dụng này.',
    view: 'Nội dung hiển thị',
    checkAccess: 'Kiểm tra quyền',
    pickKey: 'Chọn một khóa để xem khóa được làm gì.',
    summary: 'Số quyền được phép trong mỗi thẻ',
    allowedCount: 'được phép',
    overviewHint:
      'Những gì đối tượng này được làm hiện tại, theo quyết định của máy chủ, trình bày như trình chỉnh sửa vai trò. Chỉ để xem; hãy thay đổi trong mục Vai trò.',
    fromOther: 'Được phép',
    scopeOf: '{{action}}: trong phạm vi dữ liệu',
    why: 'Vì sao?',
    openPage: 'Mở trang',
    canOpen: 'Mở được “{{object}}”',
    cannotOpen: 'Không mở được “{{object}}”',
    stepUnrestricted: 'Vai trò không giới hạn cho phép mọi thao tác.',
    stepScope: 'Phạm vi dữ liệu',
    pageNoScope:
      'Một trang chỉ có thể mở được hoặc không; phạm vi dữ liệu áp dụng cho các thao tác mà trang sử dụng.',
    switchNoScope:
      'Thao tác này chỉ được phép hoặc bị từ chối toàn bộ, không có phạm vi dữ liệu.',
    denial: {
      noGrant: 'Không vai trò nào cấp quyền này.',
      humanOnly:
        'Chỉ người dùng mới được thực hiện thao tác này, không thể dùng khóa API.',
      noRecords:
        'Có vai trò cấp quyền này, nhưng phạm vi dữ liệu không có bản ghi nào.',
      keyDisabled: 'Khóa đã tắt.',
      keyExpired: 'Khóa đã hết hạn.',
      keyScope: 'Khóa không bao gồm thao tác này.',
      unknown: 'Đối tượng này không còn khai báo thao tác này.',
      other: 'Bị từ chối. Lý do có trong chế độ xem gỡ lỗi kỹ thuật.',
    },
    layer: {
      role: 'Phạm vi của vai trò:',
      defaultAccess: 'Phạm vi truy cập mặc định:',
      sharingRules: 'Quy tắc chia sẻ:',
      restrictionRules: 'Quy tắc hạn chế:',
      keyScope: 'Giới hạn của khóa API:',
      none: 'không có',
    },
    consistency: {
      title: 'Trang và thao tác',
      count: 'Cần xem lại: {{count}}',
      fine: 'Nhất quán',
      none: 'Mọi trang mà đối tượng này mở được đều hiển thị được dữ liệu, và mọi thao tác được phép đều nằm trên một trang mở được.',
      emptyPage:
        '“{{page}}” mở được nhưng “{{object}} · {{action}}” đang tắt: trang sẽ trống hoặc trả về 403.',
      unreachable:
        '“{{object}}” có thao tác đang bật nhưng không mở được trang nào sử dụng chúng ({{pages}}): các thao tác này chỉ dùng được qua API.',
    },
    editor: {
      objectsHint:
        'Thao tác được đánh dấu là thao tác đối tượng này hiện được thực hiện. Chọn “Vì sao?” để xem vai trò và quy tắc dữ liệu liên quan.',
      missingPage:
        'Đối tượng này không mở được {{pages}}: các thao tác này chỉ dùng được qua trang khác hoặc API.',
      settingsVisible: 'Trong Cài đặt hệ thống, đối tượng này thấy: {{pages}}.',
      settingsNoneVisible:
        'Đối tượng này không thấy trang nào trong Cài đặt hệ thống.',
      pageOpens: 'Đối tượng này mở được trang này',
      pageClosed: 'Đối tượng này không mở được trang này',
      pageNotOpen:
        'Các thao tác đang bật nhưng đối tượng này không mở được trang.',
      pageMissingView:
        'Trang mở được nhưng đối tượng này không có quyền xem nội dung trong đó, nên trang sẽ trống.',
    },
    lowLevel: {
      title: 'Chế độ xem gỡ lỗi kỹ thuật',
      hint: 'Các bảng dữ liệu bên dưới và điều kiện mà tầng cơ sở dữ liệu áp dụng, dành cho kỹ sư.',
      none: 'Chưa có bảng dữ liệu nào được đăng ký',
      unrestricted: 'vai trò không giới hạn',
      everything: 'mọi bản ghi và trường',
    },
    health: {
      title: 'Tình trạng cấu hình',
      issues: 'Cần xem lại: {{count}}',
      fine: 'Cấu hình nhất quán, không có gì cần sửa.',
      storedGrants: 'Quyền đã lưu không còn hiệu lực',
      storedGrantsHint:
        'Vai trò vẫn lưu các quyền này, nhưng đối tượng của chúng đã thay đổi hoặc không còn tồn tại, nên chúng không cấp gì cả. Hãy mở vai trò để gỡ bỏ.',
      grants: 'cấp {{object}} · {{action}}',
      writeGrant: 'có một quyền ghi không còn hiệu lực tại {{field}}',
      hidden: 'Tài nguyên không có trong thẻ nào',
      hiddenHint:
        'Các tài nguyên này đã đăng ký thao tác nhưng không xuất hiện trong thẻ nào của trình chỉnh sửa vai trò, nên không thể cấp cho vai trò tại đó.',
      untitled: 'Trang hiển thị bằng đường dẫn',
      untitledHint:
        'Route của các trang này không có tiêu đề nên trình chỉnh sửa vai trò hiển thị đường dẫn. Hãy đặt tiêu đề điều hướng hoặc breadcrumb cho route.',
      none: 'Không phát hiện vấn đề nào',
      problems: {
        unknownAction: 'Ứng dụng không còn khai báo thao tác này.',
        invalidPolicy: 'Cài đặt đã lưu không còn phù hợp với thao tác này.',
        invalidWriteGrant: 'Quyền này chứa trường hoặc quan hệ không thể ghi.',
      },
    },
    grantProblems: {
      unknownAction: 'Thao tác không xác định: {{action}}',
      unknownScope: 'Phạm vi dữ liệu không xác định: {{scope}}',
      invalidScope: 'Giá trị của phạm vi dữ liệu {{scope}} không hợp lệ',
      scopeNotOffered:
        'Phạm vi dữ liệu {{scope}} không có lựa chọn {{selection}}',
      duplicateScope: 'Phạm vi dữ liệu {{scope}} được đặt hai lần',
      invalidPolicy: 'Cài đặt đã lưu không hợp lệ',
      unregisteredType:
        'Phạm vi dữ liệu {{scope}} áp dụng cho loại tài nguyên {{resourceType}} chưa được đăng ký',
      noRecordAccess:
        'Phạm vi dữ liệu {{scope}} áp dụng cho loại tài nguyên {{resourceType}} không hỗ trợ phạm vi dữ liệu',
      fieldNotWritable:
        '“{{field}}” không phải là trường vô hướng có thể ghi của “{{collection}}”',
      relationNotFound: '“{{collection}}” không có quan hệ “{{relation}}”',
      relationTargetNotFound:
        'Đích “{{target}}” của quan hệ “{{relation}}” không tồn tại',
      throughNotSupported:
        'through cần một quan hệ belongsToMany, nhưng “{{relation}}” không thuộc loại này',
      throughNotFound:
        'Bảng trung gian “{{through}}” của quan hệ “{{relation}}” không tồn tại',
    },
    reasons: {
      granted: '{{source}} cho phép {{target}}.',
      unrestricted: 'Quyền truy cập không giới hạn cho phép {{target}}.',
      noGrant: 'Không có quyền nào cho phép {{target}}.',
      grantInvalid:
        '{{source}} cấp {{target}}, nhưng quyền này không còn hiệu lực.',
      fieldNotAllowed:
        'Có trường nhập, xuất, lọc, sắp xếp hoặc nhóm không được phép.',
      unknownField: '{{target}} yêu cầu một trường chưa được đăng ký.',
      noRecordAccess: 'Không có phạm vi dữ liệu nào cho phép thao tác này.',
      emptyRecordAccess: 'Phạm vi dữ liệu không có bản ghi nào.',
      databaseUnavailable:
        'Quyền cơ sở dữ liệu đã được cài đặt nhưng không có kết nối cơ sở dữ liệu.',
      userRequired: 'Phạm vi dữ liệu phụ thuộc vào người dùng đã đăng nhập.',
    },
  },
  ruleSubjects: {
    appliesTo: 'Áp dụng cho',
    preview: 'Xem trước',
    addSubject: 'Thêm',
    removeSubject: 'Gỡ bỏ {{name}}',
    addSubjectTitle: 'Thêm người',
    addSubjectDescription: 'Chọn một hoặc nhiều mục: {{types}}.',
    subjectType: 'Loại',
    searchSubjects: 'Tìm kiếm',
    noSubjects: 'Không có kết quả phù hợp',
    required: 'Bắt buộc',
    coversEveryone:
      'Bao gồm mọi người có thể đăng nhập, kể cả người được thêm sau này.',
    coversEveryoneAndOthers:
      '“{{name}}” đã bao gồm các mục khác ở đây, kể cả người được thêm sau này. Các mục khác vẫn được giữ trong quy tắc và có hiệu lực riêng khi bạn xóa “{{name}}”.',
    coversAny: 'Áp dụng cho bất kỳ ai khớp với ít nhất một mục trong số này.',
  },
  unnamedPage: 'Trang chưa đặt tên ({{path}})',
  keyConflict: 'Mã vai trò này đã được sử dụng.',
  userPermissions: 'Người dùng và tài khoản',
  readUsers: 'Xem người dùng',
  createUsers: 'Tạo người dùng',
  updateUsers: 'Chỉnh sửa người dùng',
  assignRole: 'Gán vai trò',
  identityConflict: 'Email hoặc tên người dùng này đã được sử dụng.',
  signInAgain: 'Đăng nhập lại',
  reload: 'Tải lại vai trò',
  roles: 'Vai trò',
  roleSearch: 'Tìm tên vai trò',
  newRole: 'Tạo vai trò',
  roleName: 'Tên vai trò',
  key: 'Mã',
  actions: 'Thao tác',
  actionsFor: 'Thao tác cho {{name}}',
  clear: 'Xóa bộ lọc',
  save: 'Lưu',
  cancel: 'Hủy',
  saving: 'Đang lưu…',
  confirm: 'Xác nhận',
  enable: 'Bật',
  disable: 'Tắt',
  revokeSessions: 'Thu hồi phiên đăng nhập',
  saved: 'Đã lưu “{{name}}”',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Nhập giá trị cho trường này',
  protected: 'Được bảo vệ',
  protectedHint:
    'Vai trò này được bảo vệ. Chỉ có thể thực hiện những thay đổi được cho phép rõ ràng.',
  unsaved: 'Có thay đổi chưa lưu',
  discardTitle: 'Bỏ thay đổi?',
  discardHint: 'Các thay đổi chưa lưu sẽ bị mất.',
  keepEditing: 'Tiếp tục chỉnh sửa',
  failed: 'Không thực hiện được yêu cầu. Hãy thử lại.',
  invalidRequest:
    'Một số giá trị không hợp lệ. Hãy kiểm tra nội dung nhập hoặc bộ lọc rồi thử lại.',
  retry: 'Thử lại',
  loading: 'Đang tải',
  loadMore: 'Tải thêm ({{shown}}/{{total}})',
  loadingMore: 'Đang tải…',
  denied: 'Bạn không có quyền truy cập. Hãy liên hệ quản trị viên.',
  missing: 'Bản ghi này không tồn tại hoặc đã bị xóa.',
  conflict:
    'Yêu cầu xung đột với dữ liệu hiện tại. Hãy xem lại bản ghi mới nhất trước khi thử lại.',
  sessionEnded: 'Phiên đăng nhập đã kết thúc. Hãy đăng nhập lại.',
  access: 'Truy cập',
  menuPages: 'Trang trong menu',
  otherPages: 'Trang khác',
  permissionReadOnlyHint: 'Các quyền này chỉ để xem.',
  noRecordScope: 'Dùng quy tắc mặc định',
  permissionFilter: {
    limit: 'Tối đa 20 điều kiện',
    configure: 'Điều kiện',
    title: 'Cấu hình bộ lọc bản ghi',
    description:
      'Áp dụng điều kiện vào bản nháp của vai trò, sau đó lưu vai trò để điều kiện có hiệu lực.',
    all: 'Khớp tất cả điều kiện',
    any: 'Khớp bất kỳ điều kiện nào',
    field: 'Trường',
    operator: 'Toán tử',
    valueType: 'Kiểu giá trị',
    value: 'Giá trị',
    text: 'Văn bản',
    number: 'Số',
    boolean: 'Có / Không',
    true: 'Có',
    false: 'Không',
    add: 'Thêm điều kiện',
    remove: 'Gỡ bỏ',
    cancel: 'Hủy',
    apply: 'Áp dụng',
    invalid:
      'Chọn trường hợp lệ và điền đủ mọi giá trị. Cần có ít nhất một điều kiện.',
    advanced:
      'Bộ lọc hiện có dùng điều kiện nâng cao. Bộ lọc được giữ nguyên trừ khi bạn chủ động cấu hình lại.',
    reconfigure: 'Cấu hình lại',
    operators: {
      $eq: 'Bằng',
      $ne: 'Khác',
      $includes: 'Chứa',
      $gt: 'Lớn hơn',
      $gte: 'Lớn hơn hoặc bằng',
      $lt: 'Nhỏ hơn',
      $lte: 'Nhỏ hơn hoặc bằng',
      $empty: 'Trống',
      $notEmpty: 'Không trống',
    },
  },
  copyOfRole: '{{name}} (bản sao)',
  selectRole: 'Chọn vai trò',
  duplicateRole: 'Nhân bản thành vai trò mới',
  rename: 'Đổi tên',
  renameTitle: 'Đổi tên vai trò',
  discardChanges: 'Bỏ thay đổi',
  unrestrictedRole: 'Tất cả quyền',
  openPage: 'Cho phép truy cập',
  escalation: {
    roles:
      'Người có thể tạo hoặc thay đổi vai trò có thể cấp mọi quyền cho bất kỳ vai trò nào, kể cả vai trò của chính họ. Máy chủ không giới hạn họ trong những quyền họ đang có, vì vậy chỉ cấp quyền này cho quản trị viên đáng tin cậy.',
    users:
      'Gán vai trò sẽ trao cho người dùng mọi quyền của vai trò đó, kể cả vai trò quản trị viên. Chỉ cấp quyền này cho quản trị viên đáng tin cậy.',
    deleteUsers:
      'Xóa người dùng sẽ xóa vĩnh viễn tài khoản của họ: họ không thể đăng nhập nữa và không thể hoàn tác. Chỉ cấp quyền này cho quản trị viên đáng tin cậy.',
  },
  reviewAndSave: 'Xem lại và lưu',
  unsavedRisky: 'Có thay đổi chưa lưu (gồm quyền rủi ro cao)',
  review: {
    extensionRisky: 'Rủi ro cao: {{count}}',
    title: 'Xem lại thay đổi',
    description_one:
      'Hãy kiểm tra {{count}} thay đổi này trước khi lưu. Thành viên không có trong danh sách: việc thêm hoặc gỡ bỏ thành viên có hiệu lực ngay.',
    description_other:
      'Hãy kiểm tra {{count}} thay đổi này trước khi lưu. Thành viên không có trong danh sách: việc thêm hoặc gỡ bỏ thành viên có hiệu lực ngay.',
    highRisk_one:
      '{{count}} thay đổi cấp quyền rủi ro cao. Hãy chắc chắn mọi thành viên của vai trò này đều nên có quyền đó.',
    highRisk_other:
      '{{count}} thay đổi cấp quyền rủi ro cao. Hãy chắc chắn mọi thành viên của vai trò này đều nên có quyền đó.',
    role: 'Vai trò',
    lapsedRemoved: 'Đã gỡ bỏ quyền không còn hiệu lực {{name}}',
    other: 'Bộ lọc bản ghi đã thay đổi',
    tabs: {
      menus: 'Truy cập trang',
      objects: 'Thao tác nghiệp vụ',
      settings: 'Cài đặt hệ thống',
    },
    added: 'Cho phép',
    removed: 'Gỡ bỏ',
    scope: 'Đổi phạm vi',
    ownerAction: '{{owner}}: {{action}}',
    scopeChange: 'Từ “{{before}}” thành “{{after}}”',
    scopeSet: 'Phạm vi: {{scope}}',
    scopeFilter: 'Đã đổi điều kiện của “{{scope}}”',
    scopeOf: '{{name}}: {{change}}',
    back: 'Quay lại chỉnh sửa',
    confirm: 'Xác nhận và lưu',
  },
  ruleHints: {
    inEffect:
      'Quy tắc dữ liệu đang áp dụng: {{rules}}. Các quy tắc này mở rộng hoặc giới hạn dữ liệu mà vai trò này xem được.',
    defaults: 'Phạm vi truy cập mặc định: {{count}}',
    sharing: 'Quy tắc chia sẻ: {{count}}',
    restrictions: 'Quy tắc hạn chế: {{count}}',
    wide: 'Phạm vi truy cập mặc định cho mọi vai trò có quyền xem bảng này thấy toàn bộ bản ghi. Hãy cân nhắc thu hẹp trong mục Quy tắc dữ liệu.',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Các phần của vai trò',
  sectionPermissions: 'Quyền',
  roleCreated: 'Đã tạo vai trò “{{name}}”',
  roleRenamed: 'Đã đổi tên vai trò thành “{{name}}”',
  roleDuplicated: 'Đã nhân bản thành vai trò “{{name}}”',
  roleDeleted: 'Đã xóa vai trò “{{name}}”',
  members: {
    removeTitle: 'Gỡ {{name}} khỏi vai trò này?',
    removeHint:
      'Họ sẽ mất ngay các quyền chỉ do vai trò này cấp; các thay đổi quyền chưa lưu không bị ảnh hưởng.',
    checkPermissions: 'Kiểm tra quyền',
    tab: 'Thành viên',
    empty: 'Chưa có ai được gán vai trò này',
    member: 'Thành viên',
    type: 'Loại',
    add: 'Thêm thành viên',
    addTitle: 'Thêm thành viên',
    addDescription: 'Người bạn thêm sẽ có vai trò này ngay lập tức.',
    search: 'Tìm theo tên',
    noMatches: 'Không có kết quả phù hợp',
    alreadyMember: 'Đã là thành viên',
    addOne: 'Thêm',
    addMember: 'Thêm {{name}}',
    added: 'Đã thêm {{name}}',
    remove: 'Gỡ bỏ',
    removeMember: 'Gỡ bỏ {{name}}',
    removed: 'Đã gỡ bỏ {{name}}',
    keepOne: 'Vai trò này phải có ít nhất một thành viên.',
    onlyTypes: 'Vai trò này chỉ có thể gán cho: {{types}}.',
    typeNotAllowed: 'Không thể gán vai trò này cho: {{type}}.',
    immediate:
      'Việc thêm và gỡ bỏ thành viên có hiệu lực ngay và không ảnh hưởng đến các thay đổi quyền chưa lưu.',
  },
  keyPermissions: {
    missing: 'Bạn không có quyền: {{actions}}',
    quick: 'Thiết lập nhanh',
    template: 'Bắt đầu từ mẫu…',
    readOnly: 'Chỉ đọc',
    everything: 'Mọi thao tác tôi được làm',
    clear: 'Bỏ chọn',
    hiddenSummary:
      'Khóa API không thể có quyền truy cập trang hay các thao tác chỉ dành cho người dùng trong {{count}} nhóm, nên các quyền này được ẩn.',
    hiddenPagesOnly:
      'Khóa API không thể có quyền truy cập trang, nên các quyền này được ẩn. Thao tác nhạy cảm và rủi ro cao không bao giờ được tự động chọn. Hãy bật từng thao tác mà khóa cần.',
    hiddenShow: 'Hiện mục đã ẩn',
    hiddenHide: 'Ẩn',
    hiddenPages: 'Toàn bộ quyền truy cập trang',
    selectedRecords: 'Bản ghi đã chọn',
    recordsChosen: 'Số bản ghi đã chọn: {{count}}',
  },
  permissionEditor: {
    savedScope: 'Phạm vi đã lưu',
    menusTab: 'Truy cập trang',
    objectsTab: 'Thao tác nghiệp vụ',
    settingsTab: 'Cài đặt hệ thống',
    noMenus: 'Không có trang nào',
    openView: 'Bật “{{action}}”',
    opensWith: 'Hiển thị cùng “{{action}}”',
    objects: 'Thao tác',
    search: 'Tìm đối tượng hoặc thao tác',
    clearSearch: 'Xóa tìm kiếm',
    noResults: 'Không có đối tượng hoặc thao tác phù hợp',
    empty:
      'Ứng dụng này chưa khai báo thao tác nào. Những thao tác như “Xem khách hàng” được khai báo khi phát triển tính năng nghiệp vụ, sau đó xuất hiện tại đây để bạn bật và đặt phạm vi dữ liệu.',
    objectColumn: 'Mô-đun',
    operationsColumn: 'Thao tác',
    otherGroup: 'Khác',
    selectObject: 'Mọi thao tác trên {{object}}',
    selectGroup: 'Mọi thao tác trong {{group}}',
    selectAll: 'Tất cả thao tác',
    quickAllHint: 'Bật hoặc tắt mọi thao tác có thể cấu hình',
    sameAsViewShort: 'Như quyền xem',
    objectsHint:
      'Khi đánh dấu một trang, các thao tác mặc định có thể bật tự động cũng được đánh dấu. Thay đổi về quyền chỉ có hiệu lực sau khi lưu. Nhấp vào nhãn để chỉnh phạm vi dữ liệu; nhãn viền nét đứt dùng phạm vi của quyền xem và thay đổi theo phạm vi đó.',
    onlyEnabled: 'Chỉ hiện mục đang bật',
    sameAsView: 'Như quyền xem ({{scope}})',
    sameAsObjectView: 'Như quyền xem {{object}} ({{scope}})',
    needsView: 'Cần quyền xem {{object}}',
    scopeFor: 'Phạm vi dữ liệu của {{action}}',
    scopeForSlot: '{{action}}: {{scope}}',
    managed: 'Do ứng dụng quản lý',
    unrestrictedTitle: 'Tất cả quyền (không giới hạn)',
    unrestrictedDescription:
      'Vai trò này có mọi quyền, kể cả các quyền được thêm sau này. Các quyền chỉ để xem.',
    confirmDisable_one:
      'Tắt {{actions}} cũng sẽ tắt {{dependents}} vì thao tác này cần đến nó.',
    confirmDisable_other:
      'Tắt {{actions}} cũng sẽ tắt {{dependents}} vì các thao tác này cần đến nó.',
    confirm: 'Tắt',
    confirmDisableTitle: 'Tắt cả các thao tác này?',
    confirmRisky: '“{{action}}” là thao tác rủi ro cao.',
    confirmRiskyMany:
      'Thao tác này sẽ bật {{count}} quyền rủi ro cao: {{actions}}.',
    confirmRiskyTitle: 'Bật thao tác rủi ro cao?',
    confirmRiskyAction: 'Bật',
    dismiss: 'Đóng thông báo',
    noticeScopeReset_one:
      '{{actions}} hiện được giới hạn trong phạm vi của quyền xem ({{view}}) và sẽ không mở rộng theo khi mở rộng quyền xem.',
    noticeScopeReset_other:
      '{{actions}} hiện được giới hạn trong phạm vi của quyền xem ({{view}}) và sẽ không mở rộng theo khi mở rộng quyền xem.',
    noticeAutoEnabled: 'Đã bật thêm {{actions}} vì thao tác này cần đến.',
    noticeStaysOff_one: '{{actions}} vẫn tắt.',
    noticeStaysOff_other: '{{actions}} vẫn tắt.',
    noticeTurnOnFirst_one:
      'Hãy bật {{actions}} trước: thao tác này không bao giờ tự động bật.',
    noticeTurnOnFirst_other:
      'Hãy bật {{actions}} trước: các thao tác này không bao giờ tự động bật.',
    noticeManagedRequirement_one:
      '{{actions}} do ứng dụng quản lý và không thể bật tại đây.',
    noticeManagedRequirement_other:
      '{{actions}} do ứng dụng quản lý và không thể bật tại đây.',
    noticeManagedDependent_one:
      'Không có gì bị tắt: {{actions}} do ứng dụng quản lý và cần thao tác này.',
    noticeManagedDependent_other:
      'Không có gì bị tắt: {{actions}} do ứng dụng quản lý và cần thao tác này.',
    opensEmpty: 'Trang trống khi mở',
    defaultsAdded: 'Đã cho phép thêm {{actions}} với phạm vi mặc định.',
    adjustOperations: 'Điều chỉnh thao tác',
    usedOn: 'Dùng trên: {{pages}}',
    notOnPage: 'Không dùng trên trang nào',
    missingPage:
      'Vai trò này không mở được {{pages}}: các thao tác này chỉ dùng được qua trang khác hoặc API.',
    sensitive: 'Nhạy cảm',
    highRisk: 'Rủi ro cao',
    settingsPageColumn: 'Mô-đun',
    settingsEntryColumn: 'Mở trang',
    settingsActionsColumn: 'Thao tác',
    enterPage: 'Mở trang',
    searchSettings: 'Tìm trang cài đặt hoặc thao tác',
    settingsVisible: 'Trong Cài đặt hệ thống, vai trò này thấy: {{pages}}.',
    settingsNoneVisible:
      'Vai trò này không thấy trang nào trong Cài đặt hệ thống. Bật “Mở trang” để hiện một trang.',
    settingsPagesOpen: 'Đã mở {{visible}} / {{total}} trang',
    publicPage: 'Mọi người',
    searchPages: 'Tìm trang',
    onlyChecked: 'Chỉ mục đã chọn',
    noMatchingPages: 'Không có trang phù hợp',
    toggleGroup: 'Hiện hoặc ẩn {{group}}',
    usedOnLabel: 'Dùng trên',
    pageOpens: 'Vai trò này mở được trang này',
    pageClosed: 'Vai trò này không mở được trang này',
    humanOnly: 'Chỉ người dùng',
    lapsed: 'Hết hiệu lực',
    quoted: '“{{text}}”',
    filterAll: 'Tất cả',
    filterEnabled: 'Đang bật',
    filterRisky: 'Rủi ro cao / nhạy cảm',
    filterWarnings: 'Cảnh báo',
    searchTab: 'Tìm trong thẻ này',
    undo: 'Hoàn tác',
    showIds: 'Hiện ID quyền',
    noSettingsPageEntry: 'Không có trang riêng',
    pageNotOpen: 'Các thao tác đang bật nhưng vai trò này không mở được trang.',
    openPage: 'Cho phép mở trang',
    pageMissingView:
      'Trang mở được nhưng vai trò này không có quyền xem nội dung trong đó, nên trang sẽ trống.',
    noPageNeeded: 'Không cần trang',
    turnedOff: 'Đã tắt {{actions}}.',
    turnedOffWith:
      'Đã tắt {{actions}} và các thao tác cần đến nó: {{dependents}}.',
    lapsedHeading: 'Không còn dùng được',
    lapsedHint:
      'Các quyền này tham chiếu đến thao tác mà ứng dụng không còn khai báo. Chúng không có tác dụng; hãy gỡ bỏ để dọn gọn vai trò.',
    removeLapsed: 'Gỡ bỏ',
  },
};

export default settings;
