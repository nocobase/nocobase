import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Đã đăng ký: {{total}} · Đang bật: {{active}}',
  'push.active': 'Đang bật',
  'push.paused': 'Đã tạm dừng',
  'push.pause': 'Tạm dừng',
  'push.resume': 'Tiếp tục',
  'push.title': 'Thiết bị nhận thông báo đẩy',
  'push.name': 'Tên thiết bị',
  'push.empty': 'Chưa có thiết bị nào được đăng ký',
  'push.unavailable':
    'Chưa cấu hình thông báo đẩy. Hãy nhờ quản trị viên cấu hình VAPID và khóa mã hóa dữ liệu bí mật.',
  'push.current': 'Thiết bị này',
  'push.more': 'Thao tác với thiết bị',
  'push.remove': 'Gỡ bỏ',
  'push.removeTitle': 'Gỡ bỏ thiết bị “{{name}}”?',
  'push.removeHint':
    'Thiết bị này sẽ ngừng nhận thông báo đẩy. Bạn có thể đăng ký lại từ thiết bị đó.',
  'push.cancel': 'Hủy',
  'push.saved': 'Đã lưu cài đặt thiết bị',
  'push.saving': 'Đang lưu cài đặt thiết bị',
  'push.testSent': 'Dịch vụ push đã chấp nhận thông báo thử',
  'push.invalid':
    'Trình duyệt trả về thông tin đăng ký không hợp lệ. Hãy thử đăng ký lại.',
  'push.endpoint': 'Máy chủ không hỗ trợ dịch vụ push của trình duyệt này.',
  'push.owned':
    'Đăng ký của trình duyệt này thuộc một tài khoản khác. Hãy xóa đăng ký ở tài khoản đó trước khi đăng ký lại.',
  'push.browserFailed':
    'Trình duyệt không thể tạo đăng ký push. Hãy kiểm tra cài đặt thông báo và kết nối của trình duyệt.',
  'push.expired':
    'Đăng ký của thiết bị đã hết hạn hoặc đã bị xóa. Hãy đăng ký lại trên thiết bị đó.',
  'push.testPaused':
    'Hãy bật lại push trên thiết bị này trước khi gửi thông báo thử.',
  'push.testLimited': 'Chờ 30 giây giữa các lần gửi thông báo thử.',
  'push.testNetwork':
    'Máy chủ không thể kết nối với dịch vụ push. Hãy nhờ quản trị viên kiểm tra mạng và proxy Web Push.',
  'push.testGatewayAuth':
    'Dịch vụ push đã từ chối thông tin xác thực của máy chủ. Hãy nhờ quản trị viên kiểm tra khóa VAPID.',
  'push.testGatewayLimited':
    'Dịch vụ push đang giới hạn yêu cầu. Hãy thử lại sau.',
  'push.testGateway':
    'Dịch vụ push không thể chấp nhận thông báo thử. Hãy thử lại sau.',
  'push.deviceLimit':
    'Bạn đã đạt số thiết bị tối đa. Hãy gỡ một thiết bị không còn dùng rồi thử lại.',
  'push.failed': 'Không thể cập nhật thông báo đẩy. Hãy thử lại.',
  'push.loadingFailed': 'Không thể tải thiết bị. Hãy thử lại.',
  'push.retry': 'Thử lại',
  'push.description':
    'Bật thông báo đẩy riêng trên từng thiết bị cần nhận. Sau khi bật, bạn vẫn nhận được thông báo khi ứng dụng đã đóng.',
  'push.subscribe': 'Bật thông báo đẩy trên thiết bị này',
  'push.test': 'Gửi thử',
  'push.emptyHint':
    'Bật thiết bị này ở trên, hoặc mở trang này trên thiết bị khác để bật ở đó.',
  'push.nameHint': 'Để trống tên sẽ dùng tên trình duyệt và hệ điều hành.',
  'push.subscribed': 'Đã bật thông báo đẩy trên thiết bị này',
  'push.removed': 'Đã gỡ bỏ thiết bị',
  'push.subscribedAt': 'Đăng ký ngày {{date}}',
  'push.emptyBlocked':
    'Sau khi cho phép thông báo, bạn có thể bật thông báo đẩy trên thiết bị này.',
  'push.recheck': 'Kiểm tra lại',
  'push.blocked.unconfigured.title': 'Chưa cấu hình thông báo đẩy',
  'push.blocked.unconfigured.hint':
    'Hãy nhờ quản trị viên cấu hình kênh thông báo đẩy trình duyệt (VAPID và khóa mã hóa dữ liệu bí mật) trong config.yml.',
  'push.blocked.unsupported.title':
    'Trình duyệt này không nhận được thông báo đẩy',
  'push.blocked.unsupported.hint':
    'Thông báo đẩy cần HTTPS và trình duyệt hỗ trợ Web Push. Hãy mở trang này qua HTTPS trên trình duyệt mới.',
  'push.blocked.ios.title': 'Hãy thêm ứng dụng vào Màn hình chính trước',
  'push.blocked.ios.hint':
    'Trên iPhone hoặc iPad (iOS 16.4 trở lên), mở menu Chia sẻ của Safari, chọn Thêm vào Màn hình chính, rồi mở ứng dụng từ biểu tượng và bật thông báo đẩy.',
  'push.blocked.denied.title': 'Trình duyệt này đang chặn thông báo',
  'push.blocked.denied.hint':
    'Cho phép thông báo trong cài đặt trang web của trình duyệt rồi tải lại trang. Trên iPhone hoặc iPad, hãy thêm ứng dụng vào Màn hình chính và mở từ đó trước.',
  'push.status.unavailable': 'Không khả dụng',
  'push.status.unavailableDetail': 'Quản trị viên chưa cấu hình thông báo đẩy',
  'push.status.denied': 'Trình duyệt này đang chặn thông báo',
  'push.status.unsupported': 'Trình duyệt này không hỗ trợ thông báo đẩy',
  'push.status.otherDevices':
    'Không ảnh hưởng đến các thiết bị khác đã bật push',
  'push.status.active': 'Thiết bị đang bật: {{n}}',
  'push.status.none': 'Chưa có thiết bị nào bật',
  'push.status.thisDevice': 'Bao gồm thiết bị này',
  'push.status.notThisDevice': 'Chưa bật trên thiết bị này',
  'push.status.notOnThisBrowser': 'Không nhận trên trình duyệt này',
  'channelType.title': 'Thông báo đẩy trình duyệt',
  'channelType.testHint':
    'Gửi thông báo thử đến các trình duyệt bạn đã bật thông báo đẩy. Hãy bật trước trong Cài đặt cá nhân › Thông báo.',
};

export default viVN;
