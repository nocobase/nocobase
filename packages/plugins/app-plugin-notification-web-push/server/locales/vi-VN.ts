import type { WebPushServerResource } from './en-US.js';

const viVN: WebPushServerResource = {
  testNotification: 'Thông báo thử nghiệm',
  'issues.unconfigured':
    'Chưa đặt khóa riêng VAPID nên không có thông báo đẩy nào được gửi. Hãy đặt WEB_PUSH_PRIVATE_KEY (push.privateKey) thành một khóa cố định rồi khởi động lại.',
  'issues.placeholderContact':
    'Liên hệ push vẫn là example.com. Hãy đặt WEB_PUSH_CONTACT (push.contact) thành địa chỉ mailto: hoặc URL https:// mà bạn theo dõi.',
};

export default viVN;
