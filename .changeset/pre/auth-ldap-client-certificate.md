---
'@nocobase/app-plugin-auth-ldap': minor
---

Sign in with directories that demand a client certificate (mutual TLS), such as Google Workspace Secure LDAP: configure `tls.cert` and `tls.key` (secret, `LDAP_TLS_KEY`), with `tls.passphrase` for an encrypted key, and the connection test tells when the server wants a certificate or refuses the one presented.
