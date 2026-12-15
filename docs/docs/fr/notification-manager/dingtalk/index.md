---
pkg: '@nocobase/plugin-auth-dingtalk'
title: "Notifications DingTalk"
description: "Envoyez des notifications professionnelles depuis NocoBase via DingTalk, par exemple pour informer le demandeur de l’approbation d’une commande."
keywords: "DingTalk,Notifications DingTalk,NocoBase,ActionCard,Markdown"
---

# Notifications DingTalk

Envoyez des notifications professionnelles depuis NocoBase via DingTalk, par exemple pour informer le demandeur de l’approbation d’une commande.

## Configurer le canal

1. Activez les plugins DingTalk et de gestion des notifications. Suivez les instructions de la page [Authentification DingTalk](../../auth-verification/auth-dingtalk/index.md) pour configurer et activer l’authentificateur. Renseignez le Client ID, le Client Secret et l’Agent ID de la même application DingTalk.
2. Dans la gestion des notifications, ajoutez un canal DingTalk, sélectionnez l’authentificateur et enregistrez.

NocoBase privilégie le compte lié à l’authentificateur sélectionné. En l’absence de liaison, il vérifie le champ d’identification configuré et le nom d’utilisateur, ainsi que le numéro de téléphone si vous avez choisi `mobile`. Si NocoBase trouve le `userid` DingTalk, le destinataire peut recevoir des notifications sans connexion préalable via DingTalk.

## Envoyer une notification dans un workflow

Dans le nœud de notification, sélectionnez le canal DingTalk, ajoutez les destinataires et choisissez un modèle.

- **Texte** — Envoyez jusqu’à 500 caractères en texte brut.
- **Markdown** — Saisissez un titre et un texte Markdown, avec des images et des liens si nécessaire.
- **ActionCard** — Associez un lien à toute la carte ou une URL distincte à chaque bouton.
- **Form (OA)** — Affichez des paires clé-valeur comme le numéro de commande et le montant. Vous pouvez définir des liens différents pour mobile et ordinateur.

![Envoyer une notification dans un workflow — Texte](https://static-docs.nocobase.com/20260513232435.png)

![Envoyer une notification dans un workflow — Markdown](https://static-docs.nocobase.com/20260513232350.png)

## Liens utiles

- [Authentification DingTalk](../../auth-verification/auth-dingtalk/index.md)
- [Synchroniser les données utilisateur depuis DingTalk](../../users-permissions/sync/sources/dingtalk.md)
