import audit from '../../locales/ko-KR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API 키 관리',
      description:
        '규칙에 따라 유휴 키를 비활성화하고 미사용 및 만료 알림을 보냅니다.',
    },
  },
};

export default resource;
