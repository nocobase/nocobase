import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  nav: {
    plugins: '플러그인',
    pluginsDescription:
      '이 애플리케이션이 사용하는 플러그인과 버전, 그리고 나머지 플러그인을 활성화하는 방법입니다.',
  },
  access: {
    section: '시스템',
    settings: { plugins: '플러그인' },
    actions: { read: '보기' },
  },
  page: {
    title: '플러그인',
    description:
      '이 애플리케이션이 사용하는 플러그인입니다. 플러그인을 활성화하거나 비활성화하면 애플리케이션 코드가 바뀌고 다시 시작한 뒤에 적용되므로, 이 페이지에서는 스위치 대신 실행할 명령을 안내합니다.',
    deployed:
      '플러그인을 활성화하려면 소스 프로젝트에서 등록한 뒤 애플리케이션을 다시 배포하세요.',
    attention_one: '플러그인 {{count}}개에 확인이 필요하며 맨 위에 표시됩니다.',
    attention_other:
      '플러그인 {{count}}개에 확인이 필요하며 맨 위에 표시됩니다.',
    search: '이름 또는 패키지로 검색',
    refresh: '새로 고침',
    refreshing: '새로 고치는 중…',
    empty: '일치하는 플러그인이 없습니다.',
  },
  filters: {
    label: '표시',
    all: '전체 {{count}}',
    enabled: '활성화됨 {{count}}',
    disabled: '활성화 안 됨 {{count}}',
    attention: '확인 필요 {{count}}',
  },
  columns: {
    plugin: '플러그인',
    version: '버전',
    status: '상태',
    actions: '작업',
  },
  groups: {
    enabled: '활성화됨 {{count}}',
    disabled: '활성화 안 됨 {{count}}',
  },
  status: {
    enabled: '활성화됨',
    skillsOnly: '활성화됨 · Skill만',
    enabledAttention: '활성화됨 · 확인 필요',
    disabled: '활성화 안 됨',
    preinstalled: '활성화 안 됨 · 사전 설치됨',
    disabledAttention: '활성화 안 됨 · 확인 필요',
    unknown: '확인할 수 없음 · 다시 빌드',
    loading: '불러오는 중',
    refreshing: '새로 고치는 중',
  },
  edition: {
    pro: '프로페셔널',
    enterprise: '엔터프라이즈',
  },
  policy: {
    deprecated: '지원 중단',
  },
  reasons: {
    partialData:
      '일부만 활성화되었습니다. 데이터와 API가 등록되지 않아 제공하는 내용이 로드되지 않습니다. 복구 명령을 실행해 해결하세요.',
    partialPages:
      '일부만 활성화되었습니다. 페이지가 등록되지 않아 표시되지 않습니다. 복구 명령을 실행해 해결하세요.',
    partialCli:
      '일부만 활성화되었습니다. pnpm nocobase 명령이 없습니다. 복구 명령을 실행해 해결하세요.',
    devDependency:
      '활성화되어 있지만 애플리케이션을 배포할 때 포함되지 않아 운영 중인 애플리케이션에는 빠지게 됩니다. 복구 명령을 실행해 해결하세요.',
    notDeclared:
      '활성화되어 있지만 애플리케이션의 package.json에 선언되어 있지 않습니다. 복구 명령을 실행해 다시 선언하세요.',
    missingRequires_one:
      '“{{title}}”에 필요한 플러그인이 활성화되어 있지 않습니다: {{names}}',
    missingRequires_other:
      '“{{title}}”에 필요한 플러그인이 활성화되어 있지 않습니다: {{names}}',
    other:
      '이 애플리케이션에 완전히 설정되지 않았습니다. 활성화 명령을 다시 실행해 해결하세요.',
    requiresFirst_one: '먼저 활성화: {{names}} (활성화 명령에 포함됨)',
    requiresFirst_other: '먼저 활성화: {{names}} (활성화 명령에 포함됨)',
    unknown:
      '이 애플리케이션은 등록된 명령줄 플러그인을 빌드가 기록하기 전에 빌드되어, 이 플러그인이 활성화되었는지 여기서 확인할 수 없습니다. pnpm build를 다시 실행하고 다시 배포하면 확인할 수 있습니다.',
  },
  actions: {
    commands: '명령',
    commandsFor: '{{title}} 명령',
    enable: '활성화 방법',
    enableFor: '{{title}} 활성화 방법',
    close: '닫기',
  },
  commands: {
    referencesUnknown:
      '이 배포는 애플리케이션 자체 코드가 어떤 플러그인을 참조하는지 기록하기 전에 빌드되어 여기서는 확인할 수 없습니다. 소스 프로젝트에서 plugin unregister가 거부되면 먼저 수정할 파일을 알려 줍니다.',
    title: '{{title}} 명령',
    description:
      '애플리케이션 코드 디렉터리에서 각 명령을 하나씩 실행한 뒤 애플리케이션을 다시 시작하세요. 운영 중인 애플리케이션은 다시 빌드하고 배포하세요.',
    fixTitle: '복구',
    fix: '등록되어야 할 모든 곳에 다시 등록하여 확인이 필요한 문제를 해결합니다.',
    updateTitle: '업데이트',
    update: '최신 버전으로 업데이트합니다.',
    disableTitle: '비활성화',
    unregister: '비활성화하고 개발 의존성으로 유지합니다. 데이터는 보존됩니다.',
    noDependents:
      '이 플러그인에 의존하는 활성화된 플러그인이 없으므로 단독으로 비활성화할 수 있습니다.',
    blockedByDependents_one:
      '단독으로 비활성화할 수 없습니다. 다음 플러그인이 이 플러그인에 의존합니다: {{names}}. 이 순서대로 비활성화하세요: {{order}}.',
    blockedByDependents_other:
      '단독으로 비활성화할 수 없습니다. 다음 플러그인이 이 플러그인에 의존합니다: {{names}}. 이 순서대로 비활성화하세요: {{order}}.',
    blockedByCode_one:
      '아직 비활성화할 수 없습니다. 애플리케이션 자체 코드가 다음 파일에서 이 플러그인을 가져옵니다: {{files}}. 먼저 해당 import를 제거하세요.',
    blockedByCode_other:
      '아직 비활성화할 수 없습니다. 애플리케이션 자체 코드가 다음 파일에서 이 플러그인을 가져옵니다: {{files}}. 먼저 해당 import를 모두 제거하세요.',
    restoreDependency:
      '애플리케이션의 package.json에 이 플러그인의 선언이 없습니다. 비활성화하기 전에 복구 명령을 실행하거나 {{packageName}}을(를) dependencies에 다시 추가하세요.',
    optionalDependents_one:
      '다음 플러그인이 이 플러그인을 선택적으로 사용합니다: {{names}}. 이 플러그인 없이도 작동하지만 이 플러그인이 필요한 기능은 사용할 수 없습니다.',
    optionalDependents_other:
      '다음 플러그인이 이 플러그인을 선택적으로 사용합니다: {{names}}. 이 플러그인 없이도 작동하지만 이 플러그인이 필요한 기능은 사용할 수 없습니다.',
  },
  enable: {
    title: '{{title}} 활성화',
    description: '애플리케이션 코드 디렉터리에서 실행하세요:',
    requires_one:
      '{{title}}에는 아직 활성화되지 않은 다음 플러그인이 필요합니다: {{names}}. 명령이 이를 먼저 활성화합니다.',
    requires_other:
      '{{title}}에는 아직 활성화되지 않은 다음 플러그인이 필요합니다: {{names}}. 명령이 이를 먼저 활성화합니다.',
    optional_one:
      '다음 플러그인은 선택 사항입니다: {{names}}. {{title}}은(는) 이 플러그인 없이도 작동하며, 활성화하면 더 많은 기능에 사용합니다. 명령에는 포함되지 않습니다.',
    optional_other:
      '다음 플러그인은 선택 사항입니다: {{names}}. {{title}}은(는) 이 플러그인 없이도 작동하며, 활성화하면 더 많은 기능에 사용합니다. 명령에는 포함되지 않습니다.',
    development:
      '로컬 개발: 실행한 뒤 pnpm dev를 다시 시작하고 이 페이지를 새로 고치면 활성화된 것을 확인할 수 있습니다.',
    live: '운영 중인 애플리케이션: 변경 사항을 커밋하고 pnpm build --tar를 실행한 뒤 설치 프로그램으로 업그레이드하세요.',
    data: '처음 시작할 때 테이블이 생성됩니다. 나중에 plugin unregister로 비활성화해도 데이터는 보존됩니다.',
  },
  dialog: {
    copy: '복사',
    copied: '복사됨',
    copyLine: '{{line}} 복사',
    copiedLine: '{{line}} 복사됨',
    copyFailed: '복사하지 못했습니다. 명령을 선택해 복사하세요.',
    close: '확인',
  },
  listFeedback: {
    clear: '필터 지우기',
    loading: '플러그인 불러오는 중',
    refreshFailed:
      '새로 고치지 못했습니다. 이전에 불러온 플러그인을 표시합니다',
    retry: '다시 시도',
    retrying: '다시 시도하는 중…',
    signIn: '로그인',
    empty: '플러그인 없음',
    noResults: '일치하는 플러그인 없음',
    forbidden: '플러그인을 볼 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다. 다시 로그인하세요',
    failed: '플러그인을 불러오지 못했습니다',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 계속 기다려도 됩니다.',
    working: '처리 중…',
  },
};

export default koKR;
