import type { AccountEmailResource } from './en-US.js';

const ruRU: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Сброс пароля',
    intro: 'Чтобы сбросить пароль для входа в {{app}}, перейдите по ссылке:',
    action: 'Сбросить пароль',
    ignore:
      'Если вы не запрашивали сброс пароля, не обращайте внимания на это письмо.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Подтверждение адреса электронной почты',
    intro:
      'Чтобы подтвердить адрес электронной почты для {{app}}, перейдите по ссылке:',
    action: 'Подтвердить адрес',
    ignore: 'Если вы не регистрировались, не обращайте внимания на это письмо.',
  },
};

export default ruRU;
