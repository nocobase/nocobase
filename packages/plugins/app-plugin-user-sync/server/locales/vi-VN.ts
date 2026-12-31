import type { UserSyncServerResource } from './en-US.js';

const viVN: UserSyncServerResource = {
  errors: {
    sourceNotFound: 'Nguồn đồng bộ này không còn tồn tại.',
    nameTaken: 'Đã có nguồn khác dùng tên này.',
    authenticatorTaken: 'Nguồn khác đã dùng phương thức đăng nhập này.',
    sourceChanged: 'Người khác đã thay đổi cài đặt. Hãy mở lại và thử lần nữa.',
    writing: 'Đang ghi "{{name}}". Hãy thử lại sau khi hoàn tất.',
    identityLocked:
      'Đã ghi dữ liệu nên không thể thay đổi chế độ kết nối, phương thức đăng nhập và cài đặt ID bên ngoài.',
    secretRequired: 'Địa chỉ máy chủ đã thay đổi. Hãy nhập lại mật khẩu.',
    readOnly: 'Ứng dụng này không thể lưu cài đặt.',
    inDeployment:
      'Nguồn này do cấu hình triển khai định nghĩa và chỉ có thể xóa tại đó.',
    testLimit: 'Kiểm tra kết nối quá nhiều lần. Hãy thử lại sau một phút.',
    testUnsupported: 'Loại nguồn này không hỗ trợ kiểm tra kết nối.',
    typeUnknown: 'Plugin của loại nguồn này chưa được bật.',
    modeUnsupported: 'Loại nguồn này không hỗ trợ chế độ kết nối này.',
    authenticatorRequired: 'Hãy chọn phương thức đăng nhập.',
    authenticatorMissing: 'Phương thức đăng nhập này không còn tồn tại.',
    nothingToSync: 'Hãy bật "Đồng bộ người dùng" hoặc "Đồng bộ phòng ban".',
    createAccountsRequired:
      'Phải bật "Tạo tài khoản cho người dùng mới" khi cả hai cách liên kết đều tắt.',
    departmentsUnavailable:
      'Không thể đồng bộ phòng ban vì plugin phòng ban chưa được bật.',
    parentMissing: 'Phòng ban cấp trên đã bị xóa. Hãy chọn phòng ban khác.',
    parentOwn:
      'Phòng ban cấp trên không thể là phòng ban do nguồn này đồng bộ hoặc cấp dưới của nó.',
    parentRequired: 'Hãy chọn phòng ban cấp trên để tạo phòng ban.',
    departmentNameInvalid:
      'Nhập tên phòng ban tối đa 100 ký tự và không chứa "/".',
    departmentNameTaken:
      'Phòng ban cấp trên đã có phòng ban trùng tên này. Hãy nhập tên khác.',
    departmentToCreateTaken:
      'Phòng ban cấp trên đã có phòng ban khác trùng tên với phòng ban cần tạo cho nguồn này. Hãy đổi tên phòng ban đó hoặc đổi tên trong cài đặt của nguồn, rồi đồng bộ lại.',
    fieldRequired: 'Hãy nhập {{label}}.',
    fieldInvalid: '{{label}} không hợp lệ.',
    fieldUnknown: 'Loại nguồn này không có cài đặt "{{field}}".',
    runSuperseded: 'Lần đồng bộ này không còn hiệu lực.',
    runSourceChanged:
      'Nguồn đã thay đổi nên lần đồng bộ này không còn hiệu lực.',
    planOutdated: 'Bản xem trước đã được cập nhật ở thẻ khác. Hãy xem lại.',
    runNotFound: 'Lần đồng bộ này không còn tồn tại.',
    sourceUnavailable:
      'Nguồn này có sự cố nên không thể đồng bộ. Hãy kiểm tra cài đặt.',
    configBusy: 'Đang lưu các cài đặt khác. Hãy thử lại.',
    choiceInvalid: 'Một số lựa chọn không còn khả dụng. Hãy chọn lại.',
  },
  connection: {
    tooManyUsers: 'Nguồn có hơn 10.000 người dùng. Hãy chia thành nhiều nguồn.',
    tooManyDepartments:
      'Nguồn có hơn 2.500 phòng ban. Hãy chia thành nhiều nguồn.',
    CONFIG_INVALID:
      'Cài đặt nguồn chưa đầy đủ hoặc không dùng được. Hãy kiểm tra lại.',
    UNREACHABLE: 'Không thể kết nối tới nguồn. Hãy kiểm tra địa chỉ và mạng.',
    ACCESS_DENIED: 'Thông tin xác thực sai hoặc không có quyền đọc.',
    INCOMPLETE:
      'Không thể đọc đầy đủ dữ liệu. Hãy thử lại sau hoặc thu hẹp phạm vi.',
    INVALID_DATA:
      'Nguồn trả về dữ liệu không hợp lệ. Hãy liên hệ nhà cung cấp plugin nguồn.',
    UNKNOWN: 'Kết nối thất bại. Hãy xem nhật ký dịch vụ.',
  },
  review: {
    renamed: ' (cũ)',
    renamedAgain: ' (cũ {{number}})',
  },
};

export default viVN;
