---
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Offer Russian in the default application template: the shell, System settings, personal settings, the sign-in and device pages, the homepage and the Database page are translated, and the language picker lists it. An application upgrading the template adds the `ru-RU.ts` files and their two loader entries; its own copy needs no Russian and falls back to the default language. The upgrade Skill describes the merge.
