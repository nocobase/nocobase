import accessViVN from '../../shared/locales/access.vi-VN.js';
import notificationsViVN from '../../shared/locales/notifications.vi-VN.js';
import type { ApprovalFlowsResource } from './en-US.js';

const viVN: ApprovalFlowsResource = {
  ...accessViVN,
  ...notificationsViVN,
  validation: {
    MAX_LENGTH: 'Nhập tối đa {{limit}} ký tự.',
    MIN_LENGTH: 'Nhập ít nhất {{limit}} ký tự.',
    MAXIMUM: 'Nhập giá trị không lớn hơn {{limit}}.',
    MINIMUM: 'Nhập giá trị không nhỏ hơn {{limit}}.',
    EXCLUSIVE_MAXIMUM: 'Nhập giá trị nhỏ hơn {{limit}}.',
    EXCLUSIVE_MINIMUM: 'Nhập giá trị lớn hơn {{limit}}.',
    MAX_ITEMS: 'Chọn tối đa {{limit}} mục.',
    MIN_ITEMS: 'Chọn ít nhất {{limit}} mục.',
    PATTERN: 'Giá trị không đúng định dạng.',
    ENUM: 'Chọn một trong các tùy chọn có sẵn.',
    TYPE: 'Giá trị không đúng kiểu.',
    REQUIRED: 'Trường này là bắt buộc.',
    INVALID: 'Nhập giá trị hợp lệ.',
    FIELD_OUT_OF_SCOPE:
      'Chọn người dùng đang hoạt động trong phạm vi cho phép.',
    UNAVAILABLE:
      'Bản ghi liên quan không khả dụng hoặc bạn không có quyền xem.',
    NOT_WRITABLE: 'Không thể thay đổi trường này tại đây.',
    COLUMNS_UNREADABLE:
      'Bạn không có quyền đọc tất cả các cột mà trường này cần.',
  },
};

export default viVN;
