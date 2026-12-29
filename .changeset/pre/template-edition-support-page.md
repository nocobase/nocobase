---
'@nocobase/app-server': patch
'@nocobase/app-client': patch
'@nocobase/app-plugin-foundation': patch
'@nocobase/app-template-default': patch
'@nocobase/app-testing': patch
---

Add System settings › Edition and support to `@nocobase/app-plugin-foundation` for Community applications (`ce`): the edition in use, what Professional and Enterprise add, and links to upgrade in Customer Portal, compare prices, contact NocoBase or ask in the forum. `@nocobase/app-server` now publishes `edition` and `templateVersion` in `public.app` from the application's `package.json` so existing Community applications get the page automatically when upgrading while commercial editions never register it. A partner who provides the application sets `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`) to their referral code, and the Customer Portal link carries it without a change to the template or the image.
