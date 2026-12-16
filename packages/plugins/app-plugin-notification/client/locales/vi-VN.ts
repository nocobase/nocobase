import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Để trống một trường để dùng lại nội dung tích hợp.',
    messageTitle: 'Tiêu đề',
    messageBody: 'Nội dung',
    save: 'Lưu',
    invalidTemplate: 'Mẫu không hợp lệ hoặc có biến không xác định.',
    templateChanged: 'Mẫu đã thay đổi. Hãy tải lại.',
    title: 'Mẫu thông báo',
    coverage:
      'Thông báo hệ thống tự động gửi và nội dung của chúng. Thông báo do quy trình hoặc mã tùy chỉnh gửi trực tiếp không có ở đây.',
    filters: 'Lọc mẫu',
    search: 'Tìm kiếm mẫu',
    category: 'Danh mục',
    channel: 'Kênh',
    all: 'Tất cả',
    details: 'Chi tiết mẫu',
    close: 'Đóng',
    providedBy: 'Cung cấp bởi {{name}}',
    trigger: 'Khi nào được gửi',
    recipients: 'Ai nhận được',
    businessRule: 'Điều kiện gửi',
    languagePolicy: 'Ngôn ngữ',
    combined:
      'Một thông báo chứa tất cả ngôn ngữ ({{languages}}). Mọi người nhận đều nhận được cùng một nội dung.',
    singleLocale: 'Chỉ gửi bằng {{language}}.',
    status: 'Kênh gửi',
    statusHelp:
      'Plugin khai báo chính sách kênh; ở đây chỉ đọc. "Đã thiết lập" chỉ nghĩa là config.yml có kênh đang bật, không bảo đảm gửi thành công.',
    configured: 'Đã thiết lập',
    unconfigured: 'Chưa thiết lập',
    enabled: 'Bật',
    disabled: 'Tắt',
    variables: 'Biến',
    variablesHelp:
      'Các chỗ trống sẽ được thay bằng giá trị thực khi gửi thông báo.',
    language: 'Ngôn ngữ',
    synthetic: 'Dùng dữ liệu mẫu giả định và không gửi.',
    preview: 'Xem trước',
    technical: 'Thông tin kỹ thuật',
    templateId: 'ID mẫu',
    package: 'Gói',
    channelTypes: {
      inApp: 'Tin nhắn trong ứng dụng',
      email: 'Email',
    },
    loading: 'Đang tải…',
    failed: 'Không thể tải các mẫu.',
    forbidden: 'Bạn không có quyền xem mẫu thông báo.',
    notFound: 'Mẫu này không còn tồn tại.',
    retry: 'Thử lại',
    empty: 'Chưa có mẫu thông báo nào.',
    noResults: 'Không có mẫu nào khớp với bộ lọc này.',
    allCategories: 'Tất cả danh mục',
    allChannels: 'Tất cả kênh',
    builtIn: 'Đang dùng nội dung tích hợp',
    customized: 'Đang dùng nội dung tùy chỉnh',
    discard: 'Bỏ thay đổi',
    discardOnClose: 'Đóng lại sẽ mất các thay đổi nội dung.',
    discardOnChannel: 'Khi chuyển kênh, các thay đổi chưa lưu sẽ bị mất.',
    discardOnLanguage:
      'Chuyển ngôn ngữ sẽ mất thay đổi chưa lưu của ngôn ngữ hiện tại.',
    discardTitle: 'Bỏ các thay đổi chưa lưu?',
    editForbidden: 'Cần quyền quản lý để đổi nội dung này.',
    insertVariable: 'Chèn biến:',
    keepEditing: 'Tiếp tục sửa',
    kind: 'Loại thông báo',
    noChannel: 'Chưa có kênh',
    notEditable:
      'Nội dung của loại này do mã plugin cung cấp và không thể đổi ở đây.',
    reload: 'Tải lại',
    restore: 'Khôi phục nội dung tích hợp',
    restoreDescription:
      'Tiêu đề và nội dung tùy chỉnh bằng {{language}} sẽ bị xóa và dùng lại nội dung tích hợp.',
    restoreTitle: 'Khôi phục nội dung tích hợp?',
    restored: 'Đã khôi phục nội dung tích hợp.',
    saveFailed: 'Không lưu được nội dung.',
    saved: 'Đã lưu nội dung.',
    text: 'Nội dung',
    unknownVariables:
      'Biến không xác định {{variables}}. Hãy sửa trước khi lưu.',
    unsaved: 'Có thay đổi chưa lưu',
  },
  logs: {
    deliveryOperations: 'Hoạt động giao hàng',
    recipeDescription:
      'Theo dõi từng lần chuyển giao kênh và mọi nỗ lực của nhà cung cấp.',
    redacted:
      'Nội dung thư, người nhận và mã thông báo cho thuê được sắp xếp lại.',
    providerAttempts: 'Các nỗ lực của nhà cung cấp',
    eyebrow: 'Thông báo',
    title: 'Nhật ký thông báo',
    description:
      'Theo dõi việc gửi thông báo và mọi nỗ lực của nhà cung cấp. Nội dung thư, người nhận và mã thông báo cho thuê được sắp xếp lại.',
    refreshing: 'Sảng khoái…',
    refresh: 'Làm mới',
    deliveriesShown: 'Đã giao hàng',
    needAttention: 'Cần chú ý',
    unavailable: 'Nhật ký không có sẵn',
    recent: 'Thông báo gần đây',
    loading: 'Đang tải lịch sử giao hàng…',
    emptyTitle: 'Chưa có chuyến giao hàng nào',
    emptyDescription:
      'Hồ sơ giao hàng sẽ xuất hiện ở đây sau khi thông báo được gửi.',
    expand: 'Mở rộng thông báo',
    collapse: 'Thông báo thu gọn',
    noDeliveries: 'Không có chuyến giao hàng nào được ghi nhận.',
    noAttempts: 'Không có nỗ lực nào được ghi lại.',
    columns: {
      source: 'Nguồn',
      notificationId: 'ID thông báo',
      status: 'Trạng thái',
      deliveries: 'Giao hàng',
      created: 'Đã tạo',
      channel: 'Kênh',
      provider: 'Nhà cung cấp',
      attempts: 'Nỗ lực',
      updated: 'Đã cập nhật',
    },
  },
  status: {
    pending: 'đang chờ xử lý',
    processing: 'đang xử lý',
    completed: 'đã hoàn thành',
    partial: 'một phần',
    failed: 'thất bại',
    unknown: 'không rõ',
    preparing: 'chuẩn bị',
    submitting: 'gửi',
    retrying: 'đang thử lại',
    accepted: 'đã được chấp nhận',
  },
  errors: {
    requestFailed: 'Yêu cầu thông báo không thành công.',
    inAppRecipientNotFound:
      'Người nhận thông báo trong ứng dụng không tồn tại.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Thông báo',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Tin nhắn',
    title: 'Thông báo',
    read: 'Xem',
    manage: 'Quản lý',
  },
  settings: {
    title: 'Thông báo',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized:
        'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để tiếp tục.',
      network: 'Không thể kết nối máy chủ. Kiểm tra kết nối và thử lại.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} lỗi',
    refresh: 'Làm mới',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Cách thêm hoặc thay đổi kênh',
    promptTitle: 'Lời nhắc cho tác tử phát triển',
    copied: 'Prompt copied.',
    manualCopy:
      'Sao chép không thành công. Hãy chọn văn bản và sao chép thủ công.',
    agentPrompt:
      'Cấu hình kênh thông báo "{{type}}" trong ứng dụng NocoBase này. Trước tiên xác nhận plugin cung cấp kênh đã được đăng ký, rồi đặt {{fields}} qua cấu hình ứng dụng. Ánh xạ bí mật rõ ràng từ môi trường triển khai và giữ thông tin xác thực ngoài kho mã. Sau đó liệt kê các tệp đã đổi và biến môi trường cần cho triển khai, giải thích cách khởi động lại, cách kiểm tra và tin nhắn thử gửi cho ai.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '{{count}} lần gửi thất bại trong 24 giờ qua.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Thử lại',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Xem lần gửi thất bại',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Thử lại khi gửi: không thử lại sau lỗi',
      retryValue:
        'Thử lại khi gửi: tối đa {{count}} lần sau lỗi, cách nhau {{seconds}} giây',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Thêm kênh trong notification.channels của config.yml rồi khởi động lại ứng dụng. Chỉ liệt kê các loại kênh do plugin đã cài cung cấp; hãy đặt bí mật trong biến môi trường.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent: 'Đã nhận thử · bản ghi {{id}}. Số liệu 24 giờ qua đã cập nhật.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· đã nhận',
    attention: 'Cần chú ý',
    builtinBadge: 'Tích hợp sẵn',
    config: {
      audience: 'Gửi đến',
      description:
        'Từ notification.channels.{{name}} trong config.yml, chỉ đọc. Thay đổi có hiệu lực sau khi khởi động lại.',
      disabled: 'Đã tắt (enabled: false)',
      enabled: 'Đang bật',
      howToChange: 'Cách thay đổi',
      name: 'Tên kênh',
      secretHint:
        'Bí mật chỉ hiển thị đã đặt hay chưa, không hiển thị nội dung.',
      set: 'Đã đặt',
      settings: 'Cài đặt',
      status: 'Trạng thái',
      type: 'Loại',
      unset: 'Chưa đặt',
    },
    configured: 'Kênh đã cấu hình',
    configuredHint:
      'Từ notification.channels trong config.yml; thay đổi có hiệu lực sau khi khởi động lại',
    copy: 'Sao chép',
    emptyHint:
      'Email, bot nhóm, SMS và thông báo đẩy được thêm trong notification.channels của config.yml và hiển thị ở đây sau khi khởi động lại.',
    emptyTitle: 'Chưa có kênh nào khác',
    howToAdd: 'Cách thêm kênh',
    noFailures: 'Không có lỗi',
    pendingCount: 'Đang chờ/thử lại {{count}}',
    showDeliveries: 'Xem nhật ký gửi',
    testDisabled: 'Kênh đã bị tắt trong config.yml.',
    testSending: 'Đang gửi…',
    testToEmail:
      'Chỉ gửi một email thử đến địa chỉ email tài khoản của bạn. Email xuất hiện trong nhật ký gửi.',
    testToInbox:
      'Gửi một tin nhắn thử vào hộp thư trong ứng dụng của chính bạn. Tin xuất hiện trong nhật ký gửi.',
    testToPhone:
      'Chỉ gửi một tin nhắn SMS thử đến số điện thoại đã xác minh của bạn. Tin xuất hiện trong nhật ký gửi.',
    testUnsupported: 'Loại kênh này không gửi thử được.',
    unknownCount: 'Không rõ kết quả {{count}}',
    viewConfig: 'Xem cấu hình của {{channel}}',
    yamlCopied: 'Đã sao chép ví dụ cấu hình.',
    yamlTitle: 'Ví dụ config.yml',
  },
  kinds: {
    policies: {
      sender: 'Do người gửi chọn',
      required: 'Luôn gửi',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Người dùng có thể đổi',
    notAdjustableShort: 'Người dùng không thể đổi',
    policyHint:
      'Luôn gửi: người dùng không thể tắt. Mặc định bật/tắt: người dùng đổi trong Cài đặt cá nhân › Thông báo. Plugin đăng ký từng loại khai báo chính sách kênh.',
    senderSelects: 'Bên gửi chọn kênh và gửi thẳng đến kênh đã cấu hình',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Người nhận, ID thông báo hoặc nguồn (chính xác)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Lần thử',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Tất cả kênh',
    allKinds: 'Tất cả loại thông báo',
    clearFilters: 'Xóa bộ lọc',
    clearSearch: 'Xóa tìm kiếm',
    copied: 'Đã sao chép.',
    copy: 'Sao chép {{value}}',
    deliveryId: 'ID lần gửi',
    notificationId: 'ID thông báo',
    emptyHint: 'Lần gửi sẽ xuất hiện ở đây khi có thông báo được gửi.',
    emptyTitle: 'Chưa có lần gửi nào',
    noResults: 'Không có lần gửi nào khớp bộ lọc.',
    reasonPlaceholder: 'Ví dụ: đã cập nhật mật khẩu SMTP',
    recipientLabel: 'đến',
    retried: 'Đã gửi lại lần gửi.',
    total: 'Tổng {{count}}',
  },
  preferences: {
    title: 'Thông báo',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'Cách bạn nhận thông báo',
      inApp: 'Đang bật',
      inAppDetail: 'Chuông trên thanh trên cùng và trang hộp thư',
      noEmail: 'Chưa có email',
      emailDetail: 'Email tài khoản',
    },
    tableTitle: 'Tùy chọn nhận thông báo',
    tableDescription:
      'Mỗi công tắc được lưu riêng, không ảnh hưởng đến các công tắc khác.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Các kênh có khóa “Luôn gửi” do chính sách của thông báo quy định và không thể tắt.',
    notSent: 'Không gửi qua kênh này',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Thông báo mà các plugin đã cài cho phép bạn chọn kênh nhận sẽ hiển thị ở đây. Thông báo do người gửi chọn kênh, như lời mời thành viên, không có trong danh sách.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để xem cài đặt thông báo.',
      forbidden: 'Bạn không có quyền xem cài đặt thông báo cá nhân.',
      notFound: 'Ứng dụng này không có cài đặt thông báo cá nhân.',
      network: 'Không thể kết nối máy chủ. Kiểm tra kết nối và thử lại.',
      failed: 'Không thể tải cài đặt thông báo. Hãy thử lại.',
    },
  },
  dataTable: {
    firstPage: 'Trang đầu',
    lastPage: 'Trang cuối',
    nextPage: 'Trang sau',
    previousPage: 'Trang trước',
    pageOf: 'Trang {{page}} / {{pageCount}}',
    rowsPerPage: 'Số dòng mỗi trang',
    selectedCount: 'Đã chọn {{selected}}/{{total}} dòng.',
  },
  configForms: {
    section: {
      title: 'Kênh thông báo',
      description: 'Các kênh gửi thông báo; hộp thư trong ứng dụng có sẵn',
      channels: 'Kênh thông báo',
    },
    builtIn: {
      title: 'Kênh có sẵn',
      description: 'Luôn sẵn dùng. Không thể sửa hay xóa ở đây.',
      protected: 'Có sẵn và được bảo vệ',
      plugin: 'Do một plugin cung cấp và cấu hình trong phần riêng của nó',
      view: 'Xem',
    },
    variants: {
      email: {
        title: 'Email',
        description: 'Gửi qua một người gửi thư hệ thống',
        hint: 'Chọn một người gửi trong Người gửi thư hệ thống (mailers). Người gửi được thêm và sửa ở phần đó; kênh này chỉ tham chiếu một người gửi.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Một máy chủ SMTP riêng',
        hint: 'Cho kênh có máy chủ SMTP riêng. Khi nhiều tính năng cùng gửi thư, nên dùng kênh Email với người gửi dùng chung.',
      },
      resend: {
        title: 'Resend',
        description: 'API email của Resend',
        hint: 'Tạo khóa API trong bảng điều khiển Resend và xác minh tên miền của địa chỉ gửi.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS của Alibaba Cloud hoặc Tencent Cloud',
        hint: 'Chọn dịch vụ rồi điền thông tin xác thực trong aliyun hoặc tencent. Mỗi loại thông báo cần một mẫu đã duyệt: đặt templates.<kind>.templateId và templates.<kind>.params.<name> cho các tham số.',
      },
      'feishu-webhook': {
        title: 'Webhook Feishu',
        description: 'Bot nhóm Feishu',
        hint: 'Thêm một bot tùy chỉnh vào nhóm Feishu và dán URL webhook của nó. Đặt mã ký khi bật xác minh chữ ký.',
      },
      'dingtalk-webhook': {
        title: 'Webhook DingTalk',
        description: 'Robot nhóm DingTalk',
        hint: 'Thêm một robot tùy chỉnh vào nhóm DingTalk và dán URL webhook của nó. Đặt mã ký khi robot dùng chữ ký.',
      },
      'wecom-webhook': {
        title: 'Webhook WeCom',
        description: 'Robot nhóm WeCom',
        hint: 'Thêm một robot nhóm trong WeCom và dán URL webhook bắt đầu bằng https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Bật',
        description: 'Thông báo được gửi qua kênh này.',
      },
      mailer: {
        title: 'Người gửi thư',
        description: 'Mục người gửi thư hệ thống mà kênh này dùng.',
      },
      from: {
        title: 'Người gửi',
        description: 'Ví dụ NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Địa chỉ trả lời',
      },
      host: {
        title: 'Máy chủ SMTP',
      },
      port: {
        title: 'Cổng SMTP',
      },
      secure: {
        title: 'TLS trực tiếp',
        description: 'Kết nối bằng TLS ngay từ đầu, thường ở cổng 465.',
      },
      authUser: {
        title: 'Tên người dùng',
      },
      authPass: {
        title: 'Mật khẩu',
        description:
          'Được lưu mã hóa. Khi sửa, để trống để giữ giá trị hiện tại.',
      },
      apiKey: {
        title: 'Khóa API',
        description:
          'Được lưu mã hóa. Khi sửa, để trống để giữ giá trị hiện tại.',
      },
      service: {
        title: 'Dịch vụ SMS',
        description: 'aliyun hoặc tencent; điền thông tin xác thực tương ứng.',
      },
      signName: {
        title: 'Chữ ký',
        description: 'Chữ ký SMS đã được duyệt.',
      },
      templateId: {
        title: 'ID mẫu',
        description: 'Mẫu đã duyệt cho loại thông báo này.',
      },
      templateParam: {
        title: 'Tham số mẫu',
        description: 'Điền tham số mẫu bằng một giá trị của thông báo.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Bí mật AccessKey Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Vùng Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SdkAppId SMS',
        description: 'ID ứng dụng SMS trong bảng điều khiển Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint Tencent Cloud',
      },
      tencentRegion: {
        title: 'Vùng Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL webhook',
        description: 'Được lưu mã hóa vì chứa mã thông báo của bot.',
      },
      secret: {
        title: 'Mã ký',
        description: 'Chỉ khi bot xác minh chữ ký.',
      },
    },
  },
};

export default viVN;
