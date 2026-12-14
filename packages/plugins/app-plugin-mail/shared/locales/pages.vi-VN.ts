import type { MailPagesResource } from './pages.en-US.js';

const pagesViVN: MailPagesResource = {
  navigation: {
    mail: 'Thư',
    mailTeam: 'Thư nhóm',
    mailAccounts: 'Tài khoản thư',
    mailAccountsDescription:
      'Kết nối hộp thư của bạn và quản lý chữ ký, mẫu và nhãn.',
    mailSettings: 'Kết nối hộp thư',
    mailSettingsDescription:
      'Nhà cung cấp thư, trạng thái của từng tài khoản, nhật ký đồng bộ và nhật ký gửi.',
  },
  access: {
    section: 'Thư',
    team: {
      title: 'Thư nhóm',
      description: 'Thư đã đồng bộ của các thành viên, chỉ đọc.',
      actions: {
        view: 'Xem',
        process: 'Xử lý (đánh dấu đã đọc, gắn sao, lưu trữ)',
      },
    },
    settings: {
      title: 'Kết nối hộp thư',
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
      noMatches: 'Không có kết quả',
      tabs: {
        providers: 'Nhà cung cấp',
        accounts: 'Tài khoản',
        syncRuns: 'Nhật ký đồng bộ',
        submissions: 'Nhật ký gửi',
        runtime: 'Cấu hình thời gian chạy',
      },
      sources: {
        environment: 'Biến môi trường',
        config: 'config.yml',
        default: 'Mặc định',
        code: 'Mã',
        unknown: 'Không rõ',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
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
        attention: 'Cần chú ý',
        disabled: 'Đã tắt',
        accountCount_one: '{{count}} tài khoản',
        accountCount_other: '{{count}} tài khoản',
        reauthorization: '{{count}} cần ủy quyền lại',
        allHealthy: 'Tất cả bình thường',
        view: 'Xem',
        viewNamed: 'Xem {{name}}',
        howTo: 'Cách thêm hoặc thay đổi nhà cung cấp',
        howToAdd: 'Cách thêm nhà cung cấp',
        emptyTitle: 'Chưa có nhà cung cấp thư',
        emptyDescription:
          'Thành viên cần có nhà cung cấp trước khi kết nối hộp thư trong Cài đặt cá nhân › Tài khoản thư. Thêm nhà cung cấp trong mail.providers của config.yml rồi khởi động lại ứng dụng.',
      },
      provider: {
        title: 'Cấu hình nhà cung cấp',
        description:
          'Chỉ đọc. Để thay đổi, hãy sửa config.yml rồi khởi động lại ứng dụng.',
        name: 'Tên phiên bản',
        type: 'Loại',
        status: 'Trạng thái',
        enabled: 'Đã bật',
        source: 'Nguồn',
        accounts: 'Tài khoản đã kết nối',
        settings: 'Cài đặt',
        capabilities: 'Khả năng',
        sentCopyServer: 'Máy chủ thư lưu',
        sentCopyClient: 'Ứng dụng lưu vào {{folder}}',
        noPushTopic:
          'Chưa đặt; thư mới được kiểm tra theo khoảng thời gian đồng bộ',
        quotaPerUser: '{{count}} đơn vị mỗi người dùng mỗi phút',
        quotaPerProject: '{{count}} đơn vị mỗi dự án mỗi phút',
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
        title: 'Cách thêm hoặc thay đổi nhà cung cấp',
        description:
          'Nhà cung cấp và cấu hình thời gian chạy chỉ được duy trì trong config.yml và có hiệu lực sau khi khởi động lại ứng dụng.',
        configYml: 'config.yml',
        environment: 'Biến môi trường',
        prompt: 'Lời nhắc cho agent phát triển',
        'imap-smtp': {
          step1:
            'Tra cứu địa chỉ, cổng và cách mã hóa của máy chủ IMAP và SMTP của dịch vụ thư.',
          step2:
            'Thêm một phiên bản trong mail.providers của config.yml như ví dụ dưới đây rồi khởi động lại ứng dụng.',
          step3:
            'Thành viên kết nối bằng địa chỉ và mật khẩu của chính họ trong Cài đặt cá nhân › Tài khoản thư; không lưu bí mật dùng chung ở đây.',
          prompt:
            'Thêm nhà cung cấp thư IMAP / SMTP vào ứng dụng NocoBase 3 này:\n- Thêm một phiên bản trong mail.providers của config.yml với type: imap-smtp\n- Điền host, port, secure của imap và smtp theo dịch vụ thư của chúng tôi, giữ bật xác minh chứng chỉ\n- Nếu máy chủ SMTP không lưu thư đã gửi, đặt sentCopyMode: client và sentFolder\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động.',
        },
        gmail: {
          step1:
            'Trong Google Cloud Console, bật Gmail API và tạo OAuth client loại "Ứng dụng web".',
          step2:
            'Đăng ký URL chuyển hướng OAuth bên dưới làm URI chuyển hướng được ủy quyền.',
          step3:
            'Đặt Client ID và Client Secret vào biến môi trường, chỉ tham chiếu tên biến trong config.yml, rồi khởi động lại ứng dụng.',
          prompt:
            'Thêm Gmail làm nhà cung cấp thư cho ứng dụng NocoBase 3 này:\n- Thêm phiên bản gmail trong mail.providers của config.yml với type: gmail\n- Tham chiếu clientId và clientSecret qua biến môi trường GMAIL_CLIENT_ID và GMAIL_CLIENT_SECRET; không commit bí mật\n- Cho tôi biết URL chuyển hướng OAuth cần đăng ký trong Google Cloud Console: {{callbackUrl}}\n- Nếu cần push thời gian thực, giải thích cách đặt pushTopicName và mail.pushWebhookUrl\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động và liệt kê các biến môi trường cần đặt.',
        },
        microsoft: {
          step1:
            'Trong trung tâm quản trị Microsoft Entra, đăng ký một ứng dụng và thêm nền tảng Web.',
          step2:
            'Đăng ký URL chuyển hướng OAuth bên dưới làm URI chuyển hướng, rồi tạo client secret.',
          step3:
            'Đặt Application (client) ID và secret vào biến môi trường, chỉ tham chiếu tên biến trong config.yml, rồi khởi động lại ứng dụng.',
          prompt:
            'Thêm Microsoft 365 làm nhà cung cấp thư cho ứng dụng NocoBase 3 này:\n- Thêm phiên bản microsoft trong mail.providers của config.yml với type: microsoft\n- Tham chiếu clientId và clientSecret qua biến môi trường MICROSOFT_CLIENT_ID và MICROSOFT_CLIENT_SECRET; không commit bí mật\n- Đặt tenant là common, organizations hoặc ID thư mục (tenant) của chúng tôi\n- Cho tôi biết URL chuyển hướng OAuth cần đăng ký trong Microsoft Entra: {{callbackUrl}}\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động và liệt kê các biến môi trường cần đặt.',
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
            'Thêm nhà cung cấp thư loại {{type}} ({{title}}) vào ứng dụng NocoBase 3 này:\n- Thêm một phiên bản trong mail.providers của config.yml với type: {{type}}\n- Điền các cài đặt mà plugin đăng ký nó yêu cầu; giữ bí mật trong biến môi trường\nSau đó kiểm tra cấu hình vượt qua kiểm tra khi khởi động.',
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
        noMatches: 'Không có tài khoản nào khớp bộ lọc.',
        empty: 'Chưa có thành viên nào kết nối tài khoản.',
        note: 'Quản trị viên không thể ủy quyền hay xóa tài khoản của thành viên. Thành viên tự kết nối lại tài khoản trong Cài đặt cá nhân › Tài khoản thư.',
      },
      logs: {
        accountFilter: 'Tài khoản: {{address}}',
        removeAccountFilter: 'Bỏ bộ lọc tài khoản',
        asOf: 'Tính đến {{time}}; không đổi khi chuyển trang',
        empty: 'Không có bản ghi trong khoảng thời gian này.',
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
      },
      runtime: {
        groups: {
          sync: 'Đồng bộ và nhật ký',
          oauth: 'OAuth và chuyển hướng',
          push: 'Push thời gian thực và hàng đợi tác vụ',
        },
        automaticSyncInterval: 'Khoảng thời gian đồng bộ tự động',
        automaticSyncIntervalEffect:
          'Tần suất kiểm tra thư mới cho các tài khoản không có thông báo push.',
        syncBatchSize: 'Số thư mỗi đợt đồng bộ',
        syncBatchSizeEffect:
          'Đợt lớn hơn hoàn tất lần đồng bộ đầu nhanh hơn nhưng dễ chạm giới hạn tốc độ của nhà cung cấp.',
        logRetention: 'Thời gian lưu nhật ký',
        logRetentionEffect:
          'Các lần đồng bộ và gửi đã kết thúc cũ hơn sẽ tự động bị xóa.',
        oauthCallbackUrl: 'URL chuyển hướng OAuth',
        oauthCallbackUrlEffect:
          'Đăng ký trong bảng điều khiển nhà phát triển của Google hoặc Microsoft.',
        oauthReturnUrl: 'Trang sau khi ủy quyền',
        oauthReturnUrlEffect:
          'Nơi người dùng quay về sau khi kết nối tài khoản OAuth.',
        pushWebhook: 'Webhook push',
        pushWebhookEffect:
          'Nếu không có, Gmail và Microsoft 365 cũng được kiểm tra theo khoảng thời gian đồng bộ.',
        pushSecret: 'Bí mật push',
        pushSecretEffect:
          'Bí mật dùng chung để xác minh yêu cầu push; giá trị không bao giờ được hiển thị.',
        jobs: 'Tác vụ nền',
        jobsEffect: 'Triển khai nhiều phiên bản cần hàng đợi dùng chung.',
        credentialVault: 'Nơi lưu thông tin xác thực',
        credentialVaultEffect:
          'Nơi lưu token OAuth và mật khẩu của các tài khoản đã kết nối.',
        minutes: '{{count}} phút',
        days: '{{count}} ngày',
        keepForever: 'Lưu vĩnh viễn',
        notConfigured: 'Chưa cấu hình',
        jobsDefault: 'Theo jobs.default',
        vaultBuiltin: 'Tích hợp sẵn, trong cơ sở dữ liệu ứng dụng',
        vaultApplication: 'Do ứng dụng đăng ký',
        readOnly:
          'Chỉ đọc: các cài đặt này lấy từ config.yml và biến môi trường MAIL_*, có hiệu lực sau khi khởi động lại.',
      },
    },
  },
};

export default pagesViVN;
