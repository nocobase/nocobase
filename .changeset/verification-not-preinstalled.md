---
'@nocobase/app-plugin-verification': patch
'@nocobase/app-template-default': patch
'@nocobase/app-skills': patch
---

Stop preinstalling Verification in new applications: the Default template no longer lists `@nocobase/app-plugin-verification`, and the plugin now declares the `do-not-preinstall` policy. Applications that need one-time codes, verified phones or step-up confirmation install it on demand and synchronize Skills to read its guide; the application development Skill says so where it points to the Verification Skill.
