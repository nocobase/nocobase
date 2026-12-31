import type { AccountEmailResource } from './en-US.js';

const zhTW: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — 重設密碼',
    intro: '請透過此連結重設您的 {{app}} 密碼：',
    action: '重設密碼',
    ignore: '如果不是您本人申請，請忽略此郵件。',
  },
  emailVerificationEmail: {
    subject: '{{app}} — 驗證電子郵件',
    intro: '請透過此連結驗證您在 {{app}} 使用的電子郵件地址：',
    action: '驗證電子郵件',
    ignore: '如果不是您本人註冊，請忽略此郵件。',
  },
};

export default zhTW;
