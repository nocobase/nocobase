import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: '내 계정',
    myDepartment: '내 부서',
    nonProtected: '보호 대상이 아닌 계정(임원 제외)',
  },
  actions: {
    close: '닫기',
    done: '완료',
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
    sortDescending: '내림차순',
    toggleColumns: '열 표시 또는 숨기기',
    view: '보기',
  },
  formFeedback: {
    required: '이 항목을 입력해 주세요.',
    invalidValue: '이 값을 확인해 주세요.',
    denied:
      '현재 권한으로는 이 양식을 제출할 수 없습니다. 입력한 내용은 그대로 남아 있습니다.',
    failed:
      '저장하지 못했습니다. 입력한 내용은 그대로 남아 있습니다. 다시 시도해 주세요.',
    field: '사용할 수 없는 값입니다. 확인한 후 다시 시도해 주세요.',
    invalid: '강조 표시된 항목을 확인한 후 다시 시도해 주세요.',
    network:
      '연결하지 못했습니다. 네트워크 연결을 확인한 후 다시 시도해 주세요. 입력한 내용은 그대로 남아 있습니다.',
  },
  listFeedback: {
    clear: '필터 지우기',
    loading: '불러오는 중',
    refreshFailed: '새로 고치지 못했습니다. 이전 데이터를 표시합니다.',
    retry: '다시 시도',
    retrying: '다시 시도 중…',
    signIn: '로그인',
    forbidden: '접근 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다',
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
  management: {
    noMatch: '검색어나 필터와 일치하는 사용자가 없습니다.',
    loadFailed: '사용자를 불러오지 못했습니다',
    outcomeRetryRefused:
      '저장을 다시 시도했지만 아래 이유로 거부되어, 이전 저장이 완료되었는지 아직 알 수 없습니다. 사용자 목록에서 확인하고, 목록에 없으면 “저장되지 않음, 계속”을 선택해 양식을 수정한 후 다시 저장해 주세요.',
    assignRoleRequired:
      '사용자를 만들 때 역할도 함께 설정되지만 역할을 할당할 권한이 없습니다. 관리자에게 권한을 요청해 주세요.',
    createdAt: '생성일',
    delete: '삭제',
    deleteHint:
      '계정이 삭제되어 더 이상 로그인할 수 없습니다. 이 작업은 되돌릴 수 없습니다.',
    deleteTitle: '“{{name}}” 사용자를 삭제하시겠습니까?',
    edit: '편집',
    hidePassword: '비밀번호 숨기기',
    moreRoles: '+{{count}}',
    newPassword: '새 비밀번호',
    noRoleDefaultAccess:
      '선택한 역할이 없습니다. 그래도 로그인한 모든 사용자에게 주어지는 권한은 그대로 적용됩니다.',
    passwordHint: '{{min}}~{{max}}자로 입력하세요.',
    refresh: '새로 고침',
    resetPassword: '비밀번호 재설정',
    resetPasswordRetry:
      '이전 요청이 완료되지 않았습니다. 확인을 누르면 같은 비밀번호를 다시 보냅니다.',
    resetPasswordHint:
      '새 비밀번호를 설정하고 안전한 방법으로 사용자에게 알려 주세요. 현재 비밀번호는 더 이상 사용할 수 없습니다.',
    resetPasswordTitle: '“{{name}}” 사용자의 비밀번호를 재설정하시겠습니까?',
    showPassword: '비밀번호 표시',
    errors: {
      roleScopeRequired: '필수 역할 범위마다 역할을 선택해 주세요.',
      invalidRoleScopeValue:
        '선택한 역할 중 여기서 할당할 수 없는 역할이 있습니다. 페이지를 새로 고친 후 다시 선택해 주세요.',
      roleScopeNotFound:
        '역할 범위가 더 이상 없습니다. 페이지를 새로 고친 후 다시 시도해 주세요.',
      deletionNotConfigured:
        '이 애플리케이션에서는 사용자를 삭제할 수 없습니다. 대신 계정을 비활성화해 주세요.',
      emailConflict: '다른 계정에서 이미 사용 중인 이메일입니다.',
      invalidInvitation:
        '초대할 수 없는 주소가 있습니다. 확인한 후 다시 시도해 주세요.',
      invitationClosed:
        '이미 수락되었거나 취소된 초대입니다. 목록을 새로 고쳐 주세요.',
      invitationLinkForbidden:
        '초대한 사람만 초대 링크를 받을 수 있습니다. 대신 이메일로 다시 보내 주세요.',
      lastAssignment:
        '항상 한 명 이상에게 할당되어 있어야 하는 역할을 이 계정만 가지고 있습니다. 먼저 다른 계정에 그 역할을 할당해 주세요.',
      precondition: '계정의 현재 상태에서는 이 작업을 할 수 없습니다.',
      protectedRole: '보호된 역할이므로 여기서 할당하거나 해제할 수 없습니다.',
      selfDelete: '본인 계정은 삭제할 수 없습니다.',
      serviceAccountPassword:
        '서비스 계정에는 비밀번호가 없으며 API 키로만 접근합니다.',
      invalidUsername:
        '사용자 이름은 3~30자로 입력하고 영문자, 숫자, 밑줄(_), 마침표(.)만 사용해 주세요.',
      usernameCharacters:
        '사용자 이름에는 영문자, 숫자, 밑줄(_), 마침표(.)만 사용할 수 있습니다. 공백이나 하이픈 등은 사용할 수 없습니다.',
      usernameLength: '사용자 이름은 3~30자로 입력해 주세요.',
      usernameConflict: '다른 계정에서 이미 사용 중인 사용자 이름입니다.',
    },
    actions: '관리',
    actionsFor: '“{{name}}” 관리',
    all: '모든 상태',
    allRoles: '모든 역할',
    assignedRoles: '할당된 역할',
    backToSource: '이전 페이지로 돌아가기',
    cancel: '취소',
    confirm: '확인',
    conflict:
      '다른 변경 사항과 충돌합니다. 최신 내용을 확인한 후 다시 시도해 주세요.',
    create: '만들기',
    created: '“{{name}}” 사용자를 만들었습니다',
    denied: '접근 권한이 없습니다. 관리자에게 문의해 주세요.',
    disable: '비활성화',
    disableHint:
      '이 사용자는 더 이상 로그인할 수 없으며 현재 세션도 종료됩니다.',
    disableTitle: '“{{name}}” 사용자를 비활성화하시겠습니까?',
    disabled: '비활성',
    discardHint: '저장하지 않은 변경 사항은 사라집니다.',
    discardTitle: '변경 사항을 버리시겠습니까?',
    keepEditing: '계속 편집',
    discardChanges: '변경 사항 버리기',
    editUser: '사용자 편집',
    userDetails: '사용자 상세 정보',
    close: '닫기',
    email: '이메일',
    enable: '활성화',
    enableHint: '이 사용자가 다시 로그인할 수 있게 됩니다.',
    enableTitle: '“{{name}}” 사용자를 활성화하시겠습니까?',
    enabled: '활성',
    failed: '요청을 처리하지 못했습니다. 다시 시도해 주세요.',
    identityConflict: '이미 사용 중인 이메일 또는 사용자 이름입니다.',
    invalidEmail: '올바른 이메일 주소를 입력해 주세요',
    invalidRequest:
      '올바르지 않은 값이 있습니다. 입력 내용이나 필터를 확인한 후 다시 시도해 주세요.',
    listChanged: '목록이 변경되었습니다. 다시 시도해 주세요.',
    loading: '불러오는 중',
    missing: '레코드가 없거나 삭제되었습니다.',
    name: '이름',
    newUser: '새 사용자',
    noAssignedRoles: '할당된 역할이 없습니다',
    noRoleAccess:
      '로그인과 계정 기본 기능은 계속 사용할 수 있지만, 역할로 부여된 업무 권한은 없습니다.',
    noRolesFound: '조건에 맞는 역할이 없습니다',
    password: '초기 비밀번호',
    passwordPolicy: '비밀번호가 현재 비밀번호 정책에 맞지 않습니다.',
    required: '이 항목을 입력해 주세요',
    retry: '다시 시도',
    revokeHint:
      '모든 브라우저와 기기에서 로그아웃됩니다. 계속 사용하려면 다시 로그인해야 합니다.',
    revokeRoleHint: '아래 역할로 부여된 권한이 없어집니다.',
    revokeRoleTitle: '“{{name}}” 사용자의 역할을 해제하시겠습니까?',
    revokeSessions: '세션 종료',
    revokeTitle: '“{{name}}” 사용자의 세션을 종료하시겠습니까?',
    roleFilter: '역할로 필터링',
    roleFilterIncomplete:
      '역할 범위와 역할을 모두 선택하거나 필터를 지워 주세요.',
    save: '저장',
    saved: '“{{name}}” 저장 완료',
    saving: '저장 중…',
    searchRoles: '역할 검색',
    selectRoles: '역할 선택',
    sessionEnded: '세션이 종료되었습니다. 다시 로그인해 주세요.',
    signInAgain: '다시 로그인',
    status: '상태',
    total_one: '사용자 {{count}}명',
    total_other: '사용자 {{count}}명',
    userActionSaved: {
      resetPassword: '“{{name}}” 사용자의 비밀번호를 재설정했습니다',
      delete: '“{{name}}” 사용자를 삭제했습니다',
      disable: '“{{name}}” 사용자를 비활성화했습니다',
      enable: '“{{name}}” 사용자를 활성화했습니다',
      revokeSessions: '“{{name}}” 사용자의 활성 세션을 종료했습니다',
    },
    userSearch: '이름, 사용자 이름, 이메일 검색',
    clearSearch: '검색 지우기',
    outcomeUnresolved:
      '이 양식의 이전 저장 결과를 알 수 없으며, 입력한 내용도 남아 있지 않습니다. 먼저 사용자 목록에서 확인해 주세요. 목록에 없으면 “저장되지 않음, 계속”을 선택해 다시 입력해 주세요.',
    outcomeNotSaved: '저장되지 않음, 계속',
    username: '사용자 이름',
    usernameHint:
      '3~30자의 영문자, 숫자, 밑줄(_), 마침표(.)만 사용할 수 있습니다.',
    outcomeUnknown:
      '저장되었는지 확인하지 못했습니다. 입력한 내용은 그대로 남아 있습니다. “다시 시도”를 눌러 같은 내용을 다시 보내거나, 사용자 목록에서 저장되었는지 확인해 주세요.',
    users: '사용자',
    usersDescription: '계정, 접근 권한, 활성 세션을 관리합니다.',
  },
  invitations: {
    tooManyEmails: '한 번에 최대 {{max}}개 주소까지 초대할 수 있습니다.',
    assignRoleRequired:
      '새 계정에는 역할이 필요하지만 역할을 할당할 권한이 없습니다. 관리자에게 권한을 요청해 주세요.',
    actionFailed: '초대를 변경하지 못했습니다',
    actionsFor: '{{email}} 초대 관리',
    copyLink: '링크 복사',
    copyManually:
      '자동으로 복사하지 못했습니다. 선택된 링크를 직접 복사해 주세요.',
    done: '완료',
    emails: '이메일 주소',
    emailsPlaceholder: '한 줄에 하나씩 또는 쉼표로 구분해 입력',
    emailsRequired: '이메일 주소를 하나 이상 입력해 주세요.',
    expired: '만료됨',
    expiredAt: '{{date}}에 만료됨',
    expiresAt: '만료: {{date}}',
    invalidEmails: '올바르지 않은 이메일 주소: {{emails}}',
    invite: '사용자 초대',
    inviteHint:
      '입력한 주소마다 계정을 만들 수 있는 초대를 보냅니다. 이미 계정이 있는 주소는 건너뜁니다.',
    inviteTitle: '사용자 초대',
    invitedBy: '초대한 사람: {{name}}',
    inviting: '초대 중…',
    loadingRoles: '초대할 때 할당할 수 있는 역할을 불러오는 중…',
    linkCopied: '링크를 복사했습니다',
    linkFor: '{{email}} 초대 링크',
    linkHint: '새 링크로 교체되어 이전 링크는 더 이상 사용할 수 없습니다.',
    linkTitle: '{{email}} 초대 링크',
    newLink: '새 링크 복사',
    notSent:
      '다음 주소로 초대 이메일을 보내지 못했습니다: {{email}}. 잠시 후 다시 시도해 주세요.',
    outcome: {
      emailSent: '초대 이메일을 보냈습니다.',
      existingUser: '이미 계정이 있어 초대를 만들지 않았습니다.',
      linkOnly:
        '이메일을 보내지 않았습니다. 링크를 복사해 상대방에게 전달하세요.',
    },
    pending: '수락 대기',
    resend: '이메일 다시 보내기',
    resent: '초대를 다시 보냈습니다: {{email}}',
    results: '초대 결과',
    resultsHint: '주소별 처리 결과:',
    revoke: '초대 취소',
    revokeHint:
      '초대 링크를 더 이상 사용할 수 없습니다. 이 주소는 나중에 다시 초대할 수 있습니다.',
    revokeTitle: '{{email}} 초대를 취소하시겠습니까?',
    revoked: '{{email}} 초대를 취소했습니다',
    send: '초대 보내기',
    title: '초대({{count}}건)',
  },
  page: {
    roles: '역할',
    loading: '불러오는 중',
  },
  notificationTemplates: {
    invitation: {
      contributor: '사용자',
      category: '계정',
      name: '사용자 초대',
      trigger:
        '관리자가 이메일 발송을 선택해 사용자를 초대하거나 초대를 다시 보낼 때.',
      recipients: '초대받는 사람. 초대할 때 입력한 이메일 주소로 보냅니다.',
      businessRule:
        '이메일 발송을 선택해 초대를 만들거나 다시 보낼 때마다 발송합니다. 이 이메일만 끄는 설정은 없습니다.',
      languagePolicy:
        '초대할 때 선택한 한 가지 언어로 작성합니다. 기본값은 초대한 사람의 화면 언어이며 다른 언어를 선택할 수 있습니다. 다시 보낼 때도 같은 언어를 사용합니다. 해당 언어의 이메일 문구가 없으면 애플리케이션의 기본 언어와 영어로 보냅니다.',
      channel: '초대 이메일 발신 설정',
      variables: {
        app: '애플리케이션 이름',
        inviter: '초대한 사람의 이름',
        items: '초대로 부여되는 역할 또는 권한',
        date: '초대 만료 시각(이메일 언어로 표시, UTC 기준)',
        url: '초대를 수락하는 링크(미리 보기에서는 가상 링크 사용)',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed: '선택한 일부 사용자를 불러오지 못했습니다.',
    types: {
      users: '특정 사용자',
      role: '특정 역할의 사용자',
    },
    conditions: '추가한 사용자',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      '아직 선택한 사용자가 없습니다. 특정 사용자를 지정하거나 역할, 부서 등으로 추가하세요.',
    addCondition: '사용자 추가',
    anyCondition:
      '아래 사용자가 모두 포함됩니다. 중복된 사용자는 한 번만 포함됩니다.',
    reorder: '“{{label}}” 순서 변경',
    remove: '“{{label}}” 제거',
    unknownType:
      '이 애플리케이션에서는 “{{type}}” 선택 방식을 사용할 수 없습니다. 항목을 제거하거나 해당 방식을 제공하는 플러그인을 설치하세요.',
    preview: '사용자 미리 보기',
    previewing: '미리 보기를 불러오는 중…',
    previewResult: '미리 보기 결과',
    subject: '대상자',
    previewFor: '미리 볼 대상자',
    previewForPlaceholder: '이름으로 검색',
    trace: {
      title: '찾은 과정',
      separator: ', ',
      more: '외 {{count}}명',
      nobody: '해당자 없음',
      withheld: '이 항목이 거친 사람과 부서를 볼 권한이 없습니다.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      '적용할 수 없는 항목이 있습니다. 표시된 항목을 수정한 후 다시 미리 보기를 실행해 주세요.',
    resolvedCount_one: '사용자 {{count}}명',
    resolvedCount_other: '사용자 {{count}}명',
    andMore_one: '외 {{count}}명',
    andMore_other: '외 {{count}}명',
    searchUsers: '이름으로 사용자 검색',
    searchUsersFor: '“{{label}}”의 사용자 검색',
    unavailableUser: '표시할 수 없는 사용자',
    loading: '불러오는 중…',
    searching: '검색 중…',
    loadMore: '더 불러오기({{shown}}/{{total}})',
    noUsersFound: '조건에 맞는 사용자가 없습니다',
    loadUsersFailed: '사용자를 불러오지 못했습니다.',
    searchRoles: '역할 검색',
    searchRolesFor: '“{{label}}”의 역할 검색',
    roleScopeFor: '“{{label}}”의 역할 유형',
    multipleRoles: '여러 역할',
    noRolesFound: '조건에 맞는 역할이 없습니다',
    loadRolesFailed: '역할을 불러오지 못했습니다.',
    missingRole: '삭제된 역할: {{role}}',
    missingRoleScope: '“{{scope}}” 역할 유형이 더 이상 없습니다.',
    invalidCondition:
      '이 항목에 저장된 설정이 올바르지 않습니다. 초기화하거나 제거해 주세요.',
    resetCondition: '항목 초기화',
    errors: {
      incomplete: '이 항목을 완성하거나 제거해 주세요.',
      unavailable: '여기서는 이 선택 방식을 사용할 수 없습니다.',
      typeNotFound: '서버에서 지원하지 않는 선택 방식입니다.',
      subjectRequired:
        '이 항목은 대상자에 따라 달라지지만 선택된 대상자가 없습니다.',
      referenceNotFound:
        '이 항목에서 지정한 대상(예: 역할)이 삭제되었습니다. 항목을 수정하거나 제거해 주세요.',
      invalidParams: '이 항목이 완전하지 않거나 올바르지 않습니다.',
      previewFailed: '사용자를 미리 보지 못했습니다. 다시 시도해 주세요.',
      previewForbidden: '사용자를 미리 보려면 사용자를 볼 권한이 필요합니다.',
      previewForForbidden:
        '다른 사람을 기준으로 미리 보려면 해당 사용자를 편집할 권한이 필요합니다.',
      previewSubjectMissing:
        '이 사용자는 더 이상 존재하지 않습니다. 다른 사람을 선택해 주세요.',
    },
  },
  accept: {
    passwordTooLong: '비밀번호는 {{max}}자 이하로 입력해 주세요.',
    signInFailed: '계정은 만들었지만 로그인하지 못했습니다.',
    summarySeparator: ', ',
    title: '초대 수락',
    language: '언어',
    description: '{{inviter}} 님이 초대했습니다.',
    summary: '아래 항목에도 함께 참여합니다: {{items}}',
    loading: '초대를 불러오는 중…',
    email: '이메일',
    name: '이름',
    username: '사용자 이름(선택)',
    outcomeUnknown:
      '계정이 만들어졌는지 확인하지 못했습니다. 입력한 내용은 그대로 남아 있습니다. “다시 시도”를 눌러 같은 내용을 다시 보내 주세요. 계정이 중복으로 만들어지지는 않습니다.',
    usernameHint:
      '이 사용자 이름으로도 로그인할 수 있습니다. 3~30자의 영문자, 숫자, 밑줄(_), 마침표(.)만 사용할 수 있습니다.',
    password: '비밀번호',
    nameRequired: '이름을 입력해 주세요.',
    passwordTooShort: '비밀번호는 {{min}}자 이상으로 입력해 주세요.',
    submit: '계정을 만들고 참여',
    join: '초대 수락',
    submitting: '참여 중…',
    signedIn:
      '“{{name}}” 계정으로 로그인되어 있습니다. 새 계정으로 초대를 수락하려면 로그아웃하세요.',
    signOut: '로그아웃',
    signOutFailed: '로그아웃하지 못했습니다.',
    existingAccount:
      '이 주소로 만든 계정이 이미 있습니다. 계속하려면 해당 계정으로 로그인하세요.',
    alreadyHaveAccount: '이미 계정이 있나요? 로그인',
    goToLogin: '로그인하러 가기',
    signOutAndSignIn: '로그아웃하고 로그인하러 가기',
    verifyEmail:
      '계정이 생성되었고 {{email}}(으)로 인증 메일을 보냈습니다. 메일의 링크를 연 다음 로그인하세요.',
    resendVerification: '인증 메일 다시 보내기',
    verificationResent:
      '{{email}}(으)로 인증 메일을 다시 보냈습니다. 메일의 링크를 연 다음 로그인하세요.',
    accountCreated: '계정을 만들었습니다. 계속하려면 로그인하세요.',
    errors: {
      notFound: '올바르지 않은 초대 링크입니다.',
      expired: '초대가 만료되었습니다. 새 초대를 요청해 주세요.',
      accepted: '이미 수락된 초대입니다.',
      revoked: '취소된 초대입니다.',
      password: '비밀번호가 요구 사항에 맞지 않습니다.',
      usernameConflict:
        '이미 사용자 이름 또는 이메일로 사용 중입니다. 다른 이름을 입력해 주세요.',
      accountConflict: '이 주소로는 계정을 만들 수 없습니다.',
      failed: '문제가 발생했습니다. 다시 시도해 주세요.',
    },
  },
};

export default koKR;
