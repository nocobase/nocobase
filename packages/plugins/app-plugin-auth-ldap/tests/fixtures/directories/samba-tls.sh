#!/bin/sh
# Runs from the Samba image's /entrypoint.d after the domain is provisioned and before Samba starts: serves LDAPS and
# StartTLS with the test CA's certificate instead of the self-signed one Samba would generate.
set -eu
TLS=/var/lib/samba/private/tls
mkdir -p "$TLS"
cp /certs/server.pem "$TLS/cert.pem"
cp /certs/server.key "$TLS/key.pem"
cp /certs/ca.pem "$TLS/ca.pem"
chmod 0600 "$TLS/key.pem"
