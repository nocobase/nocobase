import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Khóa API sắp hết hạn',
    idle: 'Khóa API không hoạt động',
    expiring: 'Khóa sắp hết hạn.',
    disabling: 'Khóa không hoạt động sắp bị vô hiệu hóa.',
    owner: 'Chủ sở hữu khóa.',
    rule: 'Chủ sở hữu luôn nhận lời nhắc trong ứng dụng.',
    language: 'Dùng ngôn ngữ ưu tiên của chủ sở hữu.',
    name: 'Tên khóa',
    date: 'Ngày hết hạn',
    disable: 'Ngày vô hiệu hóa',
  },
  navigation: {
    personal: 'Khóa API cá nhân',
    system: 'Khóa API',
  },
  permissions: {
    apiKeys: 'Khóa API',
    personalApiKeys: 'Khóa API cá nhân',
    read: 'Xem khóa',
    readDescription: 'Xem khóa hệ thống, khóa của thành viên và quy tắc khóa',
    manage: 'Quản lý khóa',
    manageDescription:
      'Quản lý khóa hệ thống, thu hồi khóa của thành viên và chỉnh sửa quy tắc',
    create: 'Tạo khóa cá nhân',
    createDescription: 'Cho phép thành viên tự tạo khóa API cá nhân của mình',
  },
  templates: {
    readOnly: 'Chỉ đọc',
  },
  common: {
    sameAsMe: 'Giống quyền của tôi',
    custom: 'Tùy chỉnh',
    never: 'Không hết hạn',
    neverUsed: 'Chưa từng dùng',
    expired: 'Đã hết hạn',
    disabled: 'Đã tắt',
    daysLeft_one: 'Còn {{count}} ngày',
    daysLeft_other: 'Còn {{count}} ngày',
    expiresSoon_one: 'Hết hạn sau {{count}} ngày',
    expiresSoon_other: 'Hết hạn sau {{count}} ngày',
    createdOn: 'Tạo ngày {{date}}',
    permissionsCount_one: '{{count}} quyền',
    permissionsCount_other: '{{count}} quyền',
    objectsCount_one: 'trên {{count}} đối tượng',
    objectsCount_other: 'trên {{count}} đối tượng',
    recordsLimited_one: '{{count}} bản ghi đã chọn',
    recordsLimited_other: '{{count}} bản ghi đã chọn',
    cancel: 'Hủy',
    done: 'Xong',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    copyFailed: 'Không sao chép được. Hãy chọn văn bản và tự sao chép.',
    loadFailed: 'Không tải được. Hãy thử lại.',
    retry: 'Thử lại',
    notFound: 'Khóa này không tồn tại hoặc không phải của bạn.',
    signedOut: 'Phiên đăng nhập đã hết hạn',
    signedOutHint: 'Hãy đăng nhập lại để xem các khóa này.',
    forbidden: 'Không có quyền truy cập',
    forbiddenHint:
      'Bạn không có quyền xem các khóa này. Hãy liên hệ quản trị viên.',
  },
  personal: {
    title: 'Khóa API cá nhân',
    description:
      'Khóa cá nhân hoạt động với tư cách của bạn và không có nhiều quyền hơn bạn. Khóa ngừng hoạt động khi bạn rời nhóm hoặc tài khoản bị tắt. Với các tích hợp dài hạn, hãy dùng khóa hệ thống.',
    myKeys: 'Khóa cá nhân',
    count_one: '{{count}} khóa',
    count_other: '{{count}} khóa',
    newKey: 'Tạo khóa cá nhân',
    empty: 'Bạn chưa có khóa API nào',
    emptyCannotCreate: 'Vai trò của bạn không cho phép tạo khóa.',
    cannotCreate:
      'Vai trò của bạn không cho phép tạo khóa. Bạn vẫn có thể xem và thu hồi các khóa hiện có.',
    columns: {
      name: 'Tên',
      scope: 'Quyền sử dụng',
      expiry: 'Thời hạn',
      lastUsed: 'Lần dùng cuối',
    },
    rotate: 'Xoay vòng',
    revoke: 'Thu hồi',
    open: 'Mở',
    reminderSameAsMe:
      '“{{name}}” — Người giữ khóa này có thể gọi API với mọi quyền hiện tại và tương lai của bạn nhưng không thể dùng khóa để đăng nhập hoặc quản lý tài khoản của bạn. Hãy thu hồi khóa nếu không còn cần đến.',
    reminderIdle:
      '“{{name}}” đã {{days}} ngày không được dùng. Hãy thu hồi nếu không còn cần.',
    revokeTitle: 'Thu hồi “{{name}}”?',
    revokeDescription:
      'Các tích hợp đang dùng khóa này sẽ ngừng hoạt động ngay. Không thể hoàn tác thao tác này.',
    revoked: 'Đã thu hồi khóa',
    revokeFailed: 'Không thu hồi được khóa.',
    rotateTitle: 'Xoay vòng “{{name}}”?',
    rotateDescription:
      'Giá trị cũ ngừng hoạt động ngay. Tên và quyền được giữ nguyên. Thời hạn được tính lại từ lúc xoay vòng và có thể ngắn hơn do giới hạn hiện tại.',
    rotateFailed: 'Không xoay vòng được khóa.',
    rotated: 'Giá trị mới của “{{name}}”',
    emptyHint:
      'Tạo một khóa để gọi API với tư cách của bạn từ tập lệnh hoặc công cụ.',
  },
  system: {
    title: 'Khóa API',
    refresh: 'Làm mới',
    description:
      'Quản lý khóa hệ thống, xem xét khóa của thành viên và đặt quy tắc khóa. Với các lệnh gọi của riêng bạn, hãy dùng Khóa API cá nhân.',
    descriptionWithLink:
      'Quản lý khóa hệ thống, xem xét khóa của thành viên và đặt quy tắc khóa. Với các lệnh gọi của riêng bạn, hãy dùng {{link}}.',
    tabs: {
      system: 'Khóa hệ thống',
    },
    personalKeys: 'Khóa API cá nhân',
    more: 'Thao tác khác',
    memberReview: 'Xem xét khóa của thành viên',
    keyRules: 'Quy tắc khóa',
    newKey: 'Tạo khóa hệ thống',
    search: 'Tìm khóa',
    clearSearch: 'Xóa tìm kiếm',
    empty: 'Chưa có khóa hệ thống nào',
    columns: {
      status: 'Trạng thái',
    },
    ownedBy: 'Người phụ trách: {{name}}',
    noOwner: 'Chưa có người phụ trách',
    managedTag: 'Được quản lý · {{title}}',
    statusEnabled: 'Đã bật',
    enable: 'Bật',
    disable: 'Tắt',
    enabled: 'Đã bật khóa',
    disabled: 'Đã tắt khóa',
    delete: 'Xóa',
    deleted: 'Đã xóa khóa',
    failed: 'Không lưu được thay đổi.',
    disableTitle: 'Tắt “{{name}}”?',
    disableDescription:
      'Các lệnh gọi dùng khóa này sẽ thất bại ngay cho đến khi khóa được bật lại. Quyền và lịch sử thay đổi được giữ nguyên.',
    disableManaged:
      'Các lệnh gọi dùng khóa này sẽ thất bại ngay và {{title}} sẽ được báo rằng khóa đã tắt.',
    deleteTitle: 'Xóa “{{name}}”?',
    deleteDescription:
      'Khóa, tài khoản dịch vụ và các quyền của khóa sẽ bị xóa. Các tích hợp đang dùng khóa sẽ ngừng hoạt động. Không thể hoàn tác thao tác này.',
    deleteManaged:
      'Khóa, tài khoản dịch vụ và các quyền của khóa sẽ bị xóa, và {{title}} sẽ được thông báo. Không thể hoàn tác thao tác này.',
    create: {
      title: 'Tạo khóa hệ thống',
      breadcrumb: 'Tạo khóa hệ thống',
      namePlaceholder: 'Ví dụ: đồng bộ ERP',
      descriptionPlaceholder: 'Không bắt buộc: nơi gọi khóa và mục đích',
      owner: 'Người phụ trách',
      ownerHint:
        'Nhận nhắc nhở hết hạn và thông báo về khóa. Khóa không hoạt động với tư cách của người này và vẫn dùng được nếu họ rời đi.',
      expiryHint:
        'Hãy xoay vòng khóa trước khi hết hạn; tài khoản dịch vụ và quyền vẫn giữ nguyên.',
      dataRules:
        'Chỉ có thể chọn tất cả bản ghi hoặc các bản ghi cụ thể: khóa hệ thống không phải là thành viên, nên không áp dụng được “của tôi” và các phạm vi tính theo người dùng. Quy tắc hạn chế vẫn áp dụng.',
    },
    created: {
      title: 'Đã tạo khóa hệ thống',
      identity: 'Tài khoản dịch vụ riêng',
    },
    detail: {
      breadcrumb: 'Khóa hệ thống',
      edit: 'Chỉnh sửa',
      check: 'Kiểm tra quyền',
      permissions: 'Quyền',
      activity: 'Lịch sử thay đổi',
      save: 'Lưu',
      saved: 'Đã lưu quyền',
      discard: 'Bỏ thay đổi',
      saveHint:
        'Thay đổi có hiệu lực ngay sau khi lưu. Bạn có thể xem quyền trước và sau trong Lịch sử thay đổi.',
      managed:
        'Do {{title}} quản lý: quyền và việc xoay vòng được thay đổi tại đó. Ở đây bạn có thể xem, tắt hoặc xóa khóa.',
      rotateDescription:
        'Khóa sẽ có giá trị mới và giá trị cũ ngừng hoạt động ngay. Tài khoản dịch vụ, tên, quyền và lịch sử thay đổi được giữ nguyên.',
    },
    activity: {
      create: 'Tạo',
      update: 'Chỉnh sửa',
      permissions: 'Thay đổi quyền',
      rotate: 'Xoay vòng',
      disable: 'Tắt',
      enable: 'Bật',
      delete: 'Xóa',
      adopt: 'Nhập',
      system: 'Hệ thống',
      before: 'Trước',
      after: 'Sau',
      nothing: 'Không có',
      showAll: 'Hiện mọi thay đổi',
      collapse: 'Thu gọn',
      more: 'Thêm {{count}} mục',
      summary: 'Trước: {{before}} · Sau: {{after}}',
      addedCount: 'Thêm {{count}}',
      removedCount: 'Gỡ bỏ {{count}}',
      changedCount: 'Thay đổi {{count}}',
      expiryDays_one: 'Hết hạn sau {{count}} ngày',
      expiryDays_other: 'Hết hạn sau {{count}} ngày',
      expiryNever: 'Không hết hạn',
      initialPermissions: 'Quyền ban đầu',
      nameChanged: 'Tên: {{before}} → {{after}}',
      descriptionChanged: 'Mô tả: {{before}} → {{after}}',
      ownerAssigned: 'Đã chỉ định người phụ trách',
      ownerRemoved: 'Đã gỡ bỏ người phụ trách',
      ownerReassigned: 'Đã đổi người phụ trách',
      rotatedPrefix: 'Tiền tố khóa mới:',
      disabledIdle: 'Tự động tắt sau {{days}} ngày không dùng',
    },
    emptyHint:
      'Tạo một khóa để hệ thống tích hợp gọi API mà không cần tài khoản cá nhân.',
  },
  members: {
    hint: 'Xem tóm tắt quyền và lần dùng cuối của khóa cá nhân thuộc mọi thành viên. Người có quyền quản lý có thể thu hồi khóa. Giá trị khóa được ẩn và không thể thay đổi quyền.',
    inheritsMember: 'Theo quyền của thành viên',
    search: 'Tìm khóa hoặc thành viên',
    filter: 'Hiển thị',
    filters: {
      all: 'Tất cả',
      sameAsMember: 'Theo quyền của thành viên',
      idle: 'Không dùng trong {{count}} ngày',
    },
    reset: 'Đặt lại',
    columns: {
      member: 'Thành viên',
    },
    empty: 'Chưa có khóa nào của thành viên',
    previous: 'Trước',
    next: 'Sau',
    revokeTitle: 'Thu hồi “{{name}}” của {{member}}?',
    revokeDescription:
      'Các tích hợp đang dùng khóa này sẽ ngừng hoạt động ngay và {{member}} không thể khôi phục khóa. Không thể hoàn tác thao tác này.',
    revoked: 'Đã thu hồi khóa',
    emptyHint: 'Khóa cá nhân do thành viên tạo sẽ hiển thị tại đây để xem xét.',
  },
  rules: {
    newKeysOnly:
      'Quy tắc chỉ áp dụng cho khóa được tạo hoặc xoay vòng từ bây giờ; khóa hiện có giữ nguyên thời hạn.',
    whoMay: 'Đến Vai trò và quyền',
    sameAsMe: {
      title: 'Quyền của khóa cá nhân',
      description:
        'Khi bật, thành viên có thể tạo khóa cá nhân “Giống quyền của tôi”. Người giữ khóa có thể gọi API với mọi quyền của chủ sở hữu nhưng không thể dùng khóa để đăng nhập hoặc quản lý tài khoản. Khi tắt, mỗi khóa cá nhân mới phải chọn quyền cụ thể.',
      allow: 'Cho phép thành viên tạo khóa có mọi quyền của họ',
    },
    maxDays: {
      title: 'Thời hạn tối đa của khóa cá nhân',
      description:
        'Khóa cá nhân có quyền được chọn không thể vượt quá thời hạn này.',
    },
    defaultDays: {
      title: 'Thời hạn mặc định của khóa cá nhân mới',
      description: 'Giá trị ban đầu của thời hạn khi thành viên tạo khóa.',
    },
    idle: {
      title: 'Tắt khóa không dùng trong',
      description:
        'Áp dụng cho khóa cá nhân và khóa hệ thống được tạo hoặc xoay vòng từ bây giờ; khóa tạo trước đó giữ quy tắc cũ. Chủ sở hữu hoặc người phụ trách được thông báo trước một tuần.',
      off: 'Tắt',
    },
    noLimit: 'Không giới hạn',
    readOnly:
      'Chỉ người có quyền quản lý khóa hệ thống mới thay đổi được quy tắc.',
    saved: 'Đã lưu quy tắc',
    restored: 'Đã khôi phục quy tắc',
    failed: 'Không lưu được quy tắc.',
    allowed: 'cho phép',
    notAllowed: 'không cho phép',
    sourceLabel: 'Nguồn:',
    source: {
      default: 'Mặc định',
      config: 'config.yml',
      environment: 'Biến môi trường',
      store: 'Lưu trên trang này',
      code: 'Mã ứng dụng',
    },
    reason: {
      environment: 'Để thay đổi quy tắc này, hãy sửa {{name}}.',
      locked: 'Cấu hình triển khai không cho phép thay đổi (config.locked).',
      notWritable:
        'Do cấu hình triển khai thiết lập; hãy thay đổi trong config.yml.',
    },
    restoreConfig: 'Khôi phục giá trị trong config.yml ({{value}})',
    restoreDefault: 'Khôi phục giá trị mặc định ({{value}})',
    storeDisabled:
      'Ứng dụng này không lưu cài đặt khi đang chạy (config.store.type: none). Hãy thay đổi quy tắc trong config.yml hoặc các biến môi trường API_KEYS_*, rồi khởi động lại.',
    shadowed:
      'Đã lưu, nhưng giá trị đang dùng vẫn do biến môi trường quyết định: {{names}}.',
    errors: {
      conflict:
        'Người khác đã thay đổi cài đặt trước bạn. Các quy tắc mới nhất đã được tải; hãy kiểm tra rồi lưu lại.',
      conflictPending:
        'Người khác đã thay đổi cài đặt trước bạn và máy chủ này chưa tải thay đổi đó. Thay đổi của bạn vẫn được giữ; hãy lưu lại sau giây lát.',
      readOnly: 'Ứng dụng này không thể lưu quy tắc khi đang chạy.',
      locked: 'Cấu hình triển khai đã khóa một quy tắc bạn vừa thay đổi.',
      invalid:
        'Có quy tắc nằm ngoài khoảng cho phép. Hãy kiểm tra giá trị rồi lưu lại.',
      forbidden: 'Bạn không có quyền thay đổi quy tắc.',
      failed: 'Không lưu được quy tắc.',
    },
    leave: {
      title: 'Bỏ các thay đổi chưa lưu?',
      description: 'Các thay đổi của bạn đối với quy tắc khóa chưa được lưu.',
      keep: 'Tiếp tục chỉnh sửa',
      discard: 'Bỏ thay đổi',
    },
  },
  check: {
    systemKey: 'Khóa hệ thống',
    personalKey: 'Khóa cá nhân',
    systemIdentity: 'Khóa hệ thống',
    search: 'Tìm kiếm',
    change: 'Đổi',
    none: 'Không tìm thấy kết quả nào',
    loadMore: 'Tải thêm ({{shown}}/{{total}})',
    loading: 'Đang tải…',
  },
  create: {
    title: 'Tạo khóa cá nhân',
    breadcrumb: 'Tạo khóa cá nhân',
    name: 'Tên',
    namePlaceholder: 'Ví dụ: đồng bộ báo cáo',
    description: 'Mô tả',
    descriptionPlaceholder:
      'Không bắt buộc: máy hoặc quy trình nào sử dụng khóa',
    scope: 'Quyền',
    custom: 'Tùy chỉnh (khuyên dùng)',
    customHint:
      'Chọn từ các quyền hiện tại của bạn; không thể thay đổi sau khi tạo. Bạn cần tự chọn các thao tác nhạy cảm và rủi ro cao.',
    sameAsMe: 'Giống quyền của tôi',
    highRisk: 'Rủi ro cao',
    sameAsMeHint:
      'Qua API, khóa làm được mọi việc mà vai trò của bạn cho phép, và quyền của khóa thay đổi theo vai trò của bạn.',
    sameAsMeKeeps:
      'Bao gồm mọi thao tác API mà vai trò của bạn cho phép, kể cả thao tác nhạy cảm và rủi ro cao, đồng thời tuân theo mọi quy tắc dữ liệu áp dụng cho bạn.',
    sameAsMeNever:
      'Không bao gồm quyền truy cập trang và việc phê duyệt mã thiết bị trong trình duyệt.',
    sameAsMeOff:
      'Quản trị viên đã tắt lựa chọn này: khóa cá nhân phải chỉ định quyền cụ thể. Hãy liên hệ quản trị viên nếu bạn cần dùng.',
    sameAsMeOffManager:
      'Đã tắt: khóa cá nhân phải chỉ định quyền cụ thể. Để bật, hãy vào Cài đặt hệ thống → Khóa API → Quy tắc khóa và bật “Cho phép thành viên tạo khóa có mọi quyền của họ”.',
    goToKeyRules: 'Đến Quy tắc khóa',
    sameAsMeWarning:
      'Người giữ khóa này có thể gọi API với mọi quyền hiện tại và tương lai của bạn nhưng không thể dùng khóa để đăng nhập hoặc quản lý tài khoản của bạn. Chỉ dùng khóa trong các tập lệnh đáng tin cậy trên thiết bị của bạn.',
    expiry: 'Hết hạn sau',
    days_one: '{{count}} ngày',
    days_other: '{{count}} ngày',
    never: 'Không hết hạn',
    neverDiscouraged: 'Không nên để khóa không hết hạn.',
    maxDays_one: 'Quản trị viên cho phép tối đa {{count}} ngày.',
    maxDays_other: 'Quản trị viên cho phép tối đa {{count}} ngày.',
    template: 'Bắt đầu từ mẫu…',
    quick: 'Thiết lập nhanh',
    everything: 'Mọi thao tác tôi được làm',
    readOnly: 'Chỉ đọc',
    clear: 'Bỏ chọn',
    dataRules:
      'Những bản ghi mà khóa thấy được còn phụ thuộc vào quy tắc dữ liệu (phạm vi truy cập mặc định, quy tắc chia sẻ và quy tắc hạn chế), giống hệt với bạn.',
    records: 'Bản ghi:',
    allRecords: 'Tất cả',
    selectedRecords_one: 'Đã chọn {{count}}',
    selectedRecords_other: 'Đã chọn {{count}}',
    noneSelected: 'Chưa chọn bản ghi nào',
    pickRecords: 'Giới hạn ở một số bản ghi',
    moreRecords: 'Hiện thêm',
    searchRecords: 'Tìm kiếm',
    noRecords: 'Không có bản ghi nào để chọn',
    useAll: 'Tất cả bản ghi',
    nothingSelected: 'Chọn ít nhất một quyền.',
    pickRequired: 'Hãy chọn bản ghi cho {{name}}.',
    submit: 'Tạo khóa',
    submitting: 'Đang tạo…',
    failed: 'Không tạo được khóa.',
    errors: {
      API_KEY_CREATION_FORBIDDEN: 'Vai trò của bạn không cho phép tạo khóa.',
      SAME_AS_ME_DISABLED:
        'Khóa có cùng quyền với bạn đã bị tắt. Hãy chọn các quyền cho khóa.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'Khóa có nhiều quyền hơn quyền hiện tại của bạn. Hãy tải lại rồi chọn lại.',
      KEY_ACTION_HUMAN_ONLY:
        'Trong số này có thao tác chỉ người dùng mới được thực hiện.',
      EXPIRY_REQUIRED: 'Hãy chọn thời hạn của khóa.',
      INVALID_EXPIRY: 'Hãy chọn thời hạn mà quản trị viên cho phép.',
      NAME_REQUIRED: 'Hãy nhập tên.',
      INVALID_NAME: 'Hãy đặt tên khóa dài tối đa 100 ký tự.',
      EMPTY_SCOPE: 'Chọn ít nhất một quyền.',
      SYSTEM_KEY_SCOPE:
        'Khóa hệ thống không đại diện cho thành viên nào: hãy chọn tất cả bản ghi hoặc các bản ghi cụ thể, không chọn phạm vi tính theo người dùng.',
      INVALID_OWNER:
        'Hãy chọn một thành viên đang hoạt động làm người phụ trách.',
      SYSTEM_KEY_MANAGED:
        'Khóa này được quản lý ở nơi khác: hãy thay đổi quyền và xoay vòng khóa tại đó.',
    },
  },
  created: {
    title: 'Đã tạo khóa',
    onceOnly:
      'Khóa chỉ hiển thị một lần duy nhất này. Hãy sao chép ngay: sau khi rời trang, bạn không thể xem lại mà chỉ có thể xoay vòng khóa.',
    secret: 'Khóa',
    name: 'Tên',
    identity: 'Hoạt động với tư cách',
    you: 'Bạn ({{name}})',
    expires: 'Hết hạn vào',
    example: 'Dùng thử',
    done: 'Tôi đã lưu khóa',
  },
  detail: {
    breadcrumb: 'Khóa',
    key: 'Khóa',
    expires: 'Hết hạn vào',
    lastUsed: 'Lần dùng cuối',
    description: 'Mô tả',
    what: 'Quyền sử dụng',
    sameAsMe:
      'Khóa này thực hiện được mọi thao tác API mà vai trò của bạn cho phép, kể cả thao tác nhạy cảm, rủi ro cao và các quyền bạn được cấp sau này, đồng thời tuân theo cùng quy tắc dữ liệu như bạn. Khóa không bao gồm quyền truy cập trang và việc phê duyệt mã thiết bị trong trình duyệt.',
    lapsed_one:
      '{{count}} quyền không còn hiệu lực: bạn không còn quyền này nên khóa cũng mất theo. Quyền sẽ trở lại khi bạn được cấp lại.',
    lapsed_other:
      '{{count}} quyền không còn hiệu lực: bạn không còn các quyền này nên khóa cũng mất theo. Chúng sẽ trở lại khi bạn được cấp lại.',
    fixed:
      'Không thể thay đổi quyền của khóa cá nhân. Nếu cần thêm quyền, hãy tạo khóa mới và thu hồi khóa này.',
    records: 'Bản ghi: {{records}}',
  },
};

export default viVN;
