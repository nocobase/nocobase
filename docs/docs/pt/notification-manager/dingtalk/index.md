---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Notificações do DingTalk"
description: "Envie notificações de trabalho do NocoBase pelo DingTalk, por exemplo para avisar o solicitante quando um pedido for aprovado."
keywords: "DingTalk,Notificações do DingTalk,NocoBase,ActionCard,Markdown"
---

# Notificações do DingTalk

Envie notificações de trabalho do NocoBase pelo DingTalk, por exemplo para avisar o solicitante quando um pedido for aprovado.

## Configurar o canal

1. Ative os plugins do DingTalk e de gerenciamento de notificações. Siga o guia de [Autenticação com DingTalk](../../auth-verification/auth-dingtalk/index.md) para configurar e ativar o autenticador. Informe o Client ID, o Client Secret e o Agent ID do mesmo aplicativo do DingTalk.
2. No gerenciamento de notificações, adicione um canal do DingTalk, selecione o autenticador e salve.

O NocoBase prioriza a conta vinculada ao autenticador selecionado. Se não houver vínculo, verifica o campo de identificação configurado e o nome de usuário. Se você selecionou `mobile`, também verifica o telefone. Se o NocoBase encontrar o `userid` do DingTalk, o destinatário poderá receber mensagens sem fazer login pelo DingTalk antes.

## Enviar uma notificação em um fluxo de trabalho

No nó de notificação, selecione o canal do DingTalk, adicione os destinatários e escolha um modelo.

- **Texto** — Envie até 500 caracteres de texto simples.
- **Markdown** — Informe o título e o texto em Markdown, com imagens e links opcionais.
- **ActionCard** — Defina um link para todo o cartão ou uma URL diferente para cada botão.
- **Form (OA)** — Exiba pares de chave e valor, como número e valor do pedido. Você pode definir links diferentes para celular e computador.

![Enviar uma notificação em um fluxo de trabalho — Texto](https://static-docs.nocobase.com/20260513232435.png)

![Enviar uma notificação em um fluxo de trabalho — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Links relacionados

- [Autenticação com DingTalk](../../auth-verification/auth-dingtalk/index.md)
- [Sincronizar dados de usuários do DingTalk](../../users-permissions/sync/sources/dingtalk.md)
