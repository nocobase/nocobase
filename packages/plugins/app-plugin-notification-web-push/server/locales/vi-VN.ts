import type { WebPushServerResource } from './en-US.js';

const viVN: WebPushServerResource = {
  testNotification: 'Thông báo thử nghiệm',
  'issues.unconfigured':
    'Chưa đặt khóa riêng VAPID nên không có thông báo đẩy nào được gửi. Hãy tạo khóa trong Cấu hình vận hành › Đẩy trình duyệt, hoặc đặt WEB_PUSH_PRIVATE_KEY, rồi khởi động lại.',
  'summary.privateKey': 'Khóa riêng VAPID',
  'summary.contact': 'Liên hệ',
  'summary.proxy': 'Proxy',
  'settings.title': 'Đẩy trình duyệt',
  'settings.privateKeyEffect':
    'Khóa P-256 cố định. Đổi khóa sẽ khiến mọi trình duyệt phải bật lại thông báo đẩy.',
  'settings.contactEffect':
    'Địa chỉ mailto: hoặc URL https:// mà dịch vụ đẩy có thể dùng để liên hệ bạn.',
  'issues.placeholderContact':
    'Liên hệ đẩy vẫn là example.com. Trong Cấu hình vận hành › Đẩy trình duyệt, hãy đặt địa chỉ mailto: hoặc URL https:// bạn theo dõi.',
};

export default viVN;
