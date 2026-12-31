<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Licencia"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Documentación"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Foro de la comunidad"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | Español | <a href="./README.fr-FR.md">Français</a> | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Crea con IA. Sobre NocoBase.**

NocoBase es la base de código abierto para crear software empresarial con IA. Incluye más de 30 funciones empresariales listas para usar —como autenticación, permisos, organización y aprobaciones— para que los agentes de programación construyan sobre módulos probados y entreguen más rápido y con mayor fiabilidad.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Sitio web](https://www.nocobase.com/es-ES/) · [Funciones](https://www.nocobase.com/es-ES/features/) · [Documentación](https://docs.nocobase.com/) · [Inicio rápido](#inicio-rápido) · [NocoBase Studio](https://www.nocobase.com/es-ES/studio/) · [Apps open source](https://www.nocobase.com/es-ES/solutions/) · [Ediciones y precios](https://www.nocobase.com/es-ES/pricing/) · [Comunidad](https://forum.nocobase.com/)

> ¿Buscas la plataforma no-code NocoBase 2? Consulta la [rama `2.0`](https://github.com/nocobase/nocobase/tree/2.0) y [nocode.nocobase.com](https://nocode.nocobase.com/).

## Por qué empezar sobre NocoBase

**La IA programa rápido. ¿Por qué rehacer la base cada vez?**

- **Es difícil crear bien las funciones comunes desde cero**

  La autenticación, los permisos granulares, las aprobaciones y las estructuras organizativas están llenos de casos límite. Construirlos bien con IA junto con sus interfaces de administración —y verificar que no queden fallos ocultos— cuesta mucho trabajo. NocoBase los ofrece como una base open source con mantenimiento continuo para que tus agentes se centren en la lógica de negocio.

- **La arquitectura cambia con las personas y los modelos**

  Cada desarrollador y cada modelo escribe código a su manera. Tras varias rondas de cambios, el proyecto pierde coherencia y cuesta probarlo o traspasarlo. NocoBase aporta una estructura unificada, convenciones en `AGENTS.md` y skills sincronizadas con cada versión para mantener la arquitectura alineada a largo plazo.

- **Las soluciones provisionales se quedan pequeñas**

  Cuando una aplicación crece hacia varios departamentos, varias apps o múltiples clientes, una arquitectura improvisada rara vez aguanta el ritmo. NocoBase incluye extracción selectiva de código por página o API (`eject`), además de multiportal, multiaplicación, multitenencia y alta disponibilidad, para evolucionar sin empezar de cero.

Todo tu código de negocio vive en tu propio repositorio Git. Una vez desplegada, cada aplicación funciona de forma independiente, sin depender de tus herramientas de programación con IA ni de Studio.

## Más de 30 funciones empresariales listas para usar

| Área                              | Capacidades integradas                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identidad y acceso**            | [Autenticación](https://www.nocobase.com/es-ES/features/authentication/) (OIDC, acceso social, LDAP, 2FA, passkeys, claves API), [Permisos](https://www.nocobase.com/es-ES/features/permissions/) (página, acción, fila y campo), [Organización](https://www.nocobase.com/es-ES/features/organization/), [Registros de auditoría](https://www.nocobase.com/es-ES/features/audit/)                                                         |
| **Flujos y colaboración**         | [Aprobaciones](https://www.nocobase.com/es-ES/features/approvals/) (flujos como código y diseñador visual, votación, delegación, revisión previa con agentes), [Ciclos de vida de registros](https://www.nocobase.com/es-ES/features/lifecycles/), [Notificaciones](https://www.nocobase.com/es-ES/features/notifications/) (en la app, correo, SMS, Feishu, DingTalk, Web Push), [Correo](https://www.nocobase.com/es-ES/features/mail/) |
| **Datos y archivos**              | [Base de datos](https://www.nocobase.com/es-ES/features/database/) (múltiples conexiones, migraciones versionadas y reversión), [Almacenamiento de archivos](https://www.nocobase.com/es-ES/features/storage/) (local y S3/OSS, vista previa en navegador, permisos por registro), [Impresión de plantillas](https://www.nocobase.com/es-ES/features/printing/) (Word / Excel / PowerPoint)                                               |
| **IA**                            | [Agentes de negocio](https://www.nocobase.com/es-ES/features/agents/) (modelos en la nube y locales, permisos heredados, confirmación humana), [Base de conocimiento](https://www.nocobase.com/es-ES/features/knowledge/) (versiones y revisiones, búsqueda de texto completo y semántica, citas)                                                                                                                                         |
| **Desarrollo y extensibilidad**   | [Código listo para agentes](https://www.nocobase.com/es-ES/features/agent-ready/) (estructura común, convenciones, skills y CLI), [Plugins y eject](https://www.nocobase.com/es-ES/features/plugins/) (`eject` por página o API), [Tareas y mensajería](https://www.nocobase.com/es-ES/features/jobs/) (tareas programadas, colas persistentes, mensajería transaccional)                                                                 |
| **Multiaplicación y operaciones** | [Despliegue y actualizaciones](https://www.nocobase.com/es-ES/features/deployment/) (actualizaciones estandarizadas y reversión automática), [Multiportal y multiaplicación](https://www.nocobase.com/es-ES/features/multi-app/), [Multitenencia](https://www.nocobase.com/es-ES/features/multi-tenant/), [Alta disponibilidad](https://www.nocobase.com/es-ES/features/high-availability/)                                               |

**Sin ataduras a herramientas de programación, modelos ni bases de datos:**

- **Agentes de programación**: Claude Code, Codex, OpenCode, Cursor y más de 20 opciones
- **Modelos**: Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (local) y cualquier API compatible con OpenAI
- **Bases de datos**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, además de Dameng, KingbaseES y OceanBase

## Inicio rápido

Requiere **Node.js 24+**, **pnpm 11.11+** y Git. En Windows, utiliza WSL (Ubuntu). Los pasos siguientes arrancan con SQLite, sin necesidad de instalar un servidor de base de datos aparte.

### 1. Crea e inicia una aplicación

**Con un agente de programación (recomendado):** Abre Claude Code, Codex, Cursor, OpenCode o cualquier agente en un directorio vacío y envía:

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>O créala manualmente desde la terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Inicia sesión y crea tu primera función de negocio

Abre la URL que devuelva tu agente o `pnpm dev` (por ejemplo, `http://127.0.0.1:13000/main/`, manteniendo el `/main/` final) e inicia sesión con la cuenta de administrador por defecto: usuario `nocobase`, contraseña `admin123`.

Después, desde el directorio raíz del proyecto, envía un requisito de negocio a tu agente de programación:

```text
Crea la gestión de clientes. Cada cliente tiene nombre, datos de contacto, notas, comercial asignado, fecha del próximo seguimiento y estado (potencial, en curso o ganado).
Los usuarios pueden crear, ver, editar y eliminar clientes, buscar por nombre y filtrar por estado.
Los jefes de ventas gestionan todos los clientes; los comerciales solo ven los clientes asignados a ellos y pueden actualizar su estado; los usuarios de solo lectura pueden ver todos los clientes sin modificarlos.
```

Solo describe las reglas de negocio. El agente utilizará las skills integradas del proyecto para generar migraciones, rutas API, permisos, páginas y pruebas sobre una misma arquitectura. Consulta la [guía de inicio rápido](https://docs.nocobase.com/manual/start/create-and-start/) para otras bases de datos y despliegue en producción (Docker / PM2).

## Stack técnico y estructura del proyecto

NocoBase se apoya en un stack TypeScript estándar y conocido, sin lenguajes propietarios ni metadatos cerrados:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (capa de datos y migraciones versionadas sobre Knex)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Calidad y despliegue**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Cada aplicación generada nace con una estructura clara para que tanto personas como agentes puedan orientarse al instante:

```text
my-app/
├── AGENTS.md                 # Reglas de arquitectura y desarrollo que cargan los agentes
├── .agents/skills/           # Skills sincronizadas por versión para desarrollo, plugins, actualizaciones y despliegue
├── client/                   # Páginas React, componentes, idiomas y tema
├── server/                   # Rutas API con Hono, lógica de negocio y plugins
├── database/                 # Migraciones de esquema y seeds (historial inmutable)
├── cli/                      # Comandos CLI propios de la aplicación
└── tests/                    # Pruebas unitarias, de permisos API y de navegador con Playwright
```

Cuando sale una nueva versión, `pnpm nocobase skills sync` actualiza las skills incluidas e integra las mejoras de plantilla sin sobrescribir tu código de negocio ni las migraciones ya ejecutadas.

<details>
<summary>Explorar la estructura del repositorio</summary>

| Directorio            | Contenido                                                                                                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Entorno de ejecución (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                       |
| `packages/plugins/`   | Plugins de producto (autenticación, autorización, organización, aprobaciones, archivos, notificaciones, correo, tareas, agentes, conocimiento, lanzamientos, etc.)                            |
| `packages/libs/`      | Bibliotecas independientes (`db` y dialectos SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, etc.) |
| `packages/templates/` | Plantilla inicial generada por `create-app` (`app-template-default`)                                                                                                                          |
| `packages/examples/`  | Plugins de referencia que muestran cómo usar cada capacidad integrada                                                                                                                         |
| `packages/tools/`     | Herramientas de creación, pruebas, instalación y compilación (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                    |
| `ui-library/`         | Biblioteca compartida de componentes React basada en Tailwind CSS y Base UI / shadcn                                                                                                          |
| `skills/`             | Skills globales para agentes (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                             |

</details>

## NocoBase Studio y apps open source

Puedes desarrollar, desplegar y operar sistemas en producción de forma totalmente independiente solo con NocoBase. Cuando quieras ir más allá, se integra con:

- **[NocoBase Studio](https://www.nocobase.com/es-ES/studio/)** — Plataforma empresarial de desarrollo y entrega de apps con IA, desplegada de forma centralizada y completamente opcional. TI configura una vez entornos, permisos, estándares de calidad y políticas de publicación para que cada departamento pida cambios en lenguaje cotidiano desde ordenador o móvil, valide vistas previas reales y publique automáticamente al aprobar. Las herramientas de programación trabajan en paralelo 24/7 con pruebas automáticas y revisiones entre modelos; incluso si desactivas Studio, las apps desplegadas siguen funcionando por su cuenta. Ver [instalar Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/es-ES/solutions/)** — Aplicaciones empresariales de código abierto con IA, listas para usar y personalizables con tus herramientas de programación o con Studio:
  - [NocoCRM](https://www.nocobase.com/es-ES/solution-crm/) (ventas y clientes)
  - [NocoITAM](https://www.nocobase.com/es-ES/solution-itam/) (gestión de activos de TI)
  - [NocoSupport](https://www.nocobase.com/es-ES/solution-support/) (soporte y tickets)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (contenido y crecimiento)

## Ediciones, comunidad y licencia

NocoBase Community es gratuito y de código abierto bajo el [Acuerdo de Licencia de NocoBase](./LICENSE.txt), sin límite de usuarios ni aplicaciones, listo para sistemas internos en producción y entregas a clientes. Cuando necesites aprobaciones visuales, acceso empresarial, multitenencia, alta disponibilidad o soporte oficial, Professional y Enterprise ofrecen licencias perpetuas de pago único. Consulta [Ediciones y precios](https://www.nocobase.com/es-ES/pricing/) y [Licencia](https://www.nocobase.com/license/).

- **Documentación**: [docs.nocobase.com](https://docs.nocobase.com/)
- **Foro de la comunidad**: [forum.nocobase.com](https://forum.nocobase.com/)
- **Errores y sugerencias**: [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Contribuciones**: Lee [AGENTS.md](./AGENTS.md) antes de hacer cambios en este repositorio
