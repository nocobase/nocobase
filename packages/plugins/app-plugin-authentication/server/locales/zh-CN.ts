import type { AccountEmailResource } from './en-US.js';

const zhCN: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — 重置密码',
    intro: '请通过此链接重置您的 {{app}} 密码：',
    action: '重置密码',
    ignore: '如果不是您本人申请，请忽略此邮件。',
  },
  emailVerificationEmail: {
    subject: '{{app}} — 验证邮箱',
    intro: '请通过此链接验证您在 {{app}} 使用的邮箱：',
    action: '验证邮箱',
    ignore: '如果不是您本人注册，请忽略此邮件。',
  },
};

export default zhCN;
