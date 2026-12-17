import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  providers: {
    email: '이메일',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu 그룹 봇',
    dingtalkWebhook: 'DingTalk 그룹 봇',
    sms: 'SMS',
  },
  summary: {
    mailer: '메일러',
    server: '서버',
    encryption: '암호화',
    username: '사용자 이름',
    password: '비밀번호',
    sender: '보낸 사람',
    apiKey: 'API 키',
    webhook: 'Webhook',
    signingSecret: '서명 비밀 키',
    service: '서비스',
    signName: '서명',
    templates: '템플릿',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey Secret',
    endpoint: '엔드포인트',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: '리전',
  },
  fields: {
    replyTo: '회신 주소',
    mailerEffect:
      '발송에 사용할 메일러(설정 › 메일)입니다. 비워 두면 기본 메일러를 사용합니다.',
    host: 'SMTP 호스트',
    port: '포트',
    secure: 'TLS 사용',
    secureEffect:
      '포트 465에서는 켜고, STARTTLS로 암호화하는 587에서는 끈 상태로 둡니다.',
    signingSecretEffect: '로봇에 서명을 켠 경우 로봇의 서명 비밀 키입니다.',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: '알림 템플릿 ID',
    notificationTemplateEffect:
      'title 및 body 변수가 있는 승인된 템플릿으로, 알림과 테스트에 사용됩니다.',
  },
  issues: {
    emailOrigin:
      '이메일에 이 앱으로 연결되는 링크를 포함하려면 app.publicOrigin 또는 APP_PUBLIC_ORIGIN을 설정하세요.',
    dingtalkSecret:
      '서명 비밀 키가 설정되지 않았습니다. 서명을 켠 DingTalk 로봇은 secret이 없는 메시지를 모두 거부합니다. secret을 로봇의 서명 비밀 키로 설정하거나 키워드나 IP 허용 목록으로 보호하세요.',
    smsNoPhoneDirectory:
      '사용자 전화번호 출처가 없습니다. 인증된 번호를 보관하는 인증 플러그인을 켜세요. 그 전까지는 메시지에 적힌 번호로만 보낼 수 있고 테스트할 수 없습니다.',
    smsNoNotificationTemplate:
      'notification이라는 템플릿이 없습니다. templates에 title과 body 변수를 쓰는 템플릿을 추가해야 사용자에게 알림을 보내고 이 채널을 테스트할 수 있습니다.',
  },
};

export default koKR;
