import type enUS from './en-US.js';
import accessZhCN from '../../shared/locales/access.zh-CN.js';

const zhCN: typeof enUS = {
  scheduler: {
    skills: {
      title: '清理技能文件',
      description: '删除超过宽限期且未被引用的技能文件。',
    },
    runs: {
      title: '清理运行数据',
      description: '删除智能体已结束运行的过期过程数据。',
    },
    archived: {
      title: '删除已归档对话',
      description: '删除超过保留期的已归档对话。',
    },
  },
  ...accessZhCN,
  runnerConversation: {
    title: '对话：{{title}}',
    other: '他人对话',
    untitled: '新对话',
  },
};

export default zhCN;
