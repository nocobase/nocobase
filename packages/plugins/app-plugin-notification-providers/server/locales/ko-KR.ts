import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  providers: {
    email: '이메일',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu 그룹 봇',
    dingtalkWebhook: 'DingTalk 그룹 봇',
    wecomWebhook: 'WeCom 그룹 봇',
    sms: 'SMS',
  },
  summary: {
    mailer: '메일 발신 서비스',
    server: '서버',
    encryption: '암호화',
    username: '사용자 이름',
    password: '비밀번호',
    sender: '보낸 사람',
    apiKey: 'API 키',
    webhook: 'Webhook',
    signingSecret: '서명 비밀 키',
    signatureVerificationSecret: '서명 비밀 키',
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
    provider: '발신 방식',
    defaultMailer: '기본 발신 서비스로 설정',
    replyTo: '회신 주소',
    host: 'SMTP 호스트',
    port: '포트',
    secure: 'TLS 사용',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: '알림 템플릿 ID',
  },
  usedBy: {
    passwordReset: '비밀번호 재설정',
    emailVerification: '이메일 인증',
    invitations: '사용자 초대',
  },
  issues: {
    emailOrigin:
      '이메일에 이 앱으로 연결되는 링크를 포함하려면 app.publicOrigin 또는 APP_PUBLIC_ORIGIN을 설정하세요.',
    dingtalkSecret:
      '서명 비밀 키가 설정되지 않았습니다. 서명 검증이 켜진 DingTalk 봇은 유효한 서명이 없는 요청을 모두 거부합니다. secret을 봇의 서명 비밀 키로 설정하거나 키워드나 IP 허용 목록으로 보호하세요.',
    smsNoPhoneDirectory:
      '사용자 전화번호 출처가 없습니다. 인증된 전화번호를 관리하는 인증 플러그인을 활성화해 주세요. 그 전까지는 메시지에 지정된 번호로만 보낼 수 있으며 테스트 전송은 할 수 없습니다.',
    smsNoNotificationTemplate:
      'notification이라는 템플릿이 없습니다. templates에 title과 body 변수를 쓰는 템플릿을 추가해야 사용자에게 알림을 보내고 이 채널을 테스트할 수 있습니다.',
  },
};

export default koKR;
