import type { SchedulerResource } from './en-US.js';

const viVN: SchedulerResource = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  authorization: { title: 'Lịch chạy', read: 'Xem', manage: 'Quản lý' },
  nav: { automation: 'Tự động hóa', schedules: 'Lịch chạy' },
  page: {
    title: 'Lịch chạy',
    description:
      'Theo dõi và điều khiển các tác vụ nghiệp vụ và tác vụ bảo trì hệ thống đã đăng ký với @nocobase/jobs.',
    loadFailed: 'Không tải được lịch chạy.',
    loading: 'Đang tải…',
    retry: 'Thử lại',
    reset: 'Đặt lại',
    refresh: 'Làm mới',
    newTask: 'Tác vụ mới (giai đoạn 2)',
    newTaskHint:
      'Tính năng tạo tác vụ trên trang này sẽ có trong phiên bản sau.',
    close: 'Đóng',
    copied: 'Đã sao chép',
    loadMore: 'Tải thêm',
    none: '—',
    tabs: { tasks: 'Tác vụ', runs: 'Lần chạy', config: 'Cấu hình' },
  },
  visibility: { business: 'Nghiệp vụ', system: 'Bảo trì hệ thống' },
  scheduleStatus: {
    active: 'Đang bật',
    paused: 'Đã tạm dừng',
    inactive: 'Đã gỡ khỏi mã',
  },
  tasks: {
    attention: {
      title_one: '{{count}} tác vụ thất bại ở lần chạy gần nhất:',
      title_other: '{{count}} tác vụ thất bại ở lần chạy gần nhất:',
      first: '{{title}} ({{reason}})',
      open: 'Xem chi tiết và chạy lại',
    },
    kpi: {
      all: 'Tất cả tác vụ',
      allSub: 'Nghiệp vụ {{business}} · Hệ thống {{system}}',
      enabled: 'Đang bật',
      enabledSub: 'Tạm dừng {{paused}}',
      attention: 'Cần chú ý',
      attentionSub: 'Lần chạy gần nhất thất bại',
      healthy: 'Tất cả đều chạy tốt',
      next: 'Sắp chạy',
      nextNone: 'Chưa có lịch',
    },
    segments: {
      label: 'Loại tác vụ',
      all: 'Tất cả',
      business: 'Nghiệp vụ',
      system: 'Bảo trì hệ thống',
    },
    state: {
      label: 'Trạng thái',
      all: 'Mọi trạng thái',
      enabled: 'Đang bật',
      paused: 'Đã tạm dừng',
      attention: 'Cần chú ý',
      inactive: 'Đã gỡ khỏi mã',
    },
    search: 'Tìm theo tên, scope hoặc job',
    columns: {
      task: 'Tác vụ và chủ sở hữu',
      rule: 'Quy tắc',
      next: 'Lần chạy tới',
      last: 'Lần chạy trước',
      actions: 'Thao tác',
    },
    noMatch: 'Không có tác vụ nào khớp bộ lọc.',
    neverRan: 'Chưa từng chạy',
    readOnly: {
      active: 'Chỉ đọc · Đã bật',
      paused: 'Chỉ đọc · Đã tạm dừng',
      inactive: 'Đã gỡ khỏi mã',
    },
    readOnlyHint:
      'Mã của tác vụ không cho phép tạm dừng hoặc chạy nó từ trang này.',
    note: 'Tác vụ chỉ đọc trừ khi mã của nó đặt `pausable` hoặc `manualTrigger`. Các job nền nội bộ chạy vài giây một lần không được liệt kê.',
  },
  empty: {
    title: 'Chưa có tác vụ theo lịch',
    description:
      'Tác vụ xuất hiện ở đây khi một plugin hoặc ứng dụng đăng ký nó bằng `scheduleExecutor.addJob()` từ `@nocobase/jobs` và đặt `meta.visibility`. Hãy khởi động lại ứng dụng sau khi thêm.',
  },
  actions: {
    cancel: 'Hủy',
    enable: 'Tiếp tục “{{title}}”',
    disable: 'Tạm dừng “{{title}}”',
    paused: 'Đã tạm dừng “{{title}}”.',
    resumed: 'Đã tiếp tục “{{title}}”.',
    toggleFailed: 'Không thay đổi được tác vụ.',
    pause: {
      title: 'Tạm dừng “{{title}}”?',
      description:
        'Tác vụ sẽ ngừng chạy theo lịch cho đến khi có người tiếp tục. Lần chạy đang diễn ra không bị hủy. Trạng thái tạm dừng được giữ qua các lần khởi động lại và triển khai lại.',
      confirm: 'Tạm dừng',
    },
    run: {
      label: 'Chạy ngay',
      aria: 'Chạy “{{title}}” ngay',
      title: 'Chạy tác vụ này ngay?',
      description:
        'Chạy “{{title}}” ({{scope}} · {{jobName}}) một lần ngay bây giờ. Lần chạy được ghi là Thủ công và được kiểm toán; lịch đã định không thay đổi.',
      confirm: 'Chạy ngay',
      started: 'Đã bắt đầu chạy “{{title}}”.',
      failed: 'Không chạy được tác vụ.',
    },
    retry: {
      label: 'Chạy lại',
      again: 'Chạy thêm lần nữa',
      title: 'Chạy lại tác vụ này?',
      description:
        'Bắt đầu một lần chạy thủ công mới của “{{title}}”. Lần chạy thất bại vẫn giữ nguyên trong lịch sử.',
      confirm: 'Chạy lại',
      started: 'Đã bắt đầu lần chạy mới của “{{title}}”.',
      failed: 'Không chạy lại được.',
    },
    errors: {
      alreadyRunning:
        'Tác vụ vẫn đang chạy và không cho phép chạy chồng; hãy thử lại khi nó kết thúc.',
      operationDisabled: 'Mã của tác vụ không cho phép thao tác này.',
      notRetryable:
        'Chỉ lần chạy thất bại hoặc bị gián đoạn mới chạy lại được.',
      inactive: 'Tác vụ không còn được mã đăng ký.',
      unavailable:
        'Bộ thực thi của tác vụ hiện không khả dụng trên phiên bản này.',
    },
  },
  detail: {
    back: 'Quay lại danh sách tác vụ',
    notFound: 'Không tải được tác vụ này.',
    readOnly: 'Chỉ đọc',
    running: 'Đang chạy',
    inactive:
      'Mã không còn đăng ký tác vụ này nên nó không chạy nữa. Lịch sử vẫn được giữ lại.',
    facts: 'Quy tắc và thông tin chạy',
    syncedFromCode: 'Đồng bộ từ mã khi khởi động',
    scope: 'Scope / tên job',
    rule: 'Quy tắc',
    timezone: 'Múi giờ',
    backend: 'Backend',
    policy: 'Những gì trang này được làm',
    policyReadOnly: 'Chỉ đọc (không thể tạm dừng hay chạy thủ công)',
    pausable: 'Có thể tạm dừng',
    notPausable: 'Không thể tạm dừng',
    manual: 'Có thể chạy thủ công',
    notManual: 'Không thể chạy thủ công',
    overlap: 'Khi lần chạy trước vẫn đang diễn ra',
    overlaps: { skip: 'Bỏ qua lần chạy này', allow: 'Vẫn chạy' },
    totals: 'Số lần chạy / thành công',
    totalsValue: '{{runs}} / {{succeeded}}',
    upcoming: '3 lần chạy dự kiến tiếp theo',
    noUpcoming:
      'Chưa có lịch: tác vụ đã tạm dừng hoặc không còn được mã đăng ký.',
    runs: 'Các lần chạy của tác vụ này',
    runsHint:
      'Mở một lần chạy để xem dòng thời gian và bản tóm tắt đã ẩn dữ liệu nhạy cảm.',
    noRuns: 'Không có lần chạy nào khớp bộ lọc.',
  },
  runs: {
    task: 'Tác vụ',
    status: 'Trạng thái',
    trigger: 'Nguồn kích hoạt',
    range: 'Khoảng thời gian',
    allTasks: 'Tất cả tác vụ',
    allStatuses: 'Mọi trạng thái',
    allTriggers: 'Mọi nguồn kích hoạt',
    ranges: {
      day: '24 giờ qua',
      week: '7 ngày qua',
      month: '30 ngày qua',
      quarter: '90 ngày qua',
      all: 'Toàn bộ thời gian',
    },
    columns: {
      time: 'Thời gian dự kiến',
      task: 'Tác vụ',
      trigger: 'Nguồn',
      status: 'Trạng thái',
      duration: 'Thời lượng',
      summary: 'Tóm tắt / lý do',
      actions: 'Thao tác',
    },
    details: 'Chi tiết',
    detailsOf: 'Chi tiết lần chạy {{title}} lúc {{time}}',
    noRuns: 'Không có lần chạy nào khớp bộ lọc.',
    kept_one: 'Lịch sử được giữ {{count}} ngày',
    kept_other: 'Lịch sử được giữ {{count}} ngày',
  },
  trigger: {
    scheduled: 'Theo lịch',
    manual: 'Thủ công',
    manualBy: 'Thủ công · người dùng {{user}}',
  },
  status: {
    pending: 'Đang xếp hàng',
    running: 'Đang chạy',
    succeeded: 'Thành công',
    failed: 'Thất bại',
    skipped: 'Đã bỏ qua',
    interrupted: 'Bị gián đoạn',
    waiting: 'Đang chờ kết quả',
    cancelled: 'Đã hủy',
    timed_out: 'Hết thời gian',
    triggered: 'Đã kích hoạt (bản ghi cũ)',
  },
  reason: {
    overlap: 'Đã bỏ qua: lần chạy trước vẫn đang diễn ra',
    'lease-expired':
      'Bị gián đoạn: phiên bản của nó ngừng phản hồi và một phiên bản khác đã tiếp quản',
    interrupted: 'Bị gián đoạn: ứng dụng đã tắt',
    'handler-not-registered': 'Không phiên bản nào có mã của tác vụ này',
    'execute-failed': 'Tác vụ thất bại; xem nhật ký máy chủ',
    'never-started': 'Không phiên bản nào nhận lần chạy này',
  },
  run: {
    timeline: 'Dòng thời gian',
    planned: 'Dự kiến',
    started: 'Bắt đầu',
    end: {
      succeeded: 'Thành công',
      failed: 'Thất bại',
      skipped: 'Đã bỏ qua',
      interrupted: 'Bị gián đoạn',
      unfinished: 'Chưa kết thúc',
      finished: 'Đã kết thúc',
    },
    notYet: 'Vẫn đang diễn ra',
    duration: 'Mất {{duration}}',
    reason: 'Lý do (đã ẩn dữ liệu nhạy cảm)',
    summary: 'Kết quả tác vụ trả về (đã ẩn dữ liệu nhạy cảm)',
    noSummary: 'Không trả về gì',
    copyJson: 'Sao chép JSON',
    executions_one: 'Đã gửi {{count}} lần.',
    executions_other:
      'Đã gửi {{count}} lần: một phiên bản khác đã tiếp quản hoặc thử lại.',
  },
  config: {
    backend: {
      title: 'Backend lập lịch (@nocobase/jobs)',
      reachable: 'Backend dùng chung · truy cập được',
      unreachable: 'Backend dùng chung · không truy cập được',
      unverified: 'Backend dùng chung · chưa xác minh',
      single: 'Chỉ một phiên bản',
      configuration: 'Cấu hình Jobs',
      builtIn: 'memory (mặc định tích hợp)',
      adapter: 'Bộ điều hợp',
      multiInstance: 'Nhiều phiên bản',
      supported:
        'Hỗ trợ (hàng đợi dùng chung, mỗi lần chạy trên một phiên bản)',
      unsupported: 'Không hỗ trợ (bộ nhớ của một tiến trình)',
      stateDirectory: 'Thư mục trạng thái',
      connection: 'Kết nối',
      namespace: 'Không gian tên',
      concurrency: 'Đồng thời / số lần thử',
      clusterNote:
        'Quy tắc và các lần chạy thủ công được dùng chung cho mọi phiên bản, mỗi lần chạy diễn ra trên một phiên bản.',
      memoryNote:
        'Chế độ memory phù hợp cho phát triển và triển khai một phiên bản. Để chạy nhiều phiên bản, hãy cài `@nocobase/app-plugin-jobs-redis` và chuyển backend trong `config.yml`:',
    },
    queues: {
      title: 'Tình trạng hàng đợi',
      empty: 'Không có hàng đợi job nào đang hoạt động trên phiên bản này.',
      noCounts: 'Backend này không báo cáo số lượng.',
      unreachable:
        'Phiên bản này hiện không đọc được hàng đợi công việc; xem nhật ký máy chủ.',
      waiting: 'Đang chờ {{count}}',
      active: 'Đang chạy {{count}}',
      delayed: 'Trì hoãn {{count}}',
      failed: 'Thất bại {{count}}',
    },
    retention: {
      title: 'Lưu giữ lịch sử chạy',
      description:
        'Được đặt bởi `scheduler.retentionDays` và `scheduler.maxOccurrencesPerSchedule`. Tác vụ hệ thống tích hợp “Dọn dẹp lịch sử chạy của lịch” xóa các lần chạy cũ mỗi ngày.',
      label: 'Giữ lần chạy trong',
      days_one: '{{count}} ngày',
      days_other: '{{count}} ngày',
      custom: 'Số ngày',
      maxLabel: 'Số lần chạy tối đa giữ cho mỗi tác vụ',
      maxHint:
        '100–50.000; các lần chạy thất bại trong thời gian lưu giữ được ưu tiên giữ lại.',
      invalid:
        'Nhập số nguyên: 1 đến 3.650 ngày và 100 đến 50.000 lần chạy cho mỗi tác vụ.',
      save: 'Lưu',
      saved: 'Đã lưu chính sách lưu giữ.',
      saveFailed: 'Không lưu được chính sách lưu giữ.',
      conflict:
        'Người khác đã thay đổi cấu hình trước; cấu hình đã được tải lại. Hãy thử lại.',
      shadowed:
        'Đã lưu, nhưng giá trị đang dùng vẫn do biến môi trường quyết định.',
      restore: 'Khôi phục mặc định',
      restored: 'Đã khôi phục về giá trị của cấu hình triển khai.',
      source: 'Nguồn: {{source}}',
    },
    sources: {
      default: 'Mặc định',
      config: 'config.yml',
      environment: 'Biến môi trường',
      environmentNamed: 'Biến môi trường {{env}}',
      store: 'Lưu trên trang này',
      code: 'Mã',
    },
    readonly: {
      permission: 'Bạn cần quyền Quản lý để thay đổi.',
      storeDisabled:
        'Ứng dụng này không lưu cài đặt khi chạy; hãy thay đổi trong config.yml.',
      locked: 'Bản triển khai đã khóa cài đặt này.',
      shadowedByEnv: 'Một biến môi trường đặt giá trị này.',
      notWritable:
        'Cấu hình ứng dụng không cho phép trang này thay đổi; hãy đặt trong config.yml.',
    },
    safety: {
      title: 'Mặc định an toàn và đồng bộ tự động',
      declare:
        'Tác vụ được khai báo trong mã bằng `scheduleExecutor.addJob()` từ `@nocobase/jobs`; `meta.visibility` đưa chúng vào trang này.',
      readOnly:
        '**Mặc định chỉ đọc** (`pausable: false`, `manualTrigger: false`): chỉ tác vụ có mã cho phép mới hiện công tắc hoặc “Chạy ngay”, và chỉ với quản trị viên có quyền Quản lý.',
      sync: 'Mỗi lần khởi động đều đồng bộ các tác vụ được thêm, sửa và xóa, đồng thời dọn dẹp quy tắc của chúng. Không cần chạy lệnh nào.',
      idempotent:
        'Tác vụ có tác động bên ngoài ứng dụng nên có tính lũy đẳng: trong trường hợp hiếm, một lần chạy có thể xảy ra hai lần.',
      autoPrune:
        'lưu trữ tác vụ của các plugin không còn được tải: {{value}} ({{source}}).',
      on: 'bật',
      off: 'tắt',
    },
  },
  every: {
    milliseconds_one: 'Mỗi {{count}} mili giây',
    milliseconds_other: 'Mỗi {{count}} mili giây',
    seconds_one: 'Mỗi giây',
    seconds_other: 'Mỗi {{count}} giây',
    minutes_one: 'Mỗi phút',
    minutes_other: 'Mỗi {{count}} phút',
    hours_one: 'Mỗi giờ',
    hours_other: 'Mỗi {{count}} giờ',
    days_one: 'Mỗi ngày',
    days_other: 'Mỗi {{count}} ngày',
  },
  cron: {
    everyMinute: 'Mỗi phút',
    everyMinutes: 'Mỗi {{count}} phút',
    everyHour: 'Mỗi giờ vào phút {{minute}}',
    everyHours: 'Mỗi {{count}} giờ',
    daily: 'Hằng ngày lúc {{time}}',
    weekdays: 'Các ngày trong tuần lúc {{time}}',
    weekly: 'Mỗi {{day}} lúc {{time}}',
    monthly: 'Ngày {{day}} hằng tháng lúc {{time}}',
  },
};

export default viVN;
