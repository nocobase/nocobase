import auditLabels from '../../locales/zh-TW.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'zh-TW', {
    rules: {
      restored: '規則已還原',
      allowed: '允許',
      notAllowed: '不允許',
      sourceLabel: '來源：',
      source: {
        default: '預設值',
        config: 'config.yml',
        environment: '環境變數',
        store: '頁面儲存',
        code: '應用程式碼',
      },
      reason: {
        environment: '修改 {{name}} 才能變更此規則。',
        locked: '已由部署鎖定（config.locked）。',
        notWritable: '由部署設定，請在 config.yml 中修改。',
      },
      restoreConfig: '還原為 config.yml 中的值（{{value}}）',
      restoreDefault: '還原為預設值（{{value}}）',
      storeDisabled:
        '此應用程式執行時不儲存設定（config.store.type: none）。請在 config.yml 或 API_KEYS_* 環境變數中修改規則，然後重新啟動。',
      shadowed: '已儲存，但環境變數仍決定目前生效的值：{{names}}。',
      errors: {
        conflict: '其他人已先修改了設定。已載入最新規則，請檢查後重新儲存。',
        conflictPending:
          '其他人已先修改了設定，但目前的伺服器尚未讀取到。您的修改已保留，請稍後再次儲存。',
        readOnly: '此應用程式執行時無法儲存規則。',
        locked: '您修改的規則已被部署鎖定。',
        invalid: '有規則超出允許範圍，請檢查後重新儲存。',
        forbidden: '您沒有修改規則的權限。',
        failed: '規則儲存失敗。',
      },
      leave: {
        title: '捨棄未儲存的修改？',
        description: '您對金鑰規則的修改尚未儲存。',
        keep: '繼續編輯',
        discard: '捨棄修改',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
