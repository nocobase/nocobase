import audit from '../../locales/vi-VN.js';
import type enUS from './en-US.js';

const resource: typeof enUS = {
  ...audit,
  scheduler: {
    idle: {
      title: 'Bảo trì khóa API',
      description:
        'Tắt các khóa lâu không dùng theo quy tắc khóa và gửi nhắc nhở về khóa không dùng hoặc sắp hết hạn.',
    },
  },
  reminders: {
    unnamedKey: 'Khóa API',
    expiry: {
      title: 'Khóa API “{{name}}” sắp hết hạn',
      body: '“{{name}}” hết hạn vào {{date}}. Hãy xoay vòng khóa trước ngày đó để tiếp tục sử dụng.',
    },
    idle: {
      title: 'Khóa API “{{name}}” sắp bị tắt',
      body: '“{{name}}” đã lâu không được sử dụng. Nếu vẫn không được dùng, khóa sẽ bị tắt vào {{date}}.',
    },
  },
};

export default resource;
