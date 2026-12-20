import accessJaJP from '../../shared/locales/access.ja-JP.js';
import notificationsJaJP from '../../shared/locales/notifications.ja-JP.js';
import type { ApprovalFlowsResource } from './en-US.js';

const jaJP: ApprovalFlowsResource = {
  ...accessJaJP,
  ...notificationsJaJP,
  validation: {
    MAX_LENGTH: '{{limit}} 文字以内で入力してください。',
    MIN_LENGTH: '{{limit}} 文字以上で入力してください。',
    MAXIMUM: '{{limit}} 以下の値を入力してください。',
    MINIMUM: '{{limit}} 以上の値を入力してください。',
    EXCLUSIVE_MAXIMUM: '{{limit}} 未満の値を入力してください。',
    EXCLUSIVE_MINIMUM: '{{limit}} より大きい値を入力してください。',
    MAX_ITEMS: '{{limit}} 件以内で選択してください。',
    MIN_ITEMS: '{{limit}} 件以上選択してください。',
    PATTERN: '形式が正しくありません。',
    ENUM: '選択肢から選んでください。',
    TYPE: '値の型が正しくありません。',
    REQUIRED: 'この項目は必須です。',
    INVALID: '有効な値を入力してください。',
    FIELD_OUT_OF_SCOPE: '範囲内の有効なユーザーを選択してください。',
    UNAVAILABLE: '関連レコードが存在しないか、閲覧する権限がありません。',
    NOT_WRITABLE: 'ここではこの項目を変更できません。',
    COLUMNS_UNREADABLE: 'この項目に必要な列の一部を閲覧する権限がありません。',
  },
};

export default jaJP;
