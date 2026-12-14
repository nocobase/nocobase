import type { ConfigClientResource } from './en-US.js';

const viVN: ConfigClientResource = {
  access: {
    section: 'Hệ thống',
    settings: { application: 'Cấu hình ứng dụng' },
    actions: { read: 'Xem', update: 'Thay đổi' },
  },
  common: { close: 'Đóng', loading: 'Đang tải' },
  workspace: {
    toolbar: 'Tìm kiếm và lọc cài đặt',
    entryDiscard:
      'Nội dung bạn đã nhập trong biểu mẫu này chưa được lưu và sẽ bị mất.',
    summary:
      'Quản lý cài đặt khi chạy, xem nguồn gốc của từng giá trị và giữ các phiên bản đồng bộ.',
    help: 'Cách các giá trị kết hợp',
    toggle: 'Hiện hoặc ẩn danh sách mục',
    title: 'Các mục',
    description: 'Chọn một mục cấu hình để xem các cài đặt của nó.',
    categories: 'Danh mục',
    collapseAll: 'Thu gọn tất cả',
    expandAll: 'Mở rộng tất cả',
    status: 'Lọc theo trạng thái',
    clearSearch: 'Xóa tìm kiếm',
    results:
      'Số mục có kết quả: {{count}}. Chọn một mục bên trái để cuộn tới; bộ lọc được giữ nguyên.',
    copy: 'Sao chép lệnh',
    copied: 'Đã sao chép lệnh',
    copyFailed: 'Không thể sao chép lệnh',
    inherited: 'Chưa đặt · dùng {{value}}',
    notSet: 'Chưa đặt',
    changesOpen: 'Xem thay đổi',
    changesTitle: 'Thay đổi chưa lưu',
    jump: 'Đi tới cài đặt',
    undo: 'Hoàn tác thay đổi này',
    leaveTitle: 'Bỏ các thay đổi chưa lưu?',
    leaveDescription: 'Các thay đổi cài đặt chưa lưu sẽ bị mất.',
    stay: 'Tiếp tục chỉnh sửa',
    discard: 'Bỏ và rời đi',
    entriesNote:
      'Các mục được kiểm tra và lưu trong hộp thoại riêng, tách biệt với thanh lưu.',
    sync: 'Đồng bộ',
    heartbeat: 'Nhịp tim',
    nodesTitle: 'Các phiên bản',
    nodesDescription:
      'Phiên bản kho mà mỗi phiên bản đang chạy, những gì chờ khởi động lại và dấu vân tay của lớp tệp và lớp môi trường.',
    readWrite: 'Có thể sửa trực tuyến',
    readOnly: 'Chỉ đọc',
    pendingBadge: 'Chờ khởi động lại',
    unsavedBadge: 'Thay đổi chưa lưu: {{count}}',
    hitsBadge: 'Kết quả: {{count}}',
  },
  nav: {
    title: 'Cấu hình ứng dụng',
    description:
      'Thiết lập thời gian chạy, nguồn của từng giá trị và đồng bộ phiên bản',
  },
  page: {
    title: 'Cấu hình ứng dụng',
    precedence:
      'Các giá trị được kết hợp theo thứ tự: biến môi trường > thay đổi trực tuyến (store) > tệp cấu hình (config.yml) > mặc định tích hợp. Giá trị bí mật không bao giờ được hiển thị.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Không thể làm mới. Cấu hình đang hiển thị được tải trước đó.',
    refresh: 'Làm mới',
    loadFailed: 'Không thể tải cấu hình.',
    retry: 'Thử lại',
    tabs: { items: 'Thiết lập', nodes: 'Đồng bộ phiên bản' },
    single: 'đơn',
    pending: {
      title_one:
        '{{count}} thiết lập đã được lưu và có hiệu lực sau khi khởi động lại',
      title_other:
        '{{count}} thiết lập đã được lưu và có hiệu lực sau khi khởi động lại',
      all: ' (bao gồm các thiết lập cần khởi động lại mọi phiên bản)',
      paths: 'Đang chờ: {{paths}}',
      showOnly: 'Chỉ hiển thị các mục này',
      restart: 'Khởi động lại để áp dụng',
    },
    noStore: {
      title: 'Chỉ đọc: kho cấu hình thời gian chạy đang tắt',
      description:
        'Để thay đổi thiết lập tại đây và giữ các phiên bản đồng bộ, hãy đặt config.store.type: database trong config.yml, hoặc APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Bạn có thể xem cấu hình nhưng không thể thay đổi',
      description:
        'Thay đổi thiết lập và khởi động lại phiên bản cần quyền “Cấu hình ứng dụng · Thay đổi”.',
    },
    storeErrors: 'Không thể sử dụng một số giá trị đã lưu: {{paths}}',
  },
  filters: {
    search: 'Tìm theo tên, đường dẫn, mô tả hoặc biến môi trường…',
    clear: 'Xóa',
    all: 'Tất cả',
    editable: 'Có thể sửa',
    customized: 'Đã tùy chỉnh',
    pendingRestart: 'Chờ khởi động lại',
    lockedByEnv: 'Môi trường',
    empty: 'Không có thiết lập nào khớp với bộ lọc.',
    reset: 'Đặt lại bộ lọc',
  },
  item: {
    source: {
      store: 'Đã thay đổi trực tuyến',
      deployment: '{{name}}',
      defaults: 'Mặc định',
      runtime: 'Thời gian chạy',
      env: 'Môi trường',
    },
    pendingRestart: 'Chờ khởi động lại',
    needsRestart: 'Cần khởi động lại',
    needsRestartAll: 'Cần khởi động lại mọi phiên bản',
    encrypted: 'Đã mã hóa',
    unsaved: 'Chưa lưu',
    on: 'Bật',
    off: 'Tắt',
    empty: '(trống)',
    secretPlaceholder:
      'Được lưu mã hóa · để trống để giữ nguyên, nhập để thay thế',
    arrayPlaceholder: 'Mảng JSON, ví dụ ["a", "b"]',
    invalidArray: 'Hãy nhập một mảng JSON.',
    undo: 'Hoàn tác',
    reset: 'Khôi phục mặc định',
    clearSecret: 'Xóa',
    willReset: 'Sẽ khôi phục thành {{value}}',
    builtIn: 'mặc định tích hợp',
    running: 'Đang chạy',
    afterRestart: 'sau khi khởi động lại',
    shadowed: 'Giá trị đã lưu {{value}} bị ghi đè bởi {{variable}}',
    defaultValue: 'Mặc định: {{value}} ({{source}})',
    shadowedRunning: 'Đang dùng: {{value}} từ {{variable}}',
    stale: {
      title: 'Không thể lưu thay đổi này nữa:',
      missing: 'cài đặt không còn trong danh sách.',
      action: 'cài đặt không còn chấp nhận thay đổi này.',
      secret: 'thuộc tính bí mật của cài đặt đã thay đổi.',
      type: 'kiểu của cài đặt đã thay đổi.',
      permission: 'bạn không còn quyền thay đổi cài đặt.',
      undo: 'Hoàn tác thay đổi không hợp lệ',
    },
    secretNote: 'Được lưu mã hóa và không bao giờ hiển thị',
    details: 'Nguồn và CLI',
    hideDetails: 'Ẩn',
    readonly: {
      bootstrap: 'Được tải khi khởi động',
      shadowedByEnv: 'Được đặt bởi biến môi trường',
      shadowedByEnvNamed: 'Được đặt bởi {{variable}}',
      locked: 'Bị khóa bởi triển khai',
      noPermission: 'Chỉ xem',
      storeDisabled: 'Kho đang tắt',
      notWritable: 'Không thể thay đổi trực tuyến',
      variantKey: 'Chọn một biến thể',
      unknownPath: 'Không thể thay đổi trực tuyến',
      default: 'Chỉ đọc',
    },
    provenance: {
      path: 'Đường dẫn',
      apply: 'Có hiệu lực',
      base: 'Giá trị không tính kho',
      variable: 'Biến môi trường',
      none: 'Không có',
      cli: 'Lệnh CLI tương đương',
      applyValues: {
        live: 'live (áp dụng ngay)',
        restart: 'restart (sau khi phiên bản này khởi động lại)',
        'restart-all': 'restart-all (sau khi mọi phiên bản khởi động lại)',
      },
    },
  },
  draft: {
    count_one: '{{count}} thay đổi chưa lưu',
    count_other: '{{count}} thay đổi chưa lưu',
    note: 'Các thay đổi được kiểm tra bằng chạy thử trước khi được lưu cùng nhau.',
    stale:
      'Hãy hoàn tác thay đổi ở các thiết lập không còn được cung cấp như trước: {{paths}}',
    discard: 'Hủy bỏ',
    discardStale: 'Hoàn tác các thay đổi không hợp lệ',
    review: 'Kiểm tra và lưu ({{count}})',
    checking: 'Đang kiểm tra…',
  },
  save: {
    title: 'Xem lại các thay đổi',
    description:
      'Dựa trên phiên bản kho #{{revision}}; {{count}} thay đổi sẽ được lưu.',
    effect: {
      now: 'Mọi thay đổi có hiệu lực ngay; không cần khởi động lại.',
      restart:
        'Một số thay đổi có hiệu lực sau khi các phiên bản khởi động lại.',
      restartAll:
        'Một số thay đổi chỉ có hiệu lực sau khi mọi phiên bản khởi động lại.',
      shadowed:
        'Một biến môi trường ghi đè một số thay đổi, nên giá trị đang chạy được giữ nguyên.',
    },
    verdict: {
      now: 'Ngay lập tức',
      restart: 'Sau khi khởi động lại',
      restartAll: 'Sau khi mọi phiên bản khởi động lại',
      shadowed: 'Bị môi trường ghi đè',
    },
    set: 'Thay đổi',
    unset: 'Đặt lại',
    secretChanged: 'giá trị bí mật mới',
    audit:
      'Nhật ký kiểm toán ghi lại đường dẫn, phiên bản và người lưu, không bao giờ ghi giá trị bí mật.',
    stale:
      'Thay đổi hoặc phiên bản kho đã thay đổi sau khi kiểm tra. Hãy kiểm tra lại trước khi lưu.',
    blocked:
      'Một số thay đổi không thể lưu như hiện tại. Hãy quay lại và hoàn tác các thay đổi không hợp lệ trước.',
    recheck: 'Kiểm tra lại',
    back: 'Quay lại chỉnh sửa',
    confirm: 'Lưu',
    saving: 'Đang lưu…',
    savedNow: 'Đã lưu phiên bản #{{revision}}; các thay đổi đã có hiệu lực.',
    savedRestart:
      'Đã lưu phiên bản #{{revision}}; một số thay đổi có hiệu lực sau khi khởi động lại.',
    savedShadowed:
      'Đã lưu phiên bản #{{revision}}; một biến môi trường giữ nguyên giá trị đang chạy.',
    unchanged: 'Không có gì thay đổi.',
    conflict:
      'Người khác đã lưu cấu hình trước (hiện là phiên bản #{{revision}}). Hãy làm mới để xem thay đổi của họ; các thay đổi chưa lưu của bạn vẫn được giữ.',
    conflictRefresh: 'Làm mới',
    invalid: 'Các thay đổi bị từ chối:',
    failed: 'Không thể lưu các thay đổi.',
  },
  restart: {
    title: 'Khởi động lại phiên bản để áp dụng các thiết lập đang chờ',
    description:
      'Yêu cầu hệ thống triển khai khởi động lại các phiên bản ứng dụng.',
    remote: 'Giá trị sau khi khởi động lại chỉ các phiên bản khác biết.',
    allWarning:
      'Lần khởi động lại này áp dụng một thiết lập cần khởi động lại mọi phiên bản, nên tất cả phiên bản sẽ khởi động lại.',
    nothing: 'Không có thiết lập nào đang chờ khởi động lại.',
    scope: 'Phiên bản nào',
    scopes: {
      auto: 'Tự động (khuyến nghị)',
      autoDescription:
        'Khởi động lại mọi phiên bản cùng lúc khi một thiết lập yêu cầu, nếu không thì lần lượt từng phiên bản.',
      rolling: 'Lần lượt (cuốn chiếu)',
      rollingDescription:
        'Khởi động lại các phiên bản lần lượt để ứng dụng luôn sẵn sàng.',
      all: 'Tất cả cùng lúc',
      allDescription:
        'Khởi động lại mọi phiên bản cùng nhau, cho các thiết lập mà mọi phiên bản phải dùng chung.',
    },
    cancel: 'Hủy',
    confirm: 'Khởi động lại',
    restarting: 'Đang yêu cầu…',
    requested: 'Đã yêu cầu khởi động lại ({{scope}}).',
    unavailable: 'Triển khai này không thể khởi động lại phiên bản từ đây.',
    unavailableHint:
      'Hãy khởi động lại thủ công từng phiên bản ứng dụng, ví dụ qua trình quản lý tiến trình.',
    notNeeded: 'Không có thiết lập nào đang chờ khởi động lại.',
    failed: 'Không thể yêu cầu khởi động lại.',
  },
  nodes: {
    online: 'Phiên bản trực tuyến',
    applied: 'Đã dùng kho mới nhất',
    pending: 'Chờ khởi động lại',
    notifier: 'Bộ thông báo',
    shared: 'dùng chung',
    local: 'chỉ tiến trình này',
    unknown: 'không rõ',
    restart: 'Khởi động lại các phiên bản đang chờ',
    unavailableTitle: 'Không có trạng thái đồng bộ phiên bản ở chế độ này',
    unavailable:
      'Trạng thái phiên bản cần một kho cấu hình có theo dõi phiên bản, chẳng hạn APP_CONFIG_STORE=database. Mỗi thiết lập ở đây được xác định từ config.yml và môi trường của phiên bản này.',
    loadFailed: 'Không thể tải trạng thái phiên bản.',
    warnings: {
      localNotifier:
        'Các phiên bản không được thông báo về thay đổi ngay lập tức',
      diverged: 'Các phiên bản đang chạy với thiết lập triển khai khác nhau',
      deploymentDiverged:
        'Một số phiên bản đọc config.yml hoặc lớp triển khai khác. Hãy kiểm tra các tệp dùng để triển khai từng phiên bản.',
      envDiverged:
        'Một số phiên bản chạy với biến môi trường khác nhau. Hãy kiểm tra môi trường của từng phiên bản.',
    },
    columns: {
      node: 'Phiên bản',
      state: 'Trạng thái đồng bộ',
      revision: 'Phiên bản kho',
      pending: 'Chờ khởi động lại',
      layers: 'Triển khai / môi trường',
      times: 'Lần đồng bộ / heartbeat gần nhất',
    },
    state: {
      synced: 'Đã đồng bộ',
      lagging: 'Chậm',
      pending: 'Chờ khởi động lại',
      error_one: 'Lỗi tải',
      error_other: 'Lỗi tải ({{count}})',
      offline: 'Ngoại tuyến',
    },
    none: 'Không có',
  },
  categories: {
    app: 'Ứng dụng và giao diện',
    business: 'Nghiệp vụ và tích hợp',
    security: 'Tài khoản và bảo mật',
    runtime: 'API và cụm máy',
    extensions: 'Tiện ích mở rộng',
    bootstrap: 'Hạ tầng khởi động',
  },
  sections: {
    client: {
      title: 'Giao diện',
      description: 'Thương hiệu, logo, bảng màu, chủ đề và bố cục điều hướng',
    },
    app: {
      title: 'Ứng dụng',
      description: 'Nguồn công khai, đường dẫn gốc và định danh ứng dụng',
    },
    i18n: {
      title: 'Ngôn ngữ',
      description: 'Ngôn ngữ giao diện mặc định cho khách mới',
    },
    spa: {
      title: 'Ứng dụng một trang',
      description: 'Nơi phục vụ ứng dụng trình duyệt',
    },
    mail: {
      title: 'Hộp thư',
      description: 'Nhà cung cấp thư cho hộp thư cá nhân, nhóm và đồng bộ thư',
    },
    drive: {
      title: 'Lưu trữ tệp',
      description: 'Ổ lưu trữ và ổ mặc định cho tệp tải lên',
    },
    mailers: {
      title: 'Người gửi hệ thống',
      description:
        'Người gửi thư đặt lại mật khẩu, lời mời và thư hệ thống khác',
    },
    notification: {
      title: 'Kênh thông báo',
      description: 'Kênh email, SMS và webhook dùng để gửi thông báo',
    },
    agents: {
      title: 'Tác tử AI',
      description: 'Lượt chạy, hội thoại và trình chạy của tác tử',
    },
    push: {
      title: 'Thông báo đẩy',
      description: 'Liên hệ và khóa của thông báo đẩy trên trình duyệt',
    },
    auth: {
      title: 'Xác thực',
      description: 'Phương thức đăng nhập, đăng ký và đặt lại mật khẩu',
    },
    session: {
      title: 'Phiên',
      description: 'Kho lưu phiên, thời hạn và cookie',
    },
    users: {
      title: 'Người dùng',
      description: 'Quản trị viên đầu tiên và mặc định người dùng',
    },
    authorization: {
      title: 'Phân quyền',
      description: 'Mặc định vai trò và kiểm soát truy cập',
    },
    sso: {
      title: 'Đăng nhập một lần',
      description: 'Nhà cung cấp danh tính cho các ứng dụng kết nối',
    },
    platform: {
      title: 'Đăng nhập nền tảng',
      description: 'Đăng nhập qua ứng dụng chính',
    },
    api: {
      title: 'API và giới hạn',
      description:
        'Kích thước nội dung, thời gian chờ và giới hạn yêu cầu của /api',
    },
    logging: {
      title: 'Nhật ký',
      description: 'Mức nhật ký, tệp và đầu ra bảng điều khiển',
    },
    audit: {
      title: 'Nhật ký kiểm toán',
      description: 'Những sự kiện được ghi lại',
    },
    jobs: {
      title: 'Tác vụ nền',
      description: 'Backend tác vụ và backend mặc định',
    },
    caching: {
      title: 'Bộ nhớ đệm',
      description: 'Nhà cung cấp bộ nhớ đệm và nhà cung cấp mặc định',
    },
    concurrency: {
      title: 'Khóa',
      description: 'Backend khóa; có thể đổi mặc định trực tuyến',
    },
    queue: {
      title: 'Hàng đợi',
      description: 'Backend hàng đợi và backend mặc định',
    },
    messageBroker: {
      title: 'Trung gian thông điệp',
      description: 'Backend để các phiên bản trao đổi thông điệp',
    },
    scheduler: {
      title: 'Lập lịch',
      description: 'Tác vụ theo lịch và backend tác vụ của chúng',
    },
    realtime: {
      title: 'Thời gian thực',
      description: 'Kết nối thời gian thực với trình duyệt',
    },
    backup: {
      title: 'Sao lưu',
      description: 'Lưu trữ, kết nối và công cụ sao lưu',
    },
    database: {
      title: 'Cơ sở dữ liệu',
      description: 'Kết nối cơ sở dữ liệu, tải khi khởi động',
    },
    server: {
      title: 'Máy chủ',
      description: 'Máy chủ, cổng và đầu ra khi khởi động',
    },
    secrets: {
      title: 'Khóa bí mật',
      description: 'Khóa chính cho các giá trị được mã hóa',
    },
    config: {
      title: 'Kho cấu hình',
      description: 'Nơi lưu thay đổi trực tuyến và cách các phiên bản đồng bộ',
    },
    snowflake: {
      title: 'Tạo ID',
      description: 'Worker và mốc thời gian Snowflake',
    },
  },
  entryGroups: {
    mailProviders: 'Nhà cung cấp thư',
    notificationChannels: 'Kênh',
    driveDisks: 'Ổ lưu trữ',
    sessionStores: 'Kho lưu phiên',
    concurrencyBackends: 'Backend khóa',
    jobsBackends: 'Backend tác vụ',
    queueBackends: 'Backend hàng đợi',
    messageBrokerBackends: 'Backend trung gian',
    cachingProviders: 'Nhà cung cấp bộ nhớ đệm',
    databaseConnections: 'Kết nối',
  },
  variants: { email: 'Email', sms: 'SMS', fs: 'Ổ đĩa cục bộ' },
  sectionNav: {
    label: 'Các phần cấu hình',
    all: 'Tất cả các phần',
    sections: 'Số phần: {{count}}',
    select: 'Phần',
    unsaved: 'Có thay đổi chưa lưu',
    status: {
      editable: 'Có thiết lập bạn có thể thay đổi',
      pending: 'Đang chờ khởi động lại',
      readOnly: 'Chỉ đọc',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml đặt {{path}} dưới dạng một giá trị duy nhất; xem trong danh sách bên dưới và thay đổi trong config.yml.',
    preview: {
      label: 'Xem trước trực tiếp',
      unsaved: 'Bao gồm thay đổi chưa lưu',
      settings: 'Cài đặt hệ thống',
      inHeader: 'Cài đặt',
    },
    brand: {
      title: 'Thương hiệu',
      appTitle: 'Tên ứng dụng',
      favicon: 'Biểu tượng tab trình duyệt',
      imagePlaceholder: '/logo.svg hoặc https://…',
      watermark: 'Hiện hình mờ thương hiệu',
      watermarkDescription:
        'Một hình thương hiệu mờ phía sau phần đầu mỗi trang. Khi chưa đặt, hình hiện nếu ứng dụng chưa có logo riêng.',
      logos: {
        light: 'Logo (chế độ sáng)',
        dark: 'Logo (chế độ tối)',
        mark: 'Biểu tượng logo (chế độ sáng)',
        markDark: 'Biểu tượng logo (chế độ tối)',
      },
    },
    appearance: {
      title: 'Chế độ màu và giao diện',
      scheme: 'Chế độ màu',
      schemes: {
        system: {
          title: 'Theo hệ thống',
          description: 'Sáng hoặc tối theo thiết bị',
        },
        light: {
          title: 'Sáng',
          description: 'Trang sáng, độ tương phản cao',
        },
        dark: {
          title: 'Tối',
          description: 'Trang tối, ít chói',
        },
      },
      theme: 'Giao diện',
      themes: {
        default: {
          title: 'Mặc định',
          description: 'Khoảng cách chuẩn',
        },
        compact: {
          title: 'Gọn',
          description: 'Khoảng cách hẹp hơn, hiển thị nhiều hơn',
        },
      },
    },
    layout: {
      title: 'Điều hướng và bố cục',
      sidebar: 'Kiểu thanh bên',
      sidebars: {
        sidebar: {
          title: 'Sát cạnh',
          description: 'Thanh bên cổ điển cạnh trang',
        },
        floating: {
          title: 'Nổi',
          description: 'Thẻ nổi bo góc',
        },
        inset: {
          title: 'Lồng vào',
          description: 'Trang là thẻ nổi bên cạnh thanh bên',
        },
      },
      entry: 'Lối vào cài đặt hệ thống',
      entries: {
        sidebar: {
          title: 'Thanh bên, góc dưới trái',
          description: 'Dưới phần điều hướng của thanh bên',
        },
        header: {
          title: 'Thanh trên cùng, cạnh ảnh đại diện',
          description: 'Nút cài đặt ở thanh trên cùng, cạnh ảnh đại diện',
        },
        none: {
          title: 'Ẩn',
          description: 'Chỉ mở bằng địa chỉ',
        },
      },
      footer: 'Chân thanh bên',
      footerDescription:
        'Tiêu đề, phụ đề và liên kết ở cuối thanh bên; để trống tiêu đề để dùng chân trang mặc định.',
      footerTitle: 'Tiêu đề',
      footerSubtitle: 'Phụ đề',
      footerHref: 'Liên kết',
    },
    more: 'Cài đặt khác',
  },
  panel: {
    open: 'Mở {{section}}',
    editable: 'Có thể sửa trực tuyến',
    readOnly: 'Chỉ đọc',
    empty: 'Phần này không có thiết lập nào.',
  },
  entries: {
    count: 'Mục: {{count}}',
    add: 'Thêm',
    readOnly: 'Chỉ đọc',
    readOnlyFile: 'Chỉ đọc · config.yml',
    empty: 'Không có mục nào.',
    emptyWritable: 'Chưa có mục nào. Thêm một mục để sử dụng.',
    noReferences:
      'Chưa có {{group}}. Hãy thêm trong mục tương ứng trước, rồi chọn ở đây.',
    currentDefault: 'Mặc định hiện tại',
    protected: 'Tích hợp sẵn, được bảo vệ',
    removing: 'Xóa sau khi khởi động lại',
    removingNote:
      'Mục này đã bị xóa khỏi kho và sẽ biến mất sau khi các phiên bản khởi động lại.',
    view: 'Xem',
    edit: 'Sửa',
    remove: 'Xóa',
    restore: 'Khôi phục mặc định',
    unknownVariant: 'Loại không xác định',
    missing: 'Mục này không còn trong danh sách.',
    locks: {
      unknownVariant: {
        title: 'Không thể sửa loại này tại đây',
        description:
          'Loại của mục này do plugin hoặc config.yml cung cấp nên ở đây chỉ có thể xem.',
      },
      protected: {
        title: 'Tích hợp sẵn và được bảo vệ',
        description:
          'Ứng dụng phụ thuộc vào mục này nên không thể sửa hoặc xóa trực tuyến.',
      },
      notWritable: {
        title: 'Quản lý trong config.yml',
        description:
          'Các mục này thuộc về triển khai. Hãy sửa trong config.yml hoặc biến môi trường rồi khởi động lại.',
      },
      bootstrap: {
        title: 'Tải khi khởi động',
        description:
          'Ứng dụng đọc chúng trước kho cấu hình. Hãy sửa trong config.yml hoặc biến môi trường rồi khởi động lại.',
      },
      locked: {
        title: 'Bị triển khai khóa',
        description: 'Triển khai khóa nhóm này nên không thể sửa trực tuyến.',
      },
      noPermission: {
        title: 'Chỉ xem',
        description: 'Sửa mục cần quyền “Cấu hình ứng dụng · Thay đổi”.',
      },
      storeDisabled: {
        title: 'Kho cấu hình đang tắt',
        description:
          'Bật kho bằng config.store.type: database để sửa mục trực tuyến.',
      },
    },
    conflict:
      'Người khác đã lưu cấu hình trước. Hãy đóng hộp thoại, làm mới rồi thử lại.',
    removeTitle: 'Xóa {{name}}',
    restoreTitle: 'Khôi phục {{name}} về mặc định',
    removeNote:
      'Mục sẽ bị xóa khỏi kho và biến mất sau khi các phiên bản khởi động lại.',
    restoreNote:
      'Các thay đổi trực tuyến sẽ bị gỡ; sau khi khởi động lại, mục dùng lại giá trị từ {{source}}.',
    addTitle: 'Thêm vào {{group}}',
    editTitle: 'Sửa {{name}}',
    writesTo: 'Lưu thành một mục tại {{path}} sau khi chạy thử.',
    sealed: {
      title: 'Chưa đặt khóa bí mật',
      description:
        'Loại này lưu bí mật, cần secrets.keys trong config.yml (hoặc SECRETS_KEYS). Các loại và thiết lập không có bí mật mới vẫn lưu được.',
    },
    variant: 'Loại',
    replaceNote: 'Đổi loại sẽ thay thế toàn bộ mục.',
    advanced: 'Tùy chọn nâng cao ({{count}})',
    dryRunNote:
      'Kiểm tra bằng chạy thử rồi lưu vào bản sửa đổi #{{revision}} của kho.',
    save: 'Kiểm tra và lưu',
    name: 'Tên',
    nameHint:
      'Chữ cái, chữ số, - và _, bắt đầu bằng chữ cái. Không thể đổi tên sau này.',
    nameErrors: {
      required: 'Nhập tên.',
      pattern: 'Dùng chữ cái, chữ số, - và _, bắt đầu bằng chữ cái.',
      reserved: 'Tên này đã được dành riêng.',
      exists: 'Đã có mục cùng tên.',
    },
    errors: {
      required: 'Bắt buộc.',
      number: 'Nhập một số.',
      json: 'Nhập JSON hợp lệ.',
      sealed: 'Không thể lưu cho đến khi đặt khóa bí mật.',
    },
    secretKeep: 'Đã lưu mã hóa · để trống để giữ nguyên',
    shadowed:
      'Đang dùng giá trị của {{variable}}. Khi lưu, giá trị hiển thị ở đây được giữ nguyên.',
    mapPlaceholder: 'Đối tượng JSON, ví dụ {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Người gửi mặc định',
      description: 'Người gửi dùng cho thư hệ thống khi không chỉ định.',
    },
    driveDefault: {
      title: 'Ổ mặc định',
      description: 'Ổ lưu các tệp mới tải lên.',
    },
    publicOrigin: {
      title: 'Địa chỉ công khai',
      description:
        'Địa chỉ người dùng truy cập ứng dụng, dùng cho callback OAuth, lời mời và liên kết chia sẻ.',
    },
    defaultLocale: {
      title: 'Ngôn ngữ mặc định',
      description: 'Ngôn ngữ được dùng khi trình duyệt chưa lưu tùy chọn.',
    },
    appTitle: {
      title: 'Tên ứng dụng',
      description: 'Hiển thị trên tab trình duyệt và trang đăng nhập.',
    },
    defaultColorScheme: {
      title: 'Bảng màu mặc định',
      description: 'Bảng màu được dùng trước khi người dùng chọn riêng.',
    },
    defaultTheme: {
      title: 'Chủ đề mặc định',
      description: 'Chủ đề cài sẵn được dùng trước khi người dùng chọn riêng.',
    },
    appLogoLight: {
      title: 'Logo (chế độ sáng)',
      description:
        'Logo đầy đủ của thanh bên ở chế độ sáng: đường dẫn từ gốc (/assets/...), URL HTTP(S) hoặc ảnh nội tuyến.',
    },
    appLogoDark: {
      title: 'Logo (chế độ tối)',
      description:
        'Logo đầy đủ ở chế độ tối; quay về logo sáng khi chưa thiết lập.',
    },
    appLogoMark: {
      title: 'Biểu tượng logo (chế độ sáng)',
      description:
        'Biểu tượng vuông cho thanh bên thu gọn, trang đăng nhập và liên kết chia sẻ.',
    },
    appLogoMarkDark: {
      title: 'Biểu tượng logo (chế độ tối)',
      description:
        'Biểu tượng vuông ở chế độ tối; quay về biểu tượng sáng, logo tối hoặc logo sáng.',
    },
    appFavicon: {
      title: 'Biểu tượng tab trình duyệt',
      description:
        'Đường dẫn từ gốc (/assets/...), URL HTTP(S) hoặc ảnh nội tuyến cho biểu tượng tab.',
    },
    appWatermark: {
      title: 'Hình mờ nền',
      description:
        'Hiển thị họa tiết hình học NocoBase phía sau nội dung; mặc định tắt khi đã đặt logo riêng.',
    },
    systemSettingsEntry: {
      title: 'Lối vào cài đặt hệ thống',
      description:
        'Nơi mở cài đặt hệ thống: thanh bên, thanh tiêu đề hoặc không ở đâu.',
    },
    personalSettingsOpenMode: {
      title: 'Cách mở cài đặt cá nhân',
      description:
        'Mở cài đặt cá nhân từ menu tài khoản dưới dạng trang hoặc hộp thoại.',
    },
    sidebarFooterTitle: {
      title: 'Tiêu đề chân thanh bên',
      description:
        'Tiêu đề tùy chỉnh hiển thị ở cuối thanh bên thay cho khẩu hiệu NocoBase.',
    },
    sidebarFooterSubtitle: {
      title: 'Phụ đề chân thanh bên',
      description:
        'Dòng phụ bên dưới tiêu đề chân thanh bên tùy chỉnh; cần có tiêu đề.',
    },
    sidebarFooterHref: {
      title: 'Liên kết chân thanh bên',
      description:
        'URL HTTP(S) mở ra khi nhấp vào tiêu đề chân thanh bên tùy chỉnh; cần có tiêu đề.',
    },
    settingsMenuStyle: {
      title: 'Kiểu menu cài đặt',
      description: 'Cách các menu cài đặt nhóm danh mục của chúng.',
    },
    sidebarVariant: {
      title: 'Kiểu thanh bên',
      description: 'Sát cạnh, dạng thẻ nổi hoặc thụt vào.',
    },
    apiBodyLimit: {
      title: 'Giới hạn nội dung API',
      description:
        'Kích thước nội dung yêu cầu lớn nhất mà một route /api chấp nhận.',
    },
    apiTimeout: {
      title: 'Thời gian chờ API',
      description:
        'Thời gian tối đa của một yêu cầu không phải streaming trước khi trả về 503.',
    },
    apiRateLimitMax: {
      title: 'Giới hạn tần suất mỗi máy khách',
      description:
        'Số yêu cầu cho phép từ một địa chỉ máy khách trong mỗi khung thời gian.',
    },
    loggingLevel: {
      title: 'Mức nhật ký',
      description:
        'Mức thấp nhất được ghi vào nhật ký; thay đổi áp dụng mà không cần khởi động lại.',
    },
    loggingPretty: {
      title: 'Nhật ký console dễ đọc',
      description: 'Xuất ra terminal dạng dễ đọc thay vì JSON.',
    },
    auditEnabled: {
      title: 'Nhật ký kiểm toán',
      description: 'Có ghi lại sự kiện kiểm toán hay không.',
    },
    emailAndPassword: {
      title: 'Đăng nhập bằng email và mật khẩu',
      description:
        'Cho phép thành viên đăng nhập bằng tên người dùng hoặc email và mật khẩu.',
    },
    passwordReset: {
      title: 'Tự đặt lại mật khẩu',
      description: 'Cần địa chỉ công khai và người gửi thư.',
    },
    concurrencyDefault: {
      title: 'Backend đồng thời',
      description: 'Backend khóa mà ứng dụng dùng theo mặc định.',
    },
    jobsDefault: {
      title: 'Backend tác vụ',
      description:
        'Nơi chạy các tác vụ theo lịch và tác vụ nền; nhiều phiên bản cần redis.',
    },
    queueDefault: {
      title: 'Backend hàng đợi',
      description: 'Hàng đợi mà công việc nền dùng theo mặc định.',
    },
    configPollInterval: {
      title: 'Chu kỳ thăm dò cấu hình (ms)',
      description:
        'Tần suất mỗi phiên bản kiểm tra kho khi không nhận được thông báo.',
    },
    serverPort: {
      title: 'Cổng máy chủ',
      description: 'Cổng mà máy chủ HTTP lắng nghe.',
    },
    databaseDialect: {
      title: 'Loại cơ sở dữ liệu chính',
      description: 'Loại cơ sở dữ liệu của kết nối chính.',
    },
  },
};

export default viVN;
