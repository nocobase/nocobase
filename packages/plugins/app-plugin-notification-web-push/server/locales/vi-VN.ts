import type { WebPushServerResource } from './en-US.js';

const viVN: WebPushServerResource = {
  testNotification: 'Thông báo thử nghiệm',
  'issues.runtimeLink': 'Cấu hình vận hành › Đẩy trình duyệt',
  'issues.unconfigured':
    'Chưa đặt khóa riêng VAPID nên không có thông báo đẩy nào được gửi. Hãy tạo khóa trong {{link}}, hoặc đặt WEB_PUSH_PRIVATE_KEY rồi khởi động lại.',
  'summary.privateKey': 'Khóa riêng VAPID',
  'summary.contact': 'Liên hệ',
  'summary.proxy': 'Proxy',
  'settings.title': 'Đẩy trình duyệt',
  'issues.placeholderContact':
    'Liên hệ đẩy vẫn là example.com. Trong {{link}}, hãy đặt địa chỉ mailto: hoặc URL https:// bạn theo dõi.',
};

export default viVN;
