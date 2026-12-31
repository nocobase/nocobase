import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  nav: {
    plugins: '플러그인',
    pluginsDescription:
      '애플리케이션에서 사용하는 플러그인과 버전, 나머지 플러그인을 활성화하는 방법을 확인합니다.',
    edition: '에디션 및 지원',
    editionDescription:
      '사용 중인 에디션과 상용 에디션의 고급 기능을 확인하고, 추가 지원이 필요하면 문의하세요.',
  },
  editionSupport: {
    title: '에디션 및 지원',
    description:
      '사용 중인 에디션과 상용 에디션의 고급 기능을 확인하고, 추가 지원이 필요하면 문의하세요.',
    current: {
      title: '커뮤니티 에디션',
      description:
        '무료 오픈소스이며 운영 환경에서 바로 사용할 수 있습니다. 코드와 데이터는 자체 서버에 보관되며 폐쇄망 환경도 지원합니다.',
    },
    upgrade: {
      title: '상용 에디션으로 업그레이드',
      description:
        '일회성 영구 라이선스로 사용자 수와 앱 수 제한이 없습니다. 기존 코드와 데이터를 유지한 채 현재 애플리케이션을 바로 업그레이드할 수 있습니다.',
      portal: 'Customer Portal에서 업그레이드',
      pricing: '에디션 및 가격 비교',
    },
    professional: {
      title: '프로페셔널',
      description:
        '시각적 승인, 기업 계정 연동, 공식 기술 지원이 필요한 팀에 적합합니다.',
      includes: '커뮤니티의 모든 기능에 추가',
      features: {
        approvals: '승인 Pro: 시각적 디자이너, 투표, 전달 및 위임 인계',
        lifecycle: '라이프사이클 조건 분기 및 상위, 하위 플로우 연계',
        sso: 'LDAP / Active Directory 및 Feishu, DingTalk, WeCom 연동',
        databases: '추가 데이터베이스: Dameng, KingbaseES, OceanBase',
        studio: 'Studio 다중 역할 워크플로, 배포 승인 및 기업 로그인',
        support: '1회 배포 지원 및 전용 티켓 지원(12시간 이내 첫 응답)',
      },
    },
    enterprise: {
      title: '엔터프라이즈',
      description:
        '다중 팀 협업, 핵심 업무 시스템, 다중 고객 납품에 적합합니다.',
      includes: '프로페셔널의 모든 기능에 추가',
      features: {
        orgChart: '보고 체계 및 조직도(Excel 가져오기 및 변경 이력 지원)',
        audit:
          '데이터베이스 수준 감사 로그, 변경 전후 비교, 내보내기 및 보관 주기 관리',
        architecture: '멀티 포털, 멀티 앱 워크스페이스 및 멀티 테넌시',
        cluster: '고가용성 클러스터링(준비 상태 점검, Redis 및 RabbitMQ)',
        studio: 'Studio 품질 계획, 자동 릴리스 회귀 검증 및 환경 간 배포',
        priority:
          '3일간 배포, 교육 및 구축 지원과 우선 기술 지원(4시간 이내 첫 응답)',
      },
    },
    contact: {
      title: '어떤 에디션이 적합한지 고민되시나요?',
      description:
        '구축하려는 시스템, 예상 사용자 수, 오픈 일정을 알려주세요. 커뮤니티 에디션 사용 문의는 포럼에 남길 수 있습니다.',
      sales: '문의하기',
      forum: '커뮤니티 포럼',
    },
  },
  access: {
    section: '시스템',
    settings: { plugins: '플러그인' },
    actions: { read: '보기' },
  },
  page: {
    title: '플러그인',
    description:
      '애플리케이션의 플러그인과 활성화 여부를 확인합니다. 활성화하거나 비활성화하려면 해당 명령을 실행한 후 애플리케이션을 다시 시작하세요.',
    deployed:
      '플러그인을 활성화하려면 소스 프로젝트에 등록한 후 애플리케이션을 다시 배포하세요.',
    attention_one: '확인이 필요한 플러그인 {{count}}개를 맨 위에 표시합니다.',
    attention_other: '확인이 필요한 플러그인 {{count}}개를 맨 위에 표시합니다.',
    search: '이름 또는 패키지 이름으로 검색',
    refresh: '새로 고침',
    empty: '조건에 맞는 플러그인이 없습니다',
    loadFailed: '플러그인을 불러오지 못했습니다',
    noPlugins: '플러그인이 없습니다',
    noPluginsHint: '이 앱에 등록된 플러그인이 여기에 표시됩니다.',
  },
  filters: {
    label: '표시',
    all: '전체',
    enabled: '활성',
    disabled: '비활성',
    attention: '확인 필요',
    reset: '초기화',
  },
  source: {
    label: '출처',
    all: '모든 출처',
    official: '공식',
    custom: '사용자 정의',
    'third-party': '서드파티',
  },
  columns: {
    plugin: '플러그인',
    version: '버전',
    status: '상태',
    actions: '관리',
  },
  status: {
    enabled: '활성',
    skillsOnly: '활성 · 스킬 전용',
    enabledAttention: '활성 · 확인 필요',
    disabled: '비활성',
    preinstalled: '비활성 · 설치됨',
    disabledAttention: '비활성 · 확인 필요',
    unknown: '확인 불가 · 다시 빌드 필요',
    loading: '불러오는 중',
    refreshing: '새로 고치는 중',
  },
  edition: {
    pro: '프로페셔널 에디션',
    enterprise: '엔터프라이즈 에디션',
  },
  policy: {
    deprecated: '사용 비권장',
  },
  reasons: {
    partialData:
      '일부만 활성화되어 있습니다. 데이터와 API가 등록되지 않아 이 플러그인의 기능을 불러오지 못합니다. 복구 명령을 실행해 주세요.',
    partialPages:
      '일부만 활성화되어 있습니다. 페이지가 등록되지 않아 표시되지 않습니다. 복구 명령을 실행해 주세요.',
    partialCli:
      '일부만 활성화되어 있습니다. 이 플러그인의 pnpm nocobase 명령이 등록되지 않았습니다. 복구 명령을 실행해 주세요.',
    devDependency:
      '활성화되어 있지만 배포할 때 포함되지 않아 운영 환경에서는 사용할 수 없습니다. 복구 명령을 실행해 주세요.',
    notDeclared:
      '활성화되어 있지만 애플리케이션의 package.json에 선언되어 있지 않습니다. 복구 명령을 실행하면 다시 선언됩니다.',
    missingRequires_one:
      '“{{title}}” 플러그인에 필요한 플러그인이 비활성 상태입니다: {{names}}',
    missingRequires_other:
      '“{{title}}” 플러그인에 필요한 플러그인이 비활성 상태입니다: {{names}}',
    other:
      '이 애플리케이션에 완전히 설정되지 않았습니다. 활성화 명령을 다시 실행해 주세요.',
    requiresFirst_one:
      '먼저 활성화할 플러그인: {{names}}(활성화 명령에 포함됨)',
    requiresFirst_other:
      '먼저 활성화할 플러그인: {{names}}(활성화 명령에 포함됨)',
    unknown:
      '이전 방식으로 빌드한 애플리케이션이므로 이 명령줄 플러그인이 활성화되어 있는지 확인할 수 없습니다. pnpm build를 다시 실행하고 배포하면 확인할 수 있습니다.',
  },
  actions: {
    commands: '명령',
    commandsFor: '“{{title}}” 명령',
    enable: '활성화 방법',
    enableFor: '“{{title}}” 활성화 방법',
    close: '닫기',
    done: '완료',
  },
  commands: {
    title: '“{{title}}” 명령',
    description:
      '애플리케이션 코드 디렉터리에서 명령을 하나씩 실행한 후 애플리케이션을 다시 시작하세요. 운영 환경에서는 다시 빌드하고 배포하세요.',
    fixTitle: '복구',
    fix: '필요한 모든 위치에 다시 등록해 문제를 해결합니다.',
    updateTitle: '업데이트',
    update: '최신 버전으로 업데이트합니다.',
    disableTitle: '비활성화',
    unregister:
      '비활성화하고 개발용 의존성으로 남겨 둡니다. 데이터는 삭제되지 않습니다.',
    blockedByDependents_one:
      '다음 플러그인에서 필요로 하므로 단독으로 비활성화할 수 없습니다: {{names}}. 이 순서대로 비활성화하세요: {{order}}.',
    blockedByDependents_other:
      '다음 플러그인에서 필요로 하므로 단독으로 비활성화할 수 없습니다: {{names}}. 이 순서대로 비활성화하세요: {{order}}.',
    blockedByCode_one:
      '애플리케이션 코드에서 사용 중이므로 아직 비활성화할 수 없습니다: {{files}}. 먼저 해당 import를 삭제하세요.',
    blockedByCode_other:
      '애플리케이션 코드에서 사용 중이므로 아직 비활성화할 수 없습니다: {{files}}. 먼저 해당 import를 모두 삭제하세요.',
    restoreDependency:
      '애플리케이션의 package.json에 선언되어 있지 않습니다. 비활성화하기 전에 복구 명령을 실행하거나 {{packageName}} 패키지를 dependencies에 다시 추가하세요.',
    optionalDependents_one:
      '다음 플러그인은 이 플러그인 없이도 작동하지만 관련 기능은 사용할 수 없게 됩니다: {{names}}.',
    optionalDependents_other:
      '다음 플러그인은 이 플러그인 없이도 작동하지만 관련 기능은 사용할 수 없게 됩니다: {{names}}.',
  },
  enable: {
    title: '“{{title}}” 활성화',
    description: '애플리케이션 코드 디렉터리에서 다음 명령을 실행하세요.',
    requires_one:
      '“{{title}}” 플러그인에 필요한 다음 플러그인도 아직 활성화되지 않았습니다: {{names}}. 이 명령으로 먼저 활성화합니다.',
    requires_other:
      '“{{title}}” 플러그인에 필요한 다음 플러그인도 아직 활성화되지 않았습니다: {{names}}. 이 명령으로 먼저 활성화합니다.',
    optional_one:
      '선택 사항인 플러그인: {{names}}. “{{title}}” 플러그인은 이 플러그인 없이도 작동하지만, 활성화하면 더 많은 기능을 사용할 수 있습니다. 이 명령에는 포함되어 있지 않습니다.',
    optional_other:
      '선택 사항인 플러그인: {{names}}. “{{title}}” 플러그인은 이 플러그인들 없이도 작동하지만, 활성화하면 더 많은 기능을 사용할 수 있습니다. 이 명령에는 포함되어 있지 않습니다.',
    development:
      '로컬 개발: 실행한 후 pnpm dev를 다시 시작하고 이 페이지를 새로 고치면 활성 상태로 표시됩니다.',
    live: '운영 환경: 변경 사항을 커밋하고 pnpm build --tar를 실행한 후 설치 프로그램으로 업그레이드하세요.',
    data: '처음 시작할 때 플러그인의 테이블이 생성됩니다. 나중에 plugin unregister로 비활성화해도 데이터는 남아 있습니다.',
  },
  dialog: {
    copy: '복사',
    copied: '복사했습니다',
    copyLine: '복사: {{line}}',
    copiedLine: '복사했습니다: {{line}}',
    copyFailed: '복사하지 못했습니다. 명령을 직접 선택해 복사해 주세요.',
    close: '확인',
  },
  listFeedback: {
    clear: '필터 지우기',
    loading: '플러그인 불러오는 중',
    refreshFailed:
      '새로 고치지 못했습니다. 이전에 불러온 플러그인을 표시합니다.',
    retry: '다시 시도',
    retrying: '다시 시도 중…',
    signIn: '로그인',
    forbidden: '플러그인을 볼 권한이 없습니다',
    unauthenticated: '세션이 만료되었습니다. 다시 로그인해 주세요.',
  },
  pendingFeedback: {
    longWait: '평소보다 오래 걸리고 있습니다. 조금 더 기다려 주세요.',
    working: '처리 중…',
  },
};

export default koKR;
