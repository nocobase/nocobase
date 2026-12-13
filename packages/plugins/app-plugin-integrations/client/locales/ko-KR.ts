import type { IntegrationsResource } from './en-US.js';

const koKR: IntegrationsResource = {
  navigation: {
    integrations: '연동',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: '기타',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
    integrationMissing: '플랫폼 플러그인이 등록되지 않음',
  },
  actions: {
    connect: '연결',
    retry: '다시 시도',
    testConnection: '연결 테스트',
    runs: '실행 기록',
    delete: '연결 해제',
    cancel: '취소',
    close: '닫기',
    manage: '관리',
    view: '보기',
    saveConnection: '연결 저장',
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
  },
  columns: {
    name: '이름',
    account: '계정',
    integration: '플랫폼',
    state: '상태',
    lastError: '마지막 오류',
    checkedAt: '마지막 확인',
    actions: '작업',
  },
  state: {
    notConnected: '연결되지 않음',
    disabled: '비활성화됨',
    ok: '연결됨',
    error: '오류',
    off: '확인 안 됨',
    unchecked: '확인 안 됨',
    failures: '연속 실패: {{count}}회',
    pausedUntil: '{{time}}까지 일시 중지',
    configured: 'Configured',
    notEnabled: 'Not enabled',
  },
  test: {
    succeeded: '연결이 정상입니다.',
    failed: '연결 테스트에 실패했습니다.',
    skipped: '다른 실행이 진행 중입니다. 잠시 후 다시 시도하세요.',
    capabilitiesMissing: '연결되었지만 일부 기능에 권한이 부족합니다.',
  },
  form: {
    setupSteps: '설정 단계',
    integration: '플랫폼',
    enabled: '활성화',
    noForm:
      '이 플랫폼의 플러그인은 여기에 설정 양식을 제공하지 않으므로 활성화 여부만 변경할 수 있습니다.',
    saved: 'Saved.',
    savedConnected: '저장했고 연결되었습니다.',
    savedTestFailed: '저장했지만 연결 테스트에 실패했습니다.',
    savedCapabilitiesMissing:
      '저장 및 연결되었지만 일부 기능에 권한이 부족합니다.',
    saveBeforeTest:
      '저장하지 않은 변경 사항이 있습니다. 저장한 후 테스트할 수 있습니다.',
    saveFailed: '연결을 저장하지 못했습니다.',
    enabledSaved: '사용하도록 설정했습니다.',
    disabledSaved: '사용하지 않도록 설정했습니다.',
    enableFailed: '사용하도록 설정하지 못했습니다.',
    disableFailed: '사용하지 않도록 설정하지 못했습니다.',
    forbidden: '연결을 변경할 권한이 없습니다.',
    invalidSettings: '일부 설정이 올바르지 않습니다.',
    secretsNotConfigured:
      '서버에 비밀 키(SECRETS_KEYS)가 설정되지 않아 자격 증명을 저장할 수 없습니다.',
    secretUnavailable:
      '저장된 자격 증명을 현재 설정된 키로 열 수 없습니다. 다시 입력하세요.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
  },
  secret: {
    cleared: '삭제 예정',
    keepPlaceholder: '저장되어 있습니다. 비워 두면 그대로 유지됩니다.',
    clear: '지우기',
    undoClear: '유지',
    required: '필수 항목입니다.',
    generate: '생성',
    generated:
      '저장하기 전에 복사해 플랫폼에 입력하세요. 저장한 뒤에는 다시 표시되지 않습니다.',
  },
  runs: {
    title: '{{name}}의 실행 기록',
    description: '최근 동기화와 가져오기 기록으로, 30일간 보관됩니다.',
    loadFailed: '실행 기록을 불러오지 못했습니다.',
    empty: '아직 실행된 항목이 없습니다.',
    total: '총 {{total}}건',
    pageOf: '{{page}} / {{pageCount}} 페이지',
    previousPage: '이전 페이지',
    nextPage: '다음 페이지',
    kind: '종류',
    state: '상태',
    startedAt: '시작',
    detail: '결과',
    states: {
      running: '실행 중',
      succeeded: '성공',
      failed: '실패',
      skipped: '건너뜀',
    },
    kinds: {
      test: '테스트',
      sync: '동기화',
      pull: '가져오기',
      templates: '템플릿',
      gateway: '상시 연결',
    },
    counts: {
      read: '읽은 연결: {{value}}개',
      lost: '읽을 수 없는 연결: {{value}}개(추적 중지)',
      templates: '템플릿: {{value}}개',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: '대화',
    issues: '이슈',
    pullRequests: 'PR',
    code: '코드',
    notifications: '알림',
    mail: 'Mail',
  },
  capabilities: {
    title: '기능',
    ok: '권한이 갖춰져 있습니다',
    missing: '부족한 권한: {{permissions}}',
    missingUnnamed: '자격 증명에 필요한 권한이 없습니다.',
    unverified: '확인할 수 없음',
    none: '켜진 기능이 없습니다.',
    missingTag: '권한 부족',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: '연결',
    failures: '연속 실패 횟수',
    tabFailures_one: '{{count}}개 실패',
    tabFailures_other: '{{count}}개 실패',
    pausedUntil: '일시 중지 종료',
    runs: '실행 기록',
    notFound:
      '이 연결은 존재하지 않습니다. 이미 연결이 해제되었을 수 있습니다.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
  },
  copyField: {
    copy: '복사',
    copied: '복사했습니다.',
    open: '열기',
  },
  webhook: {
    title: 'Webhook',
    addressLater: '연결을 저장하면 주소가 표시됩니다.',
    description:
      '플랫폼이 이벤트를 보내는 주소입니다. 서명이 확인된 이벤트는 먼저 저장된 뒤 몇 초 후 처리되며, 실패하면 다시 시도합니다.',
    loadFailed: 'Webhook 정보를 불러오지 못했습니다.',
    address: 'Webhook 주소',
    lastReceivedAt: '마지막 수신',
    never: '수신 기록 없음',
    pending: '처리 대기',
    failed: '처리 실패',
    lastError: '마지막 실패 사유',
  },
  delete: {
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: '{{name}} 연결을 해제할까요?',
    description:
      '저장된 자격 증명, 실행 기록, 웹훅 수신함이 삭제되고 플랫폼은 다시 연결되지 않은 상태가 됩니다. 되돌릴 수 없습니다.',
    done: '연결을 해제했습니다.',
    failed: '연결을 해제하지 못했습니다.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default koKR;
