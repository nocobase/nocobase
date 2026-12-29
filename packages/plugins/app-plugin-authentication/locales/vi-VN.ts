import type { AuditLocaleResource } from './en-US.js';

const viVN: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Đăng nhập',
      signInWithEmail: 'Đăng nhập bằng email',
      signInWithUsername: 'Đăng nhập bằng tên người dùng',
      signUp: 'Đăng ký',
      signOut: 'Đăng xuất',
      changePassword: 'Đổi mật khẩu',
      resetPassword: 'Đặt lại mật khẩu',
      updateProfile: 'Cập nhật hồ sơ',
      createApiKey: 'Tạo khóa API',
      revokeApiKey: 'Thu hồi khóa API',
      signInWithProvider: 'Đăng nhập bằng nhà cung cấp',
      requestPasswordReset: 'Yêu cầu đặt lại mật khẩu',
      changeEmail: 'Đổi email',
      deleteAccount: 'Xóa tài khoản',
      revokeSessions: 'Thu hồi phiên',
      linkAccount: 'Liên kết tài khoản',
      unlinkAccount: 'Hủy liên kết tài khoản',
      deviceAuthorization: 'Ủy quyền thiết bị',
      twoFactor: 'Xác thực hai yếu tố',
      passkey: 'Khóa truy cập',
      testAuthenticator: 'Kiểm tra phương thức đăng nhập',
    },
  },
  authenticators: {
    types: {
      username: 'Đăng nhập bằng tên người dùng',
      deviceAuthorization: 'Đăng nhập từ dòng lệnh',
      bearer: 'Mã thông báo Bearer',
      twoFactor: 'Xác thực hai yếu tố',
      social: 'Đăng nhập bằng mạng xã hội',
      oidc: 'Đăng nhập một lần (OIDC)',
    },
    fields: {
      verificationUri: 'Trang phê duyệt',
      verificationUriHint: 'Nơi người dùng phê duyệt đăng nhập, ví dụ /device.',
      expiresIn: 'Thời hạn của mã',
      expiresInHint: 'Thời gian có thể phê duyệt mã, ví dụ 10m.',
      interval: 'Khoảng thời gian kiểm tra',
      intervalHint: 'Dòng lệnh hỏi kết quả sau mỗi khoảng này, ví dụ 5s.',
      clientIds: 'Ứng dụng khách được phép',
      clientIdsHint:
        'Các ứng dụng dòng lệnh được yêu cầu đăng nhập. Để trống là nocobase-cli.',
      provider: 'Nhà cung cấp',
      clientId: 'ID ứng dụng khách',
      clientSecret: 'Khóa bí mật ứng dụng khách',
      tenantId: 'ID đối tượng thuê',
      tenantIdHint:
        'Chỉ dành cho Microsoft: đối tượng thuê Entra ID có tài khoản được đăng nhập.',
      signUp: 'Tài khoản chưa biết',
      signUpHint:
        'Đăng nhập bằng tài khoản chưa liên kết sẽ tạo người dùng mới, hay chỉ người dùng hiện có mới được đăng nhập.',
      label: 'Tên trên trang đăng nhập',
      labelHint:
        'Chữ trên nút đăng nhập. Để trống sẽ dùng tên của phương thức.',
      socialLabelHint:
        'Chữ trên nút đăng nhập. Để trống sẽ dùng tên của nhà cung cấp, chẳng hạn GitHub.',
      discoveryUrl: 'URL khám phá',
      discoveryUrlHint:
        'Địa chỉ cấu hình OpenID Connect của nhà cung cấp. Các địa chỉ khác được tìm tự động.',
      authorizationUrl: 'URL ủy quyền',
      authorizationUrlHint:
        'Chỉ dành cho nhà cung cấp không có URL khám phá, dùng cùng URL mã thông báo.',
      tokenUrl: 'URL mã thông báo',
      userInfoUrl: 'URL thông tin người dùng',
      scopes: 'Phạm vi',
      scopesHint:
        'Những gì ứng dụng yêu cầu từ nhà cung cấp. Để trống là openid, profile và email.',
      pkce: 'PKCE',
      pkceHint:
        'Ngăn người khác dùng mã đăng nhập. Chỉ tắt khi nhà cung cấp không hỗ trợ.',
      issuer: 'Tên trong ứng dụng xác thực',
      issuerHint:
        'Hiển thị cạnh mã trong Google Authenticator, 1Password và các ứng dụng khác. Để trống thì là NocoBase.',
      trustDeviceDays: 'Tin cậy thiết bị trong (ngày)',
      trustDeviceDaysHint:
        'Từ 0 đến 365. Trong thời gian này, thiết bị tin cậy không yêu cầu mã; 0 nghĩa là yêu cầu mỗi lần đăng nhập.',
    },
    signUp: {
      create: 'Tạo người dùng',
      existing: 'Chỉ người dùng hiện có mới được đăng nhập',
    },
    hints: {
      callbackUrl: 'URL gọi lại',
      savedNotInUse: 'Đã lưu nhưng chưa được dùng: {{message}}',
      shadowed:
        'Một biến môi trường đang cố định giá trị: {{paths}}. Hãy xóa biến đó để thay đổi giá trị ở đây.',
    },
    usedBy: {
      notificationChannel: 'Kênh thông báo: {{name}}',
      userSync: 'Đồng bộ người dùng: {{name}}',
    },
    test: {
      connected: 'Kết nối hoạt động.',
      failed: 'Kết nối thất bại.',
      unreachable:
        'Không thể kết nối tới nhà cung cấp. Hãy kiểm tra địa chỉ và mạng.',
      discoveryInvalid:
        'Địa chỉ không trả về cấu hình OpenID Connect hợp lệ. Hãy kiểm tra URL khám phá.',
      credentialsRejected:
        'Nhà cung cấp đã từ chối ID hoặc khóa bí mật ứng dụng khách.',
      tokenEndpointFailed:
        'Địa chỉ mã thông báo của nhà cung cấp không phản hồi như mong đợi. Hãy kiểm tra URL mã thông báo.',
    },
    problems: {
      duration:
        '{{label}} phải là một khoảng thời gian, ví dụ 30s, 10m hoặc 1h.',
      trustDeviceDays: '{{label}} phải là số nguyên từ 0 đến 365.',
    },
    errors: {
      readOnly: 'Ứng dụng này không thể thay đổi cấu hình khi đang chạy.',
      notFound: 'Không có phương thức đăng nhập tên {{name}}.',
      nameTaken: 'Tên {{name}} đã được dùng. Hãy chọn tên khác.',
      typeUnknown:
        'Không có plugin nào của ứng dụng này cung cấp loại {{type}}.',
      singletonExists:
        'Chỉ được phép có một phương thức thuộc loại này và {{name}} đã tồn tại.',
      notRestorable:
        '{{name}} được thêm tại đây nên không có định nghĩa triển khai để khôi phục.',
      notDeletable:
        'Không thể xóa {{name}} vì cấu hình triển khai định nghĩa nó. Hãy tắt nó.',
      inUse:
        '{{name}} đang được dùng: {{labels}}. Trước tiên hãy chọn phương thức khác ở đó.',
      identityChange:
        'Thay đổi này có thể khiến {{total}} tài khoản đã liên kết không đăng nhập được. Hãy xác nhận để tiếp tục.',
      identityChangeUsedBy:
        'Thay đổi này có thể khiến các nguồn đồng bộ dùng phương thức này không đồng bộ được: {{names}}. Hãy xác nhận để tiếp tục.',
      identityChangeLinkedAndUsedBy:
        'Thay đổi này có thể khiến {{total}} tài khoản đã liên kết không đăng nhập được và các nguồn đồng bộ dùng phương thức này không đồng bộ được: {{names}}. Hãy xác nhận để tiếp tục.',
      lastSignInMethod:
        'Đây là cách đăng nhập cuối cùng. Hãy bật một phương thức đăng nhập khác trước.',
      secretRequired:
        'Địa chỉ thuộc một máy chủ khác, vì vậy cần nhập lại khóa bí mật. Nếu khóa bí mật do bản triển khai đặt, hãy đổi địa chỉ tại đó.',
      testLimited: 'Quá nhiều lần kiểm tra kết nối. Hãy thử lại sau một phút.',
      testUnsupported: 'Phương thức loại {{type}} không có kiểm tra kết nối.',
      invalid: 'Không thể dùng {{name}} với các cài đặt này: {{message}}',
    },
  },
};

export default viVN;
