import type { DirectoryResource } from './en-US.js';

const jaJP: DirectoryResource = {
  Departments: '部署',
  Read: '表示',
  Manage: '管理',
  recordAccess: {
    myDepartment: '自分の部署',
    myDepartmentHint: '自分が所属する部署のレコード。',
    myDepartmentAndBelow: '自分の部署と下位部署',
    myDepartmentAndBelowHint: '自分が所属する部署と、その下位部署のレコード。',
  },
  userScopes: {
    members: '部署のメンバー',
    leaders: '部署の責任者',
    subjectLeaders: '基準となるユーザーの主所属部署の責任者',
    subjectSuperiors: '基準となるユーザーの上司',
  },
  choose: '部署を選択',
  noDepartmentOptions: '部署が見つかりません',
  missing: '存在しない部署（{{id}}）',
  loadError: '部署を読み込めませんでした。',
  below: '下位部署を含める',
  level: '階層',
  direct: '直属の上司を優先',
};

export default jaJP;
