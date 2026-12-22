import directory from '../../shared/directory-locales/vi-VN.js';
import type { DepartmentServerResource } from './en-US.js';

const viVN: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'Không tìm thấy bản ghi.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Thiếu bản ghi được tham chiếu.',
    INVALID_INPUT: 'Hãy kiểm tra các trường đã gửi.',
    DEPARTMENT_NAME_TAKEN:
      'Đã có phòng ban trùng tên này trong cùng một phòng ban cấp trên.',
    DEPARTMENT_NAME_INVALID: 'Tên phòng ban không được chứa “/”.',
    DEPARTMENT_HAS_CHILDREN:
      'Hãy di chuyển hoặc xóa các phòng ban cấp dưới trước.',
    DEPARTMENT_PARENT_INVALID:
      'Phòng ban không thể trực thuộc chính nó hoặc phòng ban cấp dưới của nó.',
    ASSIGNMENT_DUPLICATED: 'Người này đã thuộc phòng ban này.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Hãy chọn đúng một phòng ban chính.',
    JOB_TITLE_NAME_TAKEN: 'Chức vụ này đã tồn tại.',
    JOB_TITLE_DISABLED: 'Hãy chọn một chức vụ đang bật.',
    JOB_TITLE_IN_USE: 'Chức vụ này đã được sử dụng. Bạn chỉ có thể tắt.',
    USER_NOT_ELIGIBLE: 'Không thể thêm tài khoản này vào phòng ban.',
    MEMBER_DISPOSITION_REQUIRED: 'Hãy chọn nơi chuyển đến cho từng thành viên.',
    MEMBERS_CHANGED:
      'Danh sách thành viên đã thay đổi. Hãy làm mới trước khi tiếp tục.',
    REPORTING_CYCLE: 'Thay đổi này sẽ tạo vòng lặp trong quan hệ báo cáo.',
    BODY_TOO_LARGE: 'Yêu cầu vượt quá 4 MB.',
    LOCK_TIMEOUT:
      'Người khác đang thay đổi phòng ban. Hãy thử lại sau ít phút.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Có hơn 2.000 phòng ban phù hợp. Hãy thu hẹp tìm kiếm rồi thử lại.',
  },
};

export default viVN;
