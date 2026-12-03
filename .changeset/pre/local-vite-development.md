---
'@nocobase/app-cli': patch
'@nocobase/app-skills': patch
'@nocobase/app-template-default': patch
'@nocobase/app-template-examples': patch
'@nocobase/dev-config': patch
---

Use a patched Vite version and bind development servers to loopback by default. Set `APP_VITE_DEV_HOST=0.0.0.0` and `APP_SERVER_HOST=0.0.0.0` to share a full-stack development app on your local network.
