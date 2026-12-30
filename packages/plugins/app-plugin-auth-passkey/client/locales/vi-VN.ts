import type { PasskeyLocaleResource } from './en-US.js';

const viVN: PasskeyLocaleResource = {
  title: 'Khóa truy cập',
  signIn: 'Đăng nhập bằng khóa truy cập',
  description:
    'Đăng nhập bằng vân tay, khuôn mặt hoặc khóa bảo mật. Mỗi người tự thêm khóa truy cập trong {{link}}.',
  errors: {
    cancelled:
      'Yêu cầu khóa truy cập đã bị hủy hoặc hết thời gian. Vui lòng thử lại.',
    notSupported:
      'Trình duyệt này không dùng được khóa truy cập tại đây. Hãy mở ứng dụng qua HTTPS bằng trình duyệt mới.',
    address:
      'Khóa truy cập không hoạt động ở địa chỉ này. Hãy nhờ quản trị viên kiểm tra tên miền của khóa truy cập và địa chỉ công khai của ứng dụng.',
    alreadyAdded: 'Thiết bị này đã có khóa truy cập cho tài khoản của bạn.',
    notFound:
      'Khóa truy cập này chưa được đăng ký tại đây. Hãy đăng nhập bằng cách khác rồi thêm lại.',
    verification: 'Không thể xác minh khóa truy cập. Vui lòng thử lại.',
  },
  panel: {
    title: 'Khóa truy cập',
    intro:
      'Đăng nhập bằng vân tay, khuôn mặt hoặc khóa bảo mật thay cho mật khẩu.',
    empty: 'Bạn chưa có khóa truy cập nào.',
    add: 'Thêm khóa truy cập',
    addTitle: 'Thêm khóa truy cập',
    addDescription:
      'Nhập tên giúp bạn nhận ra khóa này, rồi làm theo hướng dẫn của trình duyệt.',
    name: 'Tên',
    placeholder: 'Máy tính cơ quan',
    added: 'Đã thêm khóa truy cập',
    rename: 'Đổi tên',
    renameTitle: 'Đổi tên khóa truy cập',
    save: 'Lưu',
    renamed: 'Đã đổi tên khóa truy cập',
    delete: 'Xóa',
    deleteTitle: 'Xóa {{name}}?',
    deleteDescription:
      'Bạn không thể đăng nhập bằng khóa truy cập này nữa. Nếu thiết bị hoặc trình quản lý mật khẩu vẫn còn khóa này, hãy xóa cả ở đó.',
    deleted: 'Đã xóa khóa truy cập',
    unnamed: 'Khóa truy cập chưa đặt tên',
    actions: 'Thao tác với {{name}}',
    single: 'Chỉ thiết bị này',
    multi: 'Có thể đồng bộ giữa các thiết bị',
    backedUp: 'Đã sao lưu',
    notBackedUp: 'Chưa sao lưu',
    addedAt: 'Đã thêm {{date}}',
    cancel: 'Hủy',
    loadFailed: 'Không thể tải khóa truy cập của bạn.',
    retry: 'Thử lại',
  },
};

export default viVN;
