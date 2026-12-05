#!/bin/sh
# Creates a throwaway CA and a server certificate for localhost / 127.0.0.1, shared by both test directories through
# the `certs` volume. Runs once, in the `certs` service of docker-compose.yml.
set -eu
cd /certs
if [ -f server.pem ]; then exit 0; fi
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj '/CN=NocoBase LDAP test CA' \
  -keyout ca.key -out ca.pem 2>/dev/null
openssl req -newkey rsa:2048 -nodes -subj '/CN=localhost' -keyout server.key -out server.csr 2>/dev/null
printf 'subjectAltName=DNS:localhost,IP:127.0.0.1\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n' > server.ext
openssl x509 -req -in server.csr -CA ca.pem -CAkey ca.key -CAcreateserial -days 2 \
  -extfile server.ext -out server.pem 2>/dev/null
# OpenLDAP's TLS setup needs a DH parameter file in PKCS#3 form; the DSA-style form is refused.
openssl dhparam -out dhparam.pem 2048 2>/dev/null
rm -f ca.key server.csr server.ext ca.srl
chmod 0644 ca.pem server.pem dhparam.pem server.key
