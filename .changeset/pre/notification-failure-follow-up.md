---
'@nocobase/app-plugin-notification': patch
---

A failed delivery whose channel type gives a link but no steps now shows the link. A channel test that will be retried shows as a warning, as it does in the delivery details, and a test whose service shuts down while it waits is answered with the last known result instead of an error.
