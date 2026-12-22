import type { AuditLocaleResource } from './en-US.js';

const koKR: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: '로그인',
      signInWithEmail: '이메일로 로그인',
      signInWithUsername: '사용자 이름으로 로그인',
      signUp: '계정 등록',
      signOut: '로그아웃',
      changePassword: '비밀번호 변경',
      resetPassword: '비밀번호 재설정',
      updateProfile: '프로필 수정',
      createApiKey: 'API 키 만들기',
      revokeApiKey: 'API 키 폐기',
      signInWithProvider: '외부 계정으로 로그인',
      requestPasswordReset: '비밀번호 재설정 요청',
      changeEmail: '이메일 주소 변경',
      deleteAccount: '계정 삭제',
      revokeSessions: '세션 종료',
      linkAccount: '계정 연결',
      unlinkAccount: '계정 연결 해제',
      deviceAuthorization: '기기 승인',
      twoFactor: '2단계 인증',
      passkey: '패스키',
    },
  },
};

export default koKR;
