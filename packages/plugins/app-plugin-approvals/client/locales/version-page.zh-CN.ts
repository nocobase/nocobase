import type admin from './admin.en-US.js';

const versionPage: (typeof admin)['versionPage'] = {
  tabs: {
    flow: '流程',
  },
  enable: '启用',
  flowSwitch: '启用审批流程',
  invalidVersion: '版本“{{version}}”不存在',
  versionFailed: '无法加载此版本',
  noVersion: '此审批还没有版本',
  noVersionHint: '从代码仓库导入它的定义以创建第一个版本。',
  versions: {
    activate: '使用此版本',
    activated: 'V{{no}} 已设为当前版本',
    history: '版本历史',
    viewing: '正在查看',
    view: '查看',
    actionsOf: 'V{{no}} 的操作',
    remove: '删除版本',
    deleteCurrent: '先启用其他版本，才能删除此版本。',
  },
};

export default versionPage;
