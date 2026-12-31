import type { WebPushServerResource } from './en-US.js';

const viVN: WebPushServerResource = {
  testNotification: 'Thông báo thử',
  'issues.runtimeLink': 'Cấu hình vận hành › Thông báo đẩy trình duyệt',
  'issues.unconfigured':
    'Chưa đặt khóa riêng VAPID nên không có thông báo đẩy nào được gửi. Hãy tạo khóa trong {{link}}, hoặc đặt WEB_PUSH_PRIVATE_KEY rồi khởi động lại.',
  'summary.privateKey': 'Khóa riêng VAPID',
  'summary.contact': 'Liên hệ',
  'summary.proxy': 'Proxy',
  'settings.title': 'Thông báo đẩy trình duyệt',
  'issues.placeholderContact':
    'Thông tin liên hệ cho thông báo đẩy vẫn là example.com. Trong {{link}}, hãy đặt địa chỉ mailto: hoặc URL https:// bạn theo dõi.',
  'errors.expired.summary': 'Đăng ký push của trình duyệt này đã hết hạn',
  'errors.expired.action':
    'Đề nghị người nhận mở ứng dụng này trong trình duyệt đó và bật lại thông báo trình duyệt.',
  'errors.deviceOff.summary':
    'Thông báo trình duyệt đã bị tạm dừng hoặc gỡ bỏ trên thiết bị này',
  'errors.deviceOff.action':
    'Đề nghị người nhận bật lại thông báo trình duyệt trong cài đặt thông báo của họ.',
  'errors.keyChanged.summary':
    'Trình duyệt này đăng ký trước khi khóa push được thay đổi',
  'errors.keyChanged.action':
    'Đề nghị người nhận mở ứng dụng này một lần trong trình duyệt đó để làm mới đăng ký.',
  'errors.notConfigured.summary': 'Push trình duyệt chưa có khóa riêng VAPID',
  'errors.notConfigured.action':
    'Tạo khóa riêng VAPID trong Cấu hình vận hành, rồi đề nghị người nhận bật thông báo trình duyệt.',
  'errors.authRejected.summary':
    'Dịch vụ push từ chối khóa VAPID hoặc thông tin liên hệ',
  'errors.authRejected.action':
    'Kiểm tra khóa riêng VAPID, và đặt thông tin liên hệ là địa chỉ mailto: hoặc URL https:// mà bạn theo dõi.',
  'errors.rateLimited.summary': 'Dịch vụ push đã giới hạn tần suất gửi',
  'errors.rateLimited.action':
    'Chờ một lúc rồi thử lại, và gửi ít thông báo hơn đến cùng một thiết bị.',
  'errors.contentInvalid.summary':
    'Dịch vụ push không chấp nhận nội dung hoặc liên kết',
  'errors.contentInvalid.action':
    'Rút ngắn thông báo và kiểm tra liên kết có mở một trang của ứng dụng này không.',
  'errors.unreachable.summary': 'Không thể kết nối với dịch vụ push',
  'errors.unreachable.action':
    'Kiểm tra máy chủ có truy cập được dịch vụ push của trình duyệt qua HTTPS không. Đặt WEB_PUSH_PROXY_URL nếu cần proxy.',
  'errors.rejected.summary': 'Dịch vụ push không chấp nhận thông báo',
  'errors.rejected.action':
    'Thử lại sau. Nếu vẫn thất bại, đề nghị người nhận tắt rồi bật lại thông báo trình duyệt.',
};

export default viVN;
