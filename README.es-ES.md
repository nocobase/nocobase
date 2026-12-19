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

**IA + NocoBase. Crea sistemas empresariales confiables.**

NocoBase es la plataforma de código abierto para que las empresas creen y operen sistemas empresariales con IA. Las personas definen necesidades y toman decisiones; los agentes escriben código y ejecutan; NocoBase mantiene los sistemas confiables y el proceso bajo control.

Este repositorio contiene el código fuente de **NocoBase Core**, la base de aplicaciones de código abierto diseñada para el desarrollo con IA. Cada nueva aplicación se inicializa con más de 30 componentes base listos para usar, una arquitectura coherente y capacidades de IA integradas, para que los agentes de programación se centren en tu lógica de negocio y los sistemas publicados funcionen de forma independiente.

https://github.com/user-attachments/assets/c255f45c-9645-4bd4-aa41-9e6412000eab

[Sitio web](https://www.nocobase.com/es-ES/) · [Resumen de Core](https://www.nocobase.com/es-ES/core/) · [Documentación](https://docs.nocobase.com/) · [Inicio rápido](#inicio-rápido) · [Studio](https://www.nocobase.com/es-ES/studio/) · [Apps de código abierto](https://www.nocobase.com/es-ES/solutions/) · [Comunidad](https://forum.nocobase.com/)

> ¿Buscas la plataforma no-code NocoBase 2? Consulta la [rama `2.0`](https://github.com/nocobase/nocobase/tree/2.0) y [nocode.nocobase.com](https://nocode.nocobase.com/).

## Por qué NocoBase Core

**La IA escribe código rápido. Crear sistemas empresariales confiables sigue siendo difícil.**

Incluso cuando tu equipo ya desarrolla con Claude Code, Codex, Cursor, OpenCode o Antigravity, convertir la generación rápida de código en sistemas empresariales de producción tropieza con tres problemas de ingeniería recurrentes:

- **Reconstruir módulos base desde cero**

  Los permisos, la autenticación, los motores de flujos de trabajo, las aprobaciones y el almacenamiento de archivos son complejos, están llenos de casos límite y resultan costosos de verificar cuando la IA los genera desde cero para cada proyecto. **NocoBase Core** ofrece y mantiene más de 30 componentes base probados y listos para usar, para que los agentes de programación solo escriban tu lógica de negocio y las pruebas se centren en tus propias funcionalidades.

- **La arquitectura se desvía sin control**

  Cambia de desarrollador, de modelo o incluso de sesión, y la IA tiende a improvisar de forma distinta cada vez, lo que hace el código más difícil de mantener con el tiempo. **NocoBase Core** incluye una estructura de proyecto única, reglas de arquitectura en `AGENTS.md` y Skills de desarrollo versionadas que se sincronizan con cada actualización, manteniendo tu sistema coherente durante años.

- **Los asistentes de IA generales quedan fuera de los sistemas empresariales**

  Los asistentes de IA independientes no pueden leer datos empresariales en vivo de forma segura, carecen de alcances de permisos y registros de auditoría, y solo pueden responder preguntas en lugar de realizar trabajo operativo. **NocoBase Core** incluye servicios de modelos, orquestación de agentes de negocio y una base de conocimiento de IA versionada, para que los agentes de negocio trabajen dentro de tu aplicación 24/7 bajo los permisos de su titular y pidan confirmación humana en acciones clave.

El código fuente de tu negocio permanece en tu propio repositorio Git, y las aplicaciones publicadas se ejecutan de forma independiente sin dependencia de la plataforma.

## Inicio rápido

Requiere Node.js 24+ y pnpm 11. En Windows, utiliza WSL. Los pasos siguientes usan SQLite de forma predeterminada, por lo que no se necesita un servidor de base de datos independiente.

### 1. Crea e inicia una aplicación

**Con un agente de programación (recomendado):** Abre Claude Code, Codex, Cursor, OpenCode, Antigravity o cualquier agente de programación en un directorio vacío y envía:

```text
Lee https://docs.nocobase.com/getting-started/develop-your-first-app/ y crea una aplicación local de NocoBase 3 en este directorio vacío usando la plantilla predeterminada y SQLite. Iníciala y comparte la URL local y las credenciales iniciales de inicio de sesión.
```

<details>
<summary>O créala manualmente desde la terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Inicia sesión

Abre la URL `Local:` que devuelva tu agente de programación o imprima `pnpm dev` (por ejemplo, `http://127.0.0.1:13000/main/`) e inicia sesión con la cuenta de administrador predeterminada: usuario `nocobase`, contraseña `admin123`.

Tras iniciar sesión, la página de inicio muestra los componentes base integrados de Core junto con prompts iniciales listos para copiar:

![Página de inicio de NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Abre **System settings** en la barra lateral inferior izquierda para explorar las capacidades integradas listas para usar, incluidos usuarios y permisos por rol, métodos de inicio de sesión, flujos de trabajo, notificaciones, servicios de modelos de IA, almacenamiento de archivos, explorador de base de datos y plugins:

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Roles y permisos"><br>
      <sub><b>Roles y permisos</b>: reglas de acceso a páginas, acciones y datos</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Autenticación"><br>
      <sub><b>Autenticación</b>: contraseña, inicio de sesión por CLI, claves API, OIDC SSO, 2FA, passkeys</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Servicios de modelos"><br>
      <sub><b>Servicios de modelos</b>: modelos en la nube y locales bajo una misma interfaz</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugins"><br>
      <sub><b>Plugins</b>: capacidades modulares activadas y gestionadas mediante CLI</sub>
    </td>
  </tr>
</table>

### 3. Crea tu primera funcionalidad de negocio

En el directorio raíz de la aplicación, envía un requisito de negocio a tu agente de programación:

```text
Crea una gestión de clientes. Los clientes tienen nombre, datos de contacto, notas, comercial asignado, próxima fecha de seguimiento y estado (prospecto, en progreso o ganado).
Los usuarios pueden crear, ver, editar y eliminar clientes, buscar por nombre y filtrar por estado.
Los gerentes de ventas gestionan todos los clientes; los comerciales solo pueden ver los clientes asignados a ellos y actualizar su estado; los usuarios de solo lectura pueden ver todos los clientes sin modificarlos.
```

Describe solo las reglas de negocio. Tu agente de programación usa las Skills sincronizadas de Core para crear migraciones de base de datos, rutas de API, permisos basados en roles, páginas de interfaz, localización y pruebas sobre una arquitectura coherente.

Consulta la [guía de inicio rápido](https://docs.nocobase.com/getting-started/develop-your-first-app/) para PostgreSQL, MySQL, SQL Server, Oracle y el despliegue en producción con Docker o PM2.

## Comparativa de NocoBase Core

| Dimensión                              | Solo herramientas de programación (vibe coding)                                                         | Plataformas low-code tradicionales                                                                     | NocoBase Core + herramientas de programación                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Módulos base**                       | La IA reconstruye permisos, autenticación, flujos de trabajo y aprobaciones desde cero en cada proyecto | Módulos preconstruidos ligados a una configuración propietaria en tiempo de ejecución                  | Más de 30 componentes base de código abierto probados, listos para usar y mantenidos continuamente                  |
| **Arquitectura a lo largo del tiempo** | La estructura se desvía cuando cambian desarrolladores, modelos o sesiones                              | Limitada por esquemas predefinidos y restricciones de extensión                                        | Una estructura de proyecto única, estándares en `AGENTS.md` y Skills versionadas incluidas en Core                  |
| **Límite de capacidades**              | Alto, pero la carga de ingeniería crece rápido en sistemas complejos                                    | Obliga a recurrir a soluciones temporales para reglas de negocio, interfaces o integraciones profundas | Código fuente TypeScript estándar sin límites propietarios                                                          |
| **Propiedad del código y ejecución**   | Eres dueño del código fuente                                                                            | Depende de metadatos propietarios y del entorno de ejecución de la plataforma                          | El código fuente de negocio permanece en tu repositorio Git y se ejecuta de forma independiente tras la publicación |
| **Operación diaria con IA**            | Exige programar a mano la integración de modelos, permisos de agentes y registros de auditoría          | Produce software convencional operado manualmente por personas                                         | Servicios de modelos integrados, agentes de negocio con permisos del titular y base de conocimiento de IA           |

## Qué incluye Core

Cada aplicación inicializada viene con componentes base listos para usar, respaldados por paquetes modulares y plugins de este repositorio:

| Área                                                | Componentes base incluidos                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Usuarios y acceso**                               | Inicio de sesión y sesiones (contraseña, restablecimientos, OIDC, SSO empresarial, 2FA, passkeys, inicio de sesión por dispositivo en CLI mediante Better Auth), gestión de usuarios, RBAC para páginas y acciones, reglas de acceso a datos (alcance predeterminado, reglas de compartición, reglas de restricción), claves API y códigos de verificación de un solo uso       |
| **Datos y archivos**                                | Modelos de datos y migraciones (`@nocobase/db`) en SQLite, PostgreSQL, MySQL, SQL Server y Oracle, explorador de base de datos de solo lectura, almacenamiento de archivos con cargas/vista previa/ACL, impresión con plantillas de Office, extracción local de texto de documentos y copia de seguridad y restauración de bases de datos y archivos                            |
| **Flujos de trabajo y automatización**              | Ciclos de vida declarativos de registros y aprobaciones en varios pasos con historial completo de auditoría, tareas programadas, colas persistentes y tareas recurrentes (en proceso o BullMQ), broker de mensajes transaccional (outbox/inbox) y bloqueos de concurrencia                                                                                                      |
| **Mensajería y tiempo real**                        | Motor de notificaciones con registros de entrega, bandeja de entrada autenticada en la aplicación, canales integrados (SMTP, Resend, Feishu, DingTalk), Web Push en navegador, sincronización reanudable y envío de correo, y canales WebSocket autorizados en tiempo real                                                                                                      |
| **IA integrada**                                    | Servicios unificados de modelos en la nube o locales, orquestación de agentes de negocio e historial de ejecuciones bajo permisos del titular, base de conocimiento de IA en Markdown versionada con búsqueda y propuestas, y sesiones con Agent Client Protocol (ACP)                                                                                                          |
| **Interfaz, operación y experiencia de desarrollo** | Framework de páginas reutilizable y biblioteca de componentes de interfaz (tablas de datos, diagramas de flujo, texto enriquecido, gráficos, temas claro/oscuro), internacionalización (i18n) multilingüe, cifrado y rotación versionada de secretos con AES-256-GCM, registro de auditoría de solicitudes, caché, modo demo y compilaciones, despliegues y reversiones por CLI |

<details>
<summary>Explora la estructura del repositorio</summary>

| Directorio            | Contenido                                                                                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Entorno de ejecución de la aplicación (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                        |
| `packages/plugins/`   | Plugins de funcionalidades del producto (autenticación, autorización, usuarios, archivos, notificaciones, correo, planificador, agentes, conocimiento, lanzamientos y más)                      |
| `packages/libs/`      | Bibliotecas independientes (`db` + 5 dialectos SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup` y más) |
| `packages/templates/` | Plantilla inicial ejecutable generada por `create-app` (`app-template-default`)                                                                                                                 |
| `packages/examples/`  | Plugins de referencia legibles que demuestran componentes individuales de Core                                                                                                                  |
| `packages/tools/`     | Herramientas de scaffolding, pruebas, despliegue y compilación (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                    |
| `ui-library/`         | Registro compartido de componentes React basado en Tailwind CSS y Base UI / shadcn                                                                                                              |
| `skills/`             | Skills globales para agentes (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                               |

</details>

## Arquitectura y stack tecnológico

Core se apoya en un stack TypeScript estándar y ampliamente conocido, sin lenguajes propietarios ni dependencia de metadatos:

- **Backend**: Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (capa de consultas y migraciones basada en Knex para SQLite, PostgreSQL, MySQL, SQL Server y Oracle)
- **Frontend**: React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table y Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Calidad y despliegue**: Vitest, Playwright, Oxlint, Prettier, Docker, PM2 y `@nocobase/app-installer`

Cada aplicación generada parte de una estructura limpia por la que tanto personas como agentes de programación pueden navegar de inmediato:

```text
my-app/
├── AGENTS.md                 # Reglas de arquitectura del proyecto cargadas por los agentes de programación
├── .agents/skills/           # Skills versionadas de Core para desarrollo, plugins, actualizaciones y despliegue
├── client/                   # Páginas React, componentes, traducciones y tema
├── server/                   # Rutas API en Hono, lógica de negocio y plugins
├── database/                 # Migraciones de esquema y datos iniciales (historial inmutable)
├── cli/                      # Comandos CLI propios de la aplicación
└── tests/                    # Pruebas unitarias, de permisos de API y de navegador con Playwright
```

Cuando se publica una nueva versión de Core, `pnpm nocobase skills sync` actualiza las Skills incluidas y la Skill `nocobase-app-upgrade` integra las actualizaciones de plantilla sin sobrescribir tu código de negocio ni las migraciones ya ejecutadas.

## Ir más allá con NocoBase

Puedes empezar directamente con Core y operar tus aplicaciones empresariales en producción por su cuenta. Cuando estés listo para escalar entre equipos o partir de una aplicación terminada, el resto de la plataforma NocoBase encaja sin fricción:

- **[NocoBase Studio](https://www.nocobase.com/es-ES/studio/)** (entorno de desarrollo en equipo)

  Cuando los proyectos se multiplican y necesitas colaboración en equipo, gobernanza y controles de calidad automatizados, Studio reúne Claude Code, Codex, OpenCode y otras herramientas de programación de equipos personales y servidores en un solo equipo de agentes que trabaja 24/7. Los usuarios de negocio y los responsables técnicos envían solicitudes, inspeccionan entornos de prueba en vivo y aprueban despliegues desde escritorio o móvil. Studio Community Edition es gratuita para empezar, y las aplicaciones Core publicadas se ejecutan de forma independiente sin Studio en la ruta de solicitudes.

- **[NocoBase Solution](https://www.nocobase.com/es-ES/solutions/)** (aplicaciones empresariales de código abierto)

  Una línea de aplicaciones empresariales gratuitas y de código abierto construidas sobre Core, que incluye NocoCRM, NocoITAM y NocoReach. Los agentes de negocio se encargan de la ejecución rutinaria y las personas toman las decisiones clave. Instálalas y úsalas listas para funcionar, o personalízalas con tus propias herramientas de programación o en Studio.

## Comunidad, contribuciones y licencia

- Haz preguntas y comparte patrones en el [foro de la comunidad](https://forum.nocobase.com/).
- Informa de errores reproducibles y solicita mejoras en [GitHub Issues](https://github.com/nocobase/nocobase/issues).
- Lee la [documentación](https://docs.nocobase.com/) para consultar guías de configuración, referencias de capacidades y tutoriales.

Las contribuciones son bienvenidas. Antes de realizar cambios en este repositorio, lee [AGENTS.md](./AGENTS.md) y las instrucciones de desarrollo relevantes para tu cambio.

NocoBase Core es gratuito y de código abierto bajo el [Acuerdo de Licencia de NocoBase](./LICENSE.txt), listo para producción y entrega a clientes. Consulta [Ediciones y precios](https://www.nocobase.com/es-ES/pricing/) y [Licencia](https://www.nocobase.com/es-ES/license/) para ver los detalles de las ediciones Community, Professional y Enterprise.
