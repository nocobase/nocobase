import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const koKR: OrganizationClientResource = {
  recordAccess: accessLabels['ko-KR'],
  permissions: {
    organization: '조직',
    actions: { read: '부서 및 구성원 보기', manage: '부서 및 구성원 관리' },
  },
  navigation: { organization: '조직', departments: '부서', members: '구성원' },
  actions: {
    loading: '불러오는 중',
    close: '닫기',
    cancel: '취소',
    retry: '다시 시도',
    create: '만들기',
    save: '저장',
    delete: '삭제',
    rename: '이름 변경',
    createRoot: '최상위 부서 만들기',
    createChild: '하위 부서 추가',
  },
  tree: {
    check: '“{{name}}” 선택',
    title: '부서',
    expand: '“{{name}}” 펼치기',
    collapse: '“{{name}}” 접기',
    dropHint: '놓으면 “{{name}}” 부서가 “{{target}}” 아래로 이동합니다.',
    dragHint: '부서를 다른 부서 위로 끌어다 놓으면 그 아래로 이동합니다.',
  },
  departments: {
    title: '부서',
    description:
      '부서 구조를 만듭니다. 구성원의 소속은 구성원 페이지에서 지정합니다.',
    search: '부서 검색',
    empty: {
      title: '조직 구성을 시작하세요',
      description:
        '먼저 최상위 부서를 만드세요. 그런 다음 하위 부서를 추가하고 구성원과 부서장을 지정할 수 있습니다.',
      readOnly:
        '조직이 아직 구성되지 않았습니다. 조직을 관리하는 관리자에게 요청해 주세요.',
    },
    createChild: '하위 부서 추가',
    createChildDescription: '새 부서는 “{{parent}}” 아래에 추가됩니다.',
    rename: '부서 이름 변경',
    deleteTitle: '“{{name}}” 부서를 삭제하시겠습니까?',
    deleteDescription: '부서가 완전히 삭제됩니다.',
  },
  setup: {
    label: '조직 구성',
    members:
      '조직이 아직 구성되지 않았습니다. 부서를 만들면 구성원을 배정할 수 있습니다.',
    action: '부서로 이동',
  },
  details: {
    title: '부서 정보',
    memberCount: '이 부서 {{direct}}명 · 하위 부서 포함 {{total}}명',
    separator: ', ',
    viewMembers: '구성원 보기',
    viewMembersOf: '“{{name}}” 부서의 구성원 보기',
  },
  fields: {
    name: '이름',
    parent: '상위 부서',
    head: '부서장',
    members: '구성원',
    children: '하위 부서',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        '최상위 부서는 조직 전체를 나타내므로 삭제할 수 없습니다.',
      HAS_CHILDREN:
        '하위 부서가 있습니다. 하위 부서를 이동하거나 삭제한 다음 이 부서를 삭제해 주세요.',
      HAS_MEMBERS:
        '소속된 구성원이 있습니다. 구성원 페이지에서 구성원을 제외한 다음 이 부서를 삭제해 주세요.',
      HAS_DELETED_ACCOUNTS:
        '삭제된 계정의 소속 정보가 남아 있어 이 부서를 삭제할 수 없습니다.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: '최상위 부서는 이동할 수 없습니다.',
      INVALID_PARENT:
        '부서를 자신이나 자신의 하위 부서 아래로 이동할 수 없습니다.',
      DEPARTMENT_NAME_TAKEN:
        '이동할 위치에 같은 이름의 하위 부서가 이미 있습니다.',
      SAME_PARENT: '부서가 이미 그 위치에 있습니다.',
    },
  },
  toasts: {
    created: '“{{name}}” 부서를 만들었습니다',
    renamed: '부서 이름을 변경했습니다: {{name}}',
    moved: '“{{name}}” 부서를 “{{parent}}” 아래로 이동했습니다',
    deleted: '“{{name}}” 부서를 삭제했습니다',
    added: '“{{department}}” 부서에 {{added}}명을 추가했습니다',
    addedSkipped:
      '“{{department}}” 부서에 {{added}}명을 추가했습니다. 이미 소속됨: {{skipped}}명',
    departmentsSaved: '“{{name}}” 구성원의 소속 부서를 저장했습니다',
    transferred:
      '{{count}}명의 주 소속 부서를 변경했습니다. 건너뜀: {{skipped}}명',
    versioned: '{{title}} · 조직 버전 {{version}}',
  },
  search: {
    noDepartments: '일치하는 부서가 없습니다',
    empty: '일치하는 부서나 구성원이 없습니다',
    departments: '부서',
    people: '구성원',
    noDepartment: '소속 부서 없음',
  },
  members: {
    title: '구성원',
    description:
      '전체 구성원을 확인하고 구성원별 소속 부서와 주 소속, 부서장을 지정하거나 부서에 구성원을 추가합니다.',
    search: '부서, 이름, 사용자 이름 검색',
    personTitle: '“{{name}}” 구성원의 전체 소속',
    clearPerson: '지우기',
    refreshing:
      '저장 후 목록을 새로 고치는 중입니다. 목록을 다 불러오면 구성원을 선택하고 부서를 변경할 수 있습니다.',
    refreshFailed:
      '저장한 부서 정보를 다시 불러오지 못했습니다. 다시 시도한 다음 변경해 주세요.',
    add: '구성원 추가',
    addTitle: '“{{name}}” 부서에 구성원 추가',
    addDescription:
      '“{{name}}” 부서에 추가할 구성원을 선택하세요. 이미 소속된 구성원은 건너뜁니다.',
    searchPeople: '이름, 사용자 이름, 이메일로 검색',
    people: '구성원',
    chosen: '선택한 구성원',
    unchoose: '선택에서 “{{name}}” 제외',
    noPeople: '일치하는 구성원이 없습니다',
    alreadyMember: '이미 이 부서에 소속됨',
    addSubmit: '추가({{count}})',
    empty: {
      title: '구성원이 없습니다',
      description: '소속된 구성원이 없습니다.',
      readOnly: '이 부서에 소속된 구성원이 없습니다.',
    },
    includeDescendants: '하위 부서 포함',
    headBadge: '부서장',
    total: '총 {{count}}명',
    allPeople: '전체 구성원',
    unassigned: '부서 없음',
    tabs: { all: '전체', own: '이 부서만' },
    scope: '표시 범위',
    searchTitle: '“{{q}}” 검색 결과',
    picked: '{{count}}명 선택됨',
    clearPicked: '선택 해제',
    pick: '“{{name}}” 선택',
    pickPage: '이 페이지의 모든 구성원 선택',
    moreHint:
      '전체 {{total}}명 중 {{count}}명을 표시하고 있습니다. 검색하여 목록을 좁혀 보세요.',
    joinsMain: '{{name}}: 주 소속 부서로 추가',
    joinsOther: '{{name}}: 다른 소속 부서로 추가(주 소속은 그대로 유지)',
  },
  columns: {
    name: '이름',
    username: '사용자 이름',
    actions: '관리',
    mainDepartment: '주 소속',
    otherDepartments: '다른 소속 부서',
  },
  pagination: {
    previous: '이전 페이지',
    next: '다음 페이지',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: '문제가 발생했습니다. 다시 시도해 주세요.',
    AUTHORIZATION_DENIED: '이 기능을 사용할 권한이 없습니다.',
    DEPARTMENT_NOT_FOUND:
      '더 이상 존재하지 않는 부서입니다. 새로 고쳐 최신 부서 목록을 확인해 주세요.',
    ROOT_DEPARTMENT_EXISTS: '조직에 이미 최상위 부서가 있습니다.',
    ROOT_DEPARTMENT_LOCKED: '최상위 부서는 이동하거나 삭제할 수 없습니다.',
    DEPARTMENT_NAME_TAKEN: '같은 상위 부서에 이름이 같은 부서가 이미 있습니다.',
    INVALID_PARENT:
      '부서를 자신이나 자신의 하위 부서 아래로 이동할 수 없습니다.',
    INVALID_DEPARTMENT_NAME: '이름을 1~100자로 입력해 주세요.',
    DEPARTMENT_NOT_EMPTY:
      '구성원과 하위 부서를 모두 제거한 다음 이 부서를 삭제해 주세요.',
    HEAD_POSITION_MISSING: '이 부서에는 부서장을 지정할 수 없습니다.',
    MEMBER_POSITION_MISSING: '이 부서에는 구성원을 추가할 수 없습니다.',
    NOT_A_MEMBER: '더 이상 이 부서에 소속되지 않은 구성원입니다.',
    USER_NOT_FOUND: '선택한 계정이 더 이상 없거나 부서에 추가할 수 없습니다.',
    ORGANIZATION_BUSY:
      '다른 사용자가 조직을 변경하고 있습니다. 잠시 후 다시 시도해 주세요.',
    PRIMARY_REQUIRED: '주 소속 부서를 하나만 선택해 주세요.',
    VALIDATION_FAILED: '조직 규칙에 맞지 않는 변경입니다:',
  },
  changes: {
    after: '저장하면:',
    chooseDepartment: '부서 선택…',
    edit: '소속 변경',
    editFor: '“{{name}}” 구성원의 소속 변경',
    editTitle: '“{{name}}” 구성원의 소속 부서',
    editDescription:
      '{{account}} · 한 줄에 부서 하나씩 선택하고, 그중 하나를 주 소속으로 지정하세요. 제거를 누르면 해당 줄이 삭제됩니다.',
    departmentRow: '부서 {{index}}',
    head: '부서장',
    main: '주 소속',
    remove: '제거',
    removeRow: '부서 {{index}} 제거',
    addRow: '부서 추가',
    noRows:
      '소속 부서가 없습니다. 저장하면 이 구성원이 모든 부서에서 제외됩니다.',
    missingDepartment: '부서를 선택하지 않은 줄이 있습니다.',
    missingMain:
      '주 소속이 지정되지 않았습니다. 주 소속 열에서 하나를 선택해 주세요.',
    nothing: '변경한 내용이 없습니다.',
    batchTitle: '소속 일괄 변경',
    batchDescription: '선택한 {{count}}명의 주 소속을 한 부서로 변경합니다.',
    newMain: '새 주 소속',
    previousMain: '이전 주 소속',
    previous: { end: '제거', keep: '다른 소속 부서로 유지' },
  },
  business: {
    departments: '부서',
    allDepartments: '모든 부서',
    search: '부서 검색',
    expand: '“{{name}}” 펼치기',
    collapse: '“{{name}}” 접기',
    expandAll: '모두 펼치기',
    collapseAll: '모두 접기',
    includeDescendants: '하위 부서 포함',
    clear: '지우기',
    clearSelection: '선택 해제',
    selectedCount: '{{n}}개 선택됨',
    loading: '부서 불러오는 중…',
    empty: '사용할 수 있는 부서가 없습니다',
    noMatches: '일치하는 부서가 없습니다',
    failed: '부서를 불러오지 못했습니다.',
    busy: '조직이 변경되고 있습니다. 다시 시도해 주세요.',
    forbidden: '이 부서에 접근할 권한이 없습니다.',
    signedOut: '부서를 불러오려면 다시 로그인해 주세요.',
    retry: '다시 시도',
    loadMore: '더 보기({{shown}}/{{total}})',
    placeholder: '부서 선택',
    placeholderMultiple: '부서 선택',
    primary: '주 소속',
    revoked: '폐지됨',
    unavailable: '사용할 수 없는 부서',
  },
};

export default koKR;
