import audit from '../../locales/ko-KR.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'API 키 정기 점검',
      description:
        '키 규칙에 따라 오래 사용하지 않은 키를 비활성화하고, 미사용 및 만료 예정 알림을 보냅니다.',
    },
  },
  reminders: {
    unnamedKey: 'API 키',
    expiry: {
      title: '“{{name}}” API 키가 곧 만료됩니다',
      body: '“{{name}}” 키가 {{date}}에 만료됩니다. 계속 사용하려면 그 전에 교체해 주세요.',
    },
    idle: {
      title: '“{{name}}” API 키가 비활성화될 예정입니다',
      body: '“{{name}}” 키가 한동안 사용되지 않았습니다. 계속 사용하지 않으면 {{date}}에 비활성화됩니다.',
    },
  },
};

export default resource;
