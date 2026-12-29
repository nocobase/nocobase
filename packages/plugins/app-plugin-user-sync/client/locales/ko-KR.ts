import type { UserSyncClientLocale } from './en-US.js';

const koKR: UserSyncClientLocale = {
  title: '사용자 동기화',
  description: '외부 디렉터리에서 사용자와 부서를 동기화합니다.',
  permission: {
    title: '사용자 동기화',
    manage: '사용자 동기화 관리',
    manageDescription: '계정을 만들고 연결하며 모든 부서를 변경할 수 있습니다.',
  },
  sources: {
    add: '소스 추가',
    list: '동기화 소스',
    total: '총 {{count}}개',
    columns: {
      name: '소스',
      type: '소스 유형',
      mode: '연결 방식',
      scope: '동기화 대상',
      result: '결과',
      lastRun: '마지막 동기화',
    },
    never: '동기화한 적 없음',
    syncing: '동기화 중',
    writing: '이 소스를 동기화하는 중입니다. 완료된 후 다시 시도하세요.',
    moreOf: '{{name}} 작업',
    readOnly:
      '이 애플리케이션은 설정을 저장할 수 없으므로 여기에서 소스를 추가, 편집, 삭제할 수 없습니다.',
    readOnlyShort: '이 애플리케이션은 설정을 저장할 수 없습니다.',
    emptyTitle: '아직 동기화 소스가 없습니다',
    emptyDescription:
      '소스를 추가하면 해당 사용자와 부서를 동기화할 수 있습니다.',
  },
  empty: {
    title: '사용할 수 있는 동기화 소스가 없습니다',
    description:
      '먼저 LDAP 플러그인과 같이 사용자 동기화를 지원하는 플러그인을 활성화하세요.',
    plugins: '플러그인으로 이동',
    docs: '문서 보기',
  },
  mode: {
    authenticator: '기존 인증 방법 연결',
    authenticatorHint:
      '"인증"의 연결 설정을 사용합니다. 동기화된 사용자는 이 인증 방법으로 로그인할 수 있습니다.',
    standalone: '별도 설정',
    standaloneHint:
      '전용 연결 설정을 사용합니다. 사용자와 부서만 동기화하며 인증 방법과 연결되지 않습니다.',
    recommended: '권장',
    linkedTo: '인증 방법 연결 - {{name}}',
  },
  scope: {
    both: '사용자 및 부서',
    users: '사용자만',
    departments: '부서만',
  },
  result: {
    success: '성공',
    partial: '부분 성공',
    failed: '실패',
  },
  problem: {
    of: '{{name}}의 문제',
    pluginDisabled: '동기화 소스 플러그인이 활성화되지 않았습니다',
    authenticatorMissing: '인증 방법이 제거되었습니다',
    parentMissing: '상위 부서가 삭제되었습니다. 설정에서 다시 선택하세요.',
    departmentPluginOff:
      '부서 플러그인이 활성화되지 않았습니다. 설정에서 "부서 동기화"를 끌 수 있습니다.',
    departmentPluginOffOnly: '부서 플러그인이 활성화되지 않았습니다',
  },
  form: {
    addTitle: '동기화 소스 추가',
    editTitle: '동기화 소스 편집',
    connection: '소스 및 연결',
    scope: '동기화 범위',
    name: '소스 이름',
    type: '소스 유형',
    typeFixed: '소스를 추가한 후에는 소스 유형을 변경할 수 없습니다.',
    mode: '연결 방식',
    authenticator: '인증 방법',
    choose: '선택하세요',
    chooseAuthenticator: '인증 방법 선택',
    disabledOption: '{{label}} (비활성화됨)',
    manageAuthenticator: '"인증"에서 연결 관리',
    goToAuth: '인증으로 이동',
    noAuthenticator:
      '사용할 수 있는 인증 방법이 없습니다. "인증"에서 추가한 후 다시 돌아오세요.',
    identityLocked: '이미 데이터가 기록되어 변경할 수 없습니다.',
    secretKept: '설정되어 있습니다. 비워 두면 유지됩니다.',
    secretDefault:
      '인증 방법에 값이 있지만 표시할 수 없습니다. 여기에 입력하세요.',
    onePerLine: '한 줄에 하나씩 입력하세요.',
    connectionFormFailed: '연결 양식을 불러올 수 없습니다.',
    users: '사용자 동기화',
    linkByUsername: '사용자 이름으로 연결',
    linkByUsernameHint:
      '사용자 이름과 이름이 모두 일치하면 기존 계정을 자동으로 연결합니다. 그렇지 않으면 동기화 전에 확인합니다.',
    linkByEmail: '이메일로 연결',
    linkByEmailHint:
      '이메일과 이름이 모두 일치하면 기존 계정을 자동으로 연결합니다. 그렇지 않으면 동기화 전에 확인합니다.',
    createAccounts: '새 사용자의 계정 만들기',
    createAccountsHint: '끄면 기존 계정만 업데이트합니다.',
    createAccountsLocked:
      '두 연결 방식이 모두 꺼져 있으면 켜진 상태로 유지됩니다.',
    departments: '부서 동기화',
    departmentsUnavailable:
      '부서 플러그인이 활성화되지 않아 부서를 동기화할 수 없습니다.',
    parent: '상위 부서',
    parentHint: '지정하지 않으면 동기화된 부서는 최상위에 배치됩니다.',
    createDepartment: '부서 만들기',
    createDepartmentHint:
      '켜면 첫 동기화 때 상위 부서 아래에 이 부서를 만들고 소스의 부서를 그 아래에 배치합니다.',
    createDepartmentNeedsParent: '먼저 상위 부서를 선택하세요.',
    departmentName: '부서 이름',
    save: '저장',
    saving: '저장 중',
    saved: '"{{name}}"을(를) 저장했습니다',
    added: '"{{name}}"을(를) 추가했습니다',
    loadFailed: '설정을 불러올 수 없습니다.',
    pluginDisabled:
      '동기화 소스 플러그인이 활성화되지 않아 설정을 보거나 변경할 수 없습니다. 활성화하면 기존 설정이 다시 적용됩니다.',
  },
  test: {
    action: '연결 테스트',
    running: '테스트 중',
    succeeded: '연결에 성공했습니다',
  },
  parent: {
    title: '상위 부서 선택',
    choose: '상위 부서 선택',
    clear: '상위 부서 지우기',
    missing: '삭제된 부서',
    search: '부서 검색',
    noMatch: '일치하는 부서가 없습니다',
    empty: '아직 부서가 없습니다',
    failed: '부서를 불러올 수 없습니다.',
    expand: '{{name}} 펼치기',
    collapse: '{{name}} 접기',
    syncedBySource:
      '이 소스가 동기화하는 부서이므로 상위 부서로 선택할 수 없습니다.',
  },
  validation: {
    required: '{{label}}을(를) 입력하세요.',
    nothingToSync: '"사용자 동기화" 또는 "부서 동기화"를 켜세요.',
  },
  delete: {
    title: '"{{name}}"을(를) 삭제할까요?',
    description:
      '설정과 연결 정보만 삭제됩니다. 동기화된 사용자, 부서, 기록은 유지됩니다.',
    done: '"{{name}}"을(를) 삭제했습니다',
  },
  errors: {
    failed: '문제가 발생했습니다. 다시 시도하세요.',
    denied: '사용자 동기화를 관리할 권한이 없습니다.',
    invalid: '일부 설정이 유효하지 않습니다. 확인한 후 다시 시도하세요.',
  },
  actions: {
    close: '닫기',
    done: '완료',
  },
  common: {
    actions: '관리',
    cancel: '취소',
    confirm: '확인',
    delete: '삭제',
    discard: '버리기',
    discardConfirm: '저장하지 않은 변경 사항을 버리시겠습니까?',
    discardHint: '저장하지 않은 변경 사항은 사라집니다.',
    edit: '편집',
    loading: '불러오는 중',
    refresh: '새로 고침',
    view: '보기',
  },
  dataTable: {
    filters: '필터',
    filtersApplied: '필터({{count}}개)',
    firstPage: '첫 페이지로 이동',
    hideColumn: '숨기기',
    lastPage: '마지막 페이지로 이동',
    nextPage: '다음 페이지로 이동',
    pageOf: '{{page}} / {{pageCount}} 페이지',
    previousPage: '이전 페이지로 이동',
    rowsPerPage: '페이지당 행 수',
    selectPage: '이 페이지의 행 모두 선택',
    selectedCount: '{{total}}개 중 {{selected}}개 선택',
    sort: '정렬',
    sortAscending: '오름차순',
    sortBy: '정렬 기준',
    sortDefault: '기본 순서',
    sortDescending: '내림차순',
  },
  listFeedback: {
    clear: '필터 지우기',
    forbidden: '접근 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다',
    listChanged: '목록이 변경되었습니다. 다시 시도해 주세요.',
    loading: '불러오는 중',
    refreshFailed: '새로 고치지 못했습니다. 이전 데이터를 표시합니다.',
    retry: '다시 시도',
    retrying: '다시 시도 중…',
    signIn: '로그인',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 조금 더 기다려 주세요.',
    working: '처리 중…',
  },
  routeOverlay: {
    close: '닫기',
  },
  status: {
    loading: '불러오는 중',
    refreshing: '새로 고치는 중',
  },
};

export default koKR;
