import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugin',
    pluginsDescription:
      'Các plugin ứng dụng này đang dùng, phiên bản của chúng và cách bật các plugin còn lại.',
  },
  access: {
    section: 'Hệ thống',
    settings: { plugins: 'Plugin' },
    actions: { read: 'Xem' },
  },
  page: {
    title: 'Plugin',
    description:
      'Các plugin ứng dụng này đang dùng. Bật hoặc tắt một plugin sẽ thay đổi mã của ứng dụng và chỉ có hiệu lực sau khi khởi động lại, nên trang này đưa ra các lệnh cần chạy thay vì công tắc.',
    deployed:
      'Để bật plugin, hãy đăng ký plugin trong dự án nguồn rồi triển khai lại ứng dụng.',
    attention_one: '{{count}} plugin cần chú ý và được xếp lên đầu.',
    attention_other: '{{count}} plugin cần chú ý và được xếp lên đầu.',
    search: 'Tìm theo tên hoặc gói',
    refresh: 'Làm mới',
    refreshing: 'Đang làm mới…',
    empty: 'Không có plugin nào phù hợp.',
  },
  filters: {
    label: 'Hiển thị',
    all: 'Tất cả {{count}}',
    enabled: 'Đã bật {{count}}',
    disabled: 'Chưa bật {{count}}',
    attention: 'Cần chú ý {{count}}',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Phiên bản',
    status: 'Trạng thái',
    actions: 'Thao tác',
  },
  groups: {
    enabled: 'Đã bật {{count}}',
    disabled: 'Chưa bật {{count}}',
  },
  status: {
    enabled: 'Đã bật',
    skillsOnly: 'Đã bật · Chỉ có Skill',
    enabledAttention: 'Đã bật · Cần chú ý',
    disabled: 'Chưa bật',
    preinstalled: 'Chưa bật · Đã cài sẵn',
    disabledAttention: 'Chưa bật · Cần chú ý',
    unknown: 'Không xác định · Cần build lại',
    loading: 'Đang tải',
    refreshing: 'Đang làm mới',
  },
  edition: {
    pro: 'Chuyên nghiệp',
    enterprise: 'Doanh nghiệp',
  },
  policy: {
    deprecated: 'Đã ngừng hỗ trợ',
  },
  reasons: {
    partialData:
      'Mới bật một phần: dữ liệu và API của plugin chưa được đăng ký nên không nội dung nào tải được. Chạy lệnh sửa chữa để khắc phục.',
    partialPages:
      'Mới bật một phần: các trang của plugin chưa được đăng ký nên không hiển thị. Chạy lệnh sửa chữa để khắc phục.',
    partialCli:
      'Mới bật một phần: thiếu các lệnh pnpm nocobase của plugin. Chạy lệnh sửa chữa để khắc phục.',
    devDependency:
      'Đã bật nhưng không được đưa vào khi triển khai ứng dụng, nên ứng dụng chạy thật sẽ thiếu plugin này. Chạy lệnh sửa chữa để khắc phục.',
    notDeclared:
      'Đã bật nhưng package.json của ứng dụng không khai báo plugin này. Chạy lệnh sửa chữa để khai báo lại.',
    missingRequires_one: '“{{title}}” cần {{names}}, nhưng chưa được bật.',
    missingRequires_other: '“{{title}}” cần {{names}}, nhưng chưa được bật.',
    other:
      'Chưa được thiết lập đầy đủ trong ứng dụng này. Chạy lại lệnh bật để khắc phục.',
    requiresFirst_one: 'Cần bật trước: {{names}} (lệnh bật đã bao gồm)',
    requiresFirst_other: 'Cần bật trước: {{names}} (lệnh bật đã bao gồm)',
    unknown:
      'Ứng dụng này được build trước khi quá trình build ghi lại các plugin dòng lệnh mà nó đăng ký, nên ở đây không thể biết plugin này đã bật hay chưa. Hãy chạy lại pnpm build và triển khai lại để xem.',
  },
  actions: {
    commands: 'Lệnh',
    commandsFor: 'Lệnh cho {{title}}',
    enable: 'Cách bật',
    enableFor: 'Cách bật {{title}}',
    close: 'Đóng',
  },
  commands: {
    referencesUnknown:
      'Bản triển khai này được build trước khi ghi lại mã của chính ứng dụng nhập những plugin nào, nên không thể kiểm tra ở đây. Nếu plugin unregister bị từ chối trong dự án mã nguồn, lệnh sẽ nêu các tệp cần sửa trước.',
    title: 'Lệnh cho {{title}}',
    description:
      'Chạy từng lệnh riêng trong thư mục mã của ứng dụng rồi khởi động lại ứng dụng; với ứng dụng chạy thật, hãy build và triển khai lại.',
    fixTitle: 'Sửa chữa',
    fix: 'Đăng ký lại plugin ở mọi nơi cần thiết, khắc phục các vấn đề cần chú ý.',
    updateTitle: 'Cập nhật',
    update: 'Cập nhật lên phiên bản mới nhất.',
    disableTitle: 'Tắt',
    unregister:
      'Tắt plugin và giữ nó làm phụ thuộc phát triển; dữ liệu được giữ lại.',
    noDependents:
      'Không có plugin đã bật nào phụ thuộc vào nó, nên có thể tắt riêng.',
    blockedByDependents_one:
      'Không thể tắt riêng: {{names}} phụ thuộc vào nó. Hãy tắt theo thứ tự này: {{order}}.',
    blockedByDependents_other:
      'Không thể tắt riêng: {{names}} phụ thuộc vào nó. Hãy tắt theo thứ tự này: {{order}}.',
    blockedByCode_one:
      'Chưa thể tắt: mã riêng của ứng dụng đang import nó trong {{files}}. Hãy xóa import đó trước.',
    blockedByCode_other:
      'Chưa thể tắt: mã riêng của ứng dụng đang import nó trong {{files}}. Hãy xóa các import đó trước.',
    restoreDependency:
      'package.json của ứng dụng thiếu khai báo của nó. Hãy chạy lệnh sửa chữa hoặc thêm lại {{packageName}} vào dependencies trước khi tắt.',
    optionalDependents_one:
      '{{names}} dùng nó như tùy chọn. Vẫn hoạt động khi không có nó nhưng mất các tính năng cần đến nó.',
    optionalDependents_other:
      '{{names}} dùng nó như tùy chọn. Vẫn hoạt động khi không có nó nhưng mất các tính năng cần đến nó.',
  },
  enable: {
    title: 'Bật {{title}}',
    description: 'Chạy trong thư mục mã của ứng dụng:',
    requires_one:
      '{{title}} cần {{names}}, hiện cũng chưa được bật; lệnh sẽ bật trước.',
    requires_other:
      '{{title}} cần {{names}}, hiện cũng chưa được bật; lệnh sẽ bật trước.',
    optional_one:
      '{{names}} là tùy chọn: {{title}} vẫn hoạt động khi không có và sẽ dùng để có thêm tính năng sau khi được bật. Lệnh không bao gồm phần này.',
    optional_other:
      '{{names}} là tùy chọn: {{title}} vẫn hoạt động khi không có và sẽ dùng để có thêm tính năng sau khi được bật. Lệnh không bao gồm phần này.',
    development:
      'Phát triển cục bộ: khởi động lại pnpm dev sau khi chạy, rồi tải lại trang này để thấy nó đã bật.',
    live: 'Ứng dụng chạy thật: commit thay đổi, chạy pnpm build --tar rồi nâng cấp bằng trình cài đặt.',
    data: 'Lần khởi động đầu tiên sẽ tạo các bảng của nó. Tắt sau này bằng plugin unregister vẫn giữ dữ liệu.',
  },
  dialog: {
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    copyLine: 'Sao chép {{line}}',
    copiedLine: 'Đã sao chép {{line}}',
    copyFailed: 'Không sao chép được; hãy chọn lệnh và sao chép thủ công.',
    close: 'Đã hiểu',
  },
  listFeedback: {
    clear: 'Xóa bộ lọc',
    loading: 'Đang tải plugin',
    refreshFailed: 'Làm mới thất bại; đang hiển thị các plugin đã tải trước đó',
    retry: 'Thử lại',
    retrying: 'Đang thử lại…',
    signIn: 'Đăng nhập',
    empty: 'Không có plugin',
    noResults: 'Không có plugin nào phù hợp',
    forbidden: 'Bạn không có quyền xem plugin',
    unauthenticated: 'Phiên đăng nhập đã hết hạn; hãy đăng nhập lại',
    failed: 'Không tải được danh sách plugin',
  },
  pendingFeedback: {
    longWait:
      'Việc này mất nhiều thời gian hơn bình thường. Bạn có thể tiếp tục chờ.',
    working: 'Đang xử lý…',
  },
};

export default viVN;
