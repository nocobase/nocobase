import type { IntegrationsResource } from './en-US.js';

const viVN: IntegrationsResource = {
  navigation: {
    integrations: 'Tích hợp',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Khác',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
    integrationMissing: 'Plugin của nền tảng chưa được đăng ký',
  },
  actions: {
    connect: 'Kết nối',
    retry: 'Thử lại',
    testConnection: 'Kiểm tra kết nối',
    runs: 'Lần chạy',
    delete: 'Ngắt kết nối',
    cancel: 'Hủy',
    close: 'Đóng',
    manage: 'Quản lý',
    view: 'Xem',
    saveConnection: 'Lưu kết nối',
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
  },
  columns: {
    name: 'Tên',
    account: 'Tài khoản',
    integration: 'Nền tảng',
    state: 'Trạng thái',
    lastError: 'Lỗi gần nhất',
    checkedAt: 'Kiểm tra lần cuối',
    actions: 'Thao tác',
  },
  state: {
    notConnected: 'Chưa kết nối',
    disabled: 'Đã tắt',
    ok: 'Đã kết nối',
    error: 'Lỗi',
    off: 'Chưa kiểm tra',
    unchecked: 'Chưa kiểm tra',
    failures: 'Thất bại {{count}} lần liên tiếp',
    pausedUntil: 'Tạm dừng đến {{time}}',
    configured: 'Configured',
    notEnabled: 'Not enabled',
  },
  test: {
    succeeded: 'Kết nối hoạt động.',
    failed: 'Kiểm tra kết nối thất bại.',
    skipped: 'Một lần chạy khác đang diễn ra; vui lòng thử lại sau.',
    capabilitiesMissing: 'Đã kết nối, nhưng một số chức năng thiếu quyền.',
  },
  form: {
    setupSteps: 'Các bước thiết lập',
    integration: 'Nền tảng',
    enabled: 'Bật',
    noForm:
      'Plugin của nền tảng này không cung cấp biểu mẫu cài đặt tại đây, nên chỉ có thể bật hoặc tắt.',
    saved: 'Saved.',
    savedConnected: 'Đã lưu và đã kết nối.',
    savedTestFailed: 'Đã lưu, nhưng kiểm tra kết nối không thành công.',
    savedCapabilitiesMissing:
      'Đã lưu và kết nối, nhưng một số chức năng thiếu quyền.',
    saveBeforeTest: 'Có thay đổi chưa lưu. Hãy lưu để kiểm tra.',
    saveFailed: 'Không thể lưu kết nối.',
    enabledSaved: 'Đã bật.',
    disabledSaved: 'Đã tắt.',
    enableFailed: 'Không thể bật.',
    disableFailed: 'Không thể tắt.',
    forbidden: 'Bạn không có quyền thay đổi kết nối.',
    invalidSettings: 'Một số cài đặt không hợp lệ.',
    secretsNotConfigured:
      'Máy chủ chưa cấu hình khóa bí mật (SECRETS_KEYS), nên không thể lưu thông tin xác thực.',
    secretUnavailable:
      'Không thể mở thông tin xác thực đã lưu bằng các khóa đã cấu hình. Hãy nhập lại.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
  },
  secret: {
    cleared: 'Sẽ bị xóa',
    keepPlaceholder: 'Đã lưu. Để trống để giữ nguyên.',
    clear: 'Xóa',
    undoClear: 'Giữ lại',
    required: 'Bắt buộc.',
    generate: 'Tạo',
    generated:
      'Sao chép sang nền tảng trước khi lưu: sau khi lưu, giá trị này sẽ không hiển thị lại.',
  },
  runs: {
    title: 'Lần chạy của {{name}}',
    description: 'Các lần đồng bộ và lấy dữ liệu gần đây, lưu trong 30 ngày.',
    loadFailed: 'Không thể tải các lần chạy.',
    empty: 'Chưa có lần chạy nào.',
    total: '{{total}} lần chạy',
    pageOf: 'Trang {{page}} / {{pageCount}}',
    previousPage: 'Trang trước',
    nextPage: 'Trang sau',
    kind: 'Loại',
    state: 'Trạng thái',
    startedAt: 'Bắt đầu',
    detail: 'Kết quả',
    states: {
      running: 'Đang chạy',
      succeeded: 'Thành công',
      failed: 'Thất bại',
      skipped: 'Bỏ qua',
    },
    kinds: {
      test: 'Kiểm tra',
      sync: 'Đồng bộ',
      pull: 'Lấy dữ liệu',
      templates: 'Mẫu',
      gateway: 'Kết nối thường trực',
    },
    counts: {
      read: 'Liên kết đã đọc: {{value}}',
      lost: 'Liên kết bị mất: {{value}}, không còn theo dõi',
      templates: 'Mẫu: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Trò chuyện',
    issues: 'Issue',
    pullRequests: 'Pull request',
    code: 'Mã nguồn',
    notifications: 'Thông báo',
    mail: 'Mail',
  },
  capabilities: {
    title: 'Chức năng',
    ok: 'Đủ quyền',
    missing: 'Thiếu quyền: {{permissions}}',
    missingUnnamed: 'Thông tin xác thực thiếu một quyền cần thiết.',
    unverified: 'Không thể xác minh',
    none: 'Chưa bật chức năng nào.',
    missingTag: 'Thiếu quyền',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Kết nối',
    failures: 'Số lần thất bại liên tiếp',
    tabFailures_one: '{{count}} lỗi',
    tabFailures_other: '{{count}} lỗi',
    pausedUntil: 'Tạm dừng đến',
    runs: 'Lần chạy',
    notFound: 'Kết nối này không còn tồn tại.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
  },
  copyField: {
    copy: 'Sao chép',
    copied: 'Đã sao chép.',
    open: 'Mở',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'Địa chỉ hiển thị sau khi lưu kết nối.',
    description:
      'Địa chỉ mà nền tảng gửi sự kiện tới. Mỗi sự kiện có chữ ký hợp lệ được lưu lại, rồi xử lý sau vài giây, có thử lại.',
    loadFailed: 'Không tải được thông tin webhook.',
    address: 'Địa chỉ webhook',
    lastReceivedAt: 'Lần nhận gần nhất',
    never: 'Chưa nhận lần nào',
    pending: 'Đang chờ',
    failed: 'Thất bại',
    lastError: 'Lỗi gần nhất',
  },
  delete: {
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Ngắt kết nối {{name}}?',
    description:
      'Thông tin xác thực đã lưu, lịch sử chạy và hộp thư webhook sẽ bị xóa, nền tảng trở lại trạng thái chưa kết nối. Không thể hoàn tác.',
    done: 'Đã ngắt kết nối.',
    failed: 'Không thể ngắt kết nối.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default viVN;
