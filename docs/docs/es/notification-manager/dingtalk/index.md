---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Notificaciones de DingTalk"
description: "Envíe notificaciones de trabajo desde NocoBase mediante DingTalk, por ejemplo para avisar al solicitante cuando se apruebe un pedido."
keywords: "DingTalk,Notificaciones de DingTalk,NocoBase,ActionCard,Markdown"
---

# Notificaciones de DingTalk

Envíe notificaciones de trabajo desde NocoBase mediante DingTalk, por ejemplo para avisar al solicitante cuando se apruebe un pedido.

## Configurar el canal

1. Active los plugins de DingTalk y de gestión de notificaciones. Siga la guía de [Autenticación con DingTalk](../../auth-verification/auth-dingtalk/index.md) para configurar y activar el autenticador. Introduzca el Client ID, el Client Secret y el Agent ID de la misma aplicación de DingTalk.
2. En la gestión de notificaciones, añada un canal de DingTalk, seleccione el autenticador y guarde los cambios.

NocoBase da prioridad a la cuenta vinculada al autenticador seleccionado. Si no hay vinculación, comprueba el campo de identificación configurado y el nombre de usuario. Si eligió `mobile`, también comprueba el teléfono. Si NocoBase identifica el `userid` de DingTalk, el destinatario puede recibir mensajes sin iniciar sesión previamente a través de DingTalk.

## Enviar una notificación desde un flujo de trabajo

En el nodo de notificación, seleccione el canal de DingTalk, añada destinatarios y elija una plantilla.

- **Texto** — Envíe hasta 500 caracteres de texto sin formato.
- **Markdown** — Introduzca un título y un cuerpo en Markdown con imágenes y enlaces opcionales.
- **ActionCard** — Asigne un enlace a toda la tarjeta o una URL distinta a cada botón.
- **Form (OA)** — Muestre pares clave-valor como el número de pedido y el importe. Puede definir enlaces distintos para móviles y ordenadores.

![Enviar una notificación desde un flujo de trabajo — Texto](https://static-docs.nocobase.com/20260513232435.png)

![Enviar una notificación desde un flujo de trabajo — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Enlaces relacionados

- [Autenticación con DingTalk](../../auth-verification/auth-dingtalk/index.md)
- [Sincronizar datos de usuarios desde DingTalk](../../users-permissions/sync/sources/dingtalk.md)
