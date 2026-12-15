---
pkg: '@nocobase/plugin-auth-dingtalk'
---
# Autenticación: DingTalk

## Introducción

El plugin de Autenticación: DingTalk permite a los usuarios iniciar sesión en NocoBase utilizando sus cuentas de DingTalk.

## Active el plugin

![](https://static-docs.nocobase.com/20260513231045.png)

## Solicite permisos de API en la consola de desarrolladores de DingTalk

Consulte <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">Plataforma Abierta de DingTalk - Implementar inicio de sesión en sitios web de terceros</a> para crear una aplicación.

Acceda a la consola de administración de aplicaciones y active los permisos "Información de número de teléfono personal" y "Permiso de lectura de información personal de la agenda".

![](https://static-docs.nocobase.com/202406120006620.png)

## Obtenga las credenciales desde la consola de desarrolladores de DingTalk

Copie el Client ID y el Client Secret.

![](https://static-docs.nocobase.com/202406120000595.png)

## Agregue la autenticación de DingTalk en NocoBase

Diríjase a la página de administración de plugins de autenticación de usuario.

![](https://static-docs.nocobase.com/202406112348051.png)

Agregar - DingTalk

![](https://static-docs.nocobase.com/202406112349664.png)

### Configuración

![](https://static-docs.nocobase.com/20260513231225.png)

- Registro automático si el usuario no existe — Crea una cuenta si no hay coincidencias por vinculación, nombre de usuario ni teléfono.
- Client ID y Client Secret - Ingrese la información que copió en el paso anterior.
- Redirect URL - URL de retorno (Callback URL), cópiela y continúe con el siguiente paso.

### Inicio de sesión automático

Active el inicio de sesión automático en el autenticador de DingTalk, elija el modo y guarde los cambios. Esta opción se desactivará en los demás autenticadores de DingTalk. NocoBase intentará iniciar la sesión al abrir un enlace a la aplicación dentro de DingTalk. En un navegador normal, seleccione DingTalk en la página de inicio de sesión.

- **OAuth** — Elija la redirección OAuth y configure la URL de retorno en el siguiente paso. Tras la autorización, volverá a la página original. No necesita configurar la página de inicio de una microaplicación.
- **Microaplicación de DingTalk** — Introduzca el `Corp ID` de su organización y configure como página de inicio de la microaplicación una URL de NocoBase accesible desde DingTalk. Al abrirla, NocoBase obtiene un `authCode` mediante la JSAPI de DingTalk para iniciar la sesión.

## Configure la URL de retorno en la consola de desarrolladores de DingTalk

Pegue la URL de retorno que copió en la consola de desarrolladores de DingTalk.

![](https://static-docs.nocobase.com/202406120012221.png)

## Iniciar sesión

Visite la página de inicio de sesión y haga clic en el botón debajo del formulario de inicio de sesión para iniciar sesión con terceros.

![](https://static-docs.nocobase.com/202406120014539.png)
