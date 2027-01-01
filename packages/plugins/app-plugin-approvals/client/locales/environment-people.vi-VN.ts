import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Đã sửa trong môi trường này',
  saving: 'Đang lưu…',
  autoSaved: 'Đã tự động lưu',
  unsaved: 'Thay đổi chưa lưu',
  saveFailed: 'Thay đổi chưa được lưu.',
  restore: 'Khôi phục mặc định',
  restored: '“{{step}}” đã dùng lại người mặc định',
  restoreTitle: 'Khôi phục người mặc định của “{{step}}”?',
  restoreDescription:
    'Những người được đặt trong môi trường này sẽ bị gỡ và trở lại như sau:',
  discard: 'Bỏ thay đổi',
  everyoneLocked:
    'Chỉ định nghĩa quy trình mới có thể cho phép mọi người khởi tạo phê duyệt này.',
  applicantNote: 'Người đã gửi yêu cầu.',
  needPeople: 'Hãy thêm ít nhất một điều kiện.',
  defaultsChanged:
    'Người mặc định của quy trình đã thay đổi. Môi trường này vẫn dùng cấu hình riêng.',
  newDefault: 'Mặc định mới',
  keep: 'Giữ người hiện tại',
  kept: '“{{step}}” giữ người hiện tại',
  missingStep: 'Hãy chọn người để có thể dùng phiên bản này.',
  unavailableStep:
    'Vai trò, phòng ban hoặc mục khác được chọn ở đây không còn tồn tại. Hãy chọn lại người.',
  copy: 'Sao chép thành phiên bản mới',
  copied: 'Đã sao chép thành V{{no}}. Phiên bản này chưa được sử dụng.',
  frozenNotice:
    'Phiên bản này đã được sử dụng nên không thể thay đổi quy trình và người. Trong phiên bản mới chỉ có thể thay đổi người, và thay đổi áp dụng cho yêu cầu mới khi phiên bản đó được đưa vào sử dụng.',
  activeNotice:
    'Phiên bản này đang được sử dụng và cần quyền phát hành để thay đổi trực tiếp. Trong phiên bản mới chỉ có thể thay đổi người, và thay đổi áp dụng cho yêu cầu mới khi người có quyền đưa phiên bản đó vào sử dụng.',
  frozenDraftNotice:
    'Phiên bản này đã được sử dụng nên không thể thay đổi quy trình và người. Đã có bản nháp V{{no}}, bạn có thể tiếp tục thay đổi người trong đó.',
  frozenImportedNotice:
    'Phiên bản này đã được sử dụng nên không thể thay đổi quy trình và người. Phiên bản đã nhập V{{no}} đang chờ được đưa vào sử dụng, bạn có thể thay đổi người trong đó.',
  frozenDraftsNotice:
    'Phiên bản này đã được sử dụng nên không thể thay đổi quy trình và người. Đã có {{total}} bản nháp chưa phát hành, mới nhất là V{{no}}.',
  activeDraftNotice:
    'Phiên bản này đang được sử dụng và cần quyền phát hành để thay đổi trực tiếp. Đã có bản nháp V{{no}}, bạn có thể tiếp tục thay đổi người trong đó.',
  activeImportedNotice:
    'Phiên bản này đang được sử dụng và cần quyền phát hành để thay đổi trực tiếp. Phiên bản đã nhập V{{no}} đang chờ được đưa vào sử dụng, bạn có thể thay đổi người trong đó.',
  activeDraftsNotice:
    'Phiên bản này đang được sử dụng và cần quyền phát hành để thay đổi trực tiếp. Đã có {{total}} bản nháp chưa phát hành, mới nhất là V{{no}}.',
  openVersion: 'Mở V{{no}}',
  missingNotice: 'Hãy chọn người cho các bước này trước khi dùng phiên bản.',
  defaultsNotice:
    'Người mặc định của các bước này đã thay đổi. Môi trường này vẫn dùng cấu hình riêng.',
  finishEditing: 'Trước tiên hãy hoàn tất thay đổi về người.',
  group_subject: 'Liên quan đến người nộp đơn',
  group_fixed: 'Người cụ thể',
  group_variables: 'Từ biểu mẫu',
  previewFor: 'Xem trước cho người nộp đơn',
  on: 'Bật',
  off: 'Tắt',
  replace: 'Thay thế người',
  replaceTitle: 'Thay thế một người',
  replaceDescription:
    'Thay một người bằng người khác ở mọi bước của phiên bản này có nêu tên họ. Vai trò, phòng ban và các điều kiện khác giữ nguyên.',
  replaceFrom: 'Thay',
  replaceTo: 'Bằng',
  replaceSteps: '{{name}} có trong: {{steps}}',
  replaceAction: 'Thay thế',
  replaced: 'Đã thay {{from}} bằng {{to}}',
  useTitle: 'Dùng V{{no}}?',
  useDescription:
    'Yêu cầu mới sẽ theo V{{no}}. Các yêu cầu đang xử lý giữ nguyên phiên bản và người của chúng.',
  samePeople: 'Chỉ thay đổi người, quy trình giống V{{no}}',
};

export default environmentPeople;
