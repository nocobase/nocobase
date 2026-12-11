---
'@nocobase/app-template-default': patch
'@nocobase/app-plugin-users': patch
'@nocobase/app-plugin-i18n': patch
'@nocobase/app-skills': patch
---

Rebuild the Preferences page in personal settings around a searchable language picker, color mode cards and theme preset previews, and save the color mode and theme preset to the signed-in account so they follow people across browsers and tabs. A language change now switches the interface only after it is saved, so a failure leaves everything in the previous language; switching shows a loading indicator instead of a blank screen. The personal settings dialog keeps its menu expanded when the sidebar is collapsed and scrolls as one column on phones, and the way back on a phone lists the personal settings pages.
