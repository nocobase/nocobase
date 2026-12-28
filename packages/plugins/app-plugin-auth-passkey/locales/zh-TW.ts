import type { PasskeyServerLocaleResource } from './en-US.js';

const zhTW: PasskeyServerLocaleResource = {
  type: '通行金鑰（Passkey）',
  signIn: '使用通行金鑰登入',
  fields: {
    rpName: '瀏覽器顯示的名稱',
    rpNameHint:
      '使用者新增或使用通行金鑰時看到的名稱。留空則使用應用程式名稱。',
    rpID: '網域',
    rpIDHint:
      '通行金鑰所屬的網域，例如 example.com。留空則使用應用程式公開網址的網域。變更後，已新增的通行金鑰都會失效。',
    origin: '登入網址',
    originHint:
      '使用者開啟應用程式的網址，例如 https://app.example.com。留空則使用應用程式公開網址。通行金鑰需要 HTTPS，localhost 除外。',
  },
  problems: {
    rpID: '{{label}}必須是網域，例如 example.com，不含 https:// 和連接埠。',
    origin:
      '{{label}}必須是不含路徑的 https 網址，例如 https://app.example.com。只有 localhost 可以使用 http。',
  },
};

export default zhTW;
