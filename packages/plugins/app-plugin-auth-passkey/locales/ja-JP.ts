import type { PasskeyServerLocaleResource } from './en-US.js';

const jaJP: PasskeyServerLocaleResource = {
  type: 'パスキー',
  signIn: 'パスキーでサインイン',
  fields: {
    rpName: 'ブラウザーに表示される名前',
    rpNameHint:
      'パスキーの追加時や使用時に表示される名前です。空欄の場合はアプリケーション名を使います。',
    rpID: 'ドメイン',
    rpIDHint:
      'パスキーが属するドメインです（例: example.com）。空欄の場合は公開 URL のドメインを使います。変更すると、追加済みのパスキーはすべて使えなくなります。',
    origin: 'サインインする URL',
    originHint:
      'アプリケーションを開く URL です（例: https://app.example.com）。空欄の場合は公開 URL を使います。パスキーには HTTPS が必要です（localhost は例外）。',
  },
  problems: {
    rpID: '{{label}}には example.com のようなドメインを、https:// やポートを付けずに入力してください。',
    origin:
      '{{label}}には https://app.example.com のような、パスを含まない https の URL を入力してください。http は localhost でのみ使えます。',
  },
};

export default jaJP;
