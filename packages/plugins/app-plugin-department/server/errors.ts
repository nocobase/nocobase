import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import type { ErrorHandler } from 'hono';
const messages: Record<string, [string, string]> = {
  NOT_FOUND: ['The record was not found.', '找不到记录。'],
  REFERENCED_RESOURCE_NOT_FOUND: [
    'A referenced record is missing.',
    '引用的记录不存在。',
  ],
  INVALID_INPUT: ['Check the submitted fields.', '请检查提交的字段。'],
  DEPARTMENT_NAME_TAKEN: [
    'A sibling department already has this name.',
    '同一上级下已有同名部门。',
  ],
  DEPARTMENT_NAME_INVALID: [
    'Enter a department name without slashes.',
    '部门名称不能包含「/」。',
  ],
  DEPARTMENT_HAS_CHILDREN: [
    'Move or delete the subdepartments first.',
    '先移走或删除下级部门。',
  ],
  DEPARTMENT_PARENT_INVALID: [
    'A department cannot report to itself or a descendant.',
    '不能把上级设为本部门或下级部门。',
  ],
  ASSIGNMENT_DUPLICATED: [
    'This person already belongs to this department.',
    '此人已在该部门。',
  ],
  PRIMARY_DEPARTMENT_REQUIRED: [
    'Choose exactly one primary department.',
    '需要且只能有一个主部门。',
  ],
  JOB_TITLE_NAME_TAKEN: ['This job title already exists.', '已有同名职位。'],
  JOB_TITLE_DISABLED: ['Choose an enabled job title.', '不能选择停用的职位。'],
  JOB_TITLE_IN_USE: [
    'This job title has been used. You can only disable it.',
    '职位已被使用过，只能停用。',
  ],
  USER_NOT_ELIGIBLE: [
    'This account cannot join a department.',
    '该账号不能加入部门。',
  ],
  MEMBER_DISPOSITION_REQUIRED: [
    'Choose a destination for each member.',
    '请为所有成员选择去向。',
  ],
  MEMBERS_CHANGED: [
    'The members changed. Refresh before continuing.',
    '成员已变更，请刷新后重试。',
  ],
  REPORTING_CYCLE: [
    'This change would create a reporting loop.',
    '此次修改会形成循环汇报。',
  ],
  BODY_TOO_LARGE: ['The request exceeds 4 MB.', '请求超过 4 MB。'],
  LOCK_TIMEOUT: [
    'Someone else is changing departments. Try again shortly.',
    '其他人正在修改部门，请稍后重试。',
  ],
};
export const handleError: ErrorHandler = (error, context) => {
  if (
    error instanceof ApiError &&
    error.domain === 'department' &&
    messages[error.reason]
  ) {
    const zh = context.req
      .header('accept-language')
      ?.toLowerCase()
      .startsWith('zh');
    const text = messages[error.reason];
    const chain = error.metadata?.chain;
    const message =
      text[zh ? 1 : 0] + (Array.isArray(chain) ? ' ' + chain.join(' → ') : '');
    return apiErrorHandler(
      new ApiError({
        reason: error.reason,
        status: error.status,
        httpStatus: error.code,
        domain: error.domain,
        message: text[0],
        metadata: error.metadata,
        localizedMessage: { locale: zh ? 'zh-CN' : 'en-US', message },
      }),
      context,
    );
  }
  return apiErrorHandler(error, context);
};
