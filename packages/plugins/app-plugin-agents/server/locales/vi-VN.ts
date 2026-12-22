import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Dọn tệp kỹ năng',
      description:
        'Xóa các tệp kỹ năng không được tham chiếu sau thời gian gia hạn.',
    },
    runs: {
      title: 'Dọn dữ liệu chạy',
      description:
        'Xóa dữ liệu xử lý hết hạn của các lượt chạy tác nhân đã kết thúc.',
    },
    archived: {
      title: 'Xóa hội thoại đã lưu trữ',
      description: 'Xóa hội thoại đã lưu trữ khi hết thời hạn lưu giữ.',
    },
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'Đại lý và kỹ năng',
        description: 'Các đặc vụ của đội và kỹ năng họ sử dụng.',
        actions: {
          edit: {
            title: 'Thay đổi Agents và kỹ năng',
            description:
              'Thay đổi cài đặt, kỹ năng và biến của Agent, lưu trữ, khôi phục và xóa nó cũng như chỉnh sửa kỹ năng. Một Agent không được cấp khả năng nào ngoài khả năng của người biên tập',
            related:
              'Thay đổi tác nhân và kỹ năng (tác nhân họ sở hữu và kỹ năng họ tạo)',
            relatedLabel: 'Đại lý tôi sở hữu và kỹ năng tôi tạo',
            relatedHint:
              'Đại lý mà tôi là chủ sở hữu và các kỹ năng tôi đã tạo',
            all: 'Thay đổi Agents và kỹ năng (tất cả)',
          },
        },
      },
      cli: {
        title: 'CLI ứng dụng',
        description:
          'Cài đặt và sử dụng CLI của ứng dụng từ các agent lập trình bên ngoài.',
        actions: {
          use: {
            title: 'Sử dụng trong agent bên ngoài',
            description:
              'Tải CLI của ứng dụng và đăng nhập từ các agent lập trình bên ngoài.',
            all: 'Sử dụng CLI ứng dụng',
          },
        },
      },
      mcpClient: {
        title: 'Máy khách MCP',
        description: 'Kết nối máy khách AI bên ngoài bằng khóa API.',
        actions: {
          use: {
            title: 'Sử dụng MCP',
            description:
              'Kết nối các ứng dụng AI bên ngoài với ứng dụng qua truy cập MCP, giới hạn trong quyền của người dùng.',
            all: 'Sử dụng MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Tác nhân',
        runners: 'Môi trường chạy',
        prices: 'Mức sử dụng',
        services: 'Dịch vụ mô hình',
        skills: 'Kỹ năng',
        mcp: 'Truy cập MCP',
      },
    },
    mcpSettings: { read: 'Xem cấu hình', manage: 'Quản lý cấu hình' },
    actions: { read: 'Xem', manage: 'Quản lý' },
    humanOnly: {
      servicesManage:
        'Quản lý dịch vụ mô hình sẽ ghi khóa của nhà cung cấp; chỉ người mới được làm.',
      cliUse:
        'Việc cài đặt CLI ứng dụng yêu cầu người dùng đã đăng nhập; khóa API không thể tạo mã tải xuống.',
      mcpManage:
        'Thay đổi những gì Máy chủ MCP mở ra cần một người đã đăng nhập; khóa API không thể làm việc này.',
    },
    keyScopes: {
      agents: {
        title: 'Tác nhân',
        description:
          'Xem tác nhân, kỹ năng và lần chạy; thay đổi tác nhân và kỹ năng, hủy và chạy lại các lần chạy.',
      },
      runners: {
        title: 'Môi trường chạy',
        description:
          'Xem môi trường chạy và mã thông báo đăng ký; quản lý môi trường chạy.',
      },
      prices: {
        title: 'Mức sử dụng',
        description:
          'Xem mức sử dụng của mọi lần chạy và giá mô hình dùng để ước tính chi phí, đồng thời chỉnh sửa bảng giá.',
      },
      services: {
        title: 'Dịch vụ mô hình',
        description:
          'Xem các dịch vụ mẫu và các mẫu họ cung cấp, không bao giờ xem chìa khóa của họ.',
      },
    },
  },
  runnerConversation: {
    title: 'Cuộc trò chuyện: {{title}}',
    other: 'Cuộc trò chuyện của người khác',
    untitled: 'Cuộc trò chuyện mới',
  },
};

export default viVN;
