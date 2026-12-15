---
pkg: '@nocobase/plugin-auth-dingtalk'
---

# Authentification : DingTalk

## Introduction

Le plugin Authentification : DingTalk permet aux utilisateurs de se connecter à NocoBase en utilisant leur compte DingTalk.

## Activer le plugin

![](https://static-docs.nocobase.com/20260513231045.png)

## Demander des autorisations d'API sur la console développeur DingTalk

Consultez la page <a href="https://open.dingtalk.com/document/orgapp/tutorial-obtaining-user-personal-information" target="_blank">Plateforme ouverte DingTalk - Implémenter la connexion à des sites tiers</a> pour créer une application.

Accédez à la console de gestion de l'application et activez les options « Informations sur le numéro de téléphone personnel » et « Autorisation de lecture des informations personnelles du carnet d'adresses ».

![](https://static-docs.nocobase.com/202406120006620.png)

## Récupérer les identifiants depuis la console développeur DingTalk

Copiez le Client ID et le Client Secret.

![](https://static-docs.nocobase.com/202406120000595.png)

## Ajouter l'authentification DingTalk sur NocoBase

Accédez à la page de gestion des plugins d'authentification utilisateur.

![](https://static-docs.nocobase.com/202406112348051.png)

Ajouter - DingTalk

![](https://static-docs.nocobase.com/202406112349664.png)

### Configuration

![](https://static-docs.nocobase.com/20260513231225.png)

- Inscription automatique si l’utilisateur n’existe pas — Crée un compte si aucun compte existant ne correspond à l’association, au nom d’utilisateur ou au numéro de téléphone.
- **Client ID et Client Secret** : Saisissez les informations copiées à l'étape précédente.
- **URL de redirection** : Il s'agit de l'URL de rappel. Copiez-la et passez à l'étape suivante.

### Connexion automatique

Activez la connexion automatique dans l’authentificateur DingTalk, choisissez le mode et enregistrez. La connexion automatique est alors désactivée sur les autres authentificateurs DingTalk. Lorsque vous ouvrez un lien vers l’application dans DingTalk, NocoBase tente de vous connecter automatiquement. Dans un navigateur classique, sélectionnez DingTalk sur la page de connexion.

- **OAuth** — Choisissez la redirection OAuth et configurez l’URL de rappel à l’étape suivante. Après autorisation, vous revenez à la page d’origine. Aucune page d’accueil de micro-application n’est nécessaire.
- **Micro-application DingTalk** — Saisissez le `Corp ID` de votre organisation et utilisez une URL NocoBase accessible depuis DingTalk comme page d’accueil de la micro-application. À l’ouverture, NocoBase obtient un `authCode` via la JSAPI de DingTalk pour vous connecter.

## Configurer l'URL de rappel dans la console développeur DingTalk

Collez l'URL de rappel copiée dans la console développeur DingTalk.

![](https://static-docs.nocobase.com/202406120012221.png)

## Connexion

Accédez à la page de connexion et cliquez sur le bouton situé sous le formulaire de connexion pour lancer la connexion via un service tiers.

![](https://static-docs.nocobase.com/202406120014539.png)
