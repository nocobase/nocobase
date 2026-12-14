import type { ConfigClientResource } from './en-US.js';

const viVN: ConfigClientResource = {
  access: {
    section: 'Hệ thống',
    settings: { application: 'Cấu hình ứng dụng' },
    actions: { read: 'Xem', update: 'Thay đổi' },
  },
  common: { close: 'Đóng', loading: 'Đang tải' },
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
  groups: {
    all: 'Tất cả thiết lập',
    general: 'Cơ bản và giao diện',
    apiLogging: 'API và nhật ký',
    authMessages: 'Tài khoản và tin nhắn',
    cluster: 'Cụm và đồng thời',
    other: 'Khác',
    bootstrap: 'Hạ tầng khởi động',
    descriptions: {
      general:
        'Địa chỉ công khai, ngôn ngữ mặc định, thương hiệu và điều hướng',
      apiLogging: 'Giới hạn yêu cầu, thời gian chờ và mức nhật ký',
      authMessages: 'Phương thức đăng nhập, phiên, người gửi và kênh thông báo',
      cluster: 'Backend tác vụ, khóa và đồng bộ cấu hình giữa các phiên bản',
      other: 'Thiết lập của các plugin khác, hiển thị theo đường dẫn',
      bootstrap:
        'Được tải khi khởi động; thay đổi trong config.yml hoặc biến môi trường',
      bootstrapCollapsed:
        'Cơ sở dữ liệu, khóa, cổng và các thiết lập khác được tải khi khởi động; nhấp để hiển thị',
    },
    count_one: '{{count}} mục',
    count_other: '{{count}} mục',
    bootstrapReadOnly: 'Chỉ đọc',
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
  catalog: {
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
