import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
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
  status: { loading: 'Đang tải', refreshing: 'Đang làm mới' },
  storage: {
    title: 'Lưu trữ tệp',
    navDescription: 'Nơi lưu các tệp đã tải lên và những tính năng lưu tệp',
    description: 'Quản lý nơi lưu tệp và xem các tính năng sử dụng từng ổ đĩa.',
    checkAction: 'Kiểm tra lưu trữ',
    configureAction: 'Cấu hình lưu trữ',
    separator: ', ',
    refresh: 'Làm mới',
    refreshErrors: {
      failed: 'Làm mới không thành công. Đang hiển thị dữ liệu tải lần trước.',
      forbidden:
        'Bạn không còn quyền xem lưu trữ tệp. Đang hiển thị dữ liệu tải lần trước.',
      unauthenticated:
        'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để làm mới. Đang hiển thị dữ liệu tải lần trước.',
    },
    justNow: 'vừa xong',
    back: 'Quay lại lưu trữ tệp',
    tabs: { disks: 'Lưu trữ', usages: 'Tính năng' },
    hints: {
      title_one: '{{count}} thông báo',
      title_other: '{{count}} thông báo',
      incomplete:
        'Đĩa {{disk}} chưa được cấu hình đầy đủ ({{problems}}): không ảnh hưởng gì khi chưa được dùng, và sẽ lỗi khi được chọn.',
    },
    columns: {
      name: 'Tên',
      type: 'Loại và vị trí',
      visibility: 'Phạm vi truy cập',
      maxFileSize: 'Kích thước tệp tối đa',
      usages: 'Tính năng',
      status: 'Trạng thái',
      feature: 'Tính năng',
      collection: 'Bảng tệp',
      disk: 'Lưu trên',
      download: 'Tải xuống',
      files: 'Tệp',
      actions: 'Thao tác',
    },
    default: 'Mặc định',
    builtin: 'Tích hợp sẵn',
    builtinHelp:
      'Kho lưu trữ tích hợp sẵn của hệ thống. Được bảo vệ và không thể xóa.',
    usageCount_one: '{{count}} tính năng',
    usageCount_other: '{{count}} tính năng',
    drivers: { custom: 'Driver tùy chỉnh' },
    location: {
      inApp: '{{path}} (trong thư mục ứng dụng)',
      outsideApp: 'Ngoài thư mục ứng dụng',
      bucketMissing: 'chưa đặt bucket',
      endpoint: 'điểm cuối {{host}}',
      domain: 'tên miền {{host}}',
      unknown: 'Đặt trong mã',
      notDescribed: 'Plugin không cung cấp mô tả',
    },
    visibility: {
      private: 'Riêng tư',
      public: 'Công khai',
      privateLong: 'Riêng tư: chỉ tải xuống qua ứng dụng',
      publicLong: 'Công khai: bất kỳ ai có URL đều tải xuống được',
      unknown: 'Do driver quyết định',
    },
    urls: {
      application: 'Do ứng dụng phục vụ (stream)',
      public: 'URL công khai',
      signed: 'URL có chữ ký, có thời hạn',
    },
    status: {
      ok: 'Đọc ghi bình thường',
      failed: 'Kiểm tra thất bại',
      incomplete: 'Cấu hình chưa đầy đủ',
      unchecked: 'Chưa kiểm tra',
      checkedAgo: 'Đã kiểm tra {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location trống',
      BUCKET_MISSING: 'bucket trống',
      REGION_MISSING: 'region trống',
      CREDENTIALS_MISSING: 'thiếu thông tin xác thực',
      REGION_INVALID: 'region phải có dạng oss-<region>',
      CREDENTIALS_INVALID:
        'thông tin xác thực trộn hai nguồn hoặc không hợp lệ',
      SETTINGS_INVALID: 'timeout hoặc domain không hợp lệ',
      NOT_LOADED: 'chưa được ứng dụng tải',
      DRIVER_NOT_REGISTERED:
        'plugin cung cấp loại lưu trữ này chưa được cài đặt hoặc chưa bật',
    },
    sources: {
      code: 'Mã',
      config: 'Cấu hình',
      default: 'Giá trị mặc định',
      store: 'Trang cài đặt',
    },
    settings: {
      driver: 'Loại',
      location: 'Vị trí',
      visibility: 'Phạm vi truy cập',
      maxFileSize: 'Kích thước tệp tối đa',
      urls: 'Liên kết tải xuống',
    },
    backToList: 'Lưu trữ tệp',
    defaultSubtitle: 'Các tệp mới tải lên được lưu ở đây theo mặc định.',
    notDefaultSubtitle: 'Chỉ được dùng bởi các tính năng chỉ định nó.',
    notFound: 'Đĩa {{disk}} chưa được cấu hình.',
    configuration: 'Cấu hình cơ bản',
    rowActions: 'Thao tác với {{disk}}',
    viewDetails: 'Xem cấu hình và chẩn đoán',
    unavailableActions: 'Thao tác không khả dụng',
    howToChange: 'Cách thay đổi',
    howToChangeIntro:
      'Đặt `drive.disks.{{disk}}` trong `config.yml`, rồi triển khai lại ứng dụng.',
    howToChangeNote:
      'Cũng hỗ trợ Alibaba Cloud OSS (`oss`) và driver tùy chỉnh. Triển khai lại sau khi thay đổi, và nâng giới hạn kích thước nội dung yêu cầu của reverse proxy lên ít nhất bằng kích thước tệp tối đa.',
    snippet: {
      copy: 'Sao chép',
      copied: 'Đã sao chép',
      copyFailed: 'Không sao chép được',
      default: 'tệp tải lên mới được lưu ở đây; tệp hiện có không bị di chuyển',
      location: 'thư mục, tương đối với thư mục ứng dụng',
      endpoint: 'chỉ dành cho dịch vụ tương thích S3',
      ossRegion: 'luôn có dạng oss-<region>',
      ossDomain: 'tên miền HTTPS tùy chỉnh, không bắt buộc',
      custom: 'trình điều khiển của ổ đĩa này được định nghĩa trong mã',
      maxFileSize: 'kích thước tối đa của một tệp, tính bằng MB',
      s3Credentials:
        'bỏ qua để dùng chuỗi thông tin xác thực mặc định của AWS SDK, chẳng hạn vai trò IAM',
      ossCredentials:
        'hoặc dùng provider: aliyun-ecs-ram-role thay cho khóa, không dùng cả hai',
    },
    check: {
      title: 'Kiểm tra đọc ghi',
      run: 'Kiểm tra ổ đĩa',
      all: 'Kiểm tra tất cả ổ đĩa',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Đã kiểm tra tất cả ổ đĩa. Đạt: {{ok}}. Không đạt hoặc không chạy được: {{failed}}.',
      leftBehind: 'Tệp tạm {{key}} vẫn còn trên ổ đĩa. Hãy xóa thủ công.',
      stepStatus: { passed: 'Đạt', failed: 'Không đạt', skipped: 'Bỏ qua' },
      running: 'Đang kiểm tra…',
      failed: 'Không thể chạy kiểm tra.',
      never:
        'Đĩa này chưa được kiểm tra trên phiên bản này kể từ khi khởi động.',
      scope:
        'Chỉ một tệp tạm trong thư mục `nocobase-check/` của đĩa được ghi, đọc và xóa; tệp nghiệp vụ không bị động đến. Khi có nhiều phiên bản, chỉ phiên bản này được kiểm tra.',
      steps: {
        write: 'Ghi tệp tạm',
        read: 'Đọc lại và đối chiếu',
        url: 'Tạo liên kết tải xuống',
        delete: 'Xóa tệp tạm',
        existing: 'Đọc một tệp hiện có',
      },
      details: {
        bytes: '{{bytes}} byte khớp',
        APPLICATION: 'Phục vụ qua ứng dụng',
        PUBLIC: 'Đã tạo URL công khai',
        SIGNED: 'Đã tạo URL có chữ ký',
        deleted: 'Đã xóa',
        skipped: 'Đã bỏ qua',
        existing: 'Đọc được các tệp hiện có',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Cấu hình chưa đầy đủ: {{detail}}',
        DISK_UNAVAILABLE: 'Không thể mở đĩa',
        WRITE_FAILED: 'Ghi thất bại',
        READ_FAILED: 'Đọc thất bại',
        CONTENT_MISMATCH: 'Nội dung đọc lại không khớp',
        URL_FAILED: 'Không thể tạo liên kết',
        DELETE_FAILED: 'Xóa thất bại',
        unknown: 'Thất bại',
        EXISTING_FILE_UNREADABLE:
          'Không thể đọc một tệp hiện có bằng các cài đặt này',
        EXISTING_FILES_UNKNOWN:
          'Không thể liệt kê các tệp đã có trên ổ đĩa này',
      },
    },
    usedBy: 'Các tính năng dùng đĩa này',
    noUsagesOnDisk: 'Không có tính năng nào lưu tệp trên đĩa này.',
    download: {
      authenticated: 'Cần đăng nhập và quyền',
      public: 'Liên kết công khai',
    },
    diskDefault: 'Mặc định ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Mặc định ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Ứng dụng',
    filesValue_one: '{{files}} tệp ({{size}})',
    filesValue_other: '{{files}} tệp ({{size}})',
    filesUnavailable: 'Không thể đếm',
    empty: {
      title: 'Chưa có tính năng nào lưu tệp',
      defaultDisk:
        'Thiết lập lưu trữ vẫn có hiệu lực: các bảng tệp thêm sau sẽ lưu tệp trên {{disk}} theo mặc định.',
    },
    notes: {
      changeDefault:
        'Việc đổi ổ đĩa mặc định chỉ ảnh hưởng đến các tệp tải lên sau đó.',
      deleteRecords: 'Xóa một bản ghi không xóa tệp của nó khỏi đĩa.',
      publicLinks:
        'Bất kỳ ai biết liên kết công khai đều mở được mà không cần đăng nhập. Tệp nhạy cảm nên được phục vụ qua các route có xác thực của chính plugin.',
      noBrowser:
        'Không có trình duyệt tệp toàn cục: tệp thuộc về tính năng của chúng và được xem theo quyền của từng tính năng.',
      readOnly:
        'Các tính năng được khai báo bởi mã plugin hoặc ứng dụng (bảng tệp, đĩa, cách tải xuống). Danh sách này chỉ đọc; không thể tạo bảng tệp tại đây.',
    },
    loadFailed: 'Không thể tải phần lưu trữ tệp',
    noDisks: {
      title: 'Chưa cấu hình ổ đĩa nào',
      description:
        'Thêm ổ đĩa trong `drive.disks` của `config.yml` rồi triển khai lại.',
    },
    filesOnDisk: 'Trên {{disk}}: {{files}}',
    actions: {
      add: 'Thêm nơi lưu trữ',
      edit: 'Chỉnh sửa',
      default: 'Đặt làm mặc định',
      restore: 'Khôi phục cài đặt triển khai',
      delete: 'Xóa',
    },
    readonly: {
      storeDisabled:
        'Không thể thay đổi nơi lưu trữ tại đây vì ứng dụng này đã tắt việc lưu cài đặt khi đang chạy. Hãy sửa `config.yml` rồi triển khai lại.',
      locked:
        'Không thể thay đổi nơi lưu trữ tại đây vì bản triển khai đã khóa các cài đặt này.',
      notWritable:
        'Không thể thay đổi nơi lưu trữ tại đây vì bản triển khai không cho phép lưu các cài đặt này.',
    },
    reasons: {
      builtin: 'Ổ đĩa này được tích hợp sẵn trong ứng dụng.',
      code: 'Ổ đĩa này được định nghĩa trong mã của ứng dụng.',
      incomplete:
        'Trước tiên hãy hoàn tất cài đặt của ổ đĩa trong bản triển khai.',
      driver:
        'Plugin cung cấp loại lưu trữ này chưa được cài đặt hoặc chưa bật.',
      locked: 'Bản triển khai đã khóa các cài đặt này.',
      storeDisabled: 'Việc lưu cài đặt khi đang chạy đã bị tắt.',
      notWritable: 'Không thể lưu các cài đặt này tại đây.',
      deployment: 'Ổ đĩa này do bản triển khai định nghĩa. Hãy gỡ bỏ tại đó.',
      readonly: 'Không thể thay đổi ổ đĩa này tại đây.',
      default: 'Đây là ổ đĩa mặc định. Hãy chọn ổ đĩa mặc định khác trước.',
      referenced:
        'Đang được dùng trong cài đặt {{settings}}. Hãy thay đổi các cài đặt đó trước.',
      written: 'Có tính năng đang lưu tệp mới trên ổ đĩa này.',
      hasFiles: 'Vẫn còn tệp trên ổ đĩa này.',
      unknown: 'Không thể đếm số tệp trên ổ đĩa này.',
      notPrivate: 'Chỉ ổ đĩa riêng tư mới có thể làm mặc định.',
      notConfigured: 'Trước tiên hãy hoàn tất cài đặt của ổ đĩa.',
      checkFailed:
        'Lần kiểm tra gần nhất không đạt. Trước tiên hãy kiểm tra lại ổ đĩa.',
      restorePublic:
        'Đây là ổ đĩa mặc định và việc khôi phục sẽ khiến nó thành công khai. Hãy chọn ổ đĩa mặc định khác trước.',
    },
    failures: {
      network:
        'Không thể kết nối đến máy chủ. Hãy kiểm tra kết nối rồi thử lại.',
      conflict:
        'Người khác đã thay đổi cài đặt. Đã tải bản mới nhất, hãy kiểm tra rồi thử lại.',
      check: 'Chưa lưu: nơi lưu trữ không vượt qua kiểm tra.',
      overlap:
        'Thư mục này trùng lặp với thư mục của ổ đĩa {{disk}}. Hãy chọn tên khác.',
      notDeletable: 'Chưa xóa ổ đĩa. {{reason}}',
      notFound: 'Ổ đĩa này không còn tồn tại.',
      notPrivate: 'Chỉ ổ đĩa riêng tư mới có thể làm mặc định.',
      readonly: 'Không thể thay đổi ổ đĩa này tại đây.',
      busy: 'Một thay đổi khác đang được lưu. Hãy thử lại sau giây lát.',
      unsealed:
        'Không thể lưu thông tin xác thực vì ứng dụng này không có khóa để mã hóa. Hãy nhờ quản trị viên máy chủ thiết lập khóa.',
      forbidden: 'Bạn không có quyền thay đổi nơi lưu trữ tệp.',
      unauthenticated: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
      failed: 'Đã xảy ra lỗi. Chưa có gì được lưu.',
    },
    form: {
      addTitle: 'Thêm nơi lưu trữ',
      editTitle: 'Chỉnh sửa nơi lưu trữ',
      addDescription:
        'Các cài đặt được kiểm tra thực tế với nơi lưu trữ trước khi lưu.',
      type: 'Loại lưu trữ',
      name: 'Tên',
      namePlaceholder: 'tên',
      nameHelp:
        'Gồm chữ cái, chữ số, dấu gạch nối và dấu gạch dưới, bắt đầu bằng chữ cái. Không thể thay đổi sau này.',
      advanced: 'Cài đặt nâng cao',
      choose: 'Chọn',
      fixed: 'Không thể thay đổi sau khi đã tạo ổ đĩa.',
      setByDeployment: 'Giá trị này do bản triển khai đặt.',
      builtin:
        'Kho lưu trữ này được tích hợp sẵn nên chỉ có thể thay đổi kích thước tệp tối đa.',
      defaultPrivate:
        'Kho lưu trữ mặc định phải là riêng tư. Để chuyển kho này thành công khai, trước tiên hãy đặt kho khác làm mặc định.',
      addressChanged: 'Địa chỉ đã thay đổi. Vui lòng nhập lại giá trị này.',
      secretSet: 'Đã đặt. Để trống để giữ nguyên.',
      secretRemoved: 'Sẽ bị gỡ bỏ khi lưu',
      removeSecret: 'Gỡ bỏ',
      removeSecretOf: 'Gỡ bỏ {{field}}',
      keepSecret: 'Giữ lại',
      keepSecretOf: 'Giữ lại {{field}}',
      test: 'Kiểm tra kết nối',
      testOk: 'Kết nối hoạt động.',
      testFailed: 'Kiểm tra kết nối thất bại.',
      close: 'Đóng',
      cancel: 'Hủy',
      add: 'Thêm',
      save: 'Lưu',
      discardTitle: 'Bỏ các thay đổi chưa lưu?',
      discardDescription: 'Các thay đổi của bạn chưa được lưu và sẽ bị mất.',
      discard: 'Bỏ thay đổi',
      keepEditing: 'Tiếp tục chỉnh sửa',
      errors: {
        required: 'Hãy nhập giá trị.',
        name: 'Bắt đầu bằng chữ cái và chỉ dùng chữ cái, chữ số, dấu gạch nối và dấu gạch dưới, tối đa 100 ký tự.',
        nameTaken: 'Đã có ổ đĩa với tên này.',
        number: 'Hãy nhập một số.',
        min: 'Hãy nhập từ {{min}} trở lên.',
        max: 'Hãy nhập từ {{max}} trở xuống.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: 'Chuyển thành công khai?',
          description:
            'Thay đổi chế độ hiển thị không tự động cập nhật quyền của các tệp đã có trong kho lưu trữ này. Khi chuyển thành công khai, các tệp riêng tư cũ sẽ bị lộ và tệp mới tải lên cũng sẽ công khai.',
          confirm: 'Chuyển thành công khai',
        },
        private: {
          title: 'Chuyển thành riêng tư?',
          description:
            'Thay đổi chế độ hiển thị không tự động cập nhật quyền của các tệp đã có trong kho lưu trữ này. Khi chuyển thành riêng tư, các liên kết trực tiếp công khai cũ sẽ không còn hoạt động.',
          confirm: 'Chuyển thành riêng tư',
        },
      },
      default: {
        title: 'Đặt {{disk}} làm mặc định?',
        description:
          'Các tệp tải lên mới theo ổ đĩa mặc định sẽ được lưu vào {{disk}} thay vì {{current}}. Các tệp hiện có không bị di chuyển. Ổ đĩa sẽ được kiểm tra trước.',
      },
      restore: {
        title: 'Khôi phục cài đặt triển khai của {{disk}}?',
        description:
          'Các thay đổi đã lưu trên trang này sẽ bị bỏ và cài đặt của bản triển khai được áp dụng lại. Ổ đĩa sẽ được kiểm tra trước.',
      },
      delete: {
        title: 'Xóa {{disk}}?',
        description:
          'Chỉ xóa cài đặt. Nội dung trong nơi lưu trữ vẫn được giữ lại.',
      },
    },
    saved: {
      added: 'Đã thêm nơi lưu trữ {{disk}}',
      updated: 'Đã cập nhật nơi lưu trữ {{disk}}',
      default: '{{disk}} hiện là ổ đĩa mặc định',
      restore: 'Đã khôi phục cài đặt triển khai của {{disk}}',
      delete: 'Đã xóa nơi lưu trữ {{disk}}',
      later: 'Có hiệu lực sau khi khởi động lại ứng dụng.',
      shadowed:
        'Bản triển khai đặt một giá trị khác và giá trị đó vẫn được áp dụng.',
    },
  },
  'files.ooxmlLoadFailed': 'Không thể hiển thị tệp Office Open XML này.',
  'files.ooxmlLoadTimedOut':
    'Bản xem trước không tải xong trong vòng {{minutes}} phút.',
  'files.previewRequestFailed':
    'Yêu cầu xem trước không thành công ({{status}}).',
  uploadFailed: 'Tải lên tệp không thành công.',
  fileLimitReached: 'Đã đạt đến số lượng tệp tối đa.',
  fileTooLarge: 'Tệp vượt quá kích thước tối đa.',
  fileTypeNotAllowed: 'Loại tệp không được phép.',
  removalFailed: 'Xóa tệp không thành công.',
  urlNotAllowed: 'Tệp URL không được phép.',
  downloadFailed: 'Tải xuống tệp không thành công.',
  invalidUrl: 'Tệp URL bị thiếu hoặc không được phép.',
  pdfPreviewFailed: 'Không thể tải bản xem trước PDF.',
  pdfPreviewMarkup: 'Tệp URL trả về HTML hoặc XML thay vì PDF.',
  previewFailed: 'Không thể tải bản xem trước tệp.',
  'files.empty': 'Không có tập tin.',
  'files.preview': 'Xem trước',
  'files.download': 'Tải xuống',
  'files.remove': 'Loại bỏ',
  'files.chooseMany': 'Chọn tập tin',
  'files.chooseOne': 'Chọn tập tin',
  'files.retry': 'Thử lại',
  'files.done': 'Hoàn thành',
  'files.uploading': 'Đang tải lên',
  'files.failed': 'Thất bại',
  'files.pending': 'Đang chờ',
  'files.previous': 'Tệp trước đó',
  'files.next': 'Tập tin tiếp theo',
  'files.loadingPreview': 'Đang tải bản xem trước...',
  'files.downloadFile': 'Tải tập tin',
  'files.previewUnavailable': 'Bản xem trước không khả dụng cho loại tệp này.',
  'files.imageFailed':
    'Không thể hiển thị hình ảnh này. Nó có thể bị hỏng hoặc ở định dạng không được hỗ trợ.',
  'files.officeFailed': 'Office Online không thể tải tệp này.',
  'files.officeUrl':
    'Office Online yêu cầu tệp tuyệt đối có thể truy cập internet URL.',
  'files.cancelFile': 'Hủy {{filename}}',
  'files.status.uploading': 'Đang tải lên',
  'files.status.pending': 'Đang chờ',
  'files.status.error': 'Thất bại',
};

export default viVN;
