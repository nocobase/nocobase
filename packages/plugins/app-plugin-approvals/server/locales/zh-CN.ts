import accessZhCN from '../../shared/locales/access.zh-CN.js';
import notificationsZhCN from '../../shared/locales/notifications.zh-CN.js';
import type { ApprovalFlowsResource } from './en-US.js';

const zhCN: ApprovalFlowsResource = {
  ...accessZhCN,
  ...notificationsZhCN,
  validation: {
    MAX_LENGTH: '最多输入 {{limit}} 个字符。',
    MIN_LENGTH: '至少输入 {{limit}} 个字符。',
    MAXIMUM: '请输入不大于 {{limit}} 的值。',
    MINIMUM: '请输入不小于 {{limit}} 的值。',
    EXCLUSIVE_MAXIMUM: '请输入小于 {{limit}} 的值。',
    EXCLUSIVE_MINIMUM: '请输入大于 {{limit}} 的值。',
    MAX_ITEMS: '最多选择 {{limit}} 项。',
    MIN_ITEMS: '至少选择 {{limit}} 项。',
    PATTERN: '格式不正确。',
    ENUM: '请从可选项中选择。',
    TYPE: '值的类型不正确。',
    REQUIRED: '此字段必填。',
    INVALID: '请输入有效的值。',
    FIELD_OUT_OF_SCOPE: '请选择范围内的在用用户。',
    UNAVAILABLE: '关联记录不存在或你无权查看。',
    NOT_WRITABLE: '此处不能修改这个字段。',
    COLUMNS_UNREADABLE: '你无权查看这个字段需要的全部列。',
  },
};

export default zhCN;
