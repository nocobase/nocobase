<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="라이선스"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="문서"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="커뮤니티 포럼"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | 한국어
</p>

**AI + NocoBase. 신뢰할 수 있는 비즈니스 시스템을 구축하세요.**

NocoBase는 기업이 AI로 비즈니스 시스템을 구축하고 운영하기 위한 오픈소스 플랫폼입니다. 사람은 요구 사항을 정의하고 의사 결정을 내리며, 에이전트는 코드를 작성하고 실행하고, NocoBase는 시스템의 신뢰성과 프로세스 통제를 유지합니다.

이 저장소는 AI 개발을 위해 설계된 오픈소스 애플리케이션 기반인 **NocoBase Core**의 소스 코드입니다. 새 앱을 초기화하면 30개 이상의 즉시 사용 가능한 기본 모듈, 일관된 아키텍처, 내장 AI 기능이 함께 준비되므로 코딩 에이전트는 비즈니스 로직에 집중할 수 있고, 배포된 시스템은 독립적으로 실행됩니다.

https://github.com/user-attachments/assets/a6611b33-e233-4672-9783-97b101fb6502

[공식 사이트](https://www.nocobase.com/ko-KR/) · [Core 소개](https://www.nocobase.com/ko-KR/core/) · [문서](https://docs.nocobase.com/) · [빠른 시작](#빠른-시작) · [Studio](https://www.nocobase.com/ko-KR/studio/) · [오픈소스 앱](https://www.nocobase.com/ko-KR/solutions/) · [커뮤니티](https://forum.nocobase.com/)

> NocoBase 2 노코드 플랫폼을 찾고 계신가요? [`2.0` 브랜치](https://github.com/nocobase/nocobase/tree/2.0)와 [nocode.nocobase.com](https://nocode.nocobase.com/)을 참고하세요.

## 왜 NocoBase Core인가

**AI는 코드를 빠르게 작성합니다. 하지만 신뢰할 수 있는 비즈니스 시스템을 만드는 일은 여전히 어렵습니다.**

팀이 이미 Claude Code, Codex, Cursor, OpenCode, Antigravity로 개발하고 있더라도, 빠른 코드 생성을 실제 운영 비즈니스 시스템으로 전환할 때는 세 가지 엔지니어링 문제가 반복해서 나타납니다.

- **기반 모듈을 프로젝트마다 처음부터 다시 구현함**

  권한, 인증, 워크플로 엔진, 승인, 파일 저장소 같은 기반 모듈은 복잡하고 예외 사례가 많아 프로젝트마다 AI가 처음부터 생성하면 검증 비용이 크게 늘어납니다. **NocoBase Core**는 검증된 30개 이상의 기본 모듈을 기본으로 제공하고 지속적으로 유지 보수하므로, 코딩 에이전트는 비즈니스 로직만 작성하고 테스트도 고유 기능에 집중할 수 있습니다.

- **시간이 지날수록 아키텍처가 통제를 벗어나 흔들림**

  개발자나 모델, 심지어 세션만 바뀌어도 AI는 매번 다르게 즉흥적으로 구현하는 경향이 있어 코드베이스를 유지 보수하기 점점 어려워집니다. **NocoBase Core**는 통일된 프로젝트 구조, `AGENTS.md` 아키텍처 규칙, 업그레이드와 함께 동기화되는 버전 관리된 개발 Skills를 제공해 시스템을 오랫동안 일관되게 유지합니다.

- **범용 AI 어시스턴트는 비즈니스 시스템 밖에 머무름**

  독립형 AI 어시스턴트는 운영 중인 비즈니스 데이터를 안전하게 읽지 못하고 권한 범위와 감사 기록도 없어, 질문에 답할 뿐 실제 업무를 처리할 수 없습니다. **NocoBase Core**는 모델 서비스, 비즈니스 에이전트 오케스트레이션, 버전 관리된 AI 지식 베이스를 내장해, 비즈니스 에이전트가 소유자의 권한 아래 앱 내부에서 24시간 업무를 처리하고 주요 작업 전 사람에게 확인을 요청하도록 합니다.

비즈니스 소스 코드는 모두 자체 Git 저장소에 유지되며, 배포된 앱은 플랫폼 종속 없이 독립적으로 실행됩니다.

## 빠른 시작

Node.js 24 이상과 pnpm 11이 필요합니다. Windows 사용자는 WSL을 사용하세요. 아래 단계는 기본적으로 SQLite를 사용하므로 별도의 데이터베이스 서버가 필요하지 않습니다.

### 1. 앱 생성 및 시작

**코딩 에이전트 사용(권장):** 빈 디렉터리에서 Claude Code, Codex, Cursor, OpenCode, Antigravity 등 코딩 에이전트를 열고 아래 프롬프트를 보내세요.

```text
https://docs.nocobase.com/getting-started/develop-your-first-app/ 문서를 읽고, 기본 템플릿과 SQLite를 사용해 이 빈 디렉터리에 로컬 개발용 NocoBase 3 앱을 생성해 주세요. 앱을 실행한 뒤 로컬 URL과 초기 로그인 계정 정보를 알려 주세요.
```

<details>
<summary>또는 터미널에서 직접 생성하기</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 로그인

코딩 에이전트가 알려 준 URL이나 `pnpm dev`가 출력한 `Local:` URL(예: `http://127.0.0.1:13000/main/`)을 열고, 기본 관리자 계정(사용자 이름 `nocobase`, 비밀번호 `admin123`)으로 로그인하세요.

로그인하면 홈 화면에서 Core의 내장 기능 목록과 복사해 바로 쓸 수 있는 시작 프롬프트를 확인할 수 있습니다.

![NocoBase Core 홈 화면](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

왼쪽 하단 사이드바의 **System settings**(시스템 설정)를 열면 사용자 및 역할 권한, 로그인 방식, 워크플로, 알림, AI 모델 서비스, 파일 저장소, 데이터베이스 탐색기, 플러그인 등 바로 사용할 수 있는 내장 기능을 살펴볼 수 있습니다.

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="역할 및 권한"><br>
      <sub><b>역할 및 권한</b>: 페이지, 작업, 데이터 접근 규칙</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="인증"><br>
      <sub><b>인증</b>: 비밀번호, CLI 로그인, API 키, OIDC SSO, 2FA, 패스키</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="모델 서비스"><br>
      <sub><b>모델 서비스</b>: 클라우드 모델과 로컬 호스팅 모델을 하나의 인터페이스로 통합</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="플러그인"><br>
      <sub><b>플러그인</b>: CLI로 활성화하고 관리하는 모듈형 기능</sub>
    </td>
  </tr>
</table>

### 3. 첫 비즈니스 기능 만들기

앱 루트 디렉터리에서 코딩 에이전트에게 비즈니스 요구 사항을 보내세요.

```text
고객 관리 기능을 만들어 주세요. 고객은 이름, 연락처, 메모, 담당 영업사원, 다음 후속 조치 날짜, 상태(잠재 고객, 진행 중, 계약 완료)를 가집니다.
사용자는 고객을 생성, 조회, 수정, 삭제하고 이름으로 검색하며 상태별로 필터링할 수 있어야 합니다.
영업 관리자는 모든 고객을 관리하고, 영업사원은 자신에게 배정된 고객만 조회하고 상태를 업데이트할 수 있으며, 읽기 전용 사용자는 모든 고객을 조회할 수 있지만 수정은 할 수 없습니다.
```

비즈니스 규칙만 설명하면 됩니다. 코딩 에이전트는 Core에 동기화된 Skills를 활용해 일관된 아키텍처 위에서 데이터베이스 마이그레이션, API 라우트, 역할 기반 권한, UI 페이지, 다국어 지원, 테스트를 함께 구축합니다.

PostgreSQL, MySQL, SQL Server, Oracle 연결이나 Docker, PM2를 이용한 운영 환경 배포 방법은 [빠른 시작 가이드](https://docs.nocobase.com/getting-started/develop-your-first-app/)를 참고하세요.

## NocoBase Core 비교

| 구분                    | 코딩 도구만 사용(바이브 코딩)                                     | 기존 로우코드 플랫폼                                          | NocoBase Core + 코딩 도구                                                         |
| ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **기반 모듈**           | 프로젝트마다 권한, 인증, 워크플로, 승인을 AI가 처음부터 다시 구현 | 사전 구축 모듈을 제공하지만 독자 런타임 설정에 종속           | 검증된 30개 이상의 오픈소스 기본 모듈을 즉시 제공하고 지속 유지 보수              |
| **장기 아키텍처**       | 개발자, 모델, 세션이 바뀔 때마다 구조가 흔들림                    | 미리 정의된 스키마와 확장 한계에 제약을 받음                  | 통일된 프로젝트 구조, `AGENTS.md` 표준, Core와 함께 제공되는 버전 관리 Skills     |
| **기능 확장 한계**      | 높지만 복잡한 시스템일수록 엔지니어링 부담이 급격히 커짐          | 복잡한 비즈니스 규칙, 맞춤 UI, 깊은 연동에서 우회 구현이 필요 | 표준 TypeScript 소스 코드로 독자 플랫폼 한계가 없음                               |
| **코드 소유권 및 실행** | 소스 코드를 직접 소유                                             | 독자 메타데이터와 플랫폼 런타임에 의존                        | 비즈니스 소스 코드를 자체 Git 저장소에서 관리하고 배포 후 독립 실행               |
| **일상 AI 업무 운영**   | 모델 연동, 에이전트 권한, 감사 기록을 직접 구현해야 함            | 사람이 수동으로 조작하는 기존 소프트웨어를 생성               | 모델 서비스, 소유자 권한으로 동작하는 비즈니스 에이전트, AI 지식 베이스 기본 내장 |

## Core에 포함된 기능

초기화된 모든 앱에는 이 저장소의 모듈형 패키지와 플러그인이 제공하는 즉시 사용 가능한 기본 기능이 포함되어 있습니다.

| 영역                        | 포함된 기본 기능                                                                                                                                                                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **사용자 및 접근 제어**     | 로그인 및 세션(비밀번호, 재설정, OIDC, 엔터프라이즈 SSO, 2FA, 패스키, Better Auth 기반 CLI 기기 로그인), 사용자 관리, 페이지 및 작업 RBAC, 데이터 접근 규칙(기본 범위, 공유 규칙, 제한 규칙), API 키, 일회용 인증 코드                             |
| **데이터 및 파일**          | SQLite, PostgreSQL, MySQL, SQL Server, Oracle용 데이터 모델 및 마이그레이션(`@nocobase/db`), 읽기 전용 데이터베이스 탐색기, 업로드/미리보기/ACL 지원 파일 저장소, Office 템플릿 인쇄, 로컬 문서 텍스트 추출, 데이터베이스/파일 백업 및 복원        |
| **워크플로 및 자동화**      | 전체 감사 이력을 포함한 선언적 레코드 수명 주기와 다단계 승인, 예약 작업, 영구 큐 및 반복 작업(인프로세스 또는 BullMQ), 트랜잭션 메시지 브로커(Outbox/Inbox), 동시성 잠금                                                                          |
| **메시징 및 실시간 통신**   | 전송 로그가 포함된 알림 런타임, 인증된 앱 내 수신함, 내장 채널(SMTP, Resend, Feishu, DingTalk), 브라우저 Web Push, 이어받기 가능한 메일함 동기화 및 발송, 인가된 WebSocket 실시간 토픽                                                             |
| **내장 AI**                 | 클라우드 및 로컬 호스팅 모델을 지원하는 통합 모델 서비스, 소유자 권한으로 실행되는 비즈니스 에이전트 오케스트레이션 및 실행 이력, 검색과 수정 제안을 지원하는 버전 관리 Markdown AI 지식 베이스, Agent Client Protocol(ACP) 세션                   |
| **UI, 운영 및 개발자 경험** | 재사용 가능한 페이지 프레임워크 및 UI 컴포넌트 라이브러리(데이터 테이블, 플로 다이어그램, 리치 텍스트, 차트, 라이트/다크 테마), 다국어 i18n, 버전 관리된 AES-256-GCM 시크릿 암호화 및 키 순환, 요청 감사 로깅, 캐싱, 데모 모드, CLI 빌드/배포/롤백 |

<details>
<summary>저장소 구조 살펴보기</summary>

| 디렉터리              | 내용                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/app/`       | 애플리케이션 런타임(`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                          |
| `packages/plugins/`   | 제품 기능 플러그인(인증, 인가, 사용자, 파일, 알림, 메일, 스케줄러, 에이전트, 지식 베이스, 릴리스 등)                                                                           |
| `packages/libs/`      | 독립 라이브러리(`db` 및 5개 SQL 방언, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` 등) |
| `packages/templates/` | `create-app`이 생성하는 실행 가능한 시작 템플릿(`app-template-default`)                                                                                                        |
| `packages/examples/`  | 개별 Core 기능을 시연하는 참고용 예제 플러그인                                                                                                                                 |
| `packages/tools/`     | 스캐폴딩, 테스트, 배포, 빌드 도구(`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                                 |
| `ui-library/`         | Tailwind CSS와 Base UI / shadcn 기반의 공용 React UI 컴포넌트 레지스트리                                                                                                       |
| `skills/`             | 전역 에이전트 Skills(`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                       |

</details>

## 아키텍처 및 기술 스택

Core는 널리 쓰이는 표준 TypeScript 스택 위에 구축되어 독자 언어나 메타데이터 종속이 없습니다.

- **백엔드**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db`(SQLite, PostgreSQL, MySQL, SQL Server, Oracle용 Knex 기반 쿼리 및 마이그레이션 레이어)
- **프론트엔드**: React, Vite, Tailwind CSS, Base UI / shadcn(`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **품질 및 배포**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

생성된 모든 앱은 사람과 코딩 에이전트 모두가 바로 파악할 수 있는 깔끔한 단일 구조로 시작합니다.

```text
my-app/
├── AGENTS.md                 # 코딩 에이전트가 불러오는 프로젝트 아키텍처 규칙
├── .agents/skills/           # 버전 관리된 Core 개발, 플러그인, 업그레이드, 배포 Skills
├── client/                   # React 페이지, 컴포넌트, 다국어 리소스, 테마
├── server/                   # Hono API 라우트, 비즈니스 로직, 플러그인
├── database/                 # 스키마 마이그레이션 및 시드(이력 불변)
├── cli/                      # 앱 전용 CLI 명령
└── tests/                    # 단위 테스트, API 권한 테스트, Playwright 브라우저 테스트
```

Core 새 버전이 출시되면 `pnpm nocobase skills sync`로 번들 Skills를 최신화하고, `nocobase-app-upgrade` 스킬을 통해 비즈니스 코드나 이미 실행된 마이그레이션을 덮어쓰지 않고 템플릿 변경 사항을 병합할 수 있습니다.

## NocoBase 플랫폼으로 확장하기

Core만으로 비즈니스 앱을 구축해 운영 환경에서 독립적으로 실행할 수 있습니다. 여러 팀으로 확장하거나 완성된 앱에서 시작할 준비가 되면 나머지 NocoBase 플랫폼과 자연스럽게 연결됩니다.

- **[NocoBase Studio](https://www.nocobase.com/ko-KR/studio/)** (팀 개발 워크벤치)

  프로젝트가 늘어나고 팀 협업, 거버넌스, 자동 품질 검증이 필요해지면 Studio가 개인 PC와 팀 서버의 Claude Code, Codex, OpenCode 등 코딩 도구를 하나의 24시간 에이전트 팀으로 묶어 줍니다. 현업 담당자와 테크 리드는 데스크톱이나 모바일에서 요청을 등록하고 라이브 테스트 환경을 확인한 뒤 릴리스를 승인할 수 있습니다. Studio Community Edition은 무료로 시작할 수 있으며, 배포된 Core 앱은 요청 경로에 Studio 없이 독립적으로 실행됩니다.

- **[NocoBase Solution](https://www.nocobase.com/ko-KR/solutions/)** (오픈소스 비즈니스 앱)

  NocoCRM, NocoITAM, NocoReach를 포함해 Core 위에 구축된 무료 오픈소스 기업용 앱 제품군입니다. 비즈니스 에이전트가 반복 실행을 맡고 사람은 핵심 결정을 내립니다. 설치해 바로 사용하거나 자체 코딩 도구 또는 Studio에서 원하는 대로 맞춤 수정할 수 있습니다.

## 커뮤니티, 기여 및 라이선스

- [커뮤니티 포럼](https://forum.nocobase.com/)에서 질문하고 사례를 공유하세요.
- 재현 가능한 버그 보고나 개선 제안은 [GitHub Issues](https://github.com/nocobase/nocobase/issues)에 등록하세요.
- 설정 가이드, 기능 레퍼런스, 튜토리얼은 [문서](https://docs.nocobase.com/)에서 확인하세요.

기여를 환영합니다. 이 저장소를 수정하기 전에 [AGENTS.md](./AGENTS.md)와 변경 사항과 관련된 개발 지침을 먼저 읽어 주세요.

NocoBase Core는 [NocoBase 라이선스 계약](./LICENSE.txt)에 따라 무료 오픈소스로 제공되며 운영 환경과 고객 납품에 바로 사용할 수 있습니다. Community, Professional, Enterprise 에디션의 자세한 내용은 [에디션 및 가격](https://www.nocobase.com/ko-KR/pricing/)과 [라이선스](https://www.nocobase.com/ko-KR/license/)를 참고하세요.
