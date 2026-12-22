import accessKoKR from '../../shared/locales/access.ko-KR.js';
import notificationsKoKR from '../../shared/locales/notifications.ko-KR.js';
import type { ApprovalFlowsResource } from './en-US.js';

const koKR: ApprovalFlowsResource = {
  ...accessKoKR,
  ...notificationsKoKR,
  validation: {
    MAX_LENGTH: '최대 {{limit}}자까지 입력할 수 있습니다.',
    MIN_LENGTH: '{{limit}}자 이상 입력해 주세요.',
    MAXIMUM: '{{limit}} 이하의 값을 입력해 주세요.',
    MINIMUM: '{{limit}} 이상의 값을 입력해 주세요.',
    EXCLUSIVE_MAXIMUM: '{{limit}}보다 작은 값을 입력해 주세요.',
    EXCLUSIVE_MINIMUM: '{{limit}}보다 큰 값을 입력해 주세요.',
    MAX_ITEMS: '최대 {{limit}}개까지 선택할 수 있습니다.',
    MIN_ITEMS: '{{limit}}개 이상 선택해 주세요.',
    PATTERN: '형식이 올바르지 않습니다.',
    ENUM: '제공된 선택지 중에서 선택해 주세요.',
    TYPE: '값의 유형이 올바르지 않습니다.',
    REQUIRED: '필수 입력 항목입니다.',
    INVALID: '올바른 값을 입력해 주세요.',
    FIELD_OUT_OF_SCOPE: '선택할 수 있는 범위의 활성 사용자를 선택해 주세요.',
    UNAVAILABLE: '연결된 레코드가 없거나 볼 권한이 없습니다.',
    NOT_WRITABLE: '여기서는 이 필드를 변경할 수 없습니다.',
    COLUMNS_UNREADABLE: '이 필드에 필요한 열 중 볼 권한이 없는 열이 있습니다.',
  },
};

export default koKR;
