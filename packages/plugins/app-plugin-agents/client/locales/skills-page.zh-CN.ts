import type { LocaleResource } from '@nocobase/i18n';

import type skillsPageEnUS from './skills-page.en-US.js';

const skillsPageZhCN: LocaleResource<typeof skillsPageEnUS> = {
  skillsPage: {
    description:
      '可复用的说明和配套文件。Agent 在任务需要时读取，比写进提示词更容易维护和复用。',
    importZip: '导入 zip',
    newSkill: '新建技能',
    tabs: {
      label: '筛选技能',
      all: '全部',
      global: '全局',
      unused: '未使用',
    },
    search: '搜索名称或描述',
    noMatch: '没有符合条件的技能。',
    columns: {
      skill: '技能',
      usedBy: '用于',
      files: '文件',
      version: '版本',
      updated: '最近修改',
    },
    globalAll: '全局 · 所有 Agent',
    unused: '未使用',
    elsewhere: '其他挂载',
    fileCount_one: '{{count}} 个',
    fileCount_other: '{{count}} 个',
    actionsFor: '{{name}} 的操作',
    menu: {
      open: '详情',
      edit: '编辑',
      export: '导出',
    },
    empty: {
      title: '还没有技能',
      description:
        '把常用的做法写成技能，例如导出报表的步骤、评审代码的规范。Agent 需要时会自动读取。',
    },
    new: {
      title: '新建技能',
      description: '名称和描述会写进 SKILL.md 的文件头，不用手写 YAML。',
      name: '名称',
      nameHint: '小写字母、数字和连字符，会作为技能的目录名。',
      nameInvalid: '只能使用小写字母、数字和单个连字符，例如 export-orders。',
      descriptionLabel: '描述',
      descriptionHint:
        '写清楚做什么、什么时候用。Agent 靠它判断要不要读取这个技能。',
      descriptionRequired: '请填写描述。',
      start: '从哪里开始',
      template: '模板',
      templateHint: '包含「何时使用、步骤、示例」',
      zip: '导入 zip',
      zipHint: '已有的技能目录，含 SKILL.md',
      create: '创建并编辑',
      chooseZip: '选择 zip',
    },
    import: {
      title: '导入技能',
      description: '上传技能目录的 zip，里面要有 SKILL.md。',
      choose: '选择 zip 文件',
      change: '更换文件',
      chosen: '{{size}} · 可以导入',
      hint: '已有同名技能时不能导入；要更新它，请在技能详情的「更多」里导入新版本。',
      import: '导入',
    },
    detail: {
      modified: '{{name}} 修改于 {{time}}',
      modifiedNoName: '修改于 {{time}}',
      usedBy: '用于 {{list}}',
      usedByAll: '所有 Agent',
      more: '更多',
      tabs: {
        content: '内容',
        usage: '使用范围',
        versions: '版本 · {{version}}',
      },
    },
    usage: {
      globalTitle: '全局技能',
      globalHint: '打开后，所有 Agent 的所有对话都会带上它。适合规范类技能。',
      agents: 'Agent',
      agentsHint: '只有这些 Agent 会读取它。',
      add: '添加到 Agent',
      remove: '移除',
      removeFrom: '从 {{name}} 移除',
      noAgents: '还没有 Agent 读取它。',
      noneToAdd: '所有 Agent 都已读取它。',
      online: '模型 API',
      added: '已添加到 {{name}}',
      removed: '已从 {{name}} 移除',
      others: '其他挂载',
      othersHint: '在这些地方运行时自动带上。',
    },
    versions: {
      noNote: '没有备注',
      compareCurrent: '对比当前',
      footer:
        '每次保存都是一个新版本，Agent 总是使用当前版本。恢复会把旧版本另存为新版本。',
      restoreVersion: '恢复 v{{version}}',
      close: '关闭',
      unchangedFiles: '{{files}} 无改动',
      exportVersion: '导出 v{{version}}',
    },
    edit: {
      title: '编辑',
      unsaved: '有未保存的修改',
      hint: '保存后成为 v{{version}}，使用它的 Agent 立即生效。',
      discard: '放弃修改',
      save: '保存为 v{{version}}',
    },
  },
};

export default skillsPageZhCN;
