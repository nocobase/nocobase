import directory from '../../shared/directory-locales/zh-CN.js';
import type { DepartmentServerResource } from './en-US.js';

const zhCN: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: '找不到记录。',
    REFERENCED_RESOURCE_NOT_FOUND: '引用的记录不存在。',
    INVALID_INPUT: '请检查提交的字段。',
    DEPARTMENT_NAME_TAKEN: '同一上级下已有同名部门。',
    DEPARTMENT_NAME_INVALID: '部门名称不能包含「/」。',
    DEPARTMENT_HAS_CHILDREN: '请先移走或删除下级部门。',
    DEPARTMENT_PARENT_INVALID: '不能把上级设为本部门或下级部门。',
    ASSIGNMENT_DUPLICATED: '此人已在该部门。',
    PRIMARY_DEPARTMENT_REQUIRED: '需要且只能有一个主部门。',
    JOB_TITLE_NAME_TAKEN: '已有同名职位。',
    JOB_TITLE_DISABLED: '不能选择停用的职位。',
    JOB_TITLE_IN_USE: '职位已被使用过，只能停用。',
    USER_NOT_ELIGIBLE: '该账号不能加入部门。',
    MEMBER_DISPOSITION_REQUIRED: '请为所有成员选择去向。',
    MEMBERS_CHANGED: '成员已变更，请刷新后重试。',
    REPORTING_CYCLE: '此次修改会形成循环汇报。',
    BODY_TOO_LARGE: '请求超过 4 MB。',
    LOCK_TIMEOUT: '其他人正在修改部门，请稍后重试。',
    TOO_MANY_DEPARTMENT_OPTIONS:
      '匹配的部门超过 2,000 个，请缩小搜索范围后重试。',
  },
};

export default zhCN;
