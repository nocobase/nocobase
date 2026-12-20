import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  providerDescription:
    'Trang này sử dụng nhà cung cấp được đóng góp bởi cùng một plugin máy khách.',
  loadError: 'Không thể tải tuyến máy chủ.',
  clientExample: 'Ví dụ về lộ trình khách hàng',
  title: 'Ví dụ về tuyến đường',
  pageDescription:
    'Nó được tải từng phần và đọc phản hồi từ tuyến máy chủ của cùng một plugin.',
  loading: 'Đang tải dữ liệu máy chủ…',
  retry: 'Gửi lại yêu cầu',
  plugin: 'Trình cắm',
  scope: 'Phạm vi',
  message: 'Tin nhắn',
  settingsTitle: 'Cài đặt ví dụ định tuyến',
  settingsDescription:
    'Được plugin ví dụ định tuyến khai báo bằng defineSystemSettingsRoutes().',
  settingsBody:
    'Trang cài đặt này đến từ một plugin. Trang được khai báo bằng defineSystemSettingsRoutes(), thuộc danh mục Hệ thống và nằm dưới /settings.',
  workspaceTitle: 'Bàn yêu cầu',
  workspaceSections: 'Các mục của bàn yêu cầu',
  workspaceGroup: 'Yêu cầu',
  workspaceInbox: 'Hộp thư đến',
  workspaceMine: 'Của tôi',
  workspaceDone: 'Đã xong',
  workspaceListDescription:
    'Các yêu cầu mẫu trong hộp này. Mở một yêu cầu, hộp vẫn được chọn trên thanh bên.',
  workspaceRequest: 'Yêu cầu #{{id}}',
  workspaceRequestTitle: 'Yêu cầu',
  workspaceRequestDescription:
    'Trang chi tiết này không có mục menu riêng; nó giữ hộp đã mở nó ở trạng thái được chọn.',
  workspaceRequestMissing: 'Yêu cầu này không tồn tại.',
  workspaceNew: 'Yêu cầu mới',
  workspaceNewDescription:
    'Thao tác chính trên thanh bên của bàn yêu cầu mở trang này.',
  libraryTitle: 'Thư viện tài liệu',
  libraryNavigation: 'Thư mục và nhãn của thư viện',
  libraryFolders: 'Thư mục',
  libraryLabels: 'Nhãn',
  libraryFolderProjects: 'Dự án',
  libraryFolderWebsite: 'Trang web',
  libraryFolderMobile: 'Ứng dụng di động',
  libraryFolderContracts: 'Hợp đồng',
  libraryFolderArchive: 'Lưu trữ',
  libraryLabelUrgent: 'Khẩn cấp',
  libraryLabelReview: 'Đang xem xét',
  libraryLabelFinance: 'Tài chính',
  libraryFolder: 'Thư mục',
  libraryLabel: 'Nhãn',
  libraryDescription:
    'Tài liệu mẫu. Thư mục và nhãn trên thanh bên lấy từ dữ liệu của thư viện, không phải từ các tuyến.',
  libraryDocument: 'Tài liệu #{{id}}',
  libraryEmpty: 'Chưa có tài liệu nào ở đây.',
  libraryMissing: 'Thư mục hoặc nhãn này không tồn tại.',
  libraryNew: 'Tài liệu mới',
  libraryNewDescription:
    'Thao tác chính trên thanh bên của thư viện tài liệu mở trang này.',
};

export default viVN;
