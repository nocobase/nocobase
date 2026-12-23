import accessViVN from '../../shared/locales/access.vi-VN.js';
import notificationsViVN from '../../shared/locales/notifications.vi-VN.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.vi-VN.js';
import flowView from './flow-view.vi-VN.js';
import versionPage from './version-page.vi-VN.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.vi-VN.js';

const viVN: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessViVN,
  ...notificationsViVN,
  delivery: {
    pending: 'Chờ bật lần đầu',
    unpublished: 'V{{no}} chưa phát hành',
  },
  nav: {
    center: 'Phê duyệt',
    groupApprovals: 'Phê duyệt',
    admin: 'Phê duyệt',
    administration: 'Quản lý phê duyệt',
    adminDescription: 'Xem các yêu cầu đã gửi và quản lý quy trình phê duyệt.',
  },
  center: {
    ...center,
    filters: { ...center.filters, searchApprovals: 'Lọc phê duyệt' },
    statusTabs: { ...center.statusTabs, draft: 'Bản nháp' },
    list: { ...center.list, retry: 'Thử lại' },
    dialog: { ...center.dialog, cancel: 'Hủy' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Phiên bản này đã được dùng cho các yêu cầu nên không thể thay đổi. Hãy sửa quy trình phê duyệt trong kho mã của ứng dụng rồi bàn giao lại.',
      rebuildApproval:
        'Hãy khôi phục quy trình phê duyệt này vào kho mã và dựng lại ứng dụng trước khi dùng phiên bản này.',
      ENV_MISSING:
        'Thiếu người xử lý bắt buộc. Hãy chỉ định họ trước khi dùng phiên bản này.',
      VERSION_ACTIVE:
        'Agent không thể sửa phiên bản đang dùng. Hãy sao chép, chuyển phiên bản hoặc tắt phê duyệt.',
      refreshForm: 'Làm mới biểu mẫu',
      fieldsInvalid: 'Hãy sửa các trường được đánh dấu rồi thử lại.',
    },
    steps: { ...center.steps, branch: 'Nhánh' },
    copy: {
      markRead: 'Đánh dấu đã đọc',
      markUnread: 'Đánh dấu chưa đọc',
      round: 'Lần gửi {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'đã chuyển cho {{name}}',
      transferFromTo: 'đã chuyển nhiệm vụ của {{from}} cho {{to}}',
      moreSeats_one: 'Bạn còn {{count}} việc trong phê duyệt này.',
      moreSeats_other: 'Bạn còn {{count}} việc trong phê duyệt này.',

      read: 'đã đánh dấu là đã đọc',
      unread: 'đã đánh dấu là chưa đọc',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Kiểm tra yêu cầu phê duyệt hiện tại. Không thể xác minh giá trị ban đầu.',
      uncertain:
        'Yêu cầu có thể đã thành công. Kiểm tra trạng thái hoặc thử lại với giá trị ban đầu.',
      check: 'Kiểm tra trạng thái',
      retrySubmit: 'Thử gửi lại bản gốc',
      retrySave: 'Thử lưu lại bản gốc',
      noReceipt:
        'Chưa có kết quả. Hãy kiểm tra lại trước khi tạo yêu cầu khác.',
      restore: 'Khôi phục giá trị ban đầu hoặc kiểm tra trạng thái.',
      reviewDraft: 'Kiểm tra bản nháp trước khi lưu thay đổi.',
      confirmed:
        'Yêu cầu #{{id}} ({{status}}). Các chỉnh sửa sau đó vẫn ở trang này.',
      dropped:
        'Quy trình phê duyệt đã thay đổi. Các trường sau sẽ không được gửi: {{fields}}',
      restoreRow: 'Khôi phục hàng',
      rowState: { added: 'Đã thêm', modified: 'Đã sửa', removed: 'Đã bỏ' },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Có một người đang hoạt động khác cũng tên {{name}}. Hãy kiểm tra bạn đã chọn đúng người trước khi tiếp tục.',
      namesakeTag: 'Trùng tên',
      typeToSearch: 'Nhập tên để tìm',
      withUsername: '{{name}} ({{username}})',
      userId: 'ID người dùng {{id}}',
      selectAll: 'Đưa vào tất cả bản ghi',
      scopeChanged:
        'Phạm vi lựa chọn đã thay đổi. Hãy kiểm tra các bản ghi từ phạm vi trước khi gửi.',
      removeEarlierSelection: 'Xóa lựa chọn trước đó',
      chooseDependency: 'Hãy chọn giá trị liên quan trước.',
      replaceRecord: 'Thay bản ghi đã chọn?',
      replaceHint: 'Giữ các chỉnh sửa hoặc dùng giá trị từ bản ghi mới.',
      keepEdits: 'Giữ chỉnh sửa',
      useNewValues: 'Dùng giá trị bản ghi mới',
      recordsFailed: 'Không thể tải bản ghi.',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Bạn chưa thể xem nội dung nào ở đây',
      deniedHint:
        'Hãy yêu cầu quản trị viên cấp quyền “Xem quy trình phê duyệt” hoặc “Xem mọi yêu cầu phê duyệt”.',
    },
    designer: {
      ...admin.designer,
      back: 'Quay lại danh sách phê duyệt',
      notFound: 'Phê duyệt này không tồn tại',
      failed: 'Không tải được phê duyệt',
    },
    people: {
      ...admin.people,
      none: 'Chưa chọn ai',
    },
    versionPage,
    flowView,
    designerView,
    documents: {
      ...admin.documents,
      denied: 'Bạn không thể xem các yêu cầu phê duyệt',
      deniedHint:
        'Xem mọi yêu cầu phê duyệt cần quyền “Xem mọi yêu cầu phê duyệt”.',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'Chọn tệp',
      personPicker: 'Bộ chọn người',
      kind: {
        text: 'Văn bản một dòng',
        textarea: 'Văn bản nhiều dòng',
        phone: 'Số điện thoại',
        email: 'Email',
        url: 'URL',
        integer: 'Số nguyên',
        decimal: 'Số thập phân',
        money: 'Tiền tệ',
        percent: 'Phần trăm',
        select: 'Chọn một',
        multiSelect: 'Chọn nhiều',
        boolean: 'Có / không',
        date: 'Ngày',
        datetime: 'Ngày và giờ',
        time: 'Giờ',
        user: 'Người dùng',
        record: 'Bản ghi liên kết',
        subtable: 'Bảng con',
        file: 'Tệp',
        json: 'JSON',
      },
    },
    list: {
      ...admin.list,
      open: 'Mở',
      denied: 'Bạn không thể xem quy trình phê duyệt',
      deniedHint: 'Trang này cần quyền “Xem quy trình phê duyệt”.',
    },
    events: {
      ...admin.events,
      refKey: 'Đặt khóa tham chiếu',
    },
  },
  timeControl: { hour: 'Giờ', minute: 'Phút' },
  actions: { close: 'Đóng', done: 'Xong' },
  status: { loading: 'Đang tải' },
};

const resource: ApprovalFlowsResource = {
  ...viVN,
  admin: mergeMessages(viVN.admin, versionDetail),
};

export default resource;
