import type { ConfigClientResource } from './en-US.js';

const koKR: ConfigClientResource = {
  fileUsage: '브랜드 이미지',
  access: {
    settings: { appearance: '화면 스타일' },
    actions: { read: '보기', manage: '변경' },
  },
  common: { loading: '불러오는 중' },
  workspace: {
    leaveTitle: '저장하지 않은 변경 사항을 버리시겠습니까?',
    stay: '계속 편집',
  },
  page: {
    retry: '다시 시도',
    noStore: {
      description:
        'config.yml 또는 환경 변수를 변경한 다음 다시 시작하세요. 애플리케이션 실행 중에도 변경하려면 config.store.type: database로 설정하세요.',
    },
  },
  item: {
    reset: '기본값으로 되돌리기',
    willReset: '“{{value}}” 값으로 되돌아갑니다',
  },
  settings: {
    shorthand:
      'config.yml에서 “{{setting}}” 항목이 “{{value}}” 값으로 설정되어 있습니다. 여기에서 변경하려면 config.yml에서 해당 설정을 삭제하세요.',
    leaveDescription: '아직 저장하지 않은 변경 사항은 사라집니다.',
    leave: '버리고 나가기',
    loadFailed: '설정을 불러오지 못했습니다.',
    saved: '저장했습니다.',
    savedReloading:
      '저장했습니다. 변경 사항을 적용하기 위해 페이지를 새로 고치는 중입니다…',
    savedRestart:
      '저장했습니다. 변경 사항은 애플리케이션을 다시 시작하면 적용됩니다.',
    pendingRestart:
      '저장한 변경 사항 중 일부는 애플리케이션을 다시 시작하면 적용됩니다.',
    valueRefused: '이 값은 허용되지 않습니다.',
    invalid: '다음 값을 확인해 주세요: {{settings}}',
    conflict:
      '다른 사용자가 먼저 설정을 변경했습니다. 변경한 내용은 그대로 남아 있습니다. 다시 저장하면 적용됩니다.',
    save: '저장',
  },
  draft: { discard: '버리기' },
  save: { saving: '저장 중…', failed: '변경 사항을 저장하지 못했습니다.' },
  sections: {
    client: {
      title: '화면 스타일',
      description:
        '애플리케이션 이름, 브랜드 이미지, 기본 화면 스타일, 내비게이션 레이아웃을 설정합니다.',
    },
  },
  clientPanel: {
    preview: {
      scheme: '미리 보기 색상 모드',
      sidebar: '미리 보기 사이드바',
      expanded: '펼침',
      collapsed: '접힘',
      label: '실시간 미리 보기',
      unsaved: '저장하지 않은 변경 사항 포함',
      settings: '시스템 설정',
      inHeader: '설정',
    },
    basics: { title: '기본 정보' },
    brand: {
      hint: '이미지를 업로드하거나 HTTPS 주소 또는 로컬 경로를 입력하세요.\n로컬 파일 public/logo.svg의 경로는 /logo.svg입니다.',
      hintNoUploads:
        'HTTPS 주소 또는 로컬 경로를 입력하세요. 업로드하려면 기본 파일 스토리지 디스크가 필요합니다.\n로컬 파일 public/logo.svg의 경로는 /logo.svg입니다.',
      darkPreview: '어두운 배경 미리 보기',
      watermarkBuiltin: '기본값: NocoBase',
      watermarkNone: '비워 두면 워터마크 없음',
      watermarkHide: '워터마크 숨기기',
      fallbacks: {
        dark: '라이트 모드 로고 사용',
        mark: '라이트 모드 로고 사용',
        markDark: '라이트 모드 심볼 사용',
      },
      image: {
        upload: '업로드',
        invalid:
          '로컬 경로는 /logo.svg처럼 /로 시작해야 하며, https:// 링크도 사용할 수 있습니다.',
        failed: '이미지를 불러오지 못했습니다. 주소를 확인해 주세요.',
        type: 'PNG, JPEG, WebP, SVG 또는 ICO 이미지를 사용해 주세요.',
        size: '이미지는 최대 2 MB까지 사용할 수 있습니다.',
        uploadFailed: '이미지를 업로드하지 못했습니다. 다시 시도해 주세요.',
      },
      title: '브랜드',
      logo: '로고',
      appTitle: '애플리케이션 이름',
      favicon: '브라우저 탭 아이콘',
      imagePlaceholder: '/logo.svg 또는 https://…',
      watermark: '브랜드 워터마크',
      logos: {
        light: '로고(라이트 모드)',
        dark: '로고(다크 모드)',
        mark: '로고 심볼(라이트 모드)',
        markDark: '로고 심볼(다크 모드)',
      },
    },
    appearance: {
      hint: '개인 설정이 이 기본값보다 우선 적용됩니다.',
      preferences: '개인 설정으로 이동',
      title: '색상 모드 및 테마',
      scheme: '기본 색상 모드',
      schemes: {
        system: { title: '시스템 설정 따르기' },
        light: { title: '라이트' },
        dark: { title: '다크' },
      },
      theme: '기본 테마',
      themes: {
        default: { title: '여유롭게' },
        compact: { title: '촘촘하게' },
      },
    },
    layout: {
      openModeHint: '계정 메뉴에서 개인 설정을 여는 방식',
      title: '내비게이션 및 레이아웃',
      sidebar: '사이드바 스타일',
      sidebars: {
        sidebar: { title: '가장자리에 고정' },
        floating: { title: '플로팅' },
        inset: { title: '콘텐츠 영역 분리형' },
      },
      entry: '시스템 설정 메뉴 위치',
      entries: {
        sidebar: { title: '사이드바 왼쪽 아래' },
        header: { title: '상단 바의 프로필 이미지 옆' },
        none: {
          title: '숨김',
          description: '메뉴를 숨기기 전에 시스템 설정 주소를 저장해 두세요.',
        },
      },
      openModes: { page: '페이지', dialog: '대화 상자' },
      footer: '사이드바 하단',
      footerTitle: '제목',
      footerSubtitle: '부제목',
      footerHref: '링크',
    },
  },
  panel: { readOnly: '읽기 전용' },
  catalog: {
    defaultLocale: { title: '기본 언어' },
    personalSettingsOpenMode: { title: '개인 설정 열기 방식' },
    sidebarFooterTitle: { title: '사이드바 하단 제목' },
    sidebarFooterSubtitle: { title: '사이드바 하단 부제목' },
    sidebarFooterHref: { title: '사이드바 하단 링크' },
  },
};

export default koKR;
