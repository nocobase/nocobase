import type { AccountEmailResource } from './en-US.js';

const idID: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Atur ulang kata sandi Anda',
    intro: 'Atur ulang kata sandi {{app}} Anda melalui tautan ini:',
    action: 'Atur ulang kata sandi',
    ignore: 'Jika Anda tidak memintanya, abaikan email ini.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Verifikasi email Anda',
    intro: 'Verifikasi alamat email {{app}} Anda melalui tautan ini:',
    action: 'Verifikasi email',
    ignore: 'Jika Anda tidak mendaftar, abaikan email ini.',
  },
};

export default idID;
