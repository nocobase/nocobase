---
'@nocobase/app-client': minor
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
'@nocobase/app-skills': patch
---

Keep every page in the application layout, plugin pages and covering child pages included, within a theme-configurable maximum content width (`--app-content-max-width`, 1440px by default) centered beside the sidebar. A signed-in route or system settings page that needs the whole content column, such as a board or a diagram, declares `layout: 'fullWidth'`; a covering child page in a page without the application layout keeps that page's width.
