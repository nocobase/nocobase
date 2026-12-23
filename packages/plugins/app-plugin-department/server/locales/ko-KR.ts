import directory from '../../shared/directory-locales/ko-KR.js';
import type { DepartmentServerResource } from './en-US.js';

const koKR: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: '레코드를 찾을 수 없습니다.',
    REFERENCED_RESOURCE_NOT_FOUND: '참조하는 레코드가 없습니다.',
    INVALID_INPUT: '입력한 값을 확인해 주세요.',
    DEPARTMENT_NAME_TAKEN: '같은 상위 부서에 이름이 같은 부서가 이미 있습니다.',
    DEPARTMENT_NAME_INVALID: '부서 이름에는 “/”를 사용할 수 없습니다.',
    DEPARTMENT_HAS_CHILDREN: '먼저 하위 부서를 이동하거나 삭제해 주세요.',
    DEPARTMENT_PARENT_INVALID:
      '이 부서나 하위 부서는 상위 부서로 지정할 수 없습니다.',
    ASSIGNMENT_DUPLICATED: '이미 이 부서에 소속된 구성원입니다.',
    PRIMARY_DEPARTMENT_REQUIRED: '주 소속 부서를 하나만 선택해 주세요.',
    JOB_TITLE_NAME_TAKEN: '이미 있는 직책입니다.',
    JOB_TITLE_DISABLED: '활성 상태인 직책을 선택해 주세요.',
    JOB_TITLE_IN_USE: '이미 사용된 직책은 비활성화만 할 수 있습니다.',
    USER_NOT_ELIGIBLE: '부서에 추가할 수 없는 계정입니다.',
    MEMBER_DISPOSITION_REQUIRED: '모든 구성원이 이동할 부서를 선택해 주세요.',
    MEMBERS_CHANGED:
      '부서 구성원이 변경되었습니다. 새로 고친 후 계속해 주세요.',
    REPORTING_CYCLE: '이렇게 변경하면 보고 관계가 순환됩니다.',
    BODY_TOO_LARGE: '요청 크기가 4 MB를 초과했습니다.',
    LOCK_TIMEOUT:
      '다른 사용자가 부서를 변경하고 있습니다. 잠시 후 다시 시도해 주세요.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      '검색된 부서가 2,000개를 넘습니다. 검색 범위를 좁혀 다시 시도해 주세요.',
  },
};

export default koKR;
