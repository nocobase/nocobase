import audit from '../../locales/vi-VN.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Bảo trì khóa API',
      description:
        'Tắt khóa không hoạt động theo quy tắc và gửi nhắc nhở về việc không sử dụng và hết hạn.',
    },
  },
};

export default resource;
