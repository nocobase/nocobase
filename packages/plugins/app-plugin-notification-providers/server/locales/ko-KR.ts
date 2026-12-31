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
  errors: {
    channelsLink: '알림 채널',
    sms: {
      signatureInvalid: {
        summary: 'SMS 서명이 없거나 승인되지 않았습니다',
        action:
          'SMS 제공업체 콘솔에서 서명이 승인되었는지 확인한 뒤, 표시된 그대로 채널에 입력하세요.',
      },
      templateInvalid: {
        summary: 'SMS 템플릿이 없거나 승인되지 않았습니다',
        action:
          'SMS 제공업체 콘솔에서 템플릿이 승인되었고 이 계정에 속하는지 확인한 뒤, 채널의 템플릿 ID를 수정하세요.',
      },
      paramsInvalid: {
        summary: 'SMS 템플릿 변수가 없거나 허용되지 않습니다',
        action:
          'SMS 제공업체 콘솔의 템플릿 변수와 채널의 템플릿 매개변수를 비교하고, 각 변수에 허용되는 길이와 내용을 확인하세요.',
      },
      invalidPhone: {
        summary: 'SMS 제공업체가 이 전화번호를 허용하지 않습니다',
        action:
          '전화번호와 국가 코드를 확인하세요. 올바르다면 번호가 차단되었는지 SMS 제공업체에 문의하세요.',
      },
      authFailed: {
        summary: 'SMS 제공업체가 액세스 키를 거부했습니다',
        action:
          '채널의 액세스 키와 시크릿을 확인하고, 키가 활성 상태이며 SMS 발송 권한이 있는지 확인하세요.',
      },
      regionNotAllowed: {
        summary: '이 국가 또는 지역으로는 SMS를 보낼 수 없습니다',
        action:
          'SMS 제공업체 콘솔에서 이 국가 또는 지역을 허용하고, 해당 지역에 승인된 서명과 템플릿을 사용하세요.',
      },
      endpointInvalid: {
        summary: 'SMS 엔드포인트 주소가 잘못되었습니다',
        action:
          '채널의 엔드포인트를 수정하거나, 삭제하여 제공업체의 기본 주소를 사용하세요.',
      },
      insufficientBalance: {
        summary: 'SMS 계정의 잔액 또는 패키지가 없습니다',
        action:
          '제공업체 콘솔에서 충전하거나 SMS 패키지를 구매한 뒤 전송을 다시 시도하세요.',
      },
      rateLimited: {
        summary: 'SMS 제공업체가 발송 빈도를 제한했습니다',
        action:
          '잠시 후 다시 시도하세요. 자주 발생하면 SMS 제공업체 콘솔에서 빈도 제한을 높이세요.',
      },
      providerUnavailable: {
        summary: 'SMS 제공업체에 연결할 수 없거나 응답이 없습니다',
        action:
          '서버에서 SMS 제공업체 API에 연결할 수 있는지 확인하세요. 이미 발송되었을 수 있으므로 다시 보내기 전에 제공업체의 발송 기록을 확인하세요.',
      },
      aborted: {
        summary: '제공업체가 응답하기 전에 SMS 요청이 종료되었습니다',
        action:
          '이미 발송되었을 수 있으므로 다시 보내기 전에 SMS 제공업체의 발송 기록을 확인하세요.',
      },
      rejected: {
        summary: 'SMS 제공업체가 메시지를 거부했습니다',
        action:
          'SMS 제공업체의 발송 기록에서 이 전화번호를 찾아 이유를 확인하세요.',
      },
    },
    webhook: {
      signatureInvalid: {
        summary: '그룹 봇의 서명 확인에 실패했습니다',
        action:
          '봇의 서명 시크릿을 채널에 다시 복사하고, 서버 시간이 정확한지 확인하세요.',
      },
      keywordMissing: {
        summary: '메시지에 그룹 봇의 키워드가 없습니다',
        action:
          '봇의 보안 설정에 모든 메시지에 포함되는 키워드를 추가하거나, 키워드 대신 다른 보안 설정을 사용하세요.',
      },
      ipNotAllowed: {
        summary: '서버의 IP 주소가 그룹 봇의 허용 목록에 없습니다',
        action:
          '봇의 보안 설정에서 서버의 발신 IP 주소를 허용 목록에 추가하세요.',
      },
      securityCheck: {
        summary: '메시지가 그룹 봇의 보안 설정을 통과하지 못했습니다',
        action:
          '봇의 보안 설정에서 서명 시크릿, 키워드, IP 허용 목록을 확인하세요.',
      },
      webhookInvalid: {
        summary:
          '웹훅 주소가 잘못되었거나 그룹 봇을 더 이상 사용할 수 없습니다',
        action:
          '봇이 그룹에 있고 켜져 있는지 확인한 뒤, 웹훅 주소를 채널에 다시 복사하세요.',
      },
      refused: {
        summary: '그룹 봇이 요청을 거부했습니다',
        action: '채널의 웹훅 주소와 서명 시크릿을 확인하세요.',
      },
      messageInvalid: {
        summary: '그룹 봇이 메시지 형식 또는 내용을 허용하지 않았습니다',
        action: '메시지를 줄이고 형식을 확인한 뒤 다시 보내세요.',
      },
      rateLimited: {
        summary: '그룹 봇에 메시지를 너무 자주 보내고 있습니다',
        action:
          '1분 정도 기다린 뒤 다시 시도하고, 이 그룹에 보내는 메시지를 줄이세요.',
      },
      rejected: {
        summary: '그룹 봇 서비스가 메시지를 받지 않았습니다',
        action:
          '플랫폼 문서에서 오류 코드를 찾아보고 봇 설정을 확인하세요. 서비스 장애라면 나중에 다시 시도하세요.',
      },
      unreachable: {
        summary: '그룹 봇 서비스에 연결할 수 없거나 제때 응답하지 않았습니다',
        action:
          '서버의 네트워크, DNS, 프록시, 방화벽을 확인하고, HTTPS로 웹훅 주소에 연결할 수 있는지 확인하세요.',
      },
    },
    email: {
      authFailed: {
        summary: '메일 서버가 사용자 이름 또는 비밀번호를 거부했습니다',
        action:
          '발신 서비스의 사용자 이름과 비밀번호를 확인하세요. 일부 메일 서비스는 앱 비밀번호를 쓰거나 메일함 설정에서 SMTP를 켜야 합니다.',
      },
      connectionFailed: {
        summary: '메일 서버에 연결할 수 없습니다',
        action:
          'SMTP 호스트, 포트, TLS 설정(포트 465는 TLS 사용, 587은 보통 사용 안 함)과 방화벽이 연결을 허용하는지 확인하세요.',
      },
      timeout: {
        summary: '메일 서버가 제때 응답하지 않았습니다',
        action:
          'SMTP 호스트, 포트, TLS 설정을 확인하세요. 포트가 차단되었거나 TLS 설정이 잘못된 경우가 많습니다.',
      },
      tlsFailed: {
        summary: '메일 서버와의 보안 연결에 실패했습니다',
        action:
          'TLS 설정이 포트와 맞는지, 메일 서버의 인증서가 SMTP 호스트에 유효한지 확인하세요.',
      },
      hostNotFound: {
        summary: '메일 서버의 호스트 이름을 찾을 수 없습니다',
        action: 'SMTP 호스트의 철자와 서버의 DNS 설정을 확인하세요.',
      },
      addressRefused: {
        summary: '메일 서버가 발신자 또는 수신자 주소를 거부했습니다',
        action:
          '수신자가 존재하는지, 발신 주소가 로그인 계정이나 인증된 도메인에 속하는지 확인하세요.',
      },
      contentRefused: {
        summary: '메일 서비스가 이메일 내용을 거부했습니다',
        action:
          '이메일의 크기, 링크, 첨부 파일과 스팸으로 분류되었는지 확인하세요.',
      },
      resendKeyInvalid: {
        summary: 'Resend가 API 키를 거부했습니다',
        action:
          'Resend에서 발송 권한이 있는 API 키를 만들어 발신 서비스 설정에 입력하세요.',
      },
      resendDomain: {
        summary: 'Resend가 발신 주소 또는 이메일을 거부했습니다',
        action:
          'Resend에서 발신 도메인을 인증하고 그 도메인의 주소를 사용하세요. 도메인을 인증하기 전에는 본인 주소로만 보낼 수 있습니다.',
      },
      quotaExceeded: {
        summary: 'Resend 발송 한도를 모두 사용했습니다',
        action:
          '한도가 초기화될 때까지 기다리거나 Resend에서 요금제를 업그레이드하세요.',
      },
      rateLimited: {
        summary: '한 번에 너무 많은 이메일을 보내고 있습니다',
        action:
          '잠시 후 다시 시도하세요. 자주 발생하면 메일 서비스의 발송 한도를 높이거나 대량 발송을 나누어 보내세요.',
      },
      resendUnreachable: {
        summary: 'Resend에 연결할 수 없습니다',
        action:
          '서버가 네트워크, 프록시, 방화벽을 통해 https://api.resend.com 에 연결할 수 있는지 확인하세요.',
      },
      unavailable: {
        summary: '메일 서비스를 사용할 수 없거나 이메일을 거부했습니다',
        action: '메일 서비스 상태를 확인하고 나중에 다시 시도하세요.',
      },
    },
  },
};

export default koKR;
