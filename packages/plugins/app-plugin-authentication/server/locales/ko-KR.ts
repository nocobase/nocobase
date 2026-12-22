import type { AccountEmailResource } from './en-US.js';

const koKR: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — 비밀번호 재설정',
    intro: '아래 링크에서 {{app}} 비밀번호를 재설정하세요.',
    action: '비밀번호 재설정',
    ignore: '본인이 요청하지 않았다면 이 이메일을 무시하세요.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — 이메일 주소 인증',
    intro: '아래 링크에서 {{app}} 계정의 이메일 주소를 인증하세요.',
    action: '이메일 주소 인증',
    ignore: '본인이 가입하지 않았다면 이 이메일을 무시하세요.',
  },
};

export default koKR;
