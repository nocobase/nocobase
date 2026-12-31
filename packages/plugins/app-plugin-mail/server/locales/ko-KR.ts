import type { LocaleResource } from '@nocobase/i18n';

import pagesKoKR from '../../shared/locales/pages.ko-KR.js';
import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  access: pagesKoKR.access,
  errors: {
    originalNotFound: '메일 서비스에 원본 메일이 더 이상 없습니다.',
    originalTooLarge: '원본 메일이 다운로드 제한 크기인 40 MiB를 초과합니다.',
    operationUnsupported: '이 계정에서는 사용할 수 없는 메일 기능입니다.',
    connectionAuthenticationFailed:
      '{{protocol}} 인증에 실패했습니다. 사용자 이름과 비밀번호 또는 앱 비밀번호를 확인해 주세요.',
    connectionHostNotFound:
      '{{protocol}} 호스트를 찾을 수 없습니다. 서버의 호스트 이름을 확인해 주세요.',
    connectionConnectionRefused:
      '{{protocol}} 연결이 거부되었습니다. 호스트와 포트, 서버 상태를 확인해 주세요.',
    connectionConnectionTimeout:
      '{{protocol}} 연결 시간이 초과되었습니다. 서버와 네트워크 설정을 확인해 주세요.',
    connectionCertificateInvalid:
      '{{protocol}} 인증서를 확인하지 못했습니다. 인증서와 호스트 이름을 확인해 주세요.',
    connectionTlsFailed:
      '{{protocol}} TLS 핸드셰이크에 실패했습니다. SSL/STARTTLS 설정과 포트를 확인해 주세요.',
    connectionConnectionFailed:
      '{{protocol}} 연결에 실패했습니다. 서버와 네트워크 설정을 확인해 주세요.',
    connectionHostNotAllowed:
      '허용되지 않는 {{protocol}} 서버 주소입니다. 메일 제공업체의 공개 서버 주소를 사용해 주세요.',
    connectionConnectionLost:
      '{{protocol}} 연결이 끊어졌습니다. 다시 시도해 주세요.',
    imapMoveLocationChanged:
      '선택한 폴더나 메일이 변경되었습니다. 동기화한 다음 원래 폴더를 다시 열어 주세요.',
    imapMoveNotWritable:
      '선택한 폴더에서는 이 기능을 사용할 수 없습니다. 메일함 권한을 확인해 주세요.',
    imapMoveSourceRequired:
      '메일을 이동하거나 삭제하려면 먼저 메일이 있는 폴더를 열어 주세요.',
    imapMoveUnsupported:
      '이 서버에서는 메일을 안전하게 이동할 수 없습니다. 사용 중인 메일 앱에서 이동해 주세요.',
    imapTrashNotFound:
      '이 계정에는 휴지통 폴더가 없습니다. 사용 중인 메일 앱에서 삭제해 주세요.',
    imapMoveOutcomeUnknown:
      '이동이 완료되지 않았거나 결과를 알 수 없습니다. 메일함을 확인한 다음 다시 시도해 주세요.',
    invalidRecipient:
      '보내기 전에 받는 사람의 이메일 주소와 표시 이름을 올바르게 수정해 주세요.',
    accessDenied: '메일을 사용할 권한이 필요합니다.',
    idempotencyConflict: '이 멱등성 키는 이미 다른 요청에 사용되었습니다.',
    invalidRequest: '메일 요청이 올바르지 않습니다.',
    accountCredentialsInvalid:
      '메일함 인증에 실패했습니다. 사용자 이름과 비밀번호 또는 인증 코드가 맞는지, IMAP/SMTP가 활성화되어 있는지 확인해 주세요. Gmail 등 일부 서비스에는 앱 비밀번호가 필요할 수 있습니다.',
    requestFailed: '메일 요청을 처리하지 못했습니다.',
    providerRateLimited:
      '메일 서비스에 요청이 너무 많습니다. 나중에 다시 시도해 주세요.',
    providerUnavailable:
      '메일 서비스에 연결하지 못했습니다. 나중에 다시 시도해 주세요.',
    reauthorizationRequired: '이 메일 계정을 사용하려면 다시 연결해 주세요.',
    syncRunNotFound: '메일 동기화 기록을 찾을 수 없습니다.',
    forwardAttachmentUnavailable:
      '원본 첨부 파일을 다운로드할 수 없습니다. 원본 메일을 확인하고 다시 시도하세요.',
    attachmentsTooLarge: '첨부 파일의 총 크기는 25 MB를 초과할 수 없습니다.',
    messageNotFound: '메일을 찾을 수 없습니다.',
    authorizationStateRequired: '메일 인증 상태 정보가 필요합니다.',
    settingsChanged:
      '방금 다른 사용자가 설정을 변경했습니다. 다시 불러온 다음 시도해 주세요.',
    settingsStoreDisabled:
      '이 애플리케이션에는 설정 저장소가 없어 config.yml에서만 설정을 변경할 수 있습니다.',
    settingsSecretKeys:
      '여기에 시크릿 값을 저장하려면 먼저 config.yml에 secrets.keys를 설정해 주세요.',
    settingsRejected:
      '설정이 적용되지 않았습니다. 값을 확인한 다음 다시 시도해 주세요.',
    providerNameTaken: '이미 사용 중인 이름입니다.',
    providerInUse: '이 제공업체로 연결된 계정이 아직 있습니다.',
    providerNotDeletable:
      '배포 설정에 포함된 제공업체이므로 비활성화만 할 수 있습니다.',
    providerNotFound: '더 이상 존재하지 않는 제공업체입니다.',
  },
};

export default koKR;
