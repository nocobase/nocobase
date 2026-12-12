import type { WebPushServerResource } from './en-US.js';

const viVN: WebPushServerResource = {
  testNotification: 'Thông báo thử nghiệm',
  'issues.unconfigured':
    'Chưa đặt khóa riêng VAPID nên không có thông báo đẩy nào được gửi. Hãy đặt WEB_PUSH_PRIVATE_KEY (push.privateKey) thành một khóa cố định rồi khởi động lại.',
  'issues.keyStore':
    'Kho bí mật chưa sẵn sàng nên không thể lưu hoặc đọc đăng ký trình duyệt. Hãy đặt SECRETS_KEYS (secrets.keys) rồi khởi động lại.',
  'summary.privateKey': 'Khóa riêng VAPID',
  'summary.keyStore': 'Mã hóa đăng ký',
  'summary.contact': 'Liên hệ',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'Liên hệ push vẫn là example.com. Hãy đặt WEB_PUSH_CONTACT (push.contact) thành địa chỉ mailto: hoặc URL https:// mà bạn theo dõi.',
};

export default viVN;
