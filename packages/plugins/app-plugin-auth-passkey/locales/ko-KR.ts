import type { PasskeyServerLocaleResource } from './en-US.js';

const koKR: PasskeyServerLocaleResource = {
  type: '패스키',
  signIn: '패스키로 로그인',
  fields: {
    rpName: '브라우저에 표시되는 이름',
    rpNameHint:
      '패스키를 추가하거나 사용할 때 표시되는 이름입니다. 비워 두면 애플리케이션 이름을 사용합니다.',
    rpID: '도메인',
    rpIDHint:
      '패스키가 속한 도메인입니다(예: example.com). 비워 두면 공개 주소의 도메인을 사용합니다. 변경하면 이미 추가한 패스키를 모두 사용할 수 없습니다.',
    origin: '로그인 주소',
    originHint:
      '애플리케이션을 여는 주소입니다(예: https://app.example.com). 비워 두면 공개 주소를 사용합니다. 패스키에는 HTTPS가 필요합니다(localhost 제외).',
  },
  problems: {
    rpID: '{{label}}에는 https://와 포트를 뺀 example.com 같은 도메인을 입력하세요.',
    origin:
      '{{label}}에는 https://app.example.com처럼 경로가 없는 https 주소를 입력하세요. http는 localhost에서만 사용할 수 있습니다.',
  },
};

export default koKR;
