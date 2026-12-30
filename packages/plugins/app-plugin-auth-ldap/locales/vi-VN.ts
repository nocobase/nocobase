import type { AuthLdapServerResource } from './en-US.js';

const viVN: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Tên trên trang đăng nhập',
    labelHint: 'Nếu để trống, tên của phương thức sẽ được hiển thị.',
    directoryType: 'Loại thư mục',
    url: 'Máy chủ',
    userSearch_base: 'Gốc tìm kiếm người dùng',
    bindDn: 'DN của tài khoản dịch vụ',
    bindPassword: 'Mật khẩu của tài khoản dịch vụ',
    tls_ca: 'Chứng chỉ CA',
    attributes_id: 'Thuộc tính ID bên ngoài',
    userSearch_filter: 'Bộ lọc tìm kiếm người dùng',
    attributes_username: 'Thuộc tính tên người dùng',
    attributes_email: 'Thuộc tính email',
    attributes_name: 'Thuộc tính họ tên',
    users_autoCreate: 'Tạo người dùng khi đăng nhập lần đầu',
    users_linkExistingBy: 'Liên kết người dùng hiện có theo',
    users_syncName: 'Cập nhật họ tên khi đăng nhập',
    users_syncEmail: 'Cập nhật email khi đăng nhập',
    users_defaultPermissionSets: 'Bộ quyền cho người dùng mới',
    baseDn: 'DN gốc',
    baseDnHint: 'Chỉ đồng bộ những gì nằm bên dưới.',
    userFilter: 'Bộ lọc người dùng',
    userFilterHint:
      'Bộ lọc LDAP cho những người cần đồng bộ. Bộ lọc tự viết cho Active Directory phải loại trừ tài khoản máy tính.',
  },
  problems: {
    hiddenSet:
      'Không thể hiển thị một bộ quyền đã lưu tại đây. Hãy bỏ bộ quyền đó rồi chọn lại các bộ quyền.',
    url: '{{label}}: nhập tối đa 10 địa chỉ ldap:// hoặc ldaps:// gồm máy chủ và cổng tùy chọn.',
    ca: '{{label}}: nhập nội dung của chứng chỉ PEM.',
    filter:
      '{{label}}: nhập một bộ lọc trong ngoặc đơn có chứa phần giữ chỗ cho tên người dùng.',
    attribute: '{{label}}: nhập tên của một thuộc tính trong thư mục.',
    baseDn: '{{label}}: nhập một tên phân biệt, ví dụ DC=example,DC=com.',
    userFilter:
      '{{label}}: nhập một bộ lọc LDAP hợp lệ trong dấu ngoặc đơn, không có phần giữ chỗ tên người dùng.',
  },
  syncErrors: {
    authenticatorInvalid:
      'Không thể dùng cài đặt của trình xác thực. Hãy kiểm tra trên trang Xác thực.',
    connectionInvalid:
      'Không thể dùng cài đặt kết nối. Hãy kiểm tra trong cài đặt của nguồn.',
    baseDnMissing: 'Hãy nhập DN gốc trong cài đặt của nguồn.',
    userFilterMissing: 'Hãy nhập bộ lọc người dùng trong cài đặt của nguồn.',
    baseDnNotFound:
      'DN gốc không tồn tại, nằm trên máy chủ khác hoặc tài khoản dịch vụ không thấy được.',
    userFilterRefused: 'Thư mục không chấp nhận bộ lọc người dùng.',
    accessDenied:
      'Thư mục không cho tài khoản dịch vụ đọc DN gốc. Hãy kiểm tra tài khoản và quyền của nó.',
    tooManyUsers:
      'Có hơn 10.000 người dùng khớp. Hãy chia thành nhiều nguồn, mỗi nguồn có DN gốc hoặc bộ lọc riêng.',
    tooManyUnits:
      'Có hơn 2.500 đơn vị tổ chức bên dưới DN gốc. Hãy chia thành nhiều nguồn, mỗi nguồn có DN gốc riêng.',
    serverLimit:
      'Máy chủ giới hạn số lượng trả về nên không đọc được tất cả. Hãy tăng giới hạn cho tài khoản dịch vụ.',
    interrupted:
      'Việc đọc thư mục bị gián đoạn trước khi hoàn tất. Hãy thử lại sau.',
    unitWithoutId:
      'Có đơn vị tổ chức không có ID bên ngoài dùng được. Hãy kiểm tra thuộc tính ID bên ngoài và quyền của tài khoản dịch vụ.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'Thư mục đã từ chối tài khoản dịch vụ. Hãy kiểm tra DN và mật khẩu.',
    BIND_FAILED: 'Thư mục không thể kiểm tra tài khoản dịch vụ.',
    SEARCH_FAILED: 'Thư mục không thể tìm kiếm trong gốc tìm kiếm người dùng.',
    LDAP_RESULT: 'Thư mục trả về lỗi.',
    PERMISSION_SET_MISSING:
      'Một bộ quyền cho người dùng mới không còn tồn tại nên người chưa có tài khoản không thể đăng nhập. Hãy chọn bộ quyền khác.',
    RATE_LIMITED: 'Quá nhiều lần kiểm tra kết nối. Hãy thử lại sau một phút.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'Máy chủ đã từ chối kết nối.',
    HOST_NOT_FOUND: 'Không thể phân giải tên máy chủ.',
    HOST_UNREACHABLE: 'Không thể truy cập máy chủ.',
    CONNECTION_CLOSED: 'Máy chủ đã đóng kết nối.',
    TIMEOUT: 'Máy chủ không phản hồi kịp thời.',
    TLS_FAILED:
      'Bắt tay TLS thất bại: chứng chỉ máy chủ không được tin cậy hoặc không khớp với tên máy chủ.',
    STARTTLS_FAILED:
      'StartTLS thất bại: máy chủ từ chối, hoặc chứng chỉ của máy chủ không được tin cậy hoặc không khớp với tên máy chủ.',
    SERVICE_BIND_REFUSED:
      'Thư mục đã từ chối tài khoản dịch vụ (bindDn / bindPassword).',
    BIND_FAILED: 'Bind thất bại với kết quả LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'Gốc tìm kiếm người dùng không tồn tại.',
    SEARCH_FAILED: 'Tìm kiếm thất bại với kết quả LDAP {{result}}.',
    GROUPS_FAILED:
      'Đọc nhóm của người dùng thất bại với kết quả LDAP {{result}}.',
    CA_UNREADABLE: 'Không thể đọc tệp chứng chỉ CA.',
    INSECURE_TRANSPORT:
      'Máy chủ {{index}} không được mã hóa và allowInsecureTransport đang tắt.',
    NO_SERVER: 'Chưa cấu hình URL máy chủ nào dùng được.',
    DEADLINE_EXCEEDED: 'Thư mục không hoàn tất trong thời hạn.',
    LDAP_RESULT: 'Máy chủ trả về kết quả LDAP {{result}}.',
    UNKNOWN: 'Không thể sử dụng thư mục.',
    USER_NOT_FOUND: 'Không có người dùng nào khớp với bộ lọc.',
    USER_AMBIGUOUS:
      'Có nhiều hơn một người dùng khớp với bộ lọc; hãy chỉnh để chỉ khớp một mục.',
    USER_DISABLED: 'Người dùng đã bị vô hiệu hóa trong thư mục.',
    USER_NO_IDENTIFIER:
      'Người dùng không có mã định danh {{attribute}} dùng được.',
    USER_REFUSED: 'Người dùng không thể đăng nhập.',
    NOT_REACHED: 'Chưa thực hiện đến bước này.',
    RESOLVED: 'Đã phân giải.',
    PARTLY_RESOLVED: 'Đã phân giải; chưa phân giải: {{hosts}}.',
    CONNECTED: 'Đã kết nối tới {{url}}.',
    CONNECTED_STARTTLS: 'Đã kết nối tới {{url}} và bắt đầu TLS.',
    SERVICE_BOUND: 'Tài khoản dịch vụ đã đăng nhập.',
    ANONYMOUS_BOUND: 'Đã bind ẩn danh.',
    NO_SEARCH_BASE:
      'Không có gốc tìm kiếm người dùng: người dùng bind trực tiếp bằng mẫu DN.',
    SEARCH_BASE_READABLE: 'Có thể đọc gốc tìm kiếm người dùng.',
    USER_FOUND: 'Đã tìm thấy {{dn}}.',
    GROUPS_NOT_READ: 'Không đọc nhóm.',
    GROUPS_COUNTED: '{{count}} nhóm.',
    GROUPS_INCOMPLETE:
      'Không thể đọc đầy đủ các nhóm của người dùng: thư mục chỉ trả về một phần danh sách hoặc tham chiếu đến máy chủ khác.',
    GROUPS_USERNAME_MISSING:
      'Bộ lọc tìm kiếm nhóm cần thuộc tính {{attribute}} của người dùng, nhưng thư mục không trả về.',
    DN_TEMPLATE_NOT_TESTED:
      'Người dùng liên kết trực tiếp theo mẫu DN; nhập tên người dùng để đọc mục tương ứng.',
    DN_TEMPLATE_UNREADABLE:
      'Mục {{dn}} không tồn tại hoặc không thể đọc khi không có mật khẩu của người dùng, nên việc tra cứu và các nhóm chưa được kiểm tra.',
    GROUPS_MAPPING_AMBIGUOUS:
      'Ánh xạ theo tên {{group}} khớp với nhiều hơn một nhóm của người dùng, nên lần đăng nhập của người dùng bị từ chối. Hãy ánh xạ các nhóm đó bằng DN đầy đủ.',
    STRONGER_AUTH_REQUIRED:
      'Thư mục từ chối simple bind trên kết nối này (strongerAuthRequired): hãy dùng ldaps:// hoặc startTls; bộ điều khiển miền yêu cầu ký LDAP sẽ từ chối nó qua LDAP không mã hóa.',
    CLIENT_CERT_UNREADABLE:
      'Không thể đọc chứng chỉ máy khách hoặc khóa của nó (tls.cert, tls.key).',
    CLIENT_CERT_REQUIRED:
      'Máy chủ đã đóng kết nối trong quá trình bắt tay TLS: có thể nó yêu cầu chứng chỉ máy khách, nhưng chưa có chứng chỉ nào được cấu hình (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'Máy chủ đã từ chối chứng chỉ máy khách được xuất trình: nó không chấp nhận chứng chỉ đó (không do CA nó tin cậy cấp, đã hết hạn hoặc bị thu hồi).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Mọi máy chủ đều đóng kết nối sau khi chứng chỉ máy khách được xuất trình mà không nêu lý do: có thể nó không chấp nhận chứng chỉ đó (không do CA nó tin cậy cấp, đã hết hạn hoặc bị thu hồi), hoặc mạng đã ngắt kết nối.',
  },
};

export default viVN;
