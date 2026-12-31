import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesViVN from '../../shared/locales/pages.vi-VN.js';

const viVN: LocaleResource<typeof enUS> = {
  access: pagesViVN.access,
  errors: {
    originalNotFound: 'Thư gốc không còn trên máy chủ của nhà cung cấp email.',
    originalTooLarge: 'Thư gốc vượt quá giới hạn tải xuống 40 MiB.',
    operationUnsupported: 'Thao tác email này không khả dụng.',
    connectionAuthenticationFailed:
      'Xác thực {{protocol}} thất bại. Kiểm tra tên đăng nhập và mật khẩu hoặc mật khẩu ứng dụng.',
    connectionHostNotFound:
      'Không thể phân giải máy chủ {{protocol}}. Kiểm tra tên máy chủ.',
    connectionConnectionRefused:
      'Kết nối {{protocol}} bị từ chối. Kiểm tra máy chủ, cổng và trạng thái máy chủ.',
    connectionConnectionTimeout:
      'Kết nối {{protocol}} hết thời gian chờ. Kiểm tra máy chủ và mạng.',
    connectionCertificateInvalid:
      'Xác minh chứng chỉ {{protocol}} thất bại. Kiểm tra chứng chỉ và tên máy chủ.',
    connectionTlsFailed:
      'Đàm phán TLS {{protocol}} thất bại. Kiểm tra SSL/STARTTLS và cổng.',
    connectionConnectionFailed:
      'Kết nối {{protocol}} thất bại. Kiểm tra máy chủ và mạng.',
    connectionHostNotAllowed:
      'Không cho phép địa chỉ máy chủ {{protocol}} này. Hãy dùng địa chỉ máy chủ công khai của nhà cung cấp thư.',
    connectionConnectionLost: 'Kết nối {{protocol}} bị ngắt. Vui lòng thử lại.',

    imapMoveLocationChanged:
      'Thư mục hoặc bản sao đã chọn đã thay đổi. Đồng bộ hộp thư và mở lại thư mục nguồn.',
    imapMoveNotWritable:
      'Thư mục đã chọn không cho phép thao tác này. Kiểm tra quyền của hộp thư.',
    imapMoveSourceRequired:
      'Mở thư mục nguồn trước khi di chuyển hoặc xóa thư này.',
    imapMoveUnsupported:
      'Máy chủ này không thể di chuyển thư an toàn. Hãy dùng ứng dụng email của bạn.',
    imapTrashNotFound:
      'Tài khoản này không có thư mục Thùng rác. Hãy dùng ứng dụng email của bạn.',
    imapMoveOutcomeUnknown:
      'Thao tác di chuyển chưa hoàn tất hoặc chưa rõ kết quả. Kiểm tra hộp thư trước khi thử lại.',
    invalidRecipient:
      'Sửa địa chỉ email và tên hiển thị của người nhận trước khi gửi.',
    accessDenied: 'Cần có quyền truy cập thư.',
    idempotencyConflict:
      'Khóa bình thường đã được liên kết với một yêu cầu khác.',
    invalidRequest: 'Yêu cầu thư không hợp lệ.',
    accountCredentialsInvalid:
      'Xác thực hộp thư không thành công. Kiểm tra tên đăng nhập và mật khẩu hoặc mã ủy quyền của bạn và xác nhận rằng IMAP/SMTP đã được bật. Gmail và các dịch vụ khác có thể yêu cầu mật khẩu ứng dụng.',
    requestFailed: 'Không thể hoàn thành yêu cầu thư.',
    providerRateLimited:
      'Dịch vụ thư đang nhận được quá nhiều yêu cầu. Hãy thử lại sau.',
    providerUnavailable: 'Không thể truy cập dịch vụ thư. Hãy thử lại sau.',
    reauthorizationRequired:
      'Tài khoản thư này phải được kết nối lại trước khi có thể sử dụng.',
    syncRunNotFound: 'Không tìm thấy hoạt động đồng bộ hóa thư.',
    forwardAttachmentUnavailable:
      'Không thể tải xuống tệp đính kèm gốc. Hãy kiểm tra thư gốc rồi thử lại.',
    attachmentsTooLarge:
      'Tổng dung lượng tệp đính kèm không được vượt quá 25 MB.',
    messageNotFound: 'Không tìm thấy thư.',
    authorizationStateRequired: 'Trạng thái ủy quyền thư là bắt buộc.',
    settingsChanged:
      'Cấu hình vừa được người khác thay đổi. Hãy tải lại rồi thử lại.',
    settingsStoreDisabled:
      'Ứng dụng này không có kho cấu hình nên chỉ có thể thay đổi cài đặt trong config.yml.',
    settingsSecretKeys:
      'Hãy đặt secrets.keys trong config.yml trước khi lưu khóa bí mật tại đây.',
    settingsRejected:
      'Cấu hình không chấp nhận các cài đặt này. Hãy kiểm tra giá trị rồi thử lại.',
    providerNameTaken: 'Tên này đã được sử dụng.',
    providerInUse: 'Vẫn còn tài khoản kết nối qua nhà cung cấp này.',
    providerNotDeletable:
      'Nhà cung cấp này thuộc cấu hình triển khai nên chỉ có thể tắt.',
    providerNotFound: 'Nhà cung cấp này không còn tồn tại.',
  },
};

export default viVN;
