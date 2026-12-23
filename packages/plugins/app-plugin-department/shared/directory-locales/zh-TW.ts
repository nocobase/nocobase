import type { DirectoryResource } from './en-US.js';

const zhTW: DirectoryResource = {
  Departments: '部門',
  Read: '檢視',
  Manage: '管理',
  recordAccess: {
    myDepartment: '本部門',
    myDepartmentHint: '所屬部門為本人任職的任一部門的記錄。',
    myDepartmentAndBelow: '本部門及下級部門',
    myDepartmentAndBelowHint:
      '所屬部門為本人任職的任一部門或其下級部門的記錄。',
  },
  userScopes: {
    members: '部門成員',
    leaders: '部門負責人',
    subjectLeaders: '參照人主要部門的負責人',
    subjectSuperiors: '參照人的上級',
  },
  choose: '選擇部門',
  noDepartmentOptions: '找不到部門',
  missing: '部門不存在（{{id}}）',
  loadError: '無法載入部門。',
  below: '包含下級部門',
  level: '層級',
  direct: '優先使用直屬上級',
};

export default zhTW;
