import type { AuditLocaleResource } from './en-US.js';

const zhTW: AuditLocaleResource = {
  authenticator: {
    label: 'API 金鑰',
  },
  audit: {
    operations: {
      createPersonalKey: '建立個人 API 金鑰',
      rotatePersonalKey: '輪替個人 API 金鑰',
      revokePersonalKey: '撤銷個人 API 金鑰',
      revokeMemberKey: '撤銷成員的個人 API 金鑰',
      updateRules: '修改 API 金鑰規則',
      createSystemKey: '建立系統 API 金鑰',
      updateSystemKey: '編輯系統 API 金鑰',
      replaceSystemKeyPermissions: '取代系統 API 金鑰的權限',
      rotateSystemKey: '輪替系統 API 金鑰',
      disableSystemKey: '停用系統 API 金鑰',
      enableSystemKey: '啟用系統 API 金鑰',
      deleteSystemKey: '刪除系統 API 金鑰',
    },
  },
};

export default zhTW;
