import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/vi-VN.js';

const viVN: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Tên người dùng và mật khẩu trong thư mục, do máy chủ LDAP kiểm tra',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Tên người dùng thư mục',
    usernamePlaceholder: {
      activeDirectory: 'tên, tên@miền hoặc MIỀN\\tên',
      openldap: 'ID người dùng (uid)',
    },
    password: 'Mật khẩu',
    showPassword: 'Hiện mật khẩu',
    hidePassword: 'Ẩn mật khẩu',
    submit: 'Đăng nhập',
    usernameRequired: 'Nhập tên người dùng của bạn.',
    passwordRequired: 'Nhập mật khẩu của bạn.',
  },
  authenticator: {
    connection: 'Kết nối',
    attributes: 'Thuộc tính',
    users: 'Người đăng nhập',
    required: 'Trường này là bắt buộc.',
    choose: 'Chọn…',
    locked: 'Do bản triển khai thiết lập nên không thể thay đổi tại đây.',
    server: 'Máy chủ {{index}}',
    serversHint:
      'ldaps://, hoặc ldap:// được mã hóa bằng StartTLS. Các máy chủ được thử theo thứ tự.',
    serverInvalid:
      'Nhập địa chỉ ldaps:// hoặc ldap:// gồm máy chủ và cổng tùy chọn.',
    addServer: 'Thêm máy chủ',
    removeServer: 'Xóa máy chủ {{index}}',
    bindDnHint:
      'Tài khoản dùng để tìm người dùng. Nếu không có, việc tìm kiếm là ẩn danh.',
    keepPassword: 'Để trống để giữ mật khẩu đã lưu',
    passwordRequired: 'Nhập mật khẩu của tài khoản dịch vụ.',
    caHint:
      'Nội dung PEM của các chứng chỉ cần tin cậy. Nếu để trống, chứng chỉ của hệ thống được dùng.',
    externalIdHint:
      'Nhận diện từng người trong thư mục. Sau khi thay đổi, các tài khoản đã liên kết có thể không đăng nhập được nữa và các nguồn đồng bộ đã ghi dữ liệu không thể đồng bộ nữa.',
    filterHint:
      '{{placeholder}} đại diện cho nội dung đã nhập. Nếu để trống, bộ lọc của loại thư mục được dùng.',
    autoCreateHint:
      'Khi tắt, chỉ những người có tài khoản đã liên kết, hoặc được liên kết theo các thiết lập bên dưới, mới đăng nhập được.',
    linkBy: {
      username: 'Liên kết tài khoản hiện có trùng tên người dùng',
      email: 'Liên kết tài khoản hiện có trùng email',
    },
    linkWarning:
      'Nếu tên người dùng hoặc email được cấp lại cho người khác, người đó sẽ đăng nhập vào tài khoản hiện có.',
    syncEmailHint: 'Đồng thời thay thế địa chỉ dùng để khôi phục tài khoản.',
    setsNone: 'Không có',
    setsSearch: 'Tìm bộ quyền',
    setsEmpty: 'Không tìm thấy bộ quyền nào.',
    setsUnavailable: 'Để thay đổi, bạn cần có quyền xem vai trò.',
    setHidden: 'Đã lưu, không thể hiển thị',
    setMissing: '{{name}} (không tồn tại)',
    legacyTitle: 'Dùng các tài khoản của cách đăng nhập LDAP hiện có',
    legacyDescription:
      'Ứng dụng đã đăng nhập bằng LDAP với tên {{name}}. Phương thức trùng tên sẽ đăng nhập vào các tài khoản đã liên kết ở đó.',
    legacyConfirm: 'Dùng các tài khoản này',
    legacyRequired: 'Hãy xác nhận, hoặc chọn tên khác.',
  },
  syncSource: {
    externalIdHint:
      'Nhận diện từng người và phòng ban trong thư mục. Không thể thay đổi sau khi đã ghi dữ liệu.',
    bindDnHint: 'Tài khoản đọc người dùng và đơn vị tổ chức cần đồng bộ.',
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
      'Chỉ đọc. Thay đổi phần ldap trong cấu hình hoặc các biến môi trường LDAP_*, sau đó tải lại cấu hình hoặc khởi động lại ứng dụng.',
    enabled: 'Đang bật',
    disabled: 'Đang tắt',
    issues: 'Cấu hình cần sửa',
    warnings: 'Kiểm tra cấu hình',
    endpointMissing:
      'Đăng nhập LDAP đã bật nhưng ứng dụng không cung cấp: hãy thêm ldap(runtime) từ @nocobase/app-plugin-auth-ldap/server vào auth.plugins trong server/config/auth.ts.',
    loading: 'Đang tải',
    loadError: 'Không thể tải cài đặt LDAP.',
    retry: 'Thử lại',
    yes: 'Có',
    no: 'Không',
    none: 'Không có',
    connection: {
      title: 'Kết nối',
      servers: 'Máy chủ',
      encryption: 'Mã hóa',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Không (mật khẩu được truyền dưới dạng văn bản thuần)',
      insecureAllowed:
        'allowInsecureTransport đang bật: mật khẩu có thể đi qua mạng mà không được mã hóa. Chỉ dùng với thư mục thử nghiệm.',
      certificate: 'Chứng chỉ máy chủ',
      verified: 'Đã xác minh',
      verifiedWithCa: 'Xác minh bằng CA đã cấu hình',
      notVerified: 'Không xác minh',
      serviceAccount: 'Tài khoản dịch vụ',
      anonymous: 'Ẩn danh',
      passwordSet: 'đã đặt mật khẩu',
      passwordMissing: 'chưa có mật khẩu',
      timeouts: 'Thời gian chờ',
      timeoutValue:
        'kết nối {{connect}} ms, thao tác {{operation}} ms, toàn bộ lần đăng nhập {{deadline}} ms',
      clientCertificate: 'Chứng chỉ máy khách',
      clientCertificateSet: 'Đã đặt (xuất trình cho máy chủ yêu cầu)',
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
      syncName: 'Cập nhật tên khi đăng nhập',
      syncEmail: 'Cập nhật email khi đăng nhập',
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
      matchByName: 'Khớp nhóm theo tên',
      mappings: 'Ánh xạ nhóm',
      missingSet: '(không tồn tại)',
    },
    test: {
      title: 'Kiểm tra kết nối',
      description:
        'Kết nối bằng các thiết lập ở trên và dùng thông tin xác thực của tài khoản dịch vụ nếu đã cấu hình. Nhập tên người dùng để tìm thêm người dùng đó và liệt kê các nhóm của họ cùng các bộ quyền mà các nhóm cấp. Mật khẩu của người dùng đó không được gửi và không ai đăng nhập thay họ.',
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
      noPermission:
        'Kiểm tra kết nối cần quyền “Kiểm tra kết nối” của thư mục LDAP, vai trò của bạn không có quyền này.',
      groupsTitle: 'Các nhóm của người dùng và các bộ quyền chúng cấp',
      noSets: 'không có bộ quyền',
    },
    enabledWithErrors: 'Đã bật, có lỗi',
  },
  permissions: {
    directory: 'Thư mục LDAP',
    testConnection: 'Kiểm tra kết nối',
  },
  audit: {
    operations: {
      testConnection: 'Kiểm tra kết nối LDAP',
    },
  },
  issues: {
    BOOLEAN: 'phải là true hoặc false.',
    TEXT: 'phải là văn bản.',
    ONE_OF: 'phải là một trong các giá trị: {{values}}.',
    PROVIDER_ID:
      'phải bắt đầu bằng chữ thường và chỉ gồm chữ thường, chữ số và dấu gạch ngang (tối đa 64 ký tự).',
    NUMBER_RANGE: 'phải là số nguyên từ {{min}} đến {{max}}.',
    URL_LIST: 'phải là một URL hoặc danh sách URL.',
    URL_INVALID:
      'máy chủ {{index}} không phải URL ldap:// hoặc ldaps:// gồm máy chủ và cổng tùy chọn; URL không được chứa tên người dùng, mật khẩu, đường dẫn, truy vấn hoặc fragment.',
    URL_TOO_MANY: 'có hơn {{max}} máy chủ.',
    URL_INSECURE:
      'máy chủ {{index}} dùng ldap:// không mã hóa và không có startTls, nên mật khẩu sẽ đi qua mạng dưới dạng văn bản thuần. Hãy dùng ldaps:// hoặc startTls, hoặc đặt allowInsecureTransport cho thư mục thử nghiệm.',
    STARTTLS_WITH_LDAPS:
      'chỉ áp dụng cho URL ldap://; URL ldaps:// đã được mã hóa.',
    CERTIFICATE_UNCHECKED:
      'là false, nên bất kỳ ai nằm giữa ứng dụng và thư mục đều có thể đọc mật khẩu. Hãy cấu hình tls.ca thay thế, hoặc đặt allowInsecureTransport cho thư mục thử nghiệm.',
    INSECURE_ALLOWED:
      'đang bật: mật khẩu có thể đi qua mạng không mã hóa hoặc đến một máy chủ chưa được xác minh. Chỉ dùng với thư mục thử nghiệm.',
    PLACEHOLDER_UNKNOWN:
      'dùng trình giữ chỗ {{name}}; chỉ có thể dùng {{allowed}}.',
    PLACEHOLDER_MISSING:
      'phải dùng {{placeholders}}, nếu không mọi lần đăng nhập sẽ khớp cùng các mục.',
    FILTER_SHAPE: 'phải là một bộ lọc LDAP trong dấu ngoặc đơn.',
    ATTRIBUTE_NAME: 'phải là tên thuộc tính.',
    IDENTIFIER_UNSUPPORTED:
      'phải là objectGUID hoặc entryUUID; các thuộc tính khác, kể cả DN và thuộc tính nhị phân như objectSid, không phải mã định danh được hỗ trợ.',
    LINK_ATTRIBUTES: 'phải là danh sách gồm username và email.',
    PERMISSION_SETS: 'phải là danh sách khóa bộ quyền.',
    MAPPINGS: 'phải là danh sách { group, permissionSets }.',
    MAPPING_NOT_DN:
      'mục {{index}} chỉ định nhóm theo tên; hãy nhập DN đầy đủ của nhóm hoặc bật groups.matchByName.',
    MAPPING_INVALID_DN: 'mục {{index}} không phải DN hợp lệ.',
    MATCH_BY_NAME:
      'đang bật: ánh xạ theo tên khớp mọi nhóm cùng tên, ở bất kỳ đơn vị tổ chức nào. Nên dùng DN đầy đủ.',
    REQUIRED: 'là bắt buộc khi LDAP được bật.',
    SEARCH_BASE_REQUIRED:
      'là bắt buộc khi LDAP được bật, trừ khi đã đặt userDnTemplate.',
    BIND_PASSWORD_REQUIRED:
      'là bắt buộc khi dùng bindDn; hãy đặt LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'cần Active Directory; các thư mục khác không có quy tắc thành viên bắc cầu.',
    CA_UNREADABLE: 'không phải văn bản PEM cũng không phải tệp đọc được.',
    AUTHORIZATION_MISSING:
      'cần plugin phân quyền để gán bộ quyền; hãy đăng ký plugin hoặc xóa cài đặt này.',
    ENDPOINT_MISSING:
      'là true, nhưng auth.plugins không có plugin ldap(runtime). Hãy thêm ldap(runtime) từ @nocobase/app-plugin-auth-ldap/server vào auth.plugins trong server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'là true, nhưng auth.plugins có nhiều hơn một ldap(runtime).',
    PERMISSION_SET_MISSING:
      'tham chiếu các bộ quyền không tồn tại: {{keys}}. Đăng nhập của người dùng sẽ nhận chúng bị từ chối cho đến khi chúng được tạo.',
    LABEL: 'phải ánh xạ ngôn ngữ ({{locales}}) sang văn bản không rỗng.',
    ENDPOINT_FOREIGN:
      'không thể áp dụng: auth.plugins chứa một ldap(runtime) không được tạo bằng runtime của ứng dụng này. Hãy tạo nó trong server/config/auth.ts của ứng dụng này dưới dạng ldap(runtime), với runtime mà defineAuthConfig({ defaults: (runtime) => … }) nhận được, và không dùng chung một thể hiện giữa các ứng dụng.',
    ENDPOINT_NOT_SERVED:
      'là true, nhưng dịch vụ xác thực không cung cấp đúng một endpoint ldap(runtime) được tạo cho ứng dụng này. Hãy thêm ldap(runtime) từ @nocobase/app-plugin-auth-ldap/server vào auth.plugins trong server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'đã là provider id tài khoản của một phương thức đăng nhập khác ({{method}}), LDAP sẽ dùng chung liên kết tài khoản với nó. Hãy đặt cho LDAP một id riêng, chẳng hạn ldap hoặc ldap-corp.',
    CLIENT_CERT_PAIR:
      'cần cả tls.cert và tls.key: chứng chỉ máy khách được xuất trình cùng khóa riêng của nó.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'đã được đặt, nhưng tls.key thì chưa.',
    CLIENT_CERT_UNREADABLE:
      'không phải văn bản PEM cũng không phải tệp đọc được chứa chứng chỉ.',
    CLIENT_KEY_UNREADABLE:
      'không phải văn bản PEM cũng không phải tệp đọc được chứa khóa riêng, hoặc mật khẩu của nó (tls.passphrase) bị thiếu hay sai.',
    CLIENT_KEY_MISMATCH: 'không phải khóa riêng của chứng chỉ trong tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default viVN;
