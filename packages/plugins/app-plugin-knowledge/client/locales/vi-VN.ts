import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  fileUsage: 'Tệp cơ sở tri thức',
  indexing: {
    failedDocumentCount: 'Tài liệu thất bại: {{count}}',
    enabled: 'Bật lập chỉ mục',
    enabledHint:
      'Tắt để chỉ tìm kiếm văn bản. Thay đổi có hiệu lực sau khi lưu.',
    chooseInstance: 'Chọn phiên bản chỉ mục',
    documentProgress: 'Tài liệu đã lập chỉ mục',
    pendingDocuments: 'Tài liệu đang chờ',
    failedDocuments: 'Tài liệu thất bại',
    preparedChunks: 'Đoạn đã chuẩn bị',
    committedChunks: 'Đoạn đã ghi nhận',
    agentPrompt:
      'Hãy giúp tôi cấu hình chỉ mục cơ sở tri thức cho ứng dụng NocoBase 3 này.\n\nĐọc AGENTS.md và kiểm tra các loại chỉ mục (type) thực sự khả dụng. Có hai phương án cơ sở dữ liệu vector: SQLite với sqlite-vec (type sqlite-vec, tệp cục bộ) và PostgreSQL với pgvector (type pgvector, cần bật phần mở rộng vector). Giải thích các lựa chọn cùng yêu cầu trong môi trường này và để tôi chọn trước khi tiếp tục.\n\nSau khi tôi chọn, hỏi vị trí tệp cho SQLite hoặc thông tin kết nối và trạng thái phần mở rộng vector cho PostgreSQL. Không hiển thị mật khẩu hoặc khóa API.\n\nĐưa ra cấu hình dự kiến và chờ tôi xác nhận trước khi ghi vào knowledge.indexing trong config.yaml. Giữ nguyên các cấu hình khác. Nếu ứng dụng đã dùng config.yml, hãy sửa tệp đó thay vì tạo tệp khác.\n\nKiểm tra cấu hình an toàn và hướng dẫn khởi động lại. Hỏi ý kiến trước khi khởi động lại hoặc cài phụ thuộc. Sau đó hướng dẫn tôi mở lại cài đặt, bật chỉ mục, chọn phiên bản cùng mô hình embedding rồi lưu. Các cuộc gọi mô hình trả phí và tạo lại chỉ mục cũng cần tôi xác nhận.',
    databases: {
      sqlite: {
        name: 'Cơ sở dữ liệu vector SQLite',
        description:
          'Dùng phần mở rộng vector sqlite-vec để lưu chỉ mục trong tệp SQLite cục bộ trên máy chủ ứng dụng. Không cần dịch vụ cơ sở dữ liệu riêng; phù hợp triển khai trên một máy chủ.',
      },
      pgvector: {
        name: 'Cơ sở dữ liệu vector PostgreSQL',
        description:
          'Dùng pgvector để lưu và tìm kiếm vector trong PostgreSQL. Cần kết nối cơ sở dữ liệu và bật phần mở rộng vector. Phù hợp khi đã có PostgreSQL hoặc cần chia sẻ chỉ mục giữa nhiều máy chủ.',
      },
    },
    setupTitle: 'Các bước cấu hình',
    setup: {
      instance:
        'Mở config.yaml, thêm một phiên bản chỉ mục trong knowledge.indexing với tên, loại và đường dẫn tệp cục bộ hoặc thông tin kết nối.',
      restart: 'Lưu tệp rồi khởi động lại ứng dụng để tải cấu hình.',
      enable:
        'Mở lại cài đặt chỉ mục, bật chỉ mục, chọn phiên bản vừa thêm và mô hình embedding rồi lưu.',
    },
    agentHandoff:
      'Nếu chưa quen với tệp cấu hình, hãy sao chép lời nhắc bên dưới cho tác nhân phát triển hỗ trợ.',
    global: 'Tất cả không gian tri thức',
    back: 'Quay lại tri thức',
    configuration: 'Cấu hình chỉ mục',
    typeHint:
      'Các phiên bản được nhóm theo type. Mỗi loại xác định biểu mẫu và việc có cần mô hình Embedding hay không.',
    typeForm: 'Biểu mẫu động của loại này',
    openPage: 'Mở trang cấu hình riêng',
    emptyTitle: 'Cấu hình cơ sở dữ liệu vector trước',
    emptyDescription:
      'Chỉ mục cần cơ sở dữ liệu vector để lưu trữ và tìm kiếm vector tài liệu. Chọn một phương án dưới đây và thêm vào config.yaml của ứng dụng:',
    agentTitle: 'Lời nhắc cấu hình',
    copyPrompt: 'Sao chép hướng dẫn',
    promptCopied: 'Đã sao chép hướng dẫn. Chưa thực hiện thao tác nào.',
    promptCopyFallback:
      'Không thể tự động sao chép. Văn bản đã được chọn để sao chép thủ công.',
    promptLabel: 'Hướng dẫn cho tác nhân phát triển',
    rebuildHint: 'Thay đổi cần xây dựng lại chỉ mục',
    editHint: 'Thay đổi cấu hình để lưu',
    confirmRetryEmbedding:
      'Chỉ thử lại tài liệu lỗi trong mọi không gian. Không lặp lại phần đã xong; có thể phát sinh phí Embedding.',
    confirmRetry:
      'Chỉ thử lại tài liệu lỗi trong mọi không gian. Không lặp lại phần đã xong nhưng sẽ sử dụng tài nguyên dịch vụ.',
    confirmResources:
      'Xây dựng lại chỉ mục của mọi không gian. Loại này không gọi Embedding nhưng dùng lưu trữ và tài nguyên dịch vụ. Chỉ mục đã công bố vẫn hoạt động đến khi có bản thay thế.',
    deploymentPg:
      'Kết nối, Schema và tiền tố bảng được quản lý trong cấu hình triển khai.',
    deploymentFile:
      'Đường dẫn tệp chỉ mục được quản lý trong cấu hình triển khai.',
    errors: {
      configurationChanged:
        'Cấu hình chỉ mục hoặc mô hình đã thay đổi. Không thể thử lại thế hệ cũ bằng cấu hình mới. Kiểm tra cấu hình và xây dựng lại tất cả không gian nếu cần (có thể phát sinh phí Embedding).',
      modelAuth:
        'Xác thực dịch vụ Embedding thất bại. Kiểm tra API Key, quyền truy cập và khu vực endpoint.',
      modelQuota:
        'Đã hết hạn mức hoặc số dư Embedding. Kiểm tra tài khoản trước khi thử lại.',
      modelRateLimit:
        'Dịch vụ Embedding đang giới hạn yêu cầu. Hãy đợi trước khi thử lại.',
      modelConfig:
        'Mô hình Embedding đã lưu không khả dụng, đã thay đổi hoặc không được hỗ trợ. Kiểm tra dịch vụ và mô hình.',
      modelInput:
        'Đầu vào Embedding quá dài. Kiểm tra kích thước các đoạn tài liệu.',
      modelPolicy:
        'Dịch vụ Embedding từ chối đầu vào theo chính sách nội dung. Kiểm tra nội dung liên quan.',
      modelResponse:
        'Dịch vụ Embedding trả về vectơ không hợp lệ. Kiểm tra tính tương thích và số chiều.',
      modelUnavailable:
        'Không thể kết nối dịch vụ Embedding hoặc dịch vụ tạm thời không khả dụng. Kiểm tra endpoint và mạng.',
      storageAuth:
        'Xác thực kho lưu trữ chỉ mục thất bại. Kiểm tra người dùng, mật khẩu và kết nối cơ sở dữ liệu.',
      storagePermission:
        'Kho chỉ mục từ chối thao tác hoặc ở chế độ chỉ đọc. Kiểm tra quyền schema và bảng.',
      storageSchema:
        'Cơ sở dữ liệu, schema hoặc bảng cần thiết của chỉ mục không khả dụng. Kiểm tra triển khai và schema.',
      storageUnavailable:
        'Không thể kết nối kho chỉ mục hoặc kết nối bị gián đoạn. Kiểm tra địa chỉ, cổng và mạng.',
      storageBusy:
        'Kho chỉ mục đang bận hoặc có xung đột giao dịch. Hãy đợi chính sách thử lại của host.',
      timeout:
        'Thao tác lập chỉ mục đã hết thời gian chờ. Kiểm tra kho lưu trữ và dịch vụ mô hình trước khi thử lại.',
      vectorExtension:
        'PostgreSQL chưa cài tiện ích vector. Hãy nhờ quản trị viên cơ sở dữ liệu cài đặt.',
      ownership:
        'Quyền sở hữu hoặc cấu trúc đích chỉ mục không khớp. Kiểm tra tài nguyên; không xóa bảng không liên quan.',
      dependencies:
        'Instance, tiện ích hoặc cấu hình jobs của host không khả dụng. Kiểm tra triển khai và khởi động lại nếu cần.',
    },
    invalidValue: 'Hãy kiểm tra giá trị này.',
    title: 'Cài đặt chỉ mục tri thức',
    description: 'Cấu hình chỉ mục tìm kiếm cho tất cả không gian kiến thức.',
    progress: 'Tiến độ lập chỉ mục',
    instance: 'Phiên bản lập chỉ mục',
    off: 'Tắt — chỉ tìm kiếm văn bản',
    missingForm:
      'Biểu mẫu cấu hình không khả dụng. Các tùy chọn đã lưu được giữ nguyên.',
    statusFailed: 'Không thể cập nhật trạng thái chỉ mục.',
    loadFailed:
      'Không thể tải cài đặt chỉ mục. Hãy kiểm tra quyền truy cập rồi thử lại.',
    saveFailed:
      'Yêu cầu chưa được chấp nhận. Bản nháp của bạn vẫn được giữ lại.',
    conflict:
      'Cài đặt đã được thay đổi ở nơi khác. Tải lại phiên bản mới nhất mà không bỏ bản nháp, kiểm tra rồi lưu lại.',
    saved: 'Yêu cầu đã được chấp nhận. Việc lập chỉ mục tiếp tục trong nền.',
    workFailed:
      'Một số công việc thất bại. Kiểm tra phiên bản và dịch vụ mô hình rồi thử lại.',
    rebuild: 'Dựng lại mọi không gian',
    retry: 'Thử lại công việc thất bại',
    confirmTitle: 'Xác nhận thay đổi chỉ mục toàn cục',
    confirmRebuild:
      'Thao tác ảnh hưởng đến mọi không gian và có thể tính lại véc-tơ cho toàn bộ tài liệu, phát sinh phí mô hình và cần thêm dung lượng. Chỉ mục hiện tại vẫn khả dụng đến khi chỉ mục mới sẵn sàng.',
    confirmDisable:
      'Thao tác tắt tìm kiếm bằng chỉ mục cho mọi không gian. Tìm kiếm văn bản vẫn khả dụng. Việc dọn dẹp chạy trong nền.',
    discardTitle: 'Bỏ thay đổi chưa lưu?',
    discardDescription: 'Các cài đặt chỉ mục chưa lưu sẽ bị mất.',
    discard: 'Bỏ thay đổi',
    confirm: 'Xác nhận',
    documents:
      'Tài liệu: {{done}} / {{total}} · Đang chờ: {{pending}} · Thất bại: {{failed}}',
    chunks: 'Đoạn đã chuẩn bị: {{prepared}} · Đã ghi: {{committed}}',
    availability: {
      disabled: 'Đã tắt — chỉ tìm kiếm văn bản',
      unavailable: 'Chỉ mục không khả dụng — vẫn tìm được văn bản',
      building: 'Đang dựng chỉ mục',
      ready: 'Chỉ mục đã sẵn sàng',
      degraded: 'Chỉ mục suy giảm — vẫn tìm được văn bản',
    },
    table: 'Tên bảng',
    modelService: 'Dịch vụ mô hình',
    model: 'Mô hình nhúng',
    chooseService: 'Chọn dịch vụ mô hình',
    chooseModel: 'Chọn hoặc nhập tên mô hình',
    loadingModels: 'Đang tải mô hình nhúng…',
    modelsUnavailable:
      'Không có mô hình nhúng. Hãy kiểm tra dịch vụ mô hình rồi thử lại.',
  },
  access: {
    businessSection: 'Kiến thức',
    settingsSection: 'Kiến thức',
    settings: {
      indexing: {
        title: 'Lập chỉ mục kiến thức',
        read: 'Xem',
        configure: 'Cấu hình',
        rebuild: 'Xây dựng lại',
      },
    },
    businesses: {
      knowledge: {
        title: 'Kiến thức',
        description: 'Tài liệu của từng không gian tri thức.',
        actions: {
          read: {
            title: 'Đọc kiến thức',
            description:
              'Đọc kiến thức hệ thống và kiến thức của các không gian liên quan đến mình',
            related: 'Đọc (liên quan)',
            allDescription:
              'Đọc kiến thức trong mọi không gian, kể cả kiến thức hệ thống.',
            relatedLabel: 'Không gian liên quan đến tôi',
            relatedHint: 'Ứng dụng quyết định không gian nào liên quan đến ai',
            all: 'Đọc (tất cả)',
          },
          propose: {
            title: 'Đề xuất kiến thức',
            description:
              'Đề xuất thay đổi để người có quyền chỉnh sửa quyết định; đây là quyền cao nhất có thể cấp cho tác nhân',
            related: 'Đề xuất (liên quan)',
            allDescription:
              'Đề xuất thay đổi trong mọi không gian để người chỉnh sửa xem xét.',
            relatedLabel: 'Không gian liên quan đến tôi',
            relatedHint: 'Ứng dụng quyết định không gian nào liên quan đến ai',
            all: 'Đề xuất (tất cả)',
          },
          edit: {
            title: 'Chỉnh sửa kiến thức',
            description:
              'Chỉnh sửa, lưu trữ, đánh dấu đã xác minh và quyết định đề xuất; kiến thức hệ thống cần quyền “tất cả”',
            related: 'Chỉnh sửa (liên quan)',
            allDescription:
              'Chỉnh sửa, lưu trữ, xác minh và xét duyệt đề xuất trong mọi không gian, kể cả không gian hệ thống.',
            relatedLabel: 'Không gian liên quan đến tôi',
            relatedHint: 'Ứng dụng quyết định không gian nào liên quan đến ai',
            all: 'Chỉnh sửa (tất cả)',
          },
          manage: {
            title: 'Quản lý truy cập kiến thức',
            description:
              'Thay đổi người được truy cập từng thư mục và bài viết, đồng thời luôn giữ quyền truy cập tất cả; kiến thức hệ thống cần quyền “tất cả”',
            related: 'Quản lý truy cập (liên quan)',
            allDescription:
              'Quản lý quyền truy cập thư mục và bài viết trong mọi không gian, kể cả không gian hệ thống.',
            relatedLabel: 'Không gian liên quan đến tôi',
            relatedHint: 'Ứng dụng quyết định không gian nào liên quan đến ai',
            all: 'Quản lý truy cập (tất cả)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Kiến thức',
      system: 'Kiến thức hệ thống',
      count_one: '{{count}} tài liệu',
      count_other: '{{count}} tài liệu',
      archivedCount_one: '{{count}} tài liệu đã lưu trữ',
      archivedCount_other: '{{count}} tài liệu đã lưu trữ',
      target: 'Tạo trong {{title}}',
      chooseTarget: 'Chọn dự án hoặc kiến thức hệ thống để tạo tài liệu',
      expandAll: 'Mở rộng tất cả',
      collapseAll: 'Thu gọn tất cả',
      retry: 'Thử lại',
      allProposals: 'Tất cả đề xuất',
      reviewPage: 'Trang {{page}}/{{pages}} · tổng số {{total}}',
      previous: 'Trước',
      next: 'Tiếp theo',
      empty: 'Không có không gian kiến thức nào bạn có thể truy cập',
      emptyAccessHint:
        'Hãy yêu cầu quản trị viên cấp quyền truy cập kiến thức của dự án hoặc hệ thống.',
      noAccess:
        'Kiến thức này không khả dụng hoặc bạn không còn quyền truy cập.',
      emptyHint:
        'Mở không gian này để tạo tài liệu hoặc yêu cầu người biên tập thêm tài liệu.',
      createFailed:
        'Không thể tạo mục này. Hãy kiểm tra vị trí đích và thử lại.',
      showResults: 'Hiển thị kết quả hàng đầu cho “{{q}}”',
      topResults:
        'Các phần xếp hạng cao nhất trong mọi dự án và kiến thức hệ thống.',
      welcome:
        'Mở rộng một dự án hoặc kiến thức hệ thống dùng chung để duyệt tài liệu. Chọn một không gian để tạo tài liệu tại đó, hoặc tìm kiếm trong mọi kiến thức bạn được phép truy cập.',
    },
    title: 'Kiến thức',
    someone: 'Ai đó',
    loading: 'Đang tải',
    index: {
      states: {
        pending: 'Đang chờ',
        done: 'Đã lập chỉ mục',
        failed: 'Thất bại',
      },
      done: 'Đã lập chỉ mục',
      pending: 'Đang lập chỉ mục {{indexed}}/{{total}}',
      failed: 'Lập chỉ mục không thành công',
      failedHint: 'Không tạo được vector cho một số phần sau nhiều lần thử.',
      reason: 'Lý do: {{reason}}',
      retry: 'Lập chỉ mục lại',
      refreshFailed: 'Không thể làm mới trạng thái lập chỉ mục',
      retryRefresh: 'Thử làm mới lại',
      queued: 'Đã đưa lại vào hàng đợi lập chỉ mục',
    },
    chunks: {
      open: 'Xem phần',
      title: 'Phần',
      description:
        'Phiên bản hiện tại của “{{title}}” được chia thành {{count}} phần; tìm kiếm và trích dẫn hoạt động theo từng phần. Chọn một phần để tìm vị trí trong tài liệu.',
      lead: '(Trước tiêu đề đầu tiên)',
      lines: 'Dòng {{start}}–{{end}}',
      chars_one: '{{count}} ký tự',
      chars_other: '{{count}} ký tự',
      empty: 'Tài liệu này chưa có phần nào.',
      showing: 'Đang tô sáng dòng {{start}}–{{end}}.',
      clear: 'Bỏ tô sáng',
    },
    chunking: {
      title: 'Cài đặt phần',
      description:
        'Bài viết và tệp (văn bản được trích xuất) trong {{space}} được chia thành các phần theo tiêu đề để tìm kiếm và trích dẫn: Word giữ tiêu đề sẵn có, mỗi trang PDF hoặc trang chiếu và mỗi trang tính là một tiêu đề cấp 2, còn văn bản không có tiêu đề được chia theo độ dài. Không gian này có thể dùng cách chia khác với mặc định.',
      own: 'Đặt riêng cho không gian này',
      defaults:
        'Mặc định: tiêu đề đến cấp {{depth}}, mục tiêu {{target}} ký tự, tối đa {{max}}.',
      depth: 'Chia theo tiêu đề',
      depths: {
        '1': 'Chỉ cấp 1 (#)',
        '2': 'Đến cấp 2 (##)',
        '3': 'Đến cấp 3 (###)',
      },
      depthHint:
        'Tiêu đề cấp sâu hơn nằm trong phần chứa nó. Nếu chỉ dùng cấp 1, tệp không được chia theo trang hoặc trang tính.',
      target: 'Độ dài mục tiêu (ký tự)',
      max: 'Giới hạn (ký tự)',
      sizesHint:
        'Phần dài hơn giới hạn được chia giữa các đoạn văn thành những khúc gần với độ dài mục tiêu; khối mã và bảng không bao giờ bị cắt.',
      invalid:
        'Độ dài phải từ {{min}} đến {{max}} và mục tiêu không được vượt quá giới hạn.',
      effect:
        'Khi lưu, tài liệu được chia lại ở chế độ nền và các phần được lập chỉ mục lại nếu tìm kiếm ngữ nghĩa đang bật.',
      rechunking: 'Đang chia lại tài liệu ở chế độ nền…',
      save: 'Lưu',
      saved: 'Đã lưu cài đặt phần',
    },
    loadFailed: 'Không thể tải kiến thức',
    kinds: {
      folder: 'Thư mục',
      article: 'Bài viết',
      file: 'Tệp',
    },
    folder: {
      empty: 'Thư mục này trống.',
    },
    new: {
      label: 'Mới',
      article: 'Bài viết mới',
      folder: 'Thư mục mới',
      childArticle: 'Bài viết mới bên trong',
      childFolder: 'Thư mục mới bên trong',
    },
    files: {
      upload: 'Tải tệp lên',
      uploadHere: 'Tải tệp lên đây',
      dropHint: 'Thả tệp vào đây hoặc vào một thư mục để tải lên.',
      uploaded_one: 'Đã tải lên {{count}} tệp; đang trích xuất văn bản.',
      uploaded_other: 'Đã tải lên {{count}} tệp; đang trích xuất văn bản.',
      download: 'Tải xuống',
      fullscreen: 'Toàn màn hình',
      close: 'Đóng',
      olderVersion: 'Phiên bản {{version}} (phiên bản cũ)',
      textHint_one:
        'Tìm kiếm và câu trả lời của AI dùng đúng văn bản này · {{count}} dòng',
      textHint_other:
        'Tìm kiếm và câu trả lời của AI dùng đúng văn bản này · {{count}} dòng',
      copy: 'Sao chép',
      copied: 'Đã sao chép.',
      copyFailed:
        'Không thể tự động sao chép ở đây; hãy chọn văn bản và tự sao chép.',
      version: 'Phiên bản {{version}}',
      statusHint: {
        parsing: 'Đang trích xuất văn bản; có thể tìm thấy tệp khi hoàn tất.',
        ready: 'Văn bản đã được trích xuất; tìm kiếm và tác nhân có thể đọc.',
        failed: 'Không thể trích xuất văn bản.',
        unsupported:
          'Không trích xuất văn bản từ loại tệp này; tệp được lưu nguyên trạng.',
      },
      replace: 'Thay thế',
      replaced: 'Đã thay thế: phiên bản {{version}}.',
      reparse: 'Trích xuất lại',
      file: 'Tệp',
      propose: 'Đề xuất',
      proposeNew: 'Đề xuất tệp mới',
      proposeNewHint:
        'Người có quyền chỉnh sửa kiến thức này sẽ quyết định; nếu được chấp nhận, tệp sẽ được thêm vào.',
      proposeReplace: 'Đề xuất thay thế',
      proposeReplaceHint:
        'Người có quyền chỉnh sửa kiến thức này sẽ quyết định; nếu được chấp nhận, tệp của bạn sẽ là phiên bản tiếp theo của “{{title}}”.',
      proposeReasonHint:
        'Nêu lý do tệp nên nằm ở đây để người quyết định tham khảo.',
      proposed: 'Đã đề xuất; người có quyền chỉnh sửa sẽ quyết định.',
      preview: 'Xem trước',
      text: 'Văn bản đã trích xuất',
      failed: 'Không thể trích xuất văn bản: {{reason}}',
      status: {
        parsing: 'Đang trích xuất văn bản',
        ready: 'Đã trích xuất văn bản',
        failed: 'Trích xuất không thành công',
        unsupported: 'Chỉ lưu tệp',
      },
      noText: {
        parsing:
          'Đang trích xuất văn bản; văn bản sẽ hiển thị ở đây khi hoàn tất.',
        ready: 'Tệp không chứa văn bản.',
        failed: 'Không thể trích xuất văn bản.',
        unsupported:
          'Không trích xuất văn bản từ loại tệp này; tệp được lưu nguyên trạng.',
      },
    },
    spaces: {
      actions: 'Thao tác với không gian',
      access: 'Quyền truy cập không gian',
      proposeOnly: 'Chỉ đề xuất',
      inherited: 'Kế thừa',
      inheritedHint: 'Kế thừa từ không gian khác; chỉ đọc ở đây.',
      default: 'Kiến thức',
      readOnly: 'Chỉ đọc',
      empty: 'Chưa có tài liệu.',
    },
    tree: {
      actions: 'Thao tác',
      expand: 'Mở rộng',
      collapse: 'Thu gọn',
      label: 'Tài liệu',
      newDoc: 'Tài liệu mới',
      archived: 'Hiển thị mục đã lưu trữ',
      archivedBadge: 'Đã lưu trữ',
      pending: '{{count}} đang chờ',
      back: 'Tất cả tài liệu',
      restricted:
        'Bị hạn chế: chỉ những người được liệt kê và người quản lý không gian mới có thể truy cập',
    },
    doc: {
      permissions: 'Quyền',
      restricted: 'Bị hạn chế · {{count}}',
      restrictedHint:
        'Chỉ những người được liệt kê và người quản lý không gian mới có thể truy cập.',
      verifiedLabel: 'Đã xác minh',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Đề xuất thay đổi',
      more: 'Thêm hành động',
      pending_one: '{{count}} đang chờ duyệt',
      pending_other: '{{count}} đang chờ duyệt',
      updatedAgo: 'Cập nhật {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: 'Đổi tên “{{title}}”',
      renamedToast: 'Đã đổi tên.',
      notFound: 'Tài liệu này không còn tồn tại hoặc bạn không có quyền xem.',
      notVerified: 'Chưa được xác minh',
      contents: 'Mục lục',
      edit: 'Chỉnh sửa',
      rename: 'Đổi tên',
      properties: 'Thuộc tính và tóm tắt',
      history: 'Lịch sử',
      verify: 'Đánh dấu đã xác minh',
      verifiedToast: 'Đã đánh dấu là đã xác minh.',
      archive: 'Lưu trữ',
      archiveTitle: 'Lưu trữ “{{title}}”?',
      archiveDescription:
        'Tài liệu sẽ không còn hiển thị trong cây tài liệu và tác nhân không đọc được nữa. Bạn có thể khôi phục sau; các phiên bản vẫn được giữ lại.',
      archivedToast: 'Đã lưu trữ.',
      restore: 'Khôi phục',
      restoredToast: 'Đã khôi phục.',
      move: 'Di chuyển',
      moveTitle: 'Di chuyển “{{title}}”',
      moveTo: 'Chuyển đến',
      root: 'Cấp cao nhất',
      movedToast: 'Đã di chuyển.',
      archivedNotice: 'Tài liệu này đã được lưu trữ và chỉ đọc.',
      oldVersion: 'Bạn đang đọc phiên bản {{version}}.',
      backToCurrent: 'Quay lại phiên bản hiện tại',
      proposals: 'Đề xuất đang chờ',
      empty: 'Tài liệu này trống.',
    },
    editor: {
      editing: 'Đang chỉnh sửa',
      proposing: 'Đang đề xuất thay đổi',
      properties: 'Thuộc tính',
      propertiesHint: 'Thông tin mà tác nhân và liên kết đọc về tài liệu này.',
      nothingToPreview: 'Chưa có gì để xem trước.',
      reasonPlaceholder: 'Nêu lý do cần thay đổi để người quyết định tham khảo',
      submitProposal: 'Gửi đề xuất',
      proposed: 'Đã đề xuất; người có quyền chỉnh sửa sẽ quyết định.',
      title: 'Tiêu đề',
      slug: 'Slug',
      slugHint:
        'Chữ thường, chữ số và dấu gạch nối; tác nhân và liên kết dùng để chỉ tài liệu này. Nếu để trống, slug được tạo từ tiêu đề.',
      summary: 'Tóm tắt',
      summaryHint: 'Một dòng mà tác nhân đọc trong chỉ mục.',
      content: 'Nội dung',
      contentPlaceholder: 'Markdown',
      write: 'Viết',
      preview: 'Xem trước',
      note: 'Ghi chú thay đổi',
      notePlaceholder: 'Nội dung đã thay đổi, lưu trong lịch sử (tùy chọn)',
      parent: 'Tài liệu cấp trên',
      save: 'Lưu',
      saved: 'Đã lưu thành phiên bản {{version}}.',
      unchanged: 'Không có gì thay đổi.',
      create: 'Tạo',
      created: 'Đã tạo tài liệu.',
      cancel: 'Hủy',
      conflict:
        'Ai đó đã lưu phiên bản {{version}} trong khi bạn đang chỉnh sửa. Sao chép văn bản của bạn, tải lại và áp dụng lại thay đổi của bạn.',
      reload: 'Tải lại',
    },
    history: {
      by: 'bởi {{name}}',
      title: 'Lịch sử',
      current: 'Hiện tại',
      fromProposal: 'Từ một đề xuất',
      compare: 'So sánh',
      with: 'với',
      previous: 'phiên bản trước',
      noChanges: 'Không có sự khác biệt.',
      view: 'Xem',
      unchangedLines: '{{count}} dòng không thay đổi',
      approvedBy: 'được {{name}} phê duyệt',
    },
    search: {
      description:
        'Tìm kiếm tài liệu của không gian này và các không gian mà nó kế thừa.',
      hint: 'Nhập để tìm trong tiêu đề và nội dung.',
      emptyHint: 'Hãy thử từ khác hoặc dùng ít từ hơn.',
      all: 'Hiển thị tất cả kết quả cho “{{q}}”',
      resultsFor: 'Kết quả cho “{{q}}”',
      placeholder: 'Tìm kiếm kiến thức',
      label: 'Tìm kiếm kiến thức',
      empty: 'Không tìm thấy kết quả nào cho “{{q}}”.',
      results: 'Kết quả',
      inherited: 'Kế thừa',
    },
    home: {
      emptyTitle: 'Chưa có tài liệu nào trong {{space}}',
      emptyEdit: 'Viết bài đầu tiên hoặc tải tệp lên để bắt đầu.',
      emptyPropose:
        'Đề xuất một tệp; người có quyền chỉnh sửa sẽ quyết định có thêm hay không.',
      emptyRead: 'Chưa có nội dung nào ở đây.',
      count_one: '{{count}} tài liệu',
      count_other: '{{count}} tài liệu',
      pending_one: 'Đang chờ duyệt ({{count}})',
      pending_other: 'Đang chờ duyệt ({{count}})',
      all: 'Xem tất cả',
      recent: 'Cập nhật gần đây',
      updated: '{{time}} · {{name}}',
      unindexed: 'Chưa lập chỉ mục xong',
      unindexedFailed: '{{failed}} thất bại · {{pending}} đang chờ',
      unindexedPending_one: '{{count}} phần đang chờ',
      unindexedPending_other: '{{count}} phần đang chờ',
      unverified: 'Gần đây chưa xác minh',
      verifiedAgo: 'Đã xác minh {{time}}',
    },
    diff: {
      changes_one: '{{count}} thay đổi',
      changes_other: '{{count}} thay đổi',
      previous: 'Thay đổi trước đó',
      next: 'Thay đổi tiếp theo',
      layout: 'Cách hiển thị so sánh',
      inline: 'Cùng dòng',
      split: 'Song song',
    },
    access: {
      you: {
        manage: 'Bạn có thể quản lý',
        edit: 'Bạn có thể chỉnh sửa',
        propose: 'Bạn có thể đề xuất',
        read: 'Bạn có thể đọc',
        none: 'Không có quyền truy cập',
      },
      title: 'Quyền truy cập không gian',
      description: 'Những ai có thể truy cập {{space}}.',
      yours: 'Quyền truy cập của bạn',
      actions: {
        read: 'Đọc và tìm kiếm tài liệu',
        propose: 'Đề xuất thay đổi để người có quyền chỉnh sửa quyết định',
        edit: 'Chỉnh sửa, sắp xếp và xác minh tài liệu',
        manage: 'Thay đổi người có thể truy cập từng thư mục và bài viết',
      },
      allowed: 'Được phép',
      notAllowed: 'Không được phép',
      matrix: 'Theo vai trò',
      role: 'Vai trò',
      columns: {
        read: 'Đọc',
        propose: 'Đề xuất',
        edit: 'Chỉnh sửa',
        manage: 'Quản lý',
      },
      from: 'Nguồn: {{source}}',
      source: {
        space: 'quyền truy cập của bạn vào {{space}}',
        manager: 'bạn quản lý {{space}}',
        entry: '{{subject}}, đặt tại “{{title}}”',
      },
      restrictedAt:
        'Bị hạn chế tại “{{title}}”: chỉ những người được liệt kê ở đó và người quản lý không gian mới có thể truy cập.',
      viewOnly: 'Chỉ người quản lý mới có thể thay đổi ai được truy cập.',
      mine: '(của bạn)',
      howTitle: 'Cách hoạt động của quyền truy cập tại đây',
      agents:
        'Tác nhân làm việc thay người khác tối đa chỉ được đọc và đề xuất, không bao giờ được chỉnh sửa hoặc quyết định.',
      manage: 'Thay đổi trong Vai trò',
    },
    permissions: {
      title: 'Quyền của “{{title}}”',
      description: {
        folder:
          'Những ai có thể đọc, đề xuất, chỉnh sửa và quản lý thư mục này cùng nội dung bên trong.',
        article:
          'Những ai có thể đọc, đề xuất, chỉnh sửa và quản lý bài viết này.',
        file: 'Những ai có thể đọc, đề xuất, chỉnh sửa và quản lý tệp này.',
      },
      modeLabel: 'Truy cập',
      modes: {
        inherit: 'Kế thừa từ mục cấp trên',
        custom: 'Chỉ những người được liệt kê',
      },
      inheritHint:
        'Người có quyền truy cập mục cấp trên cũng có thể truy cập mục này; những người được thêm bên dưới có ít nhất mức quyền đã đặt.',
      customHint:
        'Chỉ những người bên dưới mới có thể truy cập, bất kể quyền ở mục cấp trên. Nội dung bên trong cũng áp dụng như vậy, trừ khi được hạn chế riêng.',
      inherited: 'Kế thừa',
      fromSpace: 'Mọi người có quyền truy cập {{space}} theo vai trò',
      fromDoc: 'Từ “{{title}}”',
      fromRestricted:
        'Từ “{{title}}”, chỉ những người được liệt kê mới có thể truy cập',
      added: 'Cũng có quyền truy cập',
      listed: 'Những người được liệt kê',
      add: 'Thêm người',
      addPlaceholder: 'Thêm người, vai trò…',
      noMatches: 'Không có kết quả phù hợp.',
      noneAdded: 'Không có ai ngoài những người được kế thừa quyền.',
      noneListed:
        'Chưa liệt kê ai: chỉ người quản lý không gian mới có thể truy cập.',
      managers:
        'Người quản lý không gian luôn có quyền truy cập. Tác nhân tối đa chỉ được đọc và đề xuất, và chỉ với nội dung mà cả tác nhân lẫn người mà nó đại diện đều được phép truy cập.',
      levelOf: 'Quyền của {{subject}}',
      levels: {
        read: 'Có thể đọc',
        propose: 'Có thể đề xuất',
        edit: 'Có thể chỉnh sửa',
        manage: 'Có thể quản lý',
      },
      remove: 'Xóa',
      removedSubject: 'Đã xóa ({{id}})',
      save: 'Lưu',
      close: 'Đóng',
      saved: 'Đã lưu quyền.',
      loadFailed: 'Không thể tải quyền.',
    },
    searchTest: {
      title: 'Kiểm tra tìm kiếm',
      description:
        'Tìm kiếm với quyền của bạn và cho biết từng kết quả được xếp hạng thế nào: mức độ liên quan, thứ hạng theo từ khóa và theo ý nghĩa, điểm xếp hạng lại và vị trí trong tài liệu.',
      keyword: 'Từ khóa',
      semantic: 'Ý nghĩa',
      relevance: 'Mức độ liên quan {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: không tìm thấy',
      lines: 'Dòng {{start}}–{{end}}',
      notExplained:
        'Chi tiết xếp hạng chỉ được hiển thị cho những người quản lý không gian hoặc cài đặt tìm kiếm.',
      query: 'Từ cần tìm',
      run: 'Tìm kiếm',
      fused: 'Kết hợp {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Đã xếp hạng lại {{score}}',
      notReranked: 'Chưa xếp hạng lại',
    },
    proposals: {
      listTitle: 'Đề xuất',
      statuses: {
        pending: 'Đang chờ duyệt',
        accepted: 'Đã chấp nhận',
        rejected: 'Đã từ chối',
        withdrawn: 'Đã rút lại',
      },
      none: {
        pending: 'Không có đề xuất nào đang chờ duyệt.',
        accepted: 'Chưa có đề xuất nào được chấp nhận.',
        rejected: 'Không có đề xuất nào bị từ chối.',
      },
      about: 'Về “{{title}}”',
      clearAbout: 'Hiển thị tất cả đề xuất',
      onBehalf: '{{proposer}} thay mặt cho {{person}}',
      overview: 'Tổng quan',
      changes: 'Thay đổi',
      staleTitle: 'Tài liệu đã thay đổi kể từ đó',
      decision: 'Quyết định',
      commentLabel: 'Bình luận',
      pendingEntry: 'Đang chờ duyệt · {{count}}',
      kinds: {
        update: 'Thay đổi',
        create: 'Tài liệu mới',
        verify: 'Vẫn còn đúng',
      },
      by: '{{proposer}} thay cho {{person}}',
      from: 'Từ {{source}}',
      reason: 'Lý do',
      summary: 'Tóm tắt',
      stale:
        'Tài liệu đã thay đổi kể từ khi đề xuất được viết (v{{base}} → v{{current}}). Nếu chấp nhận, toàn bộ đề xuất sẽ thay thế phiên bản hiện tại.',
      diffProposed: 'Thay đổi được đề xuất (v{{base}} → đề xuất)',
      diffCurrent: 'So với phiên bản hiện tại (v{{current}} → đề xuất)',
      newContent: 'Nội dung được đề xuất',
      newFile: 'Tệp được đề xuất',
      replacementFile: 'Thay thế cho phiên bản {{base}}',
      fileNote: 'Văn bản được trích xuất sau khi chấp nhận.',
      verifyNote:
        'Nội dung tài liệu không thay đổi; tài liệu được đánh dấu là đã xác minh hôm nay.',
      accept: 'Chấp nhận',
      acceptAnyway: 'Vẫn chấp nhận',
      reject: 'Từ chối',
      comment: 'Bình luận (tùy chọn)',
      accepted: 'Đã chấp nhận.',
      rejected: 'Đã từ chối.',
      decided: '{{outcome}} bởi {{name}}',
      open: 'Mở',
      readOnly: 'Người có quyền chỉnh sửa kiến thức này sẽ quyết định.',
    },
    breadcrumb: 'Vị trí tài liệu',
  },
  errors: {
    DOC_NOT_FOUND: 'Không tìm thấy tài liệu.',
    VERSION_NOT_FOUND: 'Không tìm thấy phiên bản.',
    PROPOSAL_NOT_FOUND: 'Không tìm thấy đề xuất.',
    FILE_NOT_FOUND: 'Không tìm thấy tệp.',
    SPACE_NOT_FOUND: 'Không tìm thấy không gian.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Đề xuất trước đó của bạn cho tài liệu này vẫn đang chờ và cần được quyết định trước.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Thay đổi này đã bị từ chối trước đó; hãy đề xuất nội dung khác.',
    EMPTY_CONTENT: 'Nội dung đề xuất trống.',
    INVALID_REASON: 'Hãy nêu lý do thay đổi (tối đa 500 ký tự).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Có người vừa lưu phiên bản mới hơn; hãy tải lại và áp dụng lại thay đổi của bạn.',
    KNOWLEDGE_SLUG_TAKEN:
      'Một tài liệu khác trong không gian này đã dùng slug đó.',
    KNOWLEDGE_HAS_CHILDREN:
      'Hãy lưu trữ hoặc di chuyển các tài liệu con trước.',
    KNOWLEDGE_ARCHIVED: 'Tài liệu đã được lưu trữ; hãy khôi phục trước.',
    KNOWLEDGE_DEPTH_EXCEEDED: 'Tài liệu chỉ được lồng nhau tối đa bốn cấp.',
    KNOWLEDGE_INVALID_MOVE:
      'Không thể chuyển tài liệu vào chính nó hoặc vào tài liệu con của nó.',
    KNOWLEDGE_PROPOSAL_STALE:
      'Tài liệu đã thay đổi kể từ khi đề xuất được viết.',
    KNOWLEDGE_PROPOSAL_DECIDED: 'Đề xuất này đã được quyết định rồi.',
    INVALID_SLUG: 'Slug chỉ được chứa chữ thường, chữ số và dấu gạch nối.',
    INVALID_TITLE: 'Cần có tiêu đề (tối đa 200 ký tự).',
    FILE_TOO_LARGE: 'Tệp quá lớn.',
    FILES_UNAVAILABLE: 'Ứng dụng này không lưu trữ tệp.',
    INVALID_FILE: 'Hãy gửi một tệp.',
    INVALID_PARENT: 'Không thể đặt nội dung bên trong một tệp.',
    KNOWLEDGE_NOT_FAILED:
      'Chỉ có thể trích xuất lại tệp đã trích xuất thất bại.',
    INVALID_CONTENT: 'Nội dung quá dài (tối đa 200.000 ký tự).',
    INVALID_SUMMARY: 'Tóm tắt quá dài (tối đa 300 ký tự).',
    INVALID_NOTE: 'Ghi chú thay đổi quá dài (tối đa 500 ký tự).',
    INVALID_COMMENT: 'Nhận xét quá dài (tối đa 1.000 ký tự).',
    INVALID_CHUNKING:
      'Chọn cấp tiêu đề từ 1 đến 3 và độ dài từ 200 đến 8.000 ký tự; độ dài mục tiêu không được vượt quá giới hạn.',
    UNSUPPORTED_CONTENT_TYPE: 'Không thể đọc tệp. Hãy chọn lại tệp và thử lại.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'Tìm kiếm ngữ nghĩa không khả dụng. Hãy kiểm tra cài đặt chỉ mục.',
    INDEXING_DISABLED: 'Tính năng lập chỉ mục đã tắt.',
    INDEXING_UNAVAILABLE:
      'Không thể lập chỉ mục. Hãy kiểm tra cài đặt chỉ mục.',
    INDEXING_JOBS_UNAVAILABLE:
      'Tác vụ nền không khả dụng nên không thể lập chỉ mục.',
  },
  ui: {
    nav: {
      knowledge: 'Kiến thức',
    },
  },
  common: {
    forbidden: 'Bạn không có quyền làm điều này.',
    requestFailed: 'Yêu cầu không thành công. Vui lòng thử lại.',
  },
};

export default viVN;
