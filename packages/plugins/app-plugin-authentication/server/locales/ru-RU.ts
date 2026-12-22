import type { AccountEmailResource } from './en-US.js';

const ruRU: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — сброс пароля',
    intro: 'Чтобы сбросить пароль для входа в {{app}}, перейдите по ссылке:',
    action: 'Сбросить пароль',
    ignore:
      'Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — подтверждение адреса электронной почты',
    intro:
      'Чтобы подтвердить адрес электронной почты для {{app}}, перейдите по ссылке:',
    action: 'Подтвердить адрес',
    ignore: 'Если вы не регистрировались, просто проигнорируйте это письмо.',
  },
};

export default ruRU;
