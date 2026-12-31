---
'@nocobase/app-server': patch
---

Application mailers apply without a restart: `mailers` is declared live, and senders read it on every send. A changed mailer opens a new connection for the next message while messages already being sent finish on the previous one, a sender that follows `mailers.default` follows a changed default, and a mailer removed meanwhile fails the message as a configuration error.
