---
'@nocobase/app-plugin-config': minor
---

Redesign System settings › Interface and appearance: upload logos and the browser tab icon instead of typing addresses, see each image on a light or dark ground with a clear message when it cannot be shown, preview the page in light or dark and with the sidebar expanded or collapsed, and reset a setting from its label row. Uploaded images are stored on the default disk and served from `/api/config/appearance/assets/<name>` to everyone, including the sign-in page, and below the application's mount path images now load correctly in the settings preview.
