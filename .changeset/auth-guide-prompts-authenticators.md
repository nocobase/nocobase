---
'@nocobase/app-plugin-authentication': patch
---

The prompts of the single sign-on and social sign-in guides configure `auth.authenticators` instead of `genericOAuth()` and `socialProviders`, and no longer ask for `signInButtons` or an account linking setting, which authenticators make unnecessary. For Feishu, DingTalk and WeCom, which do not follow the OIDC standard, the prompt contains an authenticator type to register in the application. The Skill describes how an application provides a type of its own.
