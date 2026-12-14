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
    empty: 'Chưa có dữ liệu',
    noResults: 'Không có kết quả',
    forbidden: 'Bị từ chối truy cập',
    unauthenticated: 'Phiên đã hết hạn',
    failed: 'Không thể tải danh sách',
  },
  pendingFeedback: {
    longWait: 'Việc này đang lâu hơn bình thường. Bạn có thể tiếp tục chờ.',
    working: 'Đang xử lý…',
  },
  status: {
    loading: 'Đang tải',
    refreshing: 'Đang làm mới',
  },
  storage: {
    title: 'Lưu trữ tệp',
    navDescription: 'Nơi lưu các tệp đã tải lên và những tính năng lưu tệp',
    description: 'Xem cấu hình lưu trữ và các tính năng sử dụng từng ổ đĩa.',
    checkAction: 'Kiểm tra lưu trữ',
    refresh: 'Làm mới',
    refreshing: 'Đang làm mới…',
    refreshErrors: {
      failed: 'Làm mới không thành công. Đang hiển thị dữ liệu tải lần trước.',
      forbidden:
        'Bạn không còn quyền xem lưu trữ tệp. Đang hiển thị dữ liệu tải lần trước.',
      unauthenticated:
        'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để làm mới. Đang hiển thị dữ liệu tải lần trước.',
    },
    justNow: 'vừa xong',
    back: 'Quay lại lưu trữ tệp',
    emptyDisks:
      'Chưa cấu hình ổ đĩa nào. Thêm ổ đĩa trong `drive.disks` của `config.yml` rồi triển khai lại.',
    tabs: { disks: 'Lưu trữ', usages: 'Tính năng' },
    hints: {
      title_one: '{{count}} thông báo',
      title_other: '{{count}} thông báo',
      incomplete:
        'Đĩa {{disk}} chưa được cấu hình đầy đủ ({{problems}}): không ảnh hưởng gì khi chưa được dùng, và sẽ lỗi khi được chọn.',
    },
    columns: {
      name: 'Tên',
      type: 'Loại · vị trí',
      visibility: 'Phạm vi truy cập',
      maxFileSize: 'Kích thước tệp tối đa',
      usages: 'Tính năng',
      status: 'Trạng thái',
      feature: 'Tính năng',
      collection: 'Bảng tệp',
      disk: 'Lưu trên',
      download: 'Tải xuống',
      files: 'Tệp',
      setting: 'Thiết lập',
      value: 'Giá trị hiện tại',
      source: 'Nguồn',
      actions: 'Thao tác',
    },
    default: 'Mặc định',
    usageCount_one: '{{count}} tính năng',
    usageCount_other: '{{count}} tính năng',
    drivers: {
      fs: 'Đĩa cục bộ',
      s3: 'Lưu trữ tương thích S3',
      oss: 'Alibaba Cloud OSS',
      custom: 'Driver tùy chỉnh',
    },
    location: {
      inApp: '{{path}} (trong thư mục ứng dụng)',
      outsideApp: 'Ngoài thư mục ứng dụng',
      bucketMissing: 'chưa đặt bucket',
      endpoint: 'endpoint {{host}}',
      domain: 'tên miền {{host}}',
      unknown: 'Đặt trong mã',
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
    },
    sources: { code: 'Mã', config: 'Cấu hình', default: 'Giá trị mặc định' },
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
    howToChange: 'Cách thay đổi',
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
      title: 'Kiểm tra',
      run: 'Kiểm tra',
      rerun: 'Kiểm tra lại',
      all: 'Kiểm tra tất cả ổ đĩa',
      allRunning: 'Đang kiểm tra ổ đĩa…',
      runDisk: 'Kiểm tra {{disk}}',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Đã kiểm tra tất cả ổ đĩa. Đạt: {{ok}}. Không đạt hoặc không chạy được: {{failed}}.',
      leftBehind: 'Tệp tạm {{key}} vẫn còn trên ổ đĩa. Hãy xóa thủ công.',
      stepStatus: {
        passed: 'Đạt',
        failed: 'Không đạt',
        skipped: 'Bỏ qua',
      },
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
      },
      details: {
        bytes: '{{bytes}} byte khớp',
        APPLICATION: 'Phục vụ qua ứng dụng',
        PUBLIC: 'Đã tạo URL công khai',
        SIGNED: 'Đã tạo URL có chữ ký',
        deleted: 'Đã xóa',
        skipped: 'Đã bỏ qua',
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
    filesValue_one: '{{files}} tệp · {{size}}',
    filesValue_other: '{{files}} tệp · {{size}}',
    filesUnavailable: 'Không thể đếm',
    empty: {
      title: 'Chưa có tính năng nào lưu tệp',
      description:
        'Bảng tệp do plugin hoặc mã ứng dụng tạo ra. Khi cài một plugin có tệp đính kèm (như dự án, cơ sở tri thức hoặc tác tử), nó sẽ xuất hiện ở đây mà không cần thiết lập thêm.',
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
  configForms: {
    section: {
      title: 'Lưu trữ tệp',
      description: 'Các ổ đĩa lưu tệp và ổ đĩa mặc định cho tệp tải lên mới',
      disks: 'Ổ đĩa lưu trữ',
    },
    links: {
      configure: 'Cấu hình ổ đĩa',
    },
    setDefault: 'Đặt làm mặc định',
    check: {
      run: 'Kiểm tra kết nối',
      pending:
        'Ổ đĩa này chưa chạy. Hãy kiểm tra sau lần khởi động lại áp dụng nó.',
      pendingNote:
        'Các ổ đĩa chờ khởi động lại có thể kiểm tra sau khi khởi động lại áp dụng chúng.',
    },
    variants: {
      fs: {
        title: 'Ổ đĩa cục bộ',
        description: 'Một thư mục trên máy chủ ứng dụng',
        hint: 'Ổ đĩa thêm ở đây lưu tệp trong storage/uploads/: nhập vị trí là đường dẫn tương đối như storage/uploads/archive. Thư mục khác chỉ đặt được trong config.yml.',
      },
      s3: {
        title: 'Amazon S3 hoặc tương thích',
        description:
          'Amazon S3, MinIO, Cloudflare R2 và các dịch vụ tương thích S3 khác',
        hint: 'Để trống khóa truy cập để dùng chuỗi thông tin xác thực mặc định của AWS SDK, như vai trò IAM của máy chủ. Chỉ đặt endpoint cho dịch vụ tương thích S3.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Dịch vụ lưu trữ đối tượng của Alibaba Cloud',
        hint: 'Dùng một cặp AccessKey, hoặc đặt nguồn thông tin xác thực là aliyun-ecs-ram-role để dùng vai trò RAM của phiên bản ECS, không dùng cả hai. Vùng luôn có dạng oss-<region>, như oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Ổ đĩa mặc định',
        description: 'Nơi lưu tệp tải lên mới; tệp đã có không bị di chuyển.',
      },
      visibility: {
        title: 'Mức hiển thị',
        description:
          'private: tải xuống cần đăng nhập và quyền. public: tệp có liên kết công khai.',
      },
      maxFileSizeMb: {
        title: 'Kích thước tệp tối đa (MB)',
        description: 'Tệp lớn nhất ổ đĩa này nhận.',
      },
      location: {
        title: 'Vị trí',
        description:
          'Đường dẫn tương đối trong storage/uploads/, như storage/uploads/archive.',
      },
      url: {
        title: 'URL công khai',
        description:
          'Nơi phục vụ tệp công khai, khi máy chủ web phục vụ thư mục này.',
      },
      bucket: {
        title: 'Bucket',
      },
      region: {
        title: 'Vùng',
        description: 'Ví dụ us-east-1.',
      },
      ossRegion: {
        title: 'Vùng',
        description: 'Luôn có dạng oss-<region>, như oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'ID khóa truy cập',
      },
      secretAccessKey: {
        title: 'Khóa truy cập bí mật',
        description:
          'Được lưu mã hóa. Để trống cả hai khóa để dùng vai trò IAM.',
      },
      accessKeySecret: {
        title: 'Bí mật AccessKey',
        description:
          'Được lưu mã hóa. Để trống cả hai khóa khi dùng vai trò RAM của ECS.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Chỉ cho dịch vụ tương thích S3, như https://minio.example.com.',
      },
      cdnUrl: {
        title: 'URL CDN',
        description: 'CDN đặt trước bucket, dùng cho liên kết công khai.',
      },
      forcePathStyle: {
        title: 'URL kiểu đường dẫn',
        description: 'Một số dịch vụ tương thích S3 như MinIO cần bật.',
      },
      domain: {
        title: 'Tên miền riêng',
        description: 'Tên miền HTTPS riêng tùy chọn gắn với bucket.',
      },
      internal: {
        title: 'Mạng nội bộ',
        description:
          'Truy cập OSS qua mạng nội bộ Alibaba Cloud từ ECS cùng vùng.',
      },
      credentialsProvider: {
        title: 'Nguồn thông tin xác thực',
        description:
          'aliyun-ecs-ram-role dùng vai trò RAM của phiên bản ECS thay cho AccessKey.',
      },
      roleName: {
        title: 'Tên vai trò RAM',
        description:
          'Vai trò RAM của ECS sẽ dùng; để trống thì dùng vai trò gắn với phiên bản.',
      },
    },
  },
};

export default viVN;
