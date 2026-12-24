import type { LocaleResource } from '@nocobase/i18n';

import directory from '../../shared/directory-locales/en-US.js';

const own = {
  errors: {
    NOT_FOUND: 'The record was not found.',
    REFERENCED_RESOURCE_NOT_FOUND: 'A referenced record is missing.',
    INVALID_INPUT: 'Check the submitted fields.',
    DEPARTMENT_NAME_TAKEN: 'A sibling department already has this name.',
    DEPARTMENT_NAME_INVALID: 'Enter a department name without slashes.',
    DEPARTMENT_HAS_CHILDREN: 'Move or delete the subdepartments first.',
    DEPARTMENT_PARENT_INVALID:
      'A department cannot report to itself or a descendant.',
    ASSIGNMENT_DUPLICATED: 'This person already belongs to this department.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Choose exactly one primary department.',
    JOB_TITLE_NAME_TAKEN: 'This job title already exists.',
    JOB_TITLE_DISABLED: 'Choose an enabled job title.',
    JOB_TITLE_IN_USE: 'This job title has been used. You can only disable it.',
    USER_NOT_ELIGIBLE: 'This account cannot join a department.',
    MEMBER_DISPOSITION_REQUIRED: 'Choose a destination for each member.',
    MEMBERS_CHANGED: 'The members changed. Refresh before continuing.',
    REPORTING_CYCLE: 'This change would create a reporting loop.',
    BODY_TOO_LARGE: 'The request exceeds 4 MB.',
    LOCK_TIMEOUT: 'Someone else is changing departments. Try again shortly.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'More than 2,000 departments match. Narrow your search and try again.',
  },
};

const enUS: typeof own & typeof directory = { ...directory, ...own };

export type DepartmentServerResource = LocaleResource<typeof enUS>;

export default enUS;
