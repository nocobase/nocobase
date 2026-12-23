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
              '결재 프로세스를 만들고 설계하며, 코드 작성, 테스트 실행, 버전 가져오기, 사용할 버전 선택을 할 수 있습니다. 이 권한이 있는 사용자나 사용자를 대신하는 에이전트는 훅을 작성할 수 있습니다. 훅은 결재 트랜잭션 안에서 시스템 수준의 데이터베이스 권한으로 실행되며, 결재 전용 테이블을 제외한 모든 테이블을 읽고 쓸 수 있습니다. 시스템 관리자와 동등한 권한이므로 시스템 관리자에게만 부여하세요.',
          },
          configure: {
            title: '결재 참여자 설정',
          },
          delete: {
            title: '결재 프로세스 삭제',
            humanOnly: '삭제한 결재 프로세스는 복구할 수 없습니다.',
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
            humanOnly:
              '결재 강제 종료 등의 관리자 기능은 다른 사용자의 업무에 영향을 주므로 사용자가 직접 실행해야 합니다.',
          },
        },
      },
    },
  },
};

export default accessKoKR;
