import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  scheduler: {
    reset: {
      title: '데모 데이터 초기화',
      description:
        '매일 정해진 시간이 되면 데모 데이터를 처음 상태로 되돌립니다.',
    },
  },
  authorization: {
    title: '데모 데이터',
    read: '보기',
    manage: '생성 및 삭제',
    configuration: '데모 설정',
    configure: '설정 변경',
  },
  errors: {
    readOnly: '데모 환경에서는 변경 사항을 저장할 수 없습니다.',
  },
};

export default koKR;
