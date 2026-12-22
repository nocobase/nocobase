import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: '스킬 파일 정리',
      description:
        '어디에서도 사용하지 않는 스킬 파일을 유예 기간이 지나면 삭제합니다.',
    },
    runs: {
      title: '실행 데이터 정리',
      description:
        '종료된 에이전트 실행에서 보존 기간이 지난 처리 데이터를 삭제합니다.',
    },
    archived: {
      title: '보관된 대화 삭제',
      description: '보존 기간이 지난 보관된 대화를 삭제합니다.',
    },
  },
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: '에이전트와 스킬',
        description: '에이전트와 에이전트가 사용하는 스킬입니다.',
        actions: {
          edit: {
            title: '에이전트와 스킬 관리',
            description:
              '에이전트의 설정, 스킬, 변수를 변경하고 에이전트를 보관, 복원, 삭제하며 스킬을 편집할 수 있습니다. 편집하는 사용자에게 없는 권한은 에이전트에 부여할 수 없습니다.',
            related: '에이전트와 스킬 관리(소유한 에이전트와 만든 스킬)',
            relatedLabel: '내가 소유한 에이전트와 만든 스킬',
            relatedHint: '내가 소유자인 에이전트와 내가 만든 스킬',
            all: '에이전트와 스킬 관리(전체)',
          },
        },
      },
      cli: {
        title: '애플리케이션 CLI',
        description:
          '외부 코딩 에이전트에서 애플리케이션 CLI를 설치하여 사용합니다.',
        actions: {
          use: {
            title: '외부 에이전트에서 사용',
            description:
              '애플리케이션 CLI를 다운로드하고 외부 코딩 에이전트에서 로그인할 수 있습니다.',
            all: '애플리케이션 CLI 사용',
          },
        },
      },
      mcpClient: {
        title: 'MCP 클라이언트',
        description: 'API 키로 외부 AI 클라이언트를 연결합니다.',
        actions: {
          use: {
            title: 'MCP 사용',
            description:
              'MCP 액세스를 통해 외부 AI 클라이언트를 애플리케이션에 연결할 수 있습니다. 호출하는 사용자의 권한 범위에서만 사용할 수 있습니다.',
            all: 'MCP 사용',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: '에이전트',
        runners: '실행 환경',
        prices: '사용량',
        services: '모델 서비스',
        skills: '스킬',
        mcp: 'MCP 액세스',
      },
    },
    mcpSettings: { read: '설정 보기', manage: '설정 관리' },
    actions: { read: '보기', manage: '관리' },
    humanOnly: {
      servicesManage:
        '모델 서비스를 관리할 때 제공업체 키가 저장되므로 로그인한 사용자가 직접 관리해야 합니다.',
      cliUse:
        '애플리케이션 CLI는 로그인한 사용자가 직접 설치해야 합니다. API 키로는 다운로드 토큰을 발급할 수 없습니다.',
      mcpManage:
        'MCP 액세스의 공개 범위는 로그인한 사용자가 직접 변경해야 합니다. API 키로는 변경할 수 없습니다.',
    },
    keyScopes: {
      agents: {
        title: '에이전트',
        description:
          '에이전트, 스킬, 실행을 보고, 에이전트와 스킬을 변경하며, 실행을 취소하거나 다시 시도합니다.',
      },
      runners: {
        title: '실행 환경',
        description: '실행 환경과 등록 토큰을 보고, 실행 환경을 관리합니다.',
      },
      prices: {
        title: '사용량',
        description:
          '모든 실행의 사용량과 비용 추정에 쓰이는 모델 가격을 보고, 가격을 변경합니다.',
      },
      services: {
        title: '모델 서비스',
        description:
          '모델 서비스와 제공하는 모델을 봅니다. 키는 표시되지 않습니다.',
      },
    },
  },
  runnerConversation: {
    title: '대화: {{title}}',
    other: '다른 사용자의 대화',
    untitled: '새 대화',
  },
};

export default koKR;
