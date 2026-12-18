import type { ConfigClientResource } from './en-US.js';

const zhCN: ConfigClientResource = {
  access: {
    settings: { appearance: '外观' },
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
  sections: { client: { title: '外观' } },
  clientPanel: {
    preview: {
      scheme: '预览配色',
      sidebar: '预览侧栏',
      expanded: '展开侧栏',
      collapsed: '折叠',
      label: '实时预览',
      unsaved: '包含未保存的修改',
      settings: '系统设置',
      inHeader: '设置',
    },
    basics: { title: '基本信息' },
    brand: {
      hint: '支持直接上传图片，或填写以 / 开头的 public/ 路径及 https:// 链接',
      hintNoUploads:
        '填写以 / 开头的 public/ 路径或 https:// 链接。上传图片需要配置默认文件存储磁盘。',
      darkPreview: '暗底预览',
      watermarkBuiltin: '默认：内置 NocoBase 水印',
      watermarkNone: '留空：不显示水印',
      watermarkHide: '不显示水印',
      fallbacks: {
        dark: '未设置（默认使用浅色 Logo）',
        mark: '未设置（默认使用浅色 Logo）',
        markDark: '未设置（默认使用浅色折叠图标）',
      },
      image: {
        upload: '上传',
        invalid: '本地路径需以 / 开头（如 /logo.svg），或使用 https:// 链接',
        failed: '图片加载失败，请检查地址',
        type: '请使用 PNG、JPEG、WebP、SVG 或 ICO 图片',
        size: '图片不能超过 2 MB',
        uploadFailed: '图片上传失败，请重试',
      },
      title: '品牌标识',
      logo: 'Logo',
      appTitle: '应用名称',
      favicon: '浏览器标签图标',
      imagePlaceholder: '/logo.svg 或 https://…',
      watermark: '品牌水印',
      logos: {
        light: '浅色 Logo',
        dark: '深色 Logo',
        mark: '浅色折叠图标',
        markDark: '深色折叠图标',
      },
    },
    appearance: {
      hint: '作为全站默认值，用户可在个人偏好中覆盖',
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
      openModeHint: '点击头像进入个人设置时的展示形式',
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
        none: {
          title: '隐藏',
          description: '选择「隐藏」后，只能通过地址 /settings 直接打开',
        },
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
