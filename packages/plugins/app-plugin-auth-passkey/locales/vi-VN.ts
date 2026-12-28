import type { PasskeyServerLocaleResource } from './en-US.js';

const viVN: PasskeyServerLocaleResource = {
  type: 'Khóa truy cập',
  signIn: 'Đăng nhập bằng khóa truy cập',
  fields: {
    rpName: 'Tên trình duyệt hiển thị',
    rpNameHint:
      'Tên mọi người thấy khi thêm hoặc dùng khóa truy cập. Nếu để trống, dùng tên ứng dụng.',
    rpID: 'Tên miền',
    rpIDHint:
      'Tên miền của khóa truy cập, chẳng hạn example.com. Nếu để trống, dùng tên miền của địa chỉ công khai. Thay đổi giá trị này khiến mọi khóa truy cập đã thêm không dùng được nữa.',
    origin: 'Địa chỉ đăng nhập',
    originHint:
      'Địa chỉ mở ứng dụng, chẳng hạn https://app.example.com. Nếu để trống, dùng địa chỉ công khai. Khóa truy cập cần HTTPS, trừ localhost.',
  },
  problems: {
    rpID: '{{label}} phải là tên miền như example.com, không có https:// hoặc cổng.',
    origin:
      '{{label}} phải là địa chỉ https không có đường dẫn, chẳng hạn https://app.example.com. http chỉ dùng được trên localhost.',
  },
};

export default viVN;
