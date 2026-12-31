import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const koKR: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: '로컬 디스크',
      description:
        '서버의 디렉터리입니다. 서버가 여러 대이면 모든 서버가 공유해야 합니다.',
      hint: '파일은 storage/uploads/{{name}}에 저장됩니다.',
    },
    s3: {
      label: 'S3 호환 스토리지',
      description: 'Amazon S3, MinIO, Cloudflare R2 및 기타 호환 서비스.',
      iamRole: '서버의 IAM 역할(기본 자격 증명)',
      credentialsHelp:
        'AWS EC2, EKS처럼 IAM 역할이 연결된 서버에서는 IAM 역할을 선택하세요.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Alibaba Cloud의 객체 스토리지입니다.',
      ramRole: 'ECS 서버의 RAM 역할',
    },
    units: { ms: '밀리초' },
    fields: {
      accessKeys: '액세스 키',
      bucket: '버킷',
      accessKeyId: '액세스 키 ID',
      supportsACL: '파일별 접근 권한 설정(ACL)',
      supportsACLHelp: 'ACL을 허용하지 않는 버킷이나 서비스에서는 끄세요.',
      url: '공개 주소',
      urlHelp:
        '웹 서버가 이 디렉터리를 제공하는 주소입니다. 비워 두면 파일을 애플리케이션을 통해 다운로드합니다.',
      region: '리전',
      regionHelp:
        '리전이 없는 호환 서비스는 보통 us-east-1 또는 auto를 사용합니다.',
      endpoint: '엔드포인트',
      endpointHelp:
        '호환 서비스에만 필요합니다. Amazon S3를 사용할 때는 비워 두세요.',
      secretAccessKey: '시크릿 액세스 키',
      cdnUrl: '공개 다운로드 주소',
      cdnUrlHelp:
        '버킷 앞에 있는 CDN 또는 도메인으로, 공개 파일의 링크에 사용됩니다.',
      forcePathStyle: '경로 방식 주소',
      forcePathStyleHelp:
        '끄기: https://bucket.s3.example.com/file, 켜기: https://s3.example.com/bucket/file (MinIO 같은 호환 서비스에서는 보통 켜야 합니다).',
      encryption: '서버 측 암호화',
      encryptionHelp: '스토리지가 새 파일을 암호화하는 방식입니다.',
      credentials: '자격 증명',
      accessKeySecret: '액세스 키 시크릿',
      roleName: '역할 이름',
      roleNameHelp: '비워 두면 서버에 연결된 역할을 자동으로 찾습니다.',
      domain: '사용자 지정 도메인',
      domainHelp: '버킷에 연결된 HTTPS 도메인입니다.',
      internal: '내부 네트워크 사용',
      internalHelp:
        'Alibaba Cloud의 같은 리전에 있는 서버에서만 사용할 수 있습니다.',
      timeout: '요청 시간 제한',
    },
    errors: {
      ossRegion: 'oss-<region> 형식으로 입력하세요.',
      httpsOrigin: '경로가 없는 https 주소를 입력하세요.',
      publicAddress:
        '사용자 이름과 비밀번호가 없는 http 또는 https 주소나 /로 시작하는 경로를 입력하세요.',
      webAddress:
        '사용자 이름과 비밀번호가 없는 http 또는 https 주소를 입력하세요.',
    },
  },
  disk: {
    visibility: '공개 범위',
    private: '비공개: 권한이 있어야 다운로드할 수 있습니다',
    public: '공개: 링크를 아는 사람은 누구나 다운로드할 수 있습니다',
    maxFileSize: '최대 파일 크기',
    megabytes: 'MB',
  },
  errors: {
    required: '값을 입력하세요.',
    type: '유효하지 않은 값입니다.',
    option: '옵션 중에서 선택하세요.',
    min: '{{min}} 이상의 값을 입력하세요.',
    max: '{{max}} 이하의 값을 입력하세요.',
    immutable: '디스크를 만든 후에는 변경할 수 없습니다.',
    addressChanged: '주소가 변경되었습니다. 키를 다시 입력하세요.',
    deployment: '배포 설정에서 지정한 값이므로 그곳에서만 변경할 수 있습니다.',
    builtin: '내장 스토리지이므로 최대 파일 크기만 변경할 수 있습니다.',
  },
};

export default koKR;
