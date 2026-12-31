import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: '重置演示数据',
      description: '检查是否到达每日重置时间，按时恢复演示数据。',
    },
  },
  authorization: {
    title: '演示数据',
    read: '查看',
    manage: '生成和清空',
    configuration: '演示配置',
    configure: '配置',
  },
  errors: {
    readOnly: '演示模式不能修改',
  },
};
export default resource;
