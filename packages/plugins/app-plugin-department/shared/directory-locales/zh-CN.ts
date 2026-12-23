import type { DirectoryResource } from './en-US.js';

const zhCN: DirectoryResource = {
  Departments: '部门',
  Read: '查看',
  Manage: '管理',

  recordAccess: {
    myDepartment: '本部门',
    myDepartmentHint: '所属部门是本人任职的任一部门的记录。',
    myDepartmentAndBelow: '本部门及以下',
    myDepartmentAndBelowHint:
      '所属部门是本人任职的任一部门或其下级部门的记录。',
  },
  userScopes: {
    members: '部门成员',
    leaders: '部门负责人',
    subjectLeaders: '参照人主部门负责人',
    subjectSuperiors: '参照人的第 N 级上级',
  },
  choose: '选择部门',
  noDepartmentOptions: '没有找到部门',
  missing: '部门不存在（{{id}}）',
  loadError: '部门加载失败。',
  below: '包含下级部门',
  level: '级数',
  direct: '优先使用直属上级',
};

export default zhCN;
