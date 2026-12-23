import type { AccountEmailResource } from './en-US.js';

const esES: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Restablece tu contraseña',
    intro: 'Restablece tu contraseña de {{app}} con este enlace:',
    action: 'Restablecer contraseña',
    ignore: 'Si no lo has solicitado, ignora este correo.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Verifica tu correo electrónico',
    intro:
      'Verifica tu dirección de correo electrónico de {{app}} con este enlace:',
    action: 'Verificar correo electrónico',
    ignore: 'Si no te has registrado, ignora este correo.',
  },
};

export default esES;
