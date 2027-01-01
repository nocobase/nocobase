import type { PasskeyLocaleResource } from './en-US.js';

const zhCN: PasskeyLocaleResource = {
  title: '通行密钥（Passkey）',
  signIn: '使用通行密钥登录',
  description:
    '用指纹、面容或安全密钥登录。用户在「{{link}}」里自行添加通行密钥。',
  errors: {
    cancelled: '通行密钥操作已取消或超时，请重试。',
    notSupported:
      '当前浏览器无法在此使用通行密钥。请用新版浏览器通过 HTTPS 访问。',
    address:
      '通行密钥无法在当前地址使用。请联系管理员检查通行密钥的域名和应用公开地址。',
    alreadyAdded: '这台设备上已有你账号的通行密钥。',
    notFound: '这个通行密钥未在此注册。请用其他方式登录后重新添加。',
    verification: '通行密钥验证失败，请重试。',
  },
  panel: {
    title: '通行密钥',
    intro: '用指纹、面容或安全密钥登录，无需输入密码。',
    empty: '还没有通行密钥。',
    add: '添加通行密钥',
    addTitle: '添加通行密钥',
    addDescription: '填写一个便于辨认的名称，然后按浏览器的提示操作。',
    name: '名称',
    placeholder: '工作电脑',
    added: '已添加通行密钥',
    rename: '重命名',
    renameTitle: '重命名通行密钥',
    save: '保存',
    renamed: '已重命名通行密钥',
    delete: '删除',
    deleteTitle: '删除「{{name}}」？',
    deleteDescription:
      '删除后无法再用它登录。如果设备或密码管理器里仍保留着它，请一并移除。',
    deleted: '已删除通行密钥',
    unnamed: '未命名的通行密钥',
    actions: '「{{name}}」的操作',
    single: '仅限此设备',
    multi: '可跨设备同步',
    backedUp: '已备份',
    notBackedUp: '未备份',
    addedAt: '添加于 {{date}}',
    cancel: '取消',
    loadFailed: '无法加载通行密钥。',
    retry: '重试',
  },
};

export default zhCN;
