import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  passwordResetEmail: {
    subject: '{{app}} — Reset your password',
    intro: 'Reset your {{app}} password using this link:',
    action: 'Reset password',
    ignore: 'If you did not request this, ignore this email.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Verify your email',
    intro: 'Verify your {{app}} email address using this link:',
    action: 'Verify email',
    ignore: 'If you did not sign up, ignore this email.',
  },
};

export type AccountEmailTexts = typeof enUS;

export type AccountEmailResource = LocaleResource<AccountEmailTexts>;

export default enUS;
