import type { AccountEmailResource } from './en-US.js';

const jaJP: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — パスワードの再設定',
    intro: '次のリンクから {{app}} のパスワードを再設定してください。',
    action: 'パスワードを再設定',
    ignore: 'お心当たりがない場合は、このメールを破棄してください。',
  },
  emailVerificationEmail: {
    subject: '{{app}} — メールアドレスの確認',
    intro:
      '次のリンクから {{app}} に登録したメールアドレスを確認してください。',
    action: 'メールアドレスを確認',
    ignore: 'お心当たりがない場合は、このメールを破棄してください。',
  },
};

export default jaJP;
