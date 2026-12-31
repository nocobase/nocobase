import auditLabels from '../../locales/ko-KR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  invitationEmail: {
    subject: '{{inviter}} 님이 {{app}}에 초대했습니다',
    intro: '{{inviter}} 님이 {{app}}에 초대했습니다.',
    summary: '아래 항목에도 함께 참여하게 됩니다: {{items}}',
    separator: ', ',
    action: '초대 수락',
    validity:
      '링크를 열어 이름과 비밀번호를 설정해 주세요. 링크는 한 번만 사용할 수 있으며 {{date}}까지 유효합니다.',
    fallback:
      '링크가 열리지 않으면 아래 주소를 복사해 브라우저에 붙여 넣어 주세요.',
  },
};

export default koKR;
