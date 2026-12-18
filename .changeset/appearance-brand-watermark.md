---
'@nocobase/app-plugin-config': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': patch
---

Make the brand watermark an image setting on System settings › Interface and appearance, laid out with the logos and the browser tab icon: it shows the built-in NocoBase watermark by default, takes an uploaded image, a path or a link of your own, and shows no watermark when left empty, in the application and in the live preview alike. `client.app.watermark` now accepts an image address or `''`; `true` and `false` from earlier versions keep showing or hiding the NocoBase watermark, and a custom logo no longer turns the watermark off by itself.
