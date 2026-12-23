import type { AccountEmailResource } from './en-US.js';

const frFR: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Réinitialisez votre mot de passe',
    intro: 'Réinitialisez votre mot de passe {{app}} à l’aide de ce lien :',
    action: 'Réinitialiser le mot de passe',
    ignore:
      'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Vérifiez votre adresse e-mail',
    intro: 'Vérifiez votre adresse e-mail pour {{app}} à l’aide de ce lien :',
    action: 'Vérifier l’adresse e-mail',
    ignore: 'Si vous ne vous êtes pas inscrit, ignorez cet e-mail.',
  },
};

export default frFR;
