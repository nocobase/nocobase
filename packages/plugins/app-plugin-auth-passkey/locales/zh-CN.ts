import type { PasskeyServerLocaleResource } from './en-US.js';

const zhCN: PasskeyServerLocaleResource = {
  type: '通行密钥（Passkey）',
  signIn: '使用通行密钥登录',
  fields: {
    rpName: '浏览器显示的名称',
    rpNameHint: '用户添加或使用通行密钥时看到的名称。留空则使用应用名称。',
    rpID: '域名',
    rpIDHint:
      '通行密钥所属的域名，例如 example.com。留空则使用应用公开地址的域名。修改后，已添加的通行密钥都会失效。',
    origin: '登录地址',
    originHint:
      '用户访问应用的地址，例如 https://app.example.com。留空则使用应用公开地址。通行密钥需要 HTTPS，localhost 除外。',
  },
  problems: {
    rpID: '{{label}}须为域名，例如 example.com，不含 https:// 和端口。',
    origin:
      '{{label}}须为不含路径的 https 地址，例如 https://app.example.com。只有 localhost 可以用 http。',
  },
};

export default zhCN;
