import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: '만료 예정 API 키',
    idle: '미사용 API 키',
    expiring: '키가 곧 만료됩니다.',
    disabling: '미사용 키가 곧 비활성화됩니다.',
    owner: '키 소유자.',
    rule: '소유자에게 항상 앱 내 알림을 보냅니다.',
    language: '소유자가 선호하는 언어를 사용합니다.',
    name: '키 이름',
    date: '만료일',
    disable: '비활성화 날짜',
  },
  navigation: {
    personal: '개인 API 키',
    system: 'API 키',
  },
  permissions: {
    apiKeys: 'API 키',
    personalApiKeys: '개인 API 키',
    read: '키 보기',
    readDescription: '시스템 키, 구성원 키, 키 규칙 보기',
    manage: '키 관리',
    manageDescription: '시스템 키 관리, 구성원 키 폐기, 키 규칙 변경',
    create: '개인 키 만들기',
    createDescription: '구성원이 자신의 개인 API 키를 만들 수 있습니다',
  },
  templates: {
    readOnly: '읽기 전용',
  },
  common: {
    sameAsMe: '내 권한과 동일',
    custom: '사용자 지정',
    never: '만료 없음',
    neverUsed: '사용한 적 없음',
    expired: '만료됨',
    disabled: '비활성',
    daysLeft_one: '{{count}}일 남음',
    daysLeft_other: '{{count}}일 남음',
    expiresSoon_one: '{{count}}일 후 만료',
    expiresSoon_other: '{{count}}일 후 만료',
    createdOn: '{{date}} 생성',
    permissionsCount_one: '권한 {{count}}개',
    permissionsCount_other: '권한 {{count}}개',
    objectsCount_one: '· 권한 대상 {{count}}개',
    objectsCount_other: '· 권한 대상 {{count}}개',
    recordsLimited_one: '선택한 레코드 {{count}}개',
    recordsLimited_other: '선택한 레코드 {{count}}개',
    cancel: '취소',
    done: '완료',
    copy: '복사',
    copied: '복사됨',
    copyFailed: '복사하지 못했습니다. 텍스트를 선택해 직접 복사해 주세요.',
    loadFailed: '불러오지 못했습니다. 다시 시도해 주세요.',
    retry: '다시 시도',
    notFound: '키가 없거나 본인의 키가 아닙니다.',
    signedOut: '세션이 만료되었습니다',
    signedOutHint: '키를 보려면 다시 로그인하세요.',
    forbidden: '접근 권한이 없습니다',
    forbiddenHint: '이 키를 볼 권한이 없습니다. 관리자에게 문의하세요.',
  },
  personal: {
    title: '개인 API 키',
    description:
      '개인 키는 본인 자격으로 사용되며 본인보다 많은 권한을 가질 수 없습니다. 조직을 떠나거나 계정이 비활성화되면 작동하지 않습니다. 장기간 운영하는 연동에는 시스템 키를 사용하세요.',
    myKeys: '개인 키',
    count_one: '{{count}}개',
    count_other: '{{count}}개',
    newKey: '새 개인 키',
    empty: '등록된 API 키가 없습니다',
    emptyCannotCreate: '현재 역할로는 키를 만들 수 없습니다.',
    cannotCreate:
      '현재 역할로는 키를 만들 수 없습니다. 기존 키를 보거나 폐기할 수는 있습니다.',
    columns: {
      name: '이름',
      scope: '권한 범위',
      expiry: '만료일',
      lastUsed: '마지막 사용',
    },
    rotate: '교체',
    revoke: '폐기',
    open: '열기',
    reminderSameAsMe:
      '“{{name}}” — 이 키를 가진 사람은 앞으로 부여될 권한을 포함해 회원님의 모든 권한으로 API를 호출할 수 있습니다. 이 키로 로그인하거나 계정을 관리할 수는 없습니다. 더 이상 필요하지 않으면 키를 폐기하세요.',
    reminderIdle:
      '“{{name}}” 키를 {{days}}일 동안 사용하지 않았습니다. 필요하지 않다면 폐기하세요.',
    revokeTitle: '“{{name}}” 키를 폐기하시겠습니까?',
    revokeDescription:
      '이 키를 사용하는 연동이 즉시 중단됩니다. 이 작업은 되돌릴 수 없습니다.',
    revoked: '키를 폐기했습니다',
    revokeFailed: '키를 폐기하지 못했습니다.',
    rotateTitle: '“{{name}}” 키를 교체하시겠습니까?',
    rotateDescription:
      '새 키 값이 발급되면 기존 값은 즉시 사용할 수 없게 됩니다. 이름과 권한은 유지됩니다. 유효 기간은 교체 시점부터 다시 계산되며 현재 상한에 따라 짧아질 수 있습니다.',
    rotateFailed: '키를 교체하지 못했습니다.',
    rotated: '“{{name}}”의 새 키 값',
    emptyHint:
      '키를 만들면 스크립트나 도구에서 본인 권한으로 API를 호출할 수 있습니다.',
  },
  system: {
    title: 'API 키',
    refresh: '새로 고침',
    description:
      '시스템 키와 키 규칙을 관리하고 구성원 키를 점검합니다. 본인 자격으로 API를 호출하려면 개인 API 키를 사용하세요.',
    descriptionWithLink:
      '시스템 키와 키 규칙을 관리하고 구성원 키를 점검합니다. 본인 자격으로 API를 호출하려면 {{link}} 페이지를 이용하세요.',
    tabs: {
      system: '시스템 키',
    },
    personalKeys: '개인 API 키',
    more: '더 보기',
    memberReview: '구성원 키 점검',
    keyRules: '키 규칙',
    newKey: '새 시스템 키',
    search: '키 검색',
    clearSearch: '검색어 지우기',
    empty: '등록된 시스템 키가 없습니다',
    columns: {
      status: '상태',
    },
    ownedBy: '담당자: {{name}}',
    noOwner: '담당자 없음',
    managedTag: '관리 주체 · {{title}}',
    statusEnabled: '활성',
    enable: '활성화',
    disable: '비활성화',
    enabled: '키를 활성화했습니다',
    disabled: '키를 비활성화했습니다',
    delete: '삭제',
    deleted: '키를 삭제했습니다',
    failed: '변경 사항을 저장하지 못했습니다.',
    disableTitle: '“{{name}}” 키를 비활성화하시겠습니까?',
    disableDescription:
      '다시 활성화할 때까지 이 키를 사용한 호출이 즉시 실패합니다. 권한과 변경 기록은 그대로 유지됩니다.',
    disableManaged:
      '이 키를 사용한 호출이 즉시 실패하며, 비활성화 사실이 {{title}}에 전달됩니다.',
    deleteTitle: '“{{name}}” 키를 삭제하시겠습니까?',
    deleteDescription:
      '키와 함께 서비스 계정과 권한도 삭제되며, 이 키를 사용하는 연동이 중단됩니다. 이 작업은 되돌릴 수 없습니다.',
    deleteManaged:
      '키와 함께 서비스 계정과 권한도 삭제되며, 삭제 사실이 {{title}}에 전달됩니다. 이 작업은 되돌릴 수 없습니다.',
    create: {
      title: '새 시스템 키',
      breadcrumb: '새 시스템 키',
      namePlaceholder: '예: ERP 동기화',
      descriptionPlaceholder: '선택 사항: 사용하는 곳과 용도',
      owner: '담당자',
      ownerHint:
        '만료 알림과 키 관련 안내를 받습니다. 키는 담당자 자격으로 사용되지 않으며, 담당자가 조직을 떠나도 계속 작동합니다.',
      expiryHint:
        '만료되기 전에 키를 교체하세요. 교체해도 서비스 계정과 권한은 그대로 유지됩니다.',
      dataRules:
        '레코드 범위는 전체 또는 선택한 레코드만 지정할 수 있습니다. 시스템 키는 구성원이 아니므로 “내 레코드”처럼 사용자를 기준으로 한 범위는 적용되지 않습니다. 제한 규칙은 그대로 적용됩니다.',
    },
    created: {
      title: '시스템 키를 만들었습니다',
      identity: '전용 서비스 계정',
    },
    detail: {
      breadcrumb: '시스템 키',
      edit: '편집',
      check: '권한 확인',
      permissions: '권한',
      activity: '변경 기록',
      save: '저장',
      saved: '권한을 저장했습니다',
      discard: '변경 사항 버리기',
      saveHint:
        '변경 사항은 저장하면 즉시 적용됩니다. 변경 전후의 권한은 변경 기록에서 확인할 수 있습니다.',
      managed:
        '{{title}}에서 관리하는 키입니다. 권한 변경과 교체는 해당 위치에서 할 수 있으며, 여기에서는 보기, 비활성화, 삭제만 가능합니다.',
      rotateDescription:
        '새 키 값이 발급되고 기존 값은 즉시 사용할 수 없게 됩니다. 서비스 계정, 이름, 권한, 변경 기록은 그대로 유지됩니다.',
    },
    activity: {
      create: '생성',
      update: '편집',
      permissions: '권한 변경',
      rotate: '교체',
      disable: '비활성화',
      enable: '활성화',
      delete: '삭제',
      adopt: '가져오기',
      system: '시스템',
      before: '변경 전',
      after: '변경 후',
      nothing: '없음',
      showAll: '모든 변경 내용 보기',
      collapse: '접기',
      more: '외 {{count}}개',
      summary: '변경 전 {{before}}개 · 변경 후 {{after}}개',
      addedCount: '추가 {{count}}개',
      removedCount: '제거 {{count}}개',
      changedCount: '변경 {{count}}개',
      expiryDays_one: '유효 기간 {{count}}일',
      expiryDays_other: '유효 기간 {{count}}일',
      expiryNever: '만료 없음',
      initialPermissions: '초기 권한',
      nameChanged: '이름: {{before}} → {{after}}',
      descriptionChanged: '설명: {{before}} → {{after}}',
      ownerAssigned: '담당자 지정',
      ownerRemoved: '담당자 해제',
      ownerReassigned: '담당자 변경',
      rotatedPrefix: '새 키 접두사:',
      disabledIdle: '{{days}}일 동안 사용하지 않아 자동으로 비활성화됨',
    },
    emptyHint:
      '키를 만들면 연동 시스템이 개인 계정 없이 API를 호출할 수 있습니다.',
  },
  members: {
    hint: '모든 구성원의 개인 키에 대해 권한 요약과 마지막 사용 시간을 볼 수 있습니다. 관리 권한이 있는 사용자는 키를 폐기할 수 있습니다. 키 값은 표시되지 않으며 권한은 변경할 수 없습니다.',
    inheritsMember: '구성원 권한과 동일',
    search: '키 또는 구성원 검색',
    filter: '표시',
    filters: {
      all: '전체',
      sameAsMember: '구성원 권한과 동일',
      idle: '{{count}}일 동안 미사용',
    },
    reset: '초기화',
    columns: {
      member: '구성원',
    },
    empty: '등록된 구성원 키가 없습니다',
    previous: '이전',
    next: '다음',
    revokeTitle: '{{member}} 님의 “{{name}}” 키를 폐기하시겠습니까?',
    revokeDescription:
      '이 키를 사용하는 연동이 즉시 중단되며, {{member}} 님도 키를 복구할 수 없습니다. 이 작업은 되돌릴 수 없습니다.',
    revoked: '키를 폐기했습니다',
    emptyHint: '구성원이 만든 개인 키가 여기에 표시되어 점검할 수 있습니다.',
  },
  rules: {
    newKeysOnly:
      '규칙은 앞으로 만들거나 교체하는 키에만 적용됩니다. 기존 키의 만료일은 바뀌지 않습니다.',
    whoMay: '역할 및 권한으로 이동',
    sameAsMe: {
      title: '개인 키 권한',
      description:
        '켜면 구성원이 “내 권한과 동일”한 개인 키를 만들 수 있습니다. 키를 가진 사람은 소유자의 모든 권한으로 API를 호출할 수 있지만 이 키로 로그인하거나 계정을 관리할 수는 없습니다. 끄면 새 개인 키를 만들 때 권한을 직접 선택해야 합니다.',
      allow: '구성원이 본인의 모든 권한을 가진 키를 만들 수 있도록 허용',
    },
    maxDays: {
      title: '개인 키 최대 유효 기간',
      description:
        '권한을 직접 선택한 개인 키는 이 기간보다 길게 설정할 수 없습니다.',
    },
    defaultDays: {
      title: '새 개인 키의 기본 유효 기간',
      description: '구성원이 키를 만들 때 처음 선택되어 있는 기간입니다.',
    },
    idle: {
      title: '미사용 키 자동 비활성화 기간',
      description:
        '앞으로 만들거나 교체하는 개인 키와 시스템 키에 적용되며, 기존 키는 이전 규칙을 따릅니다. 비활성화 일주일 전에 키 소유자 또는 담당자에게 알립니다.',
      off: '사용 안 함',
    },
    noLimit: '제한 없음',
    readOnly: '시스템 키 관리 권한이 있는 사용자만 규칙을 변경할 수 있습니다.',
    saved: '규칙을 저장했습니다',
    restored: '규칙을 복원했습니다',
    failed: '규칙을 저장하지 못했습니다.',
    allowed: '허용',
    notAllowed: '허용 안 함',
    sourceLabel: '설정 위치:',
    source: {
      default: '기본값',
      config: 'config.yml',
      environment: '환경 변수',
      store: '이 페이지에서 저장',
      code: '애플리케이션 코드',
    },
    reason: {
      environment: '이 규칙을 바꾸려면 환경 변수 {{name}} 값을 변경하세요.',
      locked: '배포 설정에서 변경할 수 없도록 잠겨 있습니다(config.locked).',
      notWritable: '배포 설정으로 지정된 값입니다. config.yml에서 변경하세요.',
    },
    restoreConfig: 'config.yml 값으로 복원({{value}})',
    restoreDefault: '기본값으로 복원({{value}})',
    storeDisabled:
      '이 애플리케이션은 실행 중에 설정을 저장하지 않습니다(config.store.type: none). config.yml 또는 API_KEYS_* 환경 변수에서 규칙을 변경한 후 다시 시작하세요.',
    shadowed: '저장했지만 환경 변수의 값이 계속 사용됩니다: {{names}}.',
    errors: {
      conflict:
        '다른 사용자가 먼저 설정을 변경했습니다. 최신 규칙을 불러왔으니 확인한 후 다시 저장해 주세요.',
      conflictPending:
        '다른 사용자가 먼저 설정을 변경했지만 이 서버에 아직 반영되지 않았습니다. 변경한 내용은 그대로 있으니 잠시 후 다시 저장해 주세요.',
      readOnly: '이 애플리케이션은 실행 중에 규칙을 저장할 수 없습니다.',
      locked: '변경한 규칙이 배포 설정에서 잠겨 있습니다.',
      invalid:
        '허용 범위를 벗어난 규칙이 있습니다. 값을 확인한 후 다시 저장해 주세요.',
      forbidden: '규칙을 변경할 권한이 없습니다.',
      failed: '규칙을 저장하지 못했습니다.',
    },
    leave: {
      title: '저장하지 않은 변경 사항을 버리시겠습니까?',
      description: '키 규칙의 변경 사항이 저장되지 않았습니다.',
      keep: '계속 편집',
      discard: '변경 사항 버리기',
    },
  },
  check: {
    systemKey: '시스템 키',
    personalKey: '개인 키',
    systemIdentity: '시스템 키',
    search: '검색',
    change: '변경',
    none: '검색 결과가 없습니다',
    loadMore: '더 보기({{shown}}/{{total}})',
    loading: '불러오는 중…',
  },
  create: {
    title: '새 개인 키',
    breadcrumb: '새 개인 키',
    name: '이름',
    namePlaceholder: '예: 보고서 동기화',
    description: '설명',
    descriptionPlaceholder: '선택 사항: 키를 사용하는 컴퓨터 또는 파이프라인',
    scope: '권한',
    custom: '사용자 지정(권장)',
    customHint:
      '현재 내 권한 중에서 선택하며, 키를 만든 후에는 변경할 수 없습니다. 주의 기능과 고위험 기능은 직접 선택하세요.',
    sameAsMe: '내 권한과 동일',
    highRisk: '고위험',
    sameAsMeHint:
      '내 역할에서 허용하는 모든 기능을 API로 사용할 수 있으며, 역할이 바뀌면 키의 권한도 함께 바뀝니다.',
    sameAsMeKeeps:
      '주의 기능과 고위험 기능을 포함해 내 역할에서 허용하는 모든 API 기능을 사용할 수 있습니다. 데이터 규칙도 모두 나와 똑같이 적용됩니다.',
    sameAsMeNever:
      '페이지 접근과 브라우저에서의 기기 코드 승인은 포함되지 않습니다.',
    sameAsMeOff:
      '관리자가 이 옵션을 껐습니다. 개인 키의 권한을 직접 선택해야 합니다. 이 옵션이 필요한 경우 관리자에게 문의해 주세요.',
    sameAsMeOffManager:
      '이 옵션은 꺼져 있으며, 개인 키의 권한을 직접 선택해야 합니다. 사용하려면 시스템 설정 → API 키 → 키 규칙에서 “구성원이 본인의 모든 권한을 가진 키를 만들 수 있도록 허용”을 켜세요.',
    goToKeyRules: '키 규칙으로 이동',
    sameAsMeWarning:
      '이 키를 가진 사람은 앞으로 부여될 권한을 포함해 회원님의 모든 권한으로 API를 호출할 수 있습니다. 이 키로 로그인하거나 계정을 관리할 수는 없습니다. 본인 기기에서 신뢰할 수 있는 스크립트에만 사용하세요.',
    expiry: '유효 기간',
    days_one: '{{count}}일',
    days_other: '{{count}}일',
    never: '만료 없음',
    neverDiscouraged: '만료 없는 키는 권장하지 않습니다.',
    maxDays_one: '관리자가 유효 기간을 최대 {{count}}일로 제한했습니다.',
    maxDays_other: '관리자가 유효 기간을 최대 {{count}}일로 제한했습니다.',
    template: '템플릿으로 시작…',
    quick: '빠른 설정',
    everything: '내 모든 권한',
    readOnly: '읽기 전용',
    clear: '지우기',
    dataRules:
      '키로 볼 수 있는 레코드에는 데이터 규칙(기본 접근 범위, 공유 규칙, 제한 규칙)도 나와 똑같이 적용됩니다.',
    records: '레코드:',
    allRecords: '전체',
    selectedRecords_one: '{{count}}개 선택됨',
    selectedRecords_other: '{{count}}개 선택됨',
    noneSelected: '선택한 레코드 없음',
    pickRecords: '일부 레코드로 제한',
    moreRecords: '더 보기',
    searchRecords: '검색',
    noRecords: '선택할 수 있는 레코드가 없습니다',
    useAll: '모든 레코드',
    nothingSelected: '권한을 하나 이상 선택해 주세요.',
    pickRequired: '“{{name}}”에 사용할 레코드를 선택해 주세요.',
    submit: '키 만들기',
    submitting: '만드는 중…',
    failed: '키를 만들지 못했습니다.',
    errors: {
      API_KEY_CREATION_FORBIDDEN: '현재 역할로는 키를 만들 수 없습니다.',
      SAME_AS_ME_DISABLED:
        '“내 권한과 동일” 옵션이 꺼져 있습니다. 키의 권한을 선택해 주세요.',
      KEY_SCOPE_EXCEEDS_YOURS:
        '키의 권한이 현재 내 권한보다 많습니다. 페이지를 새로 고친 후 다시 선택해 주세요.',
      KEY_ACTION_HUMAN_ONLY:
        '선택한 기능 중 사용자만 직접 사용할 수 있는 기능이 있습니다.',
      EXPIRY_REQUIRED: '유효 기간을 선택해 주세요.',
      INVALID_EXPIRY: '관리자가 허용한 유효 기간을 선택해 주세요.',
      NAME_REQUIRED: '이름을 입력해 주세요.',
      INVALID_NAME: '키 이름을 100자 이내로 입력해 주세요.',
      EMPTY_SCOPE: '권한을 하나 이상 선택해 주세요.',
      SYSTEM_KEY_SCOPE:
        '시스템 키는 구성원을 대신하지 않습니다. 사용자를 기준으로 한 범위 대신 모든 레코드 또는 선택한 레코드를 지정해 주세요.',
      INVALID_OWNER: '활성 상태인 구성원을 담당자로 선택해 주세요.',
      SYSTEM_KEY_MANAGED:
        '다른 곳에서 관리하는 키입니다. 권한 변경과 교체는 관리하는 곳에서 해 주세요.',
    },
  },
  created: {
    title: '키를 만들었습니다',
    onceOnly:
      '키는 지금 한 번만 표시됩니다. 바로 복사해 두세요. 이 화면을 벗어나면 다시 볼 수 없으며 교체만 할 수 있습니다.',
    secret: '키',
    name: '이름',
    identity: '사용 자격',
    you: '본인({{name}})',
    expires: '만료일',
    example: '사용해 보기',
    done: '키를 저장했습니다',
  },
  detail: {
    breadcrumb: '키',
    key: '키',
    expires: '만료일',
    lastUsed: '마지막 사용',
    description: '설명',
    what: '권한 범위',
    sameAsMe:
      '주의 기능과 고위험 기능을 포함해 내 역할에서 허용하는 모든 API 기능을 사용할 수 있으며, 나중에 받는 권한도 포함됩니다. 데이터 규칙도 나와 똑같이 적용됩니다. 페이지 접근과 브라우저에서의 기기 코드 승인은 포함되지 않습니다.',
    lapsed_one:
      '권한 {{count}}개를 더 이상 사용할 수 없습니다. 나에게 없는 권한은 키에서도 사라지며, 권한을 다시 받으면 키에도 복구됩니다.',
    lapsed_other:
      '권한 {{count}}개를 더 이상 사용할 수 없습니다. 나에게 없는 권한은 키에서도 사라지며, 권한을 다시 받으면 키에도 복구됩니다.',
    fixed:
      '개인 키의 권한은 변경할 수 없습니다. 권한이 더 필요한 경우 새 키를 만들고 이 키를 폐기하세요.',
    records: '레코드: {{records}}',
  },
};

export default koKR;
