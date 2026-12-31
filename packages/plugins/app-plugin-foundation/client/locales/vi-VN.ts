import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugin',
    pluginsDescription:
      'Các plugin ứng dụng này đang dùng, phiên bản của chúng và cách bật các plugin còn lại.',
    edition: 'Phiên bản và hỗ trợ',
    editionDescription:
      'Xem phiên bản bạn đang sử dụng và các tính năng nâng cao của phiên bản thương mại, hoặc liên hệ với chúng tôi để được hỗ trợ thêm.',
  },
  editionSupport: {
    title: 'Phiên bản và hỗ trợ',
    description:
      'Xem phiên bản bạn đang sử dụng và các tính năng nâng cao của phiên bản thương mại, hoặc liên hệ với chúng tôi để được hỗ trợ thêm.',
    current: {
      title: 'Phiên bản Cộng đồng',
      description:
        'Miễn phí, mã nguồn mở và sẵn sàng cho môi trường thực tế. Mã nguồn và dữ liệu được lưu trên máy chủ của riêng bạn, hỗ trợ cả mạng nội bộ tách biệt.',
    },
    upgrade: {
      title: 'Nâng cấp lên phiên bản thương mại',
      description:
        'Giấy phép vĩnh viễn thanh toán một lần, không giới hạn người dùng và số ứng dụng. Nâng cấp trực tiếp trên ứng dụng hiện tại mà vẫn giữ nguyên mã nguồn và dữ liệu.',
      portal: 'Nâng cấp trên Customer Portal',
      pricing: 'So sánh phiên bản và giá',
    },
    professional: {
      title: 'Phiên bản Chuyên nghiệp',
      description:
        'Phù hợp cho đội ngũ cần phê duyệt trực quan, đăng nhập doanh nghiệp và hỗ trợ chính thức.',
      includes: 'Bao gồm toàn bộ tính năng Cộng đồng, cộng thêm',
      features: {
        approvals:
          'Phê duyệt Pro: trình thiết kế trực quan, biểu quyết, chuyển tiếp và ủy quyền',
        lifecycle:
          'Nhánh điều kiện vòng đời và phối hợp luồng con giữa quy trình cha và con',
        sso: 'LDAP / Active Directory cùng tích hợp Feishu, DingTalk và WeCom',
        databases: 'Cơ sở dữ liệu mở rộng: Dameng, KingbaseES và OceanBase',
        studio:
          'Quy trình đa vai trò trong Studio, phê duyệt triển khai và đăng nhập doanh nghiệp',
        support:
          'Một lần hỗ trợ triển khai và hỗ trợ qua phiếu riêng tư (phản hồi đầu tiên trong 12 giờ)',
      },
    },
    enterprise: {
      title: 'Phiên bản Doanh nghiệp',
      description:
        'Phù hợp cho cộng tác nhiều nhóm, hệ thống nghiệp vụ trọng yếu và bàn giao cho nhiều khách hàng.',
      includes: 'Bao gồm toàn bộ tính năng Chuyên nghiệp, cộng thêm',
      features: {
        orgChart:
          'Quan hệ báo cáo và sơ đồ tổ chức, hỗ trợ nhập từ Excel và nhật ký thay đổi',
        audit:
          'Nhật ký kiểm toán cấp cơ sở dữ liệu với so sánh trước và sau, xuất dữ liệu và quản lý lưu trữ',
        architecture:
          'Đa cổng thông tin, không gian làm việc đa ứng dụng và kiến trúc đa khách hàng',
        cluster: 'Cụm sẵn sàng cao (kiểm tra sẵn sàng, Redis và RabbitMQ)',
        studio:
          'Kế hoạch chất lượng Studio, kiểm thử hồi quy phát hành tự động và phát hành đa môi trường',
        priority:
          '3 ngày triển khai, đào tạo và áp dụng, cùng hỗ trợ ưu tiên (phản hồi trong 4 giờ)',
      },
    },
    contact: {
      title: 'Chưa chắc nên chọn phiên bản nào?',
      description:
        'Hãy cho chúng tôi biết hệ thống bạn đang xây dựng, số lượng người dùng và thời gian dự kiến vận hành. Với câu hỏi về phiên bản Cộng đồng, bạn có thể đặt câu hỏi trên diễn đàn.',
      sales: 'Liên hệ với chúng tôi',
      forum: 'Diễn đàn cộng đồng',
    },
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
    empty: 'Không có plugin nào phù hợp',
    loadFailed: 'Không tải được danh sách plugin',
    noPlugins: 'Không có plugin',
    noPluginsHint:
      'Các plugin đã đăng ký trong ứng dụng này sẽ hiển thị tại đây.',
  },
  filters: {
    label: 'Hiển thị',
    all: 'Tất cả',
    enabled: 'Đã bật',
    disabled: 'Chưa bật',
    attention: 'Cần chú ý',
    reset: 'Đặt lại',
  },
  source: {
    label: 'Nguồn',
    all: 'Tất cả nguồn',
    official: 'Chính thức',
    custom: 'Tùy chỉnh',
    'third-party': 'Bên thứ ba',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Phiên bản',
    status: 'Trạng thái',
    actions: 'Thao tác',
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
    done: 'Xong',
  },
  commands: {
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
    forbidden: 'Bạn không có quyền xem plugin',
    unauthenticated: 'Phiên đăng nhập đã hết hạn; hãy đăng nhập lại',
  },
  pendingFeedback: {
    longWait:
      'Việc này mất nhiều thời gian hơn bình thường. Bạn có thể tiếp tục chờ.',
    working: 'Đang xử lý…',
  },
};

export default viVN;
