import type { HrLocale } from './en-US.js';

const viVN: HrLocale = {
  title: 'Hệ thống nhân sự',
  baseUrl: 'URL của API',
  baseUrlHint: 'Địa chỉ đầy đủ, chẳng hạn https://hr.example.com/api.',
  apiKey: 'Khóa API',
  invalidUrl: 'Nhập địa chỉ đầy đủ bắt đầu bằng https:// hoặc http://.',
  unreachable:
    'Không thể kết nối tới hệ thống nhân sự. Hãy kiểm tra URL của API.',
  denied: 'Hệ thống nhân sự đã từ chối khóa API.',
  failed: 'Hệ thống nhân sự trả về lỗi.',
  invalidData: 'Hệ thống nhân sự trả về dữ liệu có định dạng không xác định.',
};

export default viVN;
