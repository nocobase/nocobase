import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Đĩa cục bộ',
      description:
        'Một thư mục trên máy chủ. Nếu có nhiều máy chủ, thư mục này phải được dùng chung giữa chúng.',
      hint: 'Tệp được lưu trong storage/uploads/{{name}}.',
    },
    s3: {
      label: 'Lưu trữ tương thích S3',
      description:
        'Amazon S3, MinIO, Cloudflare R2 và các dịch vụ tương thích khác.',
      iamRole: 'Vai trò IAM của máy chủ (thông tin xác thực mặc định)',
      credentialsHelp:
        'Chọn vai trò IAM nếu máy chủ đã được gán vai trò, chẳng hạn trên AWS EC2 hoặc EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Dịch vụ lưu trữ đối tượng của Alibaba Cloud.',
      ramRole: 'Vai trò RAM của máy chủ ECS',
    },
    units: { ms: 'ms' },
    fields: {
      accessKeys: 'Khóa truy cập',
      bucket: 'Bucket',
      accessKeyId: 'ID khóa truy cập',
      supportsACL: 'Đặt quyền truy cập cho từng tệp (ACL)',
      supportsACLHelp: 'Tắt nếu bucket hoặc dịch vụ không chấp nhận ACL.',
      url: 'Địa chỉ công khai',
      urlHelp:
        'Nơi máy chủ web cung cấp thư mục này. Nếu để trống, tệp được tải xuống qua ứng dụng.',
      region: 'Khu vực',
      regionHelp:
        'Dịch vụ tương thích không có khu vực thường dùng us-east-1 hoặc auto.',
      endpoint: 'Điểm cuối',
      endpointHelp:
        'Chỉ dành cho dịch vụ tương thích. Để trống khi dùng Amazon S3.',
      secretAccessKey: 'Khóa truy cập bí mật',
      cdnUrl: 'Địa chỉ tải xuống công khai',
      cdnUrlHelp:
        'CDN hoặc tên miền đặt trước bucket, dùng cho liên kết đến tệp công khai.',
      forcePathStyle: 'Địa chỉ dạng đường dẫn',
      forcePathStyleHelp:
        'Tắt: https://bucket.s3.example.com/file. Bật: https://s3.example.com/bucket/file (thường cần cho MinIO).',
      encryption: 'Mã hóa phía máy chủ',
      encryptionHelp: 'Phương thức mà kho lưu trữ dùng để mã hóa tệp mới.',
      credentials: 'Thông tin xác thực',
      accessKeySecret: 'Mã bí mật của khóa truy cập',
      roleName: 'Tên vai trò',
      roleNameHelp:
        'Nếu để trống, hệ thống tự tìm vai trò được gán cho máy chủ.',
      domain: 'Tên miền tùy chỉnh',
      domainHelp: 'Tên miền HTTPS được gắn với bucket.',
      internal: 'Dùng mạng nội bộ',
      internalHelp:
        'Chỉ dành cho máy chủ trong cùng khu vực của Alibaba Cloud.',
      timeout: 'Thời gian chờ yêu cầu',
    },
    errors: {
      ossRegion: 'Dùng dạng oss-<region>.',
      httpsOrigin: 'Nhập địa chỉ https không có đường dẫn.',
      publicAddress:
        'Nhập địa chỉ http hoặc https không có tên người dùng và mật khẩu, hoặc đường dẫn bắt đầu bằng /.',
      webAddress:
        'Nhập địa chỉ http hoặc https không có tên người dùng và mật khẩu.',
    },
  },
  disk: {
    visibility: 'Mức hiển thị',
    private: 'Riêng tư: cần có quyền để tải xuống',
    public: 'Công khai: bất kỳ ai có liên kết đều tải xuống được',
    maxFileSize: 'Kích thước tệp tối đa',
    megabytes: 'MB',
  },
  errors: {
    required: 'Nhập một giá trị.',
    type: 'Giá trị này không hợp lệ.',
    option: 'Chọn một trong các tùy chọn.',
    min: 'Nhập giá trị từ {{min}} trở lên.',
    max: 'Nhập giá trị từ {{max}} trở xuống.',
    immutable: 'Không thể thay đổi mục này sau khi đĩa được tạo.',
    addressChanged: 'Địa chỉ đã thay đổi. Vui lòng nhập lại giá trị này.',
    deployment:
      'Giá trị này do cấu hình triển khai đặt nên chỉ có thể thay đổi ở đó.',
    builtin:
      'Kho lưu trữ này được tích hợp sẵn nên chỉ có thể thay đổi kích thước tệp tối đa.',
  },
};

export default viVN;
