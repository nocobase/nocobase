import type { DirectoryResource } from './en-US.js';

const viVN: DirectoryResource = {
  Departments: 'Phòng ban',
  Read: 'Xem',
  Manage: 'Quản lý',
  recordAccess: {
    myDepartment: 'Phòng ban của tôi',
    myDepartmentHint: 'Các bản ghi được giao cho bất kỳ phòng ban nào của bạn.',
    myDepartmentAndBelow: 'Phòng ban của tôi và các phòng ban cấp dưới',
    myDepartmentAndBelowHint:
      'Các bản ghi được giao cho bất kỳ phòng ban nào của bạn hoặc các phòng ban cấp dưới tương ứng.',
  },
  userScopes: {
    members: 'Thành viên phòng ban',
    leaders: 'Trưởng phòng ban',
    subjectLeaders: 'Người phụ trách phòng ban chính của người tham chiếu',
    subjectSuperiors: 'Cấp trên của người tham chiếu',
  },
  choose: 'Chọn phòng ban',
  noDepartmentOptions: 'Không tìm thấy phòng ban',
  missing: 'Phòng ban không tồn tại ({{id}})',
  loadError: 'Không thể tải phòng ban.',
  below: 'Bao gồm phòng ban cấp dưới',
  level: 'Cấp',
  direct: 'Ưu tiên cấp trên trực tiếp',
};

export default viVN;
