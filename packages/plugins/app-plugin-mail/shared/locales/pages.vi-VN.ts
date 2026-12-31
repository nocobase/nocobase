import type { MailPagesResource } from './pages.en-US.js';

const pagesViVN: MailPagesResource = {
  navigation: {
    mail: 'Hộp thư',
    mailTeam: 'Hộp thư nhóm',
    mailAccounts: 'Cài đặt thư',
    mailAccountsDescription:
      'Kết nối hộp thư của bạn và quản lý chữ ký, mẫu và nhãn.',
    mailSettings: 'Hộp thư',
    mailAdministration: 'Quản lý thư',
    mailSettingsDescription:
      'Nhà cung cấp thư, trạng thái của từng tài khoản, nhật ký đồng bộ và nhật ký gửi.',
  },
  access: {
    denied: 'Bạn không có quyền xem dữ liệu thư này.',
    workspace: {
      title: 'Hộp thư',
      actions: { use: 'Sử dụng hộp thư', send: 'Gửi thư' },
    },
    section: 'Hộp thư',
    team: {
      title: 'Hộp thư nhóm',
      description: 'Thư đã đồng bộ của các thành viên, trừ thư nháp chưa gửi.',
      actions: {
        view: 'Xem',
        process: 'Xử lý',
        processDescription:
          'Đánh dấu đã đọc hoặc chưa đọc, gắn sao, lưu trữ; di chuyển hoặc xóa qua API',
      },
    },
    settings: {
      title: 'Hộp thư',
      actions: {
        read: 'Xem',
        manage: 'Quản lý',
        manageDescription: 'Thử lại và hủy đồng bộ, gửi thư của thành viên',
      },
    },
    configuration: {
      title: 'Cấu hình hộp thư',
      actions: {
        manage: 'Thay đổi cài đặt',
        manageDescription: 'Thay đổi nhà cung cấp và cài đặt vận hành',
      },
    },
  },
  pages: {
    loading: 'Đang tải…',
    empty: 'Không có gì để hiển thị.',
    member: 'Thành viên',
    allMembers: 'Tất cả thành viên',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} cần được kết nối lại: cho đến lúc đó sẽ không đồng bộ hay gửi thư.',
      reauthorize: 'Kết nối lại trong Cài đặt thư',
      needsReauthorization: 'Cần ủy quyền lại',
    },
    accounts: {
      title: 'Cài đặt thư',
      description:
        'Kết nối hộp thư để gửi và nhận thư. Thành viên có quyền xem Hộp thư nhóm có thể đọc thư đã đồng bộ của bạn, trừ thư nháp chưa gửi. Thành viên có quyền xử lý còn có thể thay đổi trạng thái đã đọc và dấu sao, lưu trữ thư, cũng như di chuyển hoặc xóa thư qua API.',
      reauthorizationNotice:
        'Ủy quyền của {{addresses}} không còn được chấp nhận: sẽ không đồng bộ hay gửi thư cho đến khi bạn kết nối lại với cùng nhà cung cấp.',
      reauthorize: 'Kết nối lại',
      tabs: {
        accounts: 'Tài khoản',
        signatures: 'Chữ ký',
        templates: 'Mẫu',
        labels: 'Nhãn',
        activity: 'Hoạt động',
      },
    },
    activity: {
      sends: 'Lượt gửi',
      syncs: 'Lượt đồng bộ',
      emptySends: 'Chưa có lần gửi nào',
      emptySendsHint:
        'Thư bạn gửi từ ứng dụng này và kết quả sẽ hiển thị tại đây.',
      emptySyncs: 'Chưa có lần đồng bộ nào',
      emptySyncsHint:
        'Mỗi lần đồng bộ tài khoản và kết quả sẽ hiển thị tại đây.',
    },
    logs: {
      started: 'Bắt đầu',
      time: 'Thời gian',
      account: 'Tài khoản',
      accountMember: 'Tài khoản · thành viên',
      mode: 'Chế độ',
      initial: 'Đồng bộ lần đầu',
      incremental: 'Gia tăng',
      result: 'Kết quả',
      allResults: 'Tất cả kết quả',
      detail: 'Chi tiết',
      reason: 'Lý do',
      processed_one: '{{count}} thư',
      processed_other: '{{count}} thư',
      subject: 'Chủ đề',
      recipients: 'Người nhận',
      recipientCount: 'Người nhận',
      bulk: 'Gửi hàng loạt',
      bulkCount: '{{count}} (hàng loạt)',
      showRecipients: 'Hiện người nhận',
      hideRecipients: 'Ẩn người nhận',
      scheduled: 'Đã lên lịch',
      retry: 'Thử lại',
      cancel: 'Hủy',
      window: 'Thời gian',
      windows: {
        day: '24 giờ qua',
        week: '7 ngày qua',
        month: '30 ngày qua',
        all: 'Mọi thời gian',
      },
    },
    team: {
      anyFolder: 'Tất cả thư mục',
      anyReadState: 'Đã đọc và chưa đọc',
      attachments: 'Tệp đính kèm ({{count}})',
      batchActions: 'Thao tác cho thư đã chọn',
      cancel: 'Hủy',
      cc: 'Cc',
      clearSelection: 'Bỏ chọn',
      confirmArchive_one: 'Lưu trữ {{count}} thư?',
      confirmArchive_other: 'Lưu trữ {{count}} thư?',
      confirmDescription:
        'Thao tác này thay đổi hộp thư của thành viên. Các thay đổi được gửi ngay đến nhà cung cấp thư của họ.',
      confirmMarkRead_one: 'Đánh dấu {{count}} thư là đã đọc?',
      confirmMarkRead_other: 'Đánh dấu {{count}} thư là đã đọc?',
      download: 'Tải xuống {{name}}',
      folder: 'Thư mục',
      from: 'Từ',
      hasAttachments: 'Có tệp đính kèm',
      nextMessage: 'Thư tiếp theo',
      participantInvalid:
        'Nhập địa chỉ email đầy đủ hoặc @tênmiền. Danh sách không được lọc cho đến khi hợp lệ.',
      position: '{{index}} / {{total}}',
      previousMessage: 'Thư trước',
      read: 'Đã đọc',
      readState: 'Trạng thái đọc',
      received: 'Đã nhận',
      resetFilters: 'Đặt lại bộ lọc',
      filter: 'Bộ lọc',
      removeFilter: 'Gỡ bộ lọc {{value}}',
      selectedCount: 'Đã chọn {{count}}',
      sent: 'Đã gửi',
      starredOnly: 'Chỉ thư gắn sao',
      to: 'Đến',
      unread: 'Chưa đọc',
      title: 'Hộp thư nhóm',
      description:
        'Đọc thư mà các thành viên đã đồng bộ, phục vụ bàn giao công việc và kiểm tra tuân thủ. Mở thư không đánh dấu thư là đã đọc và bạn không thể trả lời.',
      account: 'Tài khoản',
      allAccounts: 'Tất cả tài khoản',
      participant: 'Địa chỉ hoặc @tên miền',
      keyword: 'Từ khóa chủ đề',
      memberAccount: 'Thành viên · tài khoản',
      counterpart: 'Với',
      selectAll: 'Chọn tất cả trên trang này',
      empty: 'Không có thư đã đồng bộ nào phù hợp',
      readOnly: 'Chỉ đọc. Mở thư không đánh dấu là đã đọc.',
      applied: 'Đã cập nhật {{succeeded}}, {{failed}} thất bại.',
      actions: {
        markUnread: 'Đánh dấu chưa đọc',
        unstar: 'Bỏ gắn sao',
        markRead: 'Đánh dấu đã đọc',
        star: 'Gắn sao',
        archive: 'Lưu trữ',
      },
    },
    settings: {
      title: 'Hộp thư',
      description:
        'Các nhà cung cấp thư mà thành viên có thể kết nối, cùng trạng thái kết nối, đồng bộ và gửi của từng tài khoản. Không hiển thị nội dung thư ở đây.',
      refresh: 'Làm mới',
      retry: 'Thử lại',
      close: 'Đóng',
      copy: 'Sao chép',
      copied: 'Đã sao chép',
      copyItem: 'Sao chép {{item}}',
      callbackUrl: 'URL chuyển hướng OAuth',
      copyCallbackUrl: 'Sao chép URL chuyển hướng OAuth',
      howToChange: 'Cách thay đổi',
      set: 'Đã đặt',
      notSet: 'Chưa đặt',
      on: 'Bật',
      off: 'Tắt',
      clearSearch: 'Xóa tìm kiếm',
      clearFilters: 'Xóa bộ lọc',
      locked:
        'Do cấu hình triển khai đặt, chỉ có thể thay đổi trong cấu hình đó.',
      noMatches: 'Không có kết quả',
      tabs: {
        providers: 'Nhà cung cấp',
        accounts: 'Tài khoản',
        syncRuns: 'Nhật ký đồng bộ',
        submissions: 'Nhật ký gửi',
        runtime: 'Cấu hình thời gian chạy',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com và Hotmail không còn chấp nhận mật khẩu qua IMAP/SMTP. Để kết nối, hãy chọn loại Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          '{{count}} tài khoản cần ủy quyền lại và sẽ không đồng bộ hay gửi cho đến khi thành viên kết nối lại',
        reauthorization_other:
          '{{count}} tài khoản cần ủy quyền lại và sẽ không đồng bộ hay gửi cho đến khi thành viên kết nối lại',
        syncFailures_one: '{{count}} lần đồng bộ thất bại trong 24 giờ qua',
        syncFailures_other: '{{count}} lần đồng bộ thất bại trong 24 giờ qua',
        sendFailures_one: '{{count}} lần gửi thất bại trong 24 giờ qua',
        sendFailures_other: '{{count}} lần gửi thất bại trong 24 giờ qua',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'Xem tài khoản',
        showSyncFailures: 'Xem đồng bộ thất bại',
        showSendFailures: 'Xem lần gửi thất bại',
        dismiss: 'Đóng thông báo lỗi',
      },
      notes: {
        certificateCheckOff:
          'Đã tắt xác minh chứng chỉ TLS (rejectUnauthorized: false). Chỉ dùng cho chứng chỉ tự ký trong mạng nội bộ; nếu không, kết nối có thể bị chặn bắt.',
        reauthorization_one: '{{count}} tài khoản cần thành viên ủy quyền lại.',
        reauthorization_other:
          '{{count}} tài khoản cần thành viên ủy quyền lại.',
        disabledWithAccounts_one:
          'Đã tắt; {{count}} tài khoản đã kết nối ngừng đồng bộ và gửi.',
        disabledWithAccounts_other:
          'Đã tắt; {{count}} tài khoản đã kết nối ngừng đồng bộ và gửi.',
        secretMissing: 'Chưa đặt {{secret}}, nên thành viên không thể kết nối.',
        noPushTopic:
          'Không có pushTopicName: thư mới được kiểm tra theo khoảng thời gian đồng bộ.',
      },
      providers: {
        disabled: 'Đã tắt',
        accountCount_one: '{{count}} tài khoản',
        accountCount_other: '{{count}} tài khoản',
        view: 'Xem',
        howToAdd: 'Cách thêm nhà cung cấp',
        emptyTitle: 'Chưa có nhà cung cấp thư',
        add: 'Thêm nhà cung cấp',
        search: 'Tìm nhà cung cấp',
        allTypes: 'Tất cả loại',
        allStatuses: 'Tất cả trạng thái',
        actionsFor: 'Thao tác cho {{name}}',
        edit: 'Chỉnh sửa',
        enable: 'Bật',
        disable: 'Tắt',
        delete: 'Xóa',
        saved: 'Đã lưu {{name}}',
        enabledDone: 'Đã bật {{name}}',
        disabledDone: 'Đã tắt {{name}}',
        deleted: 'Đã xóa {{name}}',
        disableTitle: 'Tắt {{name}}?',
        deleteTitle: 'Xóa {{name}}?',
        deleteDescription:
          'Thành viên sẽ không thể kết nối hộp thư qua nhà cung cấp này nữa.',
        inUseTitle: '{{name}} đang được sử dụng',
        disableDescription_one:
          '{{count}} tài khoản đã kết nối sẽ ngừng đồng bộ và gửi cho đến khi bạn bật lại.',
        disableDescription_other:
          '{{count}} tài khoản đã kết nối sẽ ngừng đồng bộ và gửi cho đến khi bạn bật lại.',
        inUseDescription_one:
          'Vẫn còn {{count}} tài khoản đang kết nối. Thành viên cần xóa tài khoản trước.',
        inUseDescription_other:
          'Vẫn còn {{count}} tài khoản đang kết nối. Thành viên cần xóa tài khoản trước.',
        emptyHint:
          'Thành viên có thể kết nối hộp thư của mình sau khi nhà cung cấp được thêm.',
      },
      provider: {
        title: 'Cấu hình nhà cung cấp',
        name: 'Tên',
        type: 'Loại',
        status: 'Trạng thái',
        enabled: 'Đã bật',
        accounts: 'Tài khoản đã kết nối',
        settings: 'Cài đặt',
        capabilities: 'Khả năng',
        key: 'Khóa cấu hình',
        copyKey: 'Sao chép khóa cấu hình',
        sentCopyServer: 'Máy chủ thư lưu',
        sentCopyClient: 'Ứng dụng lưu vào {{folder}}',
        noPushTopic:
          'Chưa đặt; thư mới được kiểm tra theo khoảng thời gian đồng bộ',
        quotaPerUser_one: '{{count}} đơn vị mỗi người dùng mỗi phút',
        quotaPerUser_other: '{{count}} đơn vị mỗi người dùng mỗi phút',
        quotaPerProject_one: '{{count}} đơn vị mỗi dự án mỗi phút',
        quotaPerProject_other: '{{count}} đơn vị mỗi dự án mỗi phút',
        defaultQuota: 'Mặc định của Gmail',
        noSettings: 'Nhà cung cấp này không có cài đặt nào để hiển thị.',
        fields: {
          imap: 'Máy chủ IMAP',
          smtp: 'Máy chủ SMTP',
          certificateCheck: 'Xác minh chứng chỉ',
          sentCopy: 'Bản sao thư đã gửi',
          clientId: 'Client ID',
          clientSecret: 'Client Secret',
          pushTopic: 'Chủ đề push',
          quota: 'Hạn mức',
          tenant: 'Tenant',
          password: 'Mật khẩu',
          apiKey: 'Khóa API',
          secret: 'Bí mật',
        },
      },
      guide: {
        title: 'Cấu hình trong config.yml',
        description:
          'Cài đặt trong config.yml có hiệu lực sau khi khởi động lại ứng dụng.',
        configYml: 'config.yml',
        environment: 'Biến môi trường',
        prompt: 'Lời nhắc cho agent phát triển',
        'imap-smtp': {
          step1:
            'Tra cứu địa chỉ, cổng và cách mã hóa của máy chủ IMAP và SMTP của dịch vụ thư.',
          step2:
            'Thêm một phiên bản trong mail.providers của config.yml như ví dụ dưới đây rồi khởi động lại ứng dụng.',
          step3:
            'Thành viên kết nối bằng địa chỉ và mật khẩu của chính họ trong Hộp thư › Cài đặt thư; không lưu bí mật dùng chung ở đây.',
          prompt:
            'Thêm nhà cung cấp thư IMAP / SMTP vào ứng dụng NocoBase 3 này:\n- Thêm một phiên bản trong mail.providers của config.yml với type: imap-smtp\n- Điền host, port, secure của imap và smtp theo dịch vụ thư của chúng tôi, giữ bật xác minh chứng chỉ\n- Nếu máy chủ SMTP không lưu thư đã gửi, đặt sentCopyMode: client và sentFolder\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động.',
        },
        gmail: {
          step1:
            'Trong Google Cloud Console, bật Gmail API và tạo OAuth client loại "Ứng dụng web".',
          step2:
            'Đăng ký URL chuyển hướng OAuth bên dưới làm URI chuyển hướng được ủy quyền.',
          step3:
            'Ghi trực tiếp Client ID và Client Secret vào config.yml như bên dưới rồi khởi động lại ứng dụng. config.yml là tệp riêng của máy chủ: không commit tệp này vào kho mã.',
          prompt:
            'Thêm Gmail làm Nhà cung cấp email cho ứng dụng NocoBase 3 này:\n- Thêm phiên bản gmail trong mail.providers của config.yml với type: gmail\n- Ghi trực tiếp giá trị clientId và clientSecret vào config.yml; đây là tệp riêng của máy chủ nên không bao giờ commit vào kho mã. Nếu ứng dụng lưu cấu hình máy chủ theo cách khác, hãy ánh xạ các giá trị qua cơ chế đó\n- Cho tôi biết URL chuyển hướng OAuth cần đăng ký trong Google Cloud Console: {{callbackUrl}}\n- Với đẩy thời gian thực, giải thích cách đặt pushTopicName và mail.pushWebhookUrl\nSau đó, kiểm tra cấu hình vượt qua bước xác thực khi khởi động.',
        },
        microsoft: {
          step1:
            'Trong trung tâm quản trị Microsoft Entra, đăng ký một ứng dụng và thêm nền tảng Web.',
          step2:
            'Đăng ký URL chuyển hướng OAuth bên dưới làm URI chuyển hướng, rồi tạo client secret.',
          step3:
            'Ghi trực tiếp ID ứng dụng (máy khách) và bí mật vào config.yml như bên dưới rồi khởi động lại ứng dụng. config.yml là tệp riêng của máy chủ: không commit tệp này vào kho mã.',
          prompt:
            'Thêm Microsoft 365 làm Nhà cung cấp email cho ứng dụng NocoBase 3 này:\n- Thêm phiên bản microsoft trong mail.providers của config.yml với type: microsoft\n- Ghi trực tiếp giá trị clientId và clientSecret vào config.yml; đây là tệp riêng của máy chủ nên không bao giờ commit vào kho mã. Nếu ứng dụng lưu cấu hình máy chủ theo cách khác, hãy ánh xạ các giá trị qua cơ chế đó\n- Đặt tenant là common, organizations hoặc ID thư mục (tenant) của chúng tôi\n- Cho tôi biết URL chuyển hướng OAuth cần đăng ký trong Microsoft Entra: {{callbackUrl}}\nSau đó, kiểm tra cấu hình vượt qua bước xác thực khi khởi động.',
        },
        runtime: {
          step1:
            'Đặt cấu hình thời gian chạy ngay dưới mail trong config.yml hoặc bằng các biến môi trường MAIL_* bên dưới; biến môi trường được ưu tiên hơn config.yml.',
          step2: 'Chỉ giữ bí mật push trong biến môi trường.',
          step3: 'Khởi động lại ứng dụng để thay đổi có hiệu lực.',
          prompt:
            'Điều chỉnh cấu hình thời gian chạy của thư trong ứng dụng NocoBase 3 này:\n- Thay đổi cài đặt dưới mail trong config.yml hoặc các biến môi trường MAIL_* tương ứng\n- Chỉ giữ bí mật như MAIL_PUSH_WEBHOOK_SECRET trong biến môi trường\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động và liệt kê những gì đã thay đổi.',
        },
        custom: {
          step1:
            '{{title}} do một plugin của ứng dụng này đăng ký. Xem tài liệu của plugin đó để biết cài đặt.',
          step2:
            'Thêm một phiên bản trong mail.providers của config.yml với type: {{type}} rồi khởi động lại ứng dụng.',
          step3: '',
          prompt:
            'Thêm Nhà cung cấp email loại {{type}} ({{title}}) cho ứng dụng NocoBase 3 này:\n- Thêm phiên bản trong mail.providers của config.yml với type: {{type}}\n- Điền các cài đặt mà plugin đăng ký nó yêu cầu; config.yml là tệp riêng của máy chủ nên không bao giờ commit vào kho mã\nSau đó, kiểm tra cấu hình vượt qua bước xác thực khi khởi động.',
        },
      },
      accounts: {
        filter: {
          all: 'Tất cả',
        },
        statuses: {
          active: 'Hoạt động',
          reauthorizationRequired: 'Cần ủy quyền lại',
          connecting: 'Đang kết nối',
          suspended: 'Đã tắt',
          revoked: 'Đã thu hồi ủy quyền',
          removing: 'Đang xóa',
          removalFailed: 'Xóa thất bại',
        },
        provider: 'Nhà cung cấp',
        allProviders: 'Tất cả nhà cung cấp',
        search: 'Thành viên hoặc địa chỉ',
        lastSynced: 'Đồng bộ gần nhất',
        status: 'Trạng thái',
        showRuns: 'Nhật ký đồng bộ',
        showRunsOf: 'Nhật ký đồng bộ của {{address}}',
        empty: 'Chưa có thành viên nào kết nối tài khoản',
        note: 'Quản trị viên không thể ủy quyền hay xóa tài khoản của thành viên. Thành viên tự kết nối lại tài khoản trong Hộp thư › Cài đặt thư.',
        emptyHint:
          'Tài khoản sẽ hiển thị tại đây sau khi thành viên kết nối hộp thư.',
      },
      logs: {
        accountFilter: 'Tài khoản: {{address}}',
        removeAccountFilter: 'Bỏ bộ lọc tài khoản',
        asOf: 'Tính đến {{time}}; không đổi khi chuyển trang',
        empty: 'Không có bản ghi trong khoảng thời gian này',
        keep: 'Quay lại',
        retrySyncTitle: 'Thử lại lần đồng bộ này?',
        retrySyncDescription:
          'Một lần đồng bộ mới bắt đầu cho tài khoản của thành viên này.',
        retrySyncDone: 'Đã bắt đầu đồng bộ lại.',
        cancelSyncTitle: 'Hủy lần đồng bộ này?',
        cancelSyncDescription:
          'Lần chạy dừng lại. Thư đã nhập được giữ lại và lần đồng bộ tự động tiếp theo tiếp tục từ đó.',
        cancelSync: 'Hủy đồng bộ',
        cancelSyncDone: 'Đã hủy đồng bộ.',
        retrySendTitle: 'Gửi lại thư này?',
        retrySendDescription:
          'Thư được giao lại cho nhà cung cấp từ tài khoản của thành viên này.',
        retryUnknownDescription:
          'Không rõ nhà cung cấp đã nhận lần gửi đầu hay chưa, nên người nhận có thể nhận thư này hai lần.',
        retrySend: 'Gửi lại',
        retrySendDone: 'Thư đã được xếp hàng để gửi lại.',
        cancelSendTitle: 'Hủy lần gửi này?',
        cancelSendDescription:
          'Thư sẽ không được gửi. Thành viên vẫn thấy nó trong lịch sử gửi.',
        cancelSend: 'Hủy gửi',
        cancelSendDone: 'Đã hủy gửi.',
        emptyHint: 'Chọn khoảng thời gian dài hơn để xem các bản ghi cũ hơn.',
      },
      runtime: {
        groups: {
          sync: 'Đồng bộ và nhật ký',
          oauth: 'Kết nối Gmail và Microsoft 365',
          push: 'Nhận thư mới tức thì',
        },
        automaticSyncInterval: 'Khoảng thời gian đồng bộ tự động',
        automaticSyncIntervalEffect: 'Bao lâu kiểm tra thư mới một lần.',
        syncBatchSize: 'Số thư mỗi đợt đồng bộ',
        syncBatchSizeEffect:
          'Số thư lấy về mỗi lần. Hãy giảm nếu nhà cung cấp giới hạn yêu cầu.',
        logRetention: 'Thời gian lưu nhật ký',
        logRetentionEffect:
          'Thời gian lưu nhật ký đồng bộ và gửi; nhập 0 để lưu vĩnh viễn. Thư không bao giờ bị xóa.',
        oauthCallbackUrl: 'URL chuyển hướng OAuth',
        oauthCallbackUrlEffect:
          'Nhập vào bảng điều khiển Google hoặc Microsoft khi thêm nhà cung cấp Gmail hoặc Microsoft 365.',
        oauthReturnUrl: 'Trang mở sau khi kết nối',
        oauthReturnUrlEffect: 'Trang thành viên thấy sau khi kết nối hộp thư.',
        minutes_one: '{{count}} phút',
        minutes_other: '{{count}} phút',
        days_one: '{{count}} ngày',
        days_other: '{{count}} ngày',
        keepForever: 'Lưu vĩnh viễn',
        minutesUnit: 'phút',
        messagesUnit: 'thư',
        daysUnit: 'ngày',
        saved: 'Đã lưu cài đặt',
        push: 'Nhận thư mới tức thì',
        pushEffect:
          'Gmail và Microsoft 365 báo ngay khi có thư mới, không cần chờ lần kiểm tra sau. Cần địa chỉ HTTPS công khai.',
        pushAddress: 'Địa chỉ nhận thông báo',
        pushGmailAddress: 'Địa chỉ cần nhập vào Google Cloud',
        pushGmailTokenHint:
          'Dùng địa chỉ này làm điểm cuối của gói đăng ký đẩy Pub/Sub có xác thực, ký bằng tài khoản dịch vụ đã cấu hình.',
        pushGmailHint:
          'Hãy sao chép vào đăng ký đẩy Pub/Sub trước khi lưu; địa chỉ sẽ không hiển thị lại.',
        pushGmailTopic:
          '{{name}} cũng cần chủ đề đẩy, trong mục Nâng cao khi chỉnh sửa.',
        pushRegenerate: 'Tạo địa chỉ mới',
        pushGmailNeedsAddress:
          'Nhập một địa chỉ hợp lệ ở trên để nhận địa chỉ cần nhập vào Google Cloud.',
        copyPushGmailAddress: 'Sao chép địa chỉ của {{name}}',
        copyPushAddress: 'Sao chép địa chỉ nhận thông báo',
        setByEnvironment: 'Được đặt bởi biến môi trường {{name}}',
      },
      change: {
        reverted:
          'Các trường đã xóa trống dùng giá trị được đặt khi triển khai.',
        shadowed: 'Chưa có hiệu lực: biến môi trường {{name}} được ưu tiên.',
        overridden: 'Chưa có hiệu lực: cấu hình triển khai được ưu tiên.',
        restart: 'Có hiệu lực sau khi khởi động lại ứng dụng.',
      },
      form: {
        addTitle: 'Thêm nhà cung cấp',
        editTitle: 'Chỉnh sửa nhà cung cấp',
        save: 'Lưu',
        discard: 'Bỏ thay đổi',
        unsaved: 'Có thay đổi chưa lưu',
        cancel: 'Hủy',
        keepSecret: 'Không thay đổi',
        conflict:
          'Người khác đã thay đổi cấu hình trước. Cấu hình đã được tải lại; hãy lưu lại để áp dụng thay đổi của bạn.',
        preset: 'Mẫu có sẵn',
        presetCustom: 'Tùy chỉnh',
        presetHints: {
          'gmail-imap':
            'Thành viên bật Xác minh 2 bước và kết nối bằng mật khẩu ứng dụng. Với nhóm hoặc Google Workspace, nên chọn loại Gmail (OAuth).',
          'yahoo-mail':
            'Thành viên kết nối bằng mật khẩu ứng dụng được tạo trong cài đặt bảo mật của tài khoản Yahoo.',
          'icloud-mail':
            'SMTP chỉ hoạt động trên cổng 587 với STARTTLS, đã được điền sẵn. Thành viên kết nối bằng mật khẩu dành riêng cho ứng dụng của Apple.',
          'zoho-mail':
            'Đây là máy chủ cho tài khoản khu vực Hoa Kỳ (.com). Với tài khoản ở EU, Ấn Độ hoặc Trung Quốc, hãy đổi hậu tố máy chủ thành .eu, .in hoặc .com.cn.',
          fastmail:
            'Thành viên kết nối bằng mật khẩu ứng dụng bên thứ ba được tạo trong cài đặt Fastmail.',
          'tencent-exmail':
            'Trước tiên thành viên bật IMAP/SMTP trong webmail, sau đó kết nối bằng mã ủy quyền hoặc mật khẩu dành riêng cho ứng dụng thư.',
          'aliyun-qiye':
            'Trước tiên thành viên bật IMAP/SMTP trong webmail, sau đó kết nối bằng mã ủy quyền hoặc mật khẩu dành riêng cho ứng dụng thư.',
          'qq-mail':
            'Trước tiên thành viên bật IMAP/SMTP trong webmail, sau đó kết nối bằng mã ủy quyền hoặc mật khẩu dành riêng cho ứng dụng thư.',
          custom:
            'Nhập địa chỉ máy chủ, cổng và phương thức mã hóa do dịch vụ thư cung cấp.',
        },
        typeFixed: 'Không thể đổi loại sau khi đã thêm.',
        advanced: 'Nâng cao',
        port: 'Cổng',
        encryption: 'Mã hóa',
        sentCopyServer: 'Máy chủ thư lưu',
        sentCopyClient: 'Ứng dụng lưu',
        sentFolder: 'Thư mục đã gửi',
        verifyCertificate: 'Xác minh chứng chỉ máy chủ',
        quotaProject: 'Dự án hạn mức',
        quotaPerUser: 'Đơn vị mỗi người dùng mỗi phút',
        quotaPerProject: 'Đơn vị mỗi dự án mỗi phút',
        errors: {
          required: 'Trường này là bắt buộc.',
          nameTaken: 'Tên này đã được sử dụng.',
          port: 'Nhập cổng từ 1 đến 65535.',
          positiveInteger: 'Nhập số nguyên lớn hơn 0.',
          range: 'Nhập số nguyên từ {{min}} đến {{max}}.',
          https: 'Nhập địa chỉ công khai bắt đầu bằng https://.',
          returnPage:
            'Nhập đường dẫn như /main/mailboxes/accounts hoặc địa chỉ đầy đủ.',
          tooLong: 'Nhập tối đa {{max}} ký tự.',
          secretMissing:
            'Chưa lưu Client Secret nên thành viên không thể kết nối. Hãy nhập một giá trị.',
        },
      },
    },
  },
};

export default pagesViVN;
