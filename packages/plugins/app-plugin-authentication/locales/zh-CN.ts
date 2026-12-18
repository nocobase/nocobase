import type { AuditLocaleResource } from './en-US.js';

const zhCN: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: '登录',
      signInWithEmail: '使用邮箱登录',
      signInWithUsername: '使用用户名登录',
      signUp: '注册',
      signOut: '退出登录',
      changePassword: '修改密码',
      resetPassword: '重置密码',
      updateProfile: '更新个人资料',
      createApiKey: '创建 API 密钥',
      revokeApiKey: '撤销 API 密钥',
      signInWithProvider: '使用第三方账号登录',
      requestPasswordReset: '申请重置密码',
      changeEmail: '修改邮箱',
      deleteAccount: '删除账号',
      revokeSessions: '撤销会话',
      linkAccount: '关联账号',
      unlinkAccount: '解除账号关联',
      deviceAuthorization: '授权设备',
      twoFactor: '两步验证',
      passkey: '通行密钥',
    },
  },
};

export default zhCN;
