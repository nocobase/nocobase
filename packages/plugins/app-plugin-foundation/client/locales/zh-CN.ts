import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const zhCN: LocaleResource<typeof enUS> = {
  nav: {
    plugins: '插件',
    pluginsDescription:
      '这个应用用了哪些插件、各是什么版本，以及怎样启用其他插件。',
  },
  access: {
    section: '系统',
    settings: { plugins: '插件' },
    actions: { read: '查看' },
  },
  page: {
    title: '插件',
    description:
      '这个应用用了哪些插件。启用或停用插件会改动应用代码，重启后才生效，所以这里不放开关，只给出要执行的命令。',
    deployed: '要启用插件，请在源项目中注册插件，然后重新部署应用。',
    attention_one: '{{count}} 个插件需要注意，已排在最前面。',
    attention_other: '{{count}} 个插件需要注意，已排在最前面。',
    search: '搜索名称或包名',
    refresh: '刷新',
    refreshing: '正在刷新…',
    empty: '没有符合条件的插件。',
  },
  filters: {
    label: '显示',
    all: '全部 {{count}}',
    enabled: '已启用 {{count}}',
    disabled: '未启用 {{count}}',
    attention: '需要注意 {{count}}',
  },
  columns: {
    plugin: '插件',
    version: '版本',
    status: '状态',
    actions: '操作',
  },
  groups: {
    enabled: '已启用 {{count}}',
    disabled: '未启用 {{count}}',
  },
  status: {
    enabled: '已启用',
    skillsOnly: '已启用 · 只含 Skill',
    enabledAttention: '已启用 · 需要注意',
    disabled: '未启用',
    preinstalled: '未启用 · 已预装',
    disabledAttention: '未启用 · 需要注意',
    unknown: '无法确认 · 需重新构建',
    loading: '加载中',
    refreshing: '正在刷新',
  },
  edition: {
    pro: '专业版',
    enterprise: '企业版',
  },
  policy: {
    deprecated: '已弃用',
  },
  reasons: {
    partialData:
      '只启用了一部分：它的数据与接口没有注册，所提供的内容都加载不出来。执行修复命令即可修复。',
    partialPages:
      '只启用了一部分：它的页面没有注册，不会显示。执行修复命令即可修复。',
    partialCli:
      '只启用了一部分：缺少它的 pnpm nocobase 命令。执行修复命令即可修复。',
    devDependency:
      '已启用，但部署应用时不会带上，线上应用会缺少它。执行修复命令即可修复。',
    notDeclared:
      '已启用，但应用的 package.json 没有声明它。执行修复命令即可重新声明。',
    missingRequires_one: '“{{title}}”需要 {{names}}，但尚未启用。',
    missingRequires_other: '“{{title}}”需要 {{names}}，但尚未启用。',
    other: '在这个应用里没有装配完整。再执行一次启用命令即可修复。',
    requiresFirst_one: '需要先启用：{{names}}（启用命令已包含）',
    requiresFirst_other: '需要先启用：{{names}}（启用命令已包含）',
    unknown:
      '这个应用构建时还没有记录命令行注册了哪些插件，这里无法确认它是否已启用。重新执行 pnpm build 并重新部署后即可看到。',
  },
  actions: {
    commands: '命令',
    commandsFor: '{{title}} 的命令',
    enable: '启用方法',
    enableFor: '启用 {{title}} 的方法',
    close: '关闭',
  },
  commands: {
    referencesUnknown:
      '这个部署包构建时还没有记录应用自身代码引用了哪些插件，这里无法检查。如果在源码项目中执行 plugin unregister 被拒绝，它会列出需要先修改的文件。',
    title: '{{title}} 的命令',
    description:
      '在应用的代码目录中逐条执行命令，然后重启应用；线上应用需要重新构建并部署。',
    fixTitle: '修复',
    fix: '在所有应注册的地方重新注册它，修复需要注意的问题。',
    updateTitle: '更新',
    update: '更新到最新版本。',
    disableTitle: '停用',
    unregister: '停用它，并保留为开发依赖；数据会保留。',
    noDependents: '没有已启用的插件依赖它，可以单独停用。',
    blockedByDependents_one:
      '无法单独停用：{{names}} 依赖它。请按以下顺序停用：{{order}}。',
    blockedByDependents_other:
      '无法单独停用：{{names}} 依赖它。请按以下顺序停用：{{order}}。',
    blockedByCode_one:
      '暂时无法停用：应用自身的代码在 {{files}} 中导入了它。请先移除这个导入。',
    blockedByCode_other:
      '暂时无法停用：应用自身的代码在 {{files}} 中导入了它。请先移除这些导入。',
    restoreDependency:
      '应用的 package.json 中缺少它的声明。停用前请先执行修复命令，或把 {{packageName}} 加回 dependencies。',
    optionalDependents_one:
      '{{names}} 可选地用到它。停用后仍能使用，只是会失去需要它的功能。',
    optionalDependents_other:
      '{{names}} 可选地用到它。停用后仍能使用，只是会失去需要它的功能。',
  },
  enable: {
    title: '启用 {{title}}',
    description: '在应用的代码目录中执行：',
    requires_one: '{{title}} 需要 {{names}}，目前也尚未启用；命令会先启用。',
    requires_other: '{{title}} 需要 {{names}}，目前也尚未启用；命令会先启用。',
    optional_one:
      '{{names}} 为可选：{{title}} 不依赖它也能使用，启用后可提供更多功能。命令不会启用它。',
    optional_other:
      '{{names}} 为可选：{{title}} 不依赖它也能使用，启用后可提供更多功能。命令不会启用它。',
    development:
      '本地开发：执行后重启 pnpm dev，刷新这个页面就能看到它已启用。',
    live: '线上应用：提交改动，执行 pnpm build --tar，然后用安装器升级。',
    data: '首次启动时会创建它的数据表。之后用 plugin unregister 停用，数据会保留。',
  },
  dialog: {
    copy: '复制',
    copied: '已复制',
    copyLine: '复制 {{line}}',
    copiedLine: '已复制 {{line}}',
    copyFailed: '复制失败，请选中命令后手动复制。',
    close: '知道了',
  },
  listFeedback: {
    clear: '清除筛选',
    loading: '正在加载插件',
    refreshFailed: '刷新失败，显示的是之前加载的插件',
    retry: '重试',
    retrying: '正在重试…',
    signIn: '登录',
    empty: '没有插件',
    noResults: '没有符合条件的插件',
    forbidden: '你没有查看插件的权限',
    unauthenticated: '登录已过期，请重新登录',
    failed: '无法加载插件',
  },
  pendingFeedback: {
    longWait: '耗时比平常久，可以继续等待。',
    working: '处理中…',
  },
};

export default zhCN;
