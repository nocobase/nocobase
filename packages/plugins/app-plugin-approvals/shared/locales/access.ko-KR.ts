import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessKoKR: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      '결재 Pro를 설치한 경우에만 적용됩니다. 결재 Pro를 사용하던 때 이 권한을 부여한 역할을 계속 불러올 수 있도록 남겨 둔 항목입니다. 결재 Pro를 다시 설치하지 않을 경우 끄세요.',
    businesses: {
      flows: {
        title: '결재 프로세스',
        description: '결재 프로세스 정의와 초안, 버전, 설정입니다.',
        actions: {
          view: {
            title: '결재 프로세스 보기',
          },
          manage: {
            title: '결재 프로세스 관리',
            description:
              '승인 흐름을 만들고 설계하며 테스트를 실행하고 코드 없는 후보 버전을 가져옵니다.',
          },
          code: {
            title: '승인 코드 편집',
            description:
              '사용자 지정 페이지와 시스템 권한으로 데이터베이스에 접근하는 후크를 작성하거나 가져옵니다.',
          },
          publish: {
            title: '승인 흐름 게시',
            description:
              '버전을 전환하고 흐름을 켜거나 끄며 활성 버전을 직접 편집할 수 있습니다.',
          },
          configure: {
            title: '결재 참여자 설정',
          },
          delete: {
            title: '결재 프로세스 삭제',
          },
        },
      },
      documents: {
        title: '결재 문서',
        description:
          '모든 결재 프로세스에서 제출된 문서와 이에 대한 관리자 기능입니다.',
        actions: {
          view: {
            title: '모든 결재 문서 보기',
          },
          manage: {
            title: '결재 문서 관리',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: '결재 작업 인계' },
        },
      },
    },
  },
};

export default accessKoKR;
