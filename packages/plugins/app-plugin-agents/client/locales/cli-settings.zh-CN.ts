import type cliSettingsEnUS from './cli-settings.en-US.js';

/** 系统设置 › AI › CLI。 */
const cliSettingsZhCN: typeof cliSettingsEnUS = {
  cliSettings: {
    title: 'CLI 访问',
    menu: 'CLI',
    description:
      '允许成员在外部 Coding Agent 和终端中安装并使用当前应用的 CLI，统一受账号认证、角色权限与行级规则约束。',
    status: { enabled: '已启用', disabled: '未启用', readOnly: '仅只读模式' },
    readOnlyAccess:
      '你有「查看配置」权限。如需修改 CLI 配置，请申请「管理配置」权限。',
    storeDisabled: '配置存储未开启，这些设置来自部署配置，无法在此修改。',
    loadFailed: '无法加载 CLI 访问设置',
    enable: {
      title: '启用外部 CLI 访问',
      description:
        '关闭时拒绝外部 CLI 安装、命令清单发现及直接调用，不影响平台托管运行环境与在线 Agent。你可以先在下方配置命令名和开放模块后再开启。',
    },
    readOnly: {
      title: '仅允许只读操作',
      description:
        '开启后，外部 CLI 客户端只能执行只读命令，写入与状态变更命令将被隐藏并拒绝。',
    },
    brand: {
      binLabel: 'CLI 命令名',
      binFormatError:
        '请使用 2 到 32 位小写字母、数字或连字符，且以小写字母开头。',
      binReservedError:
        '「{{bin}}」为系统保留命令名，容易与常用终端命令冲突，请更换其他名称。',
      binNotEditable:
        '当前应用通过外部 npm 包分发 CLI，命令名由该包固定，无法在此修改。',
      envPrefixHint:
        '环境变量前缀将同步为 {{prefix}}_SERVER 与 {{prefix}}_API_KEY。',
      displayNameLabel: 'CLI 显示名称',
      displayNameHint:
        '用于安装弹窗、帮助信息与 Agent Skill 中的应用名称；留空时默认使用「{{fallback}}」。',
      renameWarning:
        '将命令名从 {{from}} 改为 {{to}} 会对新安装和更新生效。已安装成员运行「{{from}} update」即可平滑切换到「{{to}}」。',
    },
    install: {
      title: '安装脚本',
      description:
        '成员需要「业务操作」中的「在外部 Agent 中使用」权限，才能签发临时下载凭证并完成设备码登录。',
      notBuilt: '尚未构建',
      copy: '复制命令',
      copied: '已复制安装命令',
      guide: '安装指引',
    },
    builtInCommands: '内置命令：',
    excludedNote:
      '未对外暴露的路由不会出现在 CLI 清单中；高危操作仍需显式授权后方可执行。',
    modules: {
      title: '模块开放范围',
      description:
        '按模块设置允许外部 CLI 发现和调用的命令范围。命令仅在调用者本人也有对应权限时可用。',
      open: '已开放 {{open}} / {{total}} 个模块',
      readOnlyBanner:
        '当前已开启「仅允许只读操作」，下方每个模块的可用命令数已自动过滤掉写操作。',
      search: '搜索模块或命令…',
      clearSearch: '清空搜索',
      business: '业务模块',
      system: '系统与管理模块',
      groupOpen: '已开放 {{open}} / {{total}}',
      blocked: '已屏蔽',
      commandCount: '{{count}} 个命令',
      viewCommands: '查看命令',
      hideCommands: '收起命令',
      noMatch: '未找到匹配的模块或命令',
      empty: '暂无提供 CLI 命令的模块',
      emptyHint: '安装的插件提供 CLI 命令后，对应模块会显示在这里。',
      read: '读取',
      write: '写入',
    },
    securityHint:
      '安全提示：若需对自动化脚本或特定外部 Agent 做更细粒度的命令限制（例如仅允许查看记录、不允许修改），请在「API 密钥」中签发最小权限的受限 API 密钥。',
    unsaved: {
      badge: '未保存',
      message: 'CLI 访问配置有未保存的更改',
      reset: '重置',
      save: '保存配置',
      saved: '配置已保存并即时生效',
      conflict: '其他人刚修改了配置，已显示最新设置，请重新修改。',
    },
  },
};

export default cliSettingsZhCN;
