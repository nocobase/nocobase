<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="License"></a>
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

**AI로 개발하세요. NocoBase로 시작하세요.**

NocoBase는 AI로 업무 시스템을 개발하는 오픈 소스 기반입니다. 인증, 권한, 조직 관리, 결재 등 30개 이상의 기업용 공통 기능을 기본으로 갖추고 있어, 코딩 에이전트가 검증된 모듈 위에서 비즈니스 로직에 집중하며 더 빠르고 안정적으로 시스템을 구축할 수 있습니다.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[웹사이트](https://www.nocobase.com/ko-KR/) · [전체 기능](https://www.nocobase.com/ko-KR/features/) · [문서](https://docs.nocobase.com/) · [빠른 시작](#빠른-시작) · [NocoBase Studio](https://www.nocobase.com/ko-KR/studio/) · [오픈 소스 앱](https://www.nocobase.com/ko-KR/solutions/) · [에디션과 가격](https://www.nocobase.com/ko-KR/pricing/) · [커뮤니티](https://forum.nocobase.com/)

> 노코드 플랫폼인 NocoBase 2를 찾고 계신가요? [`2.0` 브랜치](https://github.com/nocobase/nocobase/tree/2.0)와 [nocode.nocobase.com](https://nocode.nocobase.com/)을 확인해 주세요.

## 왜 NocoBase로 시작해야 할까요

**AI는 코드를 빠르게 작성합니다. 기반도 매번 새로 만들어야 할까요?**

- **공통 기능을 처음부터 만들기 어렵습니다**

  인증, 세밀한 권한, 결재, 조직 관리는 예외 케이스가 많고 작은 오류도 치명적입니다. AI로 기업 수준의 기능과 관리 UI를 매번 새로 만들고 숨은 결함까지 검증하기란 쉽지 않습니다. NocoBase는 이 모듈들을 꾸준히 유지보수되는 오픈 소스 기반으로 제공해, 코딩 에이전트가 비즈니스 로직에만 집중할 수 있게 합니다.

- **사람과 모델이 바뀌면 설계가 흔들립니다**

  개발자나 모델마다 코드 스타일이 다르면 몇 번의 변경만으로도 구조가 무너지고 테스트와 인수인계가 어려워집니다. NocoBase는 일관된 프로젝트 구조, `AGENTS.md` 규칙, 버전에 맞춰 동기화되는 Skills를 제공해 사람과 모델이 바뀌어도 아키텍처를 일관되게 유지합니다.

- **임시 설계로는 성장을 감당하기 어렵습니다**

  단일 앱이 여러 부서, 다중 앱, 다수 고객 납품으로 확장될 때 임시로 짠 아키텍처는 결국 처음부터 다시 만들어야 합니다. NocoBase는 페이지·API 단위의 소스 꺼내기(`eject`)와 멀티 포털, 멀티 앱, 멀티 테넌시, 클러스터 고가용성을 기본 지원해 비즈니스 성장에 맞춰 자연스럽게 확장됩니다.

모든 비즈니스 소스코드는 팀의 Git 리포지토리에 그대로 남으며, 배포 후에는 AI 코딩 도구나 Studio에 의존하지 않고 독립적으로 실행됩니다.

## 바로 쓰는 30개 이상의 기업용 기능

| 분류                | 기본 제공 기능                                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **계정과 권한**     | [인증 및 로그인](https://www.nocobase.com/ko-KR/features/authentication/)(OIDC, 소셜 로그인, LDAP, 2FA, 패스키, API 키), [역할과 권한](https://www.nocobase.com/ko-KR/features/permissions/)(페이지·작업·행 수준·필드), [조직 관리](https://www.nocobase.com/ko-KR/features/organization/), [감사 로그](https://www.nocobase.com/ko-KR/features/audit/)             |
| **워크플로와 협업** | [결재](https://www.nocobase.com/ko-KR/features/approvals/)(코드 정의·시각적 디자이너, 투표, 위임, 에이전트 사전 검토), [레코드 라이프사이클](https://www.nocobase.com/ko-KR/features/lifecycles/), [알림](https://www.nocobase.com/ko-KR/features/notifications/)(앱 내·이메일·SMS·Feishu·DingTalk·Web Push), [메일](https://www.nocobase.com/ko-KR/features/mail/) |
| **데이터와 파일**   | [데이터베이스](https://www.nocobase.com/ko-KR/features/database/)(다중 연결, 버전 관리 마이그레이션 및 롤백), [파일 스토리지](https://www.nocobase.com/ko-KR/features/storage/)(로컬 및 S3/OSS, 브라우저 미리보기, 레코드별 권한), [템플릿 출력](https://www.nocobase.com/ko-KR/features/printing/)(Word / Excel / PowerPoint)                                      |
| **AI**              | [비즈니스 에이전트](https://www.nocobase.com/ko-KR/features/agents/)(클라우드·로컬 모델, 권한 상속, 주요 작업 사람 확인), [지식 베이스](https://www.nocobase.com/ko-KR/features/knowledge/)(버전과 검토, 전문·시맨틱 검색, 출처 인용)                                                                                                                               |
| **개발과 확장**     | [에이전트 친화적 코드베이스](https://www.nocobase.com/ko-KR/features/agent-ready/)(일관된 구조, 규칙, Skills, CLI), [플러그인과 소스 꺼내기](https://www.nocobase.com/ko-KR/features/plugins/)(페이지·API 단위 `eject`), [작업과 메시징](https://www.nocobase.com/ko-KR/features/jobs/)(예약 작업, 영구 큐, 트랜잭션 메시징)                                        |
| **멀티 앱과 운영**  | [배포와 업그레이드](https://www.nocobase.com/ko-KR/features/deployment/)(표준 업그레이드 및 자동 롤백), [멀티 포털과 멀티 앱](https://www.nocobase.com/ko-KR/features/multi-app/), [멀티 테넌시](https://www.nocobase.com/ko-KR/features/multi-tenant/), [클러스터 고가용성](https://www.nocobase.com/ko-KR/features/high-availability/)                            |

**코딩 도구, 모델, 데이터베이스에 종속되지 않습니다:**

- **코딩 에이전트**: Claude Code, Codex, OpenCode, Cursor 등 20개 이상
- **모델**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama(로컬) 및 모든 OpenAI 호환 API
- **데이터베이스**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, 그리고 Dameng, KingbaseES, OceanBase

## 빠른 시작

**Node.js 24+**, **pnpm 11.11+**, Git이 필요합니다. Windows에서는 WSL(Ubuntu)을 사용하세요. 아래 단계는 SQLite로 바로 시작하므로 별도의 DB 서버가 필요 없습니다.

### 1. 앱 생성 및 실행

**코딩 에이전트 사용(권장):** 빈 디렉터리에서 Claude Code, Codex, Cursor, OpenCode 등 코딩 에이전트를 열고 아래 프롬프트를 보내세요.

```text
https://docs.nocobase.com/manual/start/create-and-start/ 문서를 읽고 이 빈 디렉터리에 기본 템플릿과 SQLite로 로컬 NocoBase 3 앱을 생성해 실행해 주세요. 실행 후 로컬 URL과 초기 로그인 계정을 알려 주세요.
```

<details>
<summary>또는 터미널에서 직접 생성하기</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. 로그인 후 첫 번째 비즈니스 기능 만들기

에이전트나 `pnpm dev`가 안내한 URL(예: `http://127.0.0.1:13000/main/`, 끝의 `/main/` 유지)을 열고 기본 관리자 계정(아이디 `nocobase`, 비밀번호 `admin123`)으로 로그인합니다.

그런 다음 프로젝트 루트 디렉터리에서 코딩 에이전트에게 원하는 업무 요구사항을 입력하세요.

```text
고객 관리 기능을 만들어 주세요. 고객에는 이름, 연락처, 메모, 담당 영업사원, 다음 팔로업 날짜, 상태(잠재, 진행 중, 성사)가 포함됩니다.
고객 생성, 조회, 수정, 삭제와 이름 검색, 상태별 필터링을 지원해 주세요.
영업 관리자는 모든 고객을 관리하고, 영업사원은 본인이 담당한 고객만 조회하고 상태를 수정할 수 있으며, 읽기 전용 사용자는 수정 없이 모든 고객을 조회할 수 있게 해 주세요.
```

비즈니스 규칙만 설명하면 됩니다. 코딩 에이전트가 내장된 Skills를 활용해 일관된 아키텍처 위에서 DB 마이그레이션, API 라우트, 권한 규칙, UI 페이지, 테스트까지 완성합니다. 다른 데이터베이스 설정 및 운영 배포(Docker / PM2)는 [빠른 시작 가이드](https://docs.nocobase.com/manual/start/create-and-start/)를 참고하세요.

## 기술 스택과 프로젝트 구조

NocoBase는 독자 언어나 전용 메타데이터 없이 표준 풀스택 TypeScript로 구축되어 있습니다.

- **백엔드**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db`(Knex 기반 데이터 레이어 및 버전 관리 마이그레이션)
- **프런트엔드**: React, Vite, Tailwind CSS, Base UI / shadcn(`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **품질 및 배포**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

생성된 앱은 사람과 코딩 에이전트 모두가 바로 파악할 수 있는 깔끔한 구조를 갖춥니다.

```text
my-app/
├── AGENTS.md                 # 코딩 에이전트가 자동으로 읽는 아키텍처 및 개발 규칙
├── .agents/skills/           # NocoBase 버전에 맞춰 동기화되는 개발·플러그인·업그레이드·배포 Skills
├── client/                   # React 페이지, 컴포넌트, 다국어, 테마
├── server/                   # Hono API 라우트, 비즈니스 로직, 플러그인
├── database/                 # 스키마 마이그레이션과 시드(기존 마이그레이션 불변)
├── cli/                      # 앱 전용 CLI 명령
└── tests/                    # 단위 테스트, API 권한 테스트, Playwright 브라우저 테스트
```

새 버전이 출시되면 `pnpm nocobase skills sync`로 최신 Skills를 동기화하고, 기존 비즈니스 코드나 실행된 마이그레이션을 덮어쓰지 않고 템플릿 변경 사항을 반영할 수 있습니다.

<details>
<summary>이 리포지터리 구조 살펴보기</summary>

| 디렉터리              | 구성 요소                                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | 애플리케이션 런타임(`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                      |
| `packages/plugins/`   | 제품 기능 플러그인(인증, 권한, 조직, 결재, 파일, 알림, 메일, 스케줄러, 에이전트, 지식 베이스, 릴리스 등)                                                                   |
| `packages/libs/`      | 독립 라이브러리(`db` 및 SQL 방언, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` 등) |
| `packages/templates/` | `create-app`이 생성하는 기본 앱 템플릿(`app-template-default`)                                                                                                             |
| `packages/examples/`  | 개별 기본 기능 사용법을 보여 주는 참고용 예제 플러그인                                                                                                                     |
| `packages/tools/`     | 스캐폴딩, 테스트, 설치 배포 및 빌드 도구(`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                      |
| `ui-library/`         | Tailwind CSS와 Base UI / shadcn 기반 공용 React UI 컴포넌트 라이브러리                                                                                                     |
| `skills/`             | 전역 에이전트 스킬(`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                     |

</details>

## NocoBase Studio와 오픈 소스 앱

NocoBase만으로도 프로덕션 업무 시스템을 독립적으로 개발·배포·운영할 수 있으며, 필요에 따라 다음 제품과 자연스럽게 연결됩니다.

- **[NocoBase Studio](https://www.nocobase.com/ko-KR/studio/)** — 기업 전체에 중앙 배포하는 AI 앱 개발·전달 플랫폼(선택 사항). IT 팀이 환경, 권한, 품질 기준, 배포 정책을 한 번 설정해 두면 각 부서가 PC나 모바일에서 일상 언어로 요구사항을 등록하고 테스트 환경에서 검수한 뒤 자동 배포할 수 있습니다. 자동 테스트와 교차 모델 리뷰를 지원하며, Studio를 중단해도 이미 배포된 앱은 독립적으로 계속 동작합니다. [Studio 설치 가이드](https://docs.nocobase.com/studio/setup/)를 참고하세요.
- **[NocoBase Apps](https://www.nocobase.com/ko-KR/solutions/)** — NocoBase 기반으로 구축된 AI 기반 오픈 소스 업무 앱으로 바로 사용할 수 있으며 코딩 도구나 Studio로 자유롭게 커스터마이징할 수 있습니다.
  - [NocoCRM](https://www.nocobase.com/ko-KR/solution-crm/)(영업 및 고객 관리)
  - [NocoITAM](https://www.nocobase.com/ko-KR/solution-itam/)(IT 자산 관리)
  - [NocoSupport](https://www.nocobase.com/ko-KR/solution-support/)(고객 지원 및 티켓)
  - [NocoReach](https://www.nocobase.com/solution-reach/)(콘텐츠 및 그로스)

## 에디션, 커뮤니티 및 라이선스

NocoBase Community는 [NocoBase 라이선스 계약](./LICENSE.txt)에 따라 오픈소스 무료로 제공되며, 사용자 수나 앱 수 제한 없이 사내 프로덕션 시스템과 고객 납품에 바로 사용할 수 있습니다. 시각적 결재, 기업 계정 연동, 멀티 테넌시, 클러스터 고가용성 또는 공식 지원이 필요할 때는 일회성 영구 라이선스인 Professional과 Enterprise를 선택할 수 있습니다. 자세한 내용은 [에디션과 가격](https://www.nocobase.com/ko-KR/pricing/)과 [라이선스](https://www.nocobase.com/license/)를 참고하세요.

- **문서**: [docs.nocobase.com](https://docs.nocobase.com/)
- **커뮤니티 포럼**: [forum.nocobase.com](https://forum.nocobase.com/)
- **버그 제보 및 기능 제안**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **기여하기**: 이 리포지터리를 수정하기 전에 [AGENTS.md](./AGENTS.md)를 먼저 읽어 주세요
