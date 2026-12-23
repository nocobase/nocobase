import directory from '../../shared/directory-locales/zh-TW.js';
import type { DepartmentServerResource } from './en-US.js';

const zhTW: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: '找不到記錄。',
    REFERENCED_RESOURCE_NOT_FOUND: '參照的記錄不存在。',
    INVALID_INPUT: '請檢查提交的欄位。',
    DEPARTMENT_NAME_TAKEN: '同一上級部門下已有相同名稱的部門。',
    DEPARTMENT_NAME_INVALID: '部門名稱不能包含「/」。',
    DEPARTMENT_HAS_CHILDREN: '請先移動或刪除下級部門。',
    DEPARTMENT_PARENT_INVALID: '不能將本部門或其下級部門設為上級部門。',
    ASSIGNMENT_DUPLICATED: '此人已在這個部門。',
    PRIMARY_DEPARTMENT_REQUIRED: '必須且只能有一個主要部門。',
    JOB_TITLE_NAME_TAKEN: '已有相同名稱的職位。',
    JOB_TITLE_DISABLED: '請選擇已啟用的職位。',
    JOB_TITLE_IN_USE: '此職位曾被使用，只能停用。',
    USER_NOT_ELIGIBLE: '此帳號無法加入部門。',
    MEMBER_DISPOSITION_REQUIRED: '請為每位成員選擇去向。',
    MEMBERS_CHANGED: '成員已變更，請重新整理後再繼續。',
    REPORTING_CYCLE: '這項變更會導致匯報關係形成循環。',
    BODY_TOO_LARGE: '請求超過 4 MB。',
    LOCK_TIMEOUT: '其他人正在變更部門，請稍後再試。',
    TOO_MANY_DEPARTMENT_OPTIONS:
      '符合的部門超過 2,000 個，請縮小搜尋範圍後重試。',
  },
};

export default zhTW;
