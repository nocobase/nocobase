import type { AuthLdapResource } from './en-US.js';

const viVN: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Tên người dùng và mật khẩu trong thư mục, do máy chủ LDAP kiểm tra',
  },
  login: {
    label: 'Tài khoản thư mục',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: 'Chưa bật đăng nhập bằng tài khoản thư mục.',
    LDAP_UNAVAILABLE:
      'Không thể kết nối tới thư mục. Hãy thử lại sau hoặc liên hệ quản trị viên.',
    LDAP_USER_NOT_PROVISIONED:
      'Tài khoản thư mục của bạn không có quyền truy cập ứng dụng này. Hãy liên hệ quản trị viên.',
    LDAP_ACCOUNT_CONFLICT:
      'Đã có tài khoản dùng cùng email. Hãy nhờ quản trị viên liên kết tài khoản.',
    LDAP_SIGN_IN_REFUSED:
      'Lần đăng nhập này đã bị từ chối. Hãy liên hệ quản trị viên.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Chỉ đọc. Thay đổi phần ldap trong cấu hình hoặc các biến môi trường LDAP_*, sau đó khởi động lại ứng dụng.',
    enabled: 'Đang bật',
    disabled: 'Đang tắt',
    issues: 'Cấu hình cần sửa',
    loadError: 'Không thể tải cài đặt LDAP.',
    retry: 'Thử lại',
    yes: 'Có',
    no: 'Không',
    none: 'Không có',
    loading: 'Đang tải',
    connection: {
      title: 'Kết nối',
      servers: 'Máy chủ',
      encryption: 'Mã hóa',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Không (mật khẩu được truyền dưới dạng văn bản thuần)',
      certificate: 'Chứng chỉ máy chủ',
      verified: 'Đã xác minh',
      verifiedWithCa: 'Xác minh bằng CA đã cấu hình',
      notVerified: 'Không xác minh',
      serviceAccount: 'Tài khoản dịch vụ',
      anonymous: 'Ẩn danh',
      passwordSet: 'đã đặt mật khẩu',
      passwordMissing: 'chưa có mật khẩu',
      timeouts: 'Thời gian chờ',
      timeoutValue: 'kết nối {{connect}} ms, thao tác {{operation}} ms',
    },
    users: {
      title: 'Người dùng',
      searchBase: 'Gốc tìm kiếm',
      filter: 'Bộ lọc tìm kiếm',
      dnTemplate: 'Mẫu DN liên kết',
      idAttribute: 'Liên kết theo',
      attributes: 'Thuộc tính',
      autoCreate: 'Tạo người dùng ở lần đăng nhập đầu tiên',
      linkExisting: 'Liên kết người dùng hiện có theo',
      updateOnSignIn: 'Cập nhật tên và email khi đăng nhập',
      defaultPermissionSets: 'Bộ quyền cho người dùng mới',
    },
    groups: {
      title: 'Nhóm và bộ quyền',
      mode: 'Nhóm lấy từ',
      modes: {
        memberOf: 'Thuộc tính nhóm ({{attribute}})',
        search: 'Tìm kiếm nhóm',
        none: 'Không đọc',
      },
      nested: 'Nhóm lồng nhau',
      mappings: 'Ánh xạ nhóm',
    },
    test: {
      title: 'Kiểm tra kết nối',
      description:
        'Kết nối bằng các cài đặt ở trên và đăng nhập tài khoản dịch vụ. Nhập tên người dùng để tìm cả người dùng đó. Không gửi mật khẩu và không ai đăng nhập.',
      username: 'Tên người dùng (không bắt buộc)',
      run: 'Kiểm tra',
      running: 'Đang kiểm tra…',
      ok: 'Có thể sử dụng thư mục.',
      failed: 'Kiểm tra không thành công.',
      error: 'Không thể chạy kiểm tra.',
      stages: {
        config: 'Cấu hình',
        dns: 'Tên máy chủ',
        connect: 'Kết nối',
        tls: 'TLS',
        bind: 'Tài khoản dịch vụ',
        search: 'Tìm kiếm',
        groups: 'Nhóm',
      },
      status: {
        ok: 'Đạt',
        failed: 'Thất bại',
        skipped: 'Bỏ qua',
      },
    },
  },
};

export default viVN;
