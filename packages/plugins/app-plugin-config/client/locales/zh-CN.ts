import type { ConfigClientResource } from './en-US.js';

const zhCN: ConfigClientResource = {
  access: {
    settings: { appearance: '界面与外观' },
    actions: { read: '查看', manage: '修改' },
  },
  common: { loading: '加载中' },
  workspace: { leaveTitle: '放弃未保存的改动？', stay: '继续编辑' },
  page: {
    retry: '重试',
    noStore: {
      description:
        '请在 config.yml 或环境变量中修改并重启。如需在应用运行时修改，请设置 config.store.type: database。',
    },
  },
  item: {
    reset: '恢复默认',
    willReset: '将恢复为 {{value}}',
  },
  settings: {
    shorthand:
      'config.yml 把{{setting}}设为 {{value}}。删除 config.yml 里的这一项后，即可在这里修改。',
    leaveDescription: '尚未保存的改动将会丢失。',
    leave: '放弃并离开',
    loadFailed: '无法加载设置。',
    saved: '已保存。',
    savedReloading: '已保存，即将刷新页面使设置生效…',
    savedRestart: '已保存，应用重启后生效。',
    pendingRestart: '部分已保存的改动在应用重启后生效。',
    invalid: '请检查这些值：{{settings}}',
    conflict: '其他人先修改了配置。你的改动已保留，再次保存即可应用。',
    save: '保存',
  },
  draft: { discard: '放弃' },
  save: { saving: '保存中…', failed: '无法保存修改。' },
  sections: { client: { title: '界面与外观' } },
  clientPanel: {
    preview: {
      label: '实时预览',
      unsaved: '包含未保存的修改',
      settings: '系统设置',
      inHeader: '设置',
    },
    basics: { title: '基本信息' },
    brand: {
      title: '品牌标识',
      logo: 'Logo',
      appTitle: '应用名称',
      favicon: '浏览器标签图标',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '显示品牌水印',
      logos: {
        light: '浅色 Logo',
        dark: '深色 Logo',
        mark: '浅色折叠图标',
        markDark: '深色折叠图标',
      },
    },
    appearance: {
      title: '色彩模式与主题',
      scheme: '默认色彩模式',
      schemes: {
        system: { title: '跟随系统' },
        light: { title: '浅色' },
        dark: { title: '深色' },
      },
      theme: '默认主题',
      themes: { default: { title: '宽松' }, compact: { title: '紧凑' } },
    },
    layout: {
      title: '导航与布局',
      sidebar: '侧栏样式',
      sidebars: {
        sidebar: { title: '贴边' },
        floating: { title: '浮动' },
        inset: { title: '内嵌' },
      },
      entry: '系统设置入口',
      entries: {
        sidebar: { title: '侧栏左下角' },
        header: { title: '顶栏头像旁' },
        none: { title: '隐藏', description: '只能通过地址打开' },
      },
      openModes: { page: '页面', dialog: '对话框' },
      footer: '侧栏页脚',
      footerTitle: '标题',
      footerSubtitle: '副标题',
      footerHref: '链接',
    },
  },
  panel: { readOnly: '只读' },
  catalog: {
    defaultLocale: { title: '默认语言' },
    personalSettingsOpenMode: { title: '个人设置打开方式' },
    sidebarFooterTitle: { title: '侧边栏页脚标题' },
    sidebarFooterSubtitle: { title: '侧边栏页脚副标题' },
    sidebarFooterHref: { title: '侧边栏页脚链接' },
  },
};

export default zhCN;
