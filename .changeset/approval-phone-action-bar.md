---
'@nocobase/app-plugin-approvals': patch
'@nocobase/app-template-default': patch
---

Show toasts above an approval's action bar on phones instead of over its buttons, so the next action can be taken right away. The toast viewport reads `--app-bottom-bar-height`, which a page with a bar fixed to the bottom of the screen sets on the document element. An application created earlier takes the change to `client/components/ui/toast.tsx` from the template.
