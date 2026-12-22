import accessZhTW from '../../shared/locales/access.zh-TW.js';
import notificationsZhTW from '../../shared/locales/notifications.zh-TW.js';
import type { ApprovalFlowsResource } from './en-US.js';

const zhTW: ApprovalFlowsResource = {
  ...accessZhTW,
  ...notificationsZhTW,
  validation: {
    MAX_LENGTH: '最多輸入 {{limit}} 個字元。',
    MIN_LENGTH: '至少輸入 {{limit}} 個字元。',
    MAXIMUM: '請輸入不大於 {{limit}} 的值。',
    MINIMUM: '請輸入不小於 {{limit}} 的值。',
    EXCLUSIVE_MAXIMUM: '請輸入小於 {{limit}} 的值。',
    EXCLUSIVE_MINIMUM: '請輸入大於 {{limit}} 的值。',
    MAX_ITEMS: '最多選擇 {{limit}} 項。',
    MIN_ITEMS: '至少選擇 {{limit}} 項。',
    PATTERN: '格式不正確。',
    ENUM: '請從可選項目中選擇。',
    TYPE: '值的類型不正確。',
    REQUIRED: '此欄位為必填。',
    INVALID: '請輸入有效的值。',
    FIELD_OUT_OF_SCOPE: '請選擇範圍內的啟用使用者。',
    UNAVAILABLE: '關聯記錄不存在或您無權檢視。',
    NOT_WRITABLE: '此處不能修改這個欄位。',
    COLUMNS_UNREADABLE: '您沒有檢視此欄位所需全部資料欄的權限。',
  },
};

export default zhTW;
