import type { AccountEmailResource } from './en-US.js';

const deDE: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Passwort zurücksetzen',
    intro: 'Setzen Sie Ihr Passwort für {{app}} über diesen Link zurück:',
    action: 'Passwort zurücksetzen',
    ignore:
      'Wenn Sie dies nicht angefordert haben, ignorieren Sie diese E-Mail.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — E-Mail-Adresse bestätigen',
    intro: 'Bestätigen Sie Ihre E-Mail-Adresse für {{app}} über diesen Link:',
    action: 'E-Mail-Adresse bestätigen',
    ignore:
      'Wenn Sie sich nicht registriert haben, ignorieren Sie diese E-Mail.',
  },
};

export default deDE;
