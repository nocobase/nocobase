---
'@nocobase/app-template-default': patch
---

New applications use Node.js 24.24.0 for Docker builds and the runtime image. To update an existing application, set `NODE_VERSION` to `24.24.0` in its Dockerfile and rebuild the image.
