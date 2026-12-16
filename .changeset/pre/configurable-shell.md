---
"@nocobase/app-template-default": minor
"@nocobase/app-skills": patch
"@nocobase/app-plugin-knowledge": patch
"@nocobase/app-server": patch
---

Configure the application shell from `config.yml`: `client.systemSettings.entry` places the System settings entry at the bottom of the sidebar, in the header or nowhere, and `client.systemSettings.enabled: false` removes the settings pages; `client.app.logo`, `favicon` and `watermark` brand the sidebar, the sign-in pages, the browser tab and links shared elsewhere, which the server now writes into the page's head; `client.layout.sidebarFooter` shows the full, one-line, custom or no footer. The System settings menu gains a search box and folding categories with their entry counts, and full-height pages such as Knowledge fill the content area under any banner instead of subtracting the header from the viewport.
