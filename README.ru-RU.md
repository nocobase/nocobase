<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Лицензия"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Документация"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Форум сообщества"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | Русский | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Создавайте с ИИ. На базе NocoBase.**

NocoBase — открытый фундамент для разработки бизнес-приложений с ИИ. Более 30 встроенных корпоративных модулей — аутентификация, права доступа, структура компании, согласования и многое другое — позволяют кодинг-агентам опираться на проверенную основу и быстрее выпускать надёжные системы.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Сайт](https://www.nocobase.com/ru-RU/) · [Возможности](https://www.nocobase.com/ru-RU/features/) · [Документация](https://docs.nocobase.com/) · [Быстрый старт](#быстрый-старт) · [NocoBase Studio](https://www.nocobase.com/ru-RU/studio/) · [Открытые приложения](https://www.nocobase.com/ru-RU/solutions/) · [Редакции и цены](https://www.nocobase.com/ru-RU/pricing/) · [Сообщество](https://forum.nocobase.com/)

> Ищете no-code платформу NocoBase 2? Смотрите [ветку `2.0`](https://github.com/nocobase/nocobase/tree/2.0) и [nocode.nocobase.com](https://nocode.nocobase.com/).

## Зачем начинать на NocoBase

**ИИ быстро пишет код. Зачем каждый раз создавать основу заново?**

- **Базовые функции трудно создать с нуля**

  Аутентификация, гибкие права доступа, согласования и оргструктура полны крайних случаев. Сгенерировать их с нуля с помощью ИИ вместе с админ-интерфейсами и убедиться, что нет скрытых уязвимостей, крайне сложно. NocoBase предоставляет эти модули в виде постоянно поддерживаемого открытого фундамента, чтобы кодинг-агенты занимались только вашей бизнес-логикой.

- **Смена команды или модели влияет на архитектуру**

  Разные разработчики и модели пишут код по-разному. Через несколько итераций кодовая база теряет цельность, её становится трудно тестировать и передавать. NocoBase задаёт единую структуру проекта, правила `AGENTS.md` и синхронизируемые с версиями навыки, сохраняя архитектуру согласованной на годы вперёд.

- **Временная архитектура мешает росту**

  Когда одно приложение вырастает в систему для нескольких отделов, набор приложений или мультитенантную платформу для клиентов, наспех собранную архитектуру приходится переписывать с нуля. NocoBase изначально поддерживает точечное извлечение исходного кода по страницам и API (`eject`), а также порталы, многоприложенность, мультитенантность и кластерную отказоустойчивость.

Весь исходный код бизнес-логики хранится в вашем Git-репозитории. После развёртывания приложения работают самостоятельно и не зависят ни от ИИ-инструментов разработки, ни от Studio.

## Более 30 готовых корпоративных функций

| Раздел                           | Встроенные возможности                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Идентификация и доступ**       | [Аутентификация](https://www.nocobase.com/ru-RU/features/authentication/) (OIDC, соцсети, LDAP, 2FA, passkeys, API-ключи), [Роли и права](https://www.nocobase.com/ru-RU/features/permissions/) (страницы, действия, строки и поля), [Структура компании](https://www.nocobase.com/ru-RU/features/organization/), [Журналы аудита](https://www.nocobase.com/ru-RU/features/audit/)                                                   |
| **Процессы и совместная работа** | [Согласования](https://www.nocobase.com/ru-RU/features/approvals/) (описание в коде и визуальный конструктор, голосование, делегирование, предпроверка агентом), [Жизненный цикл записей](https://www.nocobase.com/ru-RU/features/lifecycles/), [Уведомления](https://www.nocobase.com/ru-RU/features/notifications/) (в приложении, почта, SMS, Feishu, DingTalk, Web Push), [Почта](https://www.nocobase.com/ru-RU/features/mail/) |
| **Данные и файлы**               | [База данных](https://www.nocobase.com/ru-RU/features/database/) (несколько подключений, версионируемые миграции и откат), [Файловое хранилище](https://www.nocobase.com/ru-RU/features/storage/) (локальное и S3/OSS, предпросмотр в браузере, доступ на уровне записей), [Печать по шаблонам](https://www.nocobase.com/ru-RU/features/printing/) (Word / Excel / PowerPoint)                                                       |
| **ИИ**                           | [Бизнес-агенты](https://www.nocobase.com/ru-RU/features/agents/) (облачные и локальные модели, наследование прав, подтверждение человеком), [База знаний](https://www.nocobase.com/ru-RU/features/knowledge/) (версии и ревью, полнотекстовый и семантический поиск, ссылки на источники)                                                                                                                                            |
| **Разработка и расширения**      | [Кодовая база для агентов](https://www.nocobase.com/ru-RU/features/agent-ready/) (единая структура, стандарты, навыки и CLI), [Плагины и извлечение кода](https://www.nocobase.com/ru-RU/features/plugins/) (`eject` по странице или API), [Задачи и сообщения](https://www.nocobase.com/ru-RU/features/jobs/) (расписание, персистентные очереди, транзакционные сообщения)                                                         |
| **Приложения и эксплуатация**    | [Развёртывание и обновления](https://www.nocobase.com/ru-RU/features/deployment/) (стандартизированные обновления и автооткат), [Порталы и приложения](https://www.nocobase.com/ru-RU/features/multi-app/), [Мультитенантность](https://www.nocobase.com/ru-RU/features/multi-tenant/), [Отказоустойчивость](https://www.nocobase.com/ru-RU/features/high-availability/)                                                             |

**Без привязки к инструментам разработки, моделям и базам данных:**

- **Кодинг-агенты**: Claude Code, Codex, OpenCode, Cursor и ещё более 20 инструментов
- **Модели**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (локально) и любые OpenAI-совместимые API
- **Базы данных**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, а также Dameng, KingbaseES и OceanBase

## Быстрый старт

Потребуются **Node.js 24+**, **pnpm 11.11+** и Git. В Windows используйте WSL (Ubuntu). По умолчанию проект запускается на SQLite — отдельный сервер БД не нужен.

### 1. Создайте и запустите приложение

**Через кодинг-агента (рекомендуется):** откройте Claude Code, Codex, Cursor, OpenCode или другой агент в пустом каталоге и отправьте:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Или создайте вручную в терминале</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Войдите и реализуйте первую бизнес-функцию

Откройте URL, который выведет агент или `pnpm dev` (например, `http://127.0.0.1:13000/main/`, не убирая `/main/` в конце), и войдите под учётной записью администратора по умолчанию: логин `nocobase`, пароль `admin123`.

Затем в корне проекта поставьте кодинг-агенту бизнес-задачу:

```text
Сделай управление клиентами. У клиента есть название, контакты, заметки, ответственный менеджер, дата следующего контакта и статус (лид, в работе, сделка закрыта).
Пользователи могут создавать, просматривать, редактировать и удалять клиентов, искать по названию и фильтровать по статусу.
Руководители продаж управляют всеми клиентами; менеджеры видят только назначенных им клиентов и могут менять их статус; пользователи с правом только на чтение видят всех клиентов без права редактирования.
```

Описывайте только бизнес-правила — кодинг-агент использует встроенные навыки проекта и соберёт миграции, API-маршруты, правила доступа, страницы и тесты в единой архитектуре. Подключение других БД и развёртывание в продакшене (Docker / PM2) описаны в [руководстве по быстрому старту](https://docs.nocobase.com/manual/start/create-and-start/).

## Технологический стек и структура проекта

NocoBase построен на стандартном full-stack TypeScript без проприетарных языков и закрытых метаданных:

- **Бэкенд**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (слой работы с данными на базе Knex и версионируемые миграции)
- **Фронтенд**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Качество и развёртывание**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Каждое созданное приложение сразу имеет понятную структуру для разработчиков и кодинг-агентов:

```text
my-app/
├── AGENTS.md                 # Архитектурные правила и стандарты для кодинг-агентов
├── .agents/skills/           # Синхронизируемые по версиям навыки разработки, плагинов, обновлений и деплоя
├── client/                   # Страницы React, компоненты, локализация и тема
├── server/                   # Маршруты Hono API, бизнес-логика и плагины
├── database/                 # Миграции схемы и начальные данные (история неизменна)
├── cli/                      # Собственные CLI-команды приложения
└── tests/                    # Модульные тесты, тесты прав API и браузерные тесты Playwright
```

При выходе новой версии `pnpm nocobase skills sync` обновляет встроенные навыки и переносит обновления шаблона, не затрагивая ваш бизнес-код и выполненные миграции.

<details>
<summary>Структура этого репозитория</summary>

| Каталог               | Содержимое                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Среда выполнения (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                          |
| `packages/plugins/`   | Функциональные плагины (аутентификация, права, оргструктура, согласования, файлы, уведомления, почта, планировщик, агенты, база знаний, релизы и др.)                                        |
| `packages/libs/`      | Самостоятельные библиотеки (`db` и диалекты SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` и др.) |
| `packages/templates/` | Стартовый шаблон приложения для `create-app` (`app-template-default`)                                                                                                                        |
| `packages/examples/`  | Эталонные плагины с примерами использования базовых возможностей                                                                                                                             |
| `packages/tools/`     | Инструменты генерации, тестирования, установки и сборки (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                        |
| `ui-library/`         | Общая библиотека React-компонентов на Tailwind CSS и Base UI / shadcn                                                                                                                        |
| `skills/`             | Глобальные навыки для агентов (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                           |

</details>

## NocoBase Studio и открытые приложения

Вы можете разрабатывать, разворачивать и эксплуатировать системы в продакшене полностью автономно на одном NocoBase. При необходимости его дополняют:

- **[NocoBase Studio](https://www.nocobase.com/ru-RU/studio/)** — централизованная корпоративная платформа для разработки и доставки приложений с ИИ (подключается по желанию). ИТ-команда один раз настраивает окружения, права, стандарты качества и правила релизов, после чего отделы ставят задачи обычным языком с компьютера или телефона, проверяют тестовые стенды и автоматически выкатывают изменения. Кодинг-инструменты работают параллельно 24/7 с автотестами и перекрёстной проверкой моделями; даже при отключении Studio развёрнутые приложения продолжают работать самостоятельно. См. [установку Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/ru-RU/solutions/)** — готовые бизнес-приложения с ИИ и открытым кодом, которые можно дорабатывать своими инструментами разработки или в Studio:
  - [NocoCRM](https://www.nocobase.com/ru-RU/solution-crm/) (продажи и клиенты)
  - [NocoITAM](https://www.nocobase.com/ru-RU/solution-itam/) (учёт ИТ-активов)
  - [NocoSupport](https://www.nocobase.com/ru-RU/solution-support/) (поддержка и тикеты)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (контент и рост)

## Редакции, сообщество и лицензия

NocoBase Community распространяется бесплатно с открытым исходным кодом по [Лицензионному соглашению NocoBase](./LICENSE.txt), без ограничений по пользователям и числу приложений — редакция полностью готова к внутреннему продакшену и клиентским проектам. Когда требуются визуальные согласования, корпоративный вход, мультитенантность, отказоустойчивость или официальная поддержка, редакции Professional и Enterprise доступны по бессрочной лицензии с разовой оплатой. Подробнее см. [Редакции и цены](https://www.nocobase.com/ru-RU/pricing/) и [Лицензию](https://www.nocobase.com/license/).

- **Документация**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Форум сообщества**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Ошибки и предложения**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Участие в разработке**: перед внесением изменений ознакомьтесь с [AGENTS.md](./AGENTS.md)
