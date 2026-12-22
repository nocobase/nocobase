import type { AccountEmailResource } from './en-US.js';

const ptBR: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Redefina sua senha',
    intro: 'Redefina sua senha do {{app}} por este link:',
    action: 'Redefinir senha',
    ignore: 'Se você não solicitou isso, ignore este e-mail.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Verifique seu e-mail',
    intro: 'Verifique seu endereço de e-mail do {{app}} por este link:',
    action: 'Verificar e-mail',
    ignore: 'Se você não se cadastrou, ignore este e-mail.',
  },
};

export default ptBR;
