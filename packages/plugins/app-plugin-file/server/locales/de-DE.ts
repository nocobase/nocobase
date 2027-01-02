import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Lokaler Datenträger',
      description:
        'Ein Verzeichnis auf dem Server. Bei mehreren Servern müssen alle darauf zugreifen können.',
      hint: 'Dateien werden in storage/uploads/{{name}} gespeichert.',
    },
    s3: {
      label: 'S3-kompatibler Speicher',
      description:
        'Amazon S3, MinIO, Cloudflare R2 und andere kompatible Dienste.',
      iamRole: 'IAM-Rolle des Servers (Standard-Zugangsdaten)',
      credentialsHelp:
        'Wählen Sie die IAM-Rolle, wenn dem Server eine zugewiesen ist, etwa auf AWS EC2 oder EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Objektspeicher von Alibaba Cloud.',
      ramRole: 'RAM-Rolle des ECS-Servers',
    },
    units: { ms: 'ms' },
    fields: {
      accessKeys: 'Zugriffsschlüssel',
      bucket: 'Bucket',
      accessKeyId: 'Zugriffsschlüssel-ID',
      supportsACL: 'Zugriff pro Datei festlegen (ACL)',
      supportsACLHelp:
        'Deaktivieren, wenn der Bucket oder Dienst keine ACLs akzeptiert.',
      url: 'Öffentliche Adresse',
      urlHelp:
        'Adresse, unter der ein Webserver dieses Verzeichnis bereitstellt. Bleibt sie leer, werden Dateien über die Anwendung heruntergeladen.',
      region: 'Region',
      regionHelp:
        'Ein kompatibler Dienst ohne Regionen verwendet meist us-east-1 oder auto.',
      endpoint: 'Endpunkt',
      endpointHelp:
        'Nur für einen kompatiblen Dienst. Für Amazon S3 leer lassen.',
      secretAccessKey: 'Geheimer Zugriffsschlüssel',
      cdnUrl: 'Öffentliche Download-Adresse',
      cdnUrlHelp:
        'Ein CDN oder eine Domain vor dem Bucket, verwendet für Links zu öffentlichen Dateien.',
      forcePathStyle: 'Adressen mit Bucket im Pfad',
      forcePathStyleHelp:
        'Aus: https://bucket.s3.example.com/file. Ein: https://s3.example.com/bucket/file (für MinIO meist erforderlich).',
      encryption: 'Serverseitige Verschlüsselung',
      encryptionHelp:
        'Das Verfahren, mit dem der Speicher neue Dateien verschlüsselt.',
      credentials: 'Zugangsdaten',
      accessKeySecret: 'Geheimnis des Zugriffsschlüssels',
      roleName: 'Rollenname',
      roleNameHelp:
        'Bleibt das Feld leer, wird die dem Server zugewiesene Rolle ermittelt.',
      domain: 'Eigene Domain',
      domainHelp: 'Eine mit dem Bucket verknüpfte HTTPS-Domain.',
      internal: 'Internes Netzwerk verwenden',
      internalHelp:
        'Nur für einen Server in derselben Region von Alibaba Cloud.',
      timeout: 'Zeitlimit für Anfragen',
    },
    errors: {
      ossRegion: 'Verwenden Sie die Form oss-<region>.',
      httpsOrigin: 'Geben Sie eine https-Adresse ohne Pfad ein.',
      publicAddress:
        'Geben Sie eine http- oder https-Adresse ohne Benutzernamen und Passwort oder einen mit / beginnenden Pfad ein.',
      webAddress:
        'Geben Sie eine http- oder https-Adresse ohne Benutzernamen und Passwort ein.',
    },
  },
  disk: {
    visibility: 'Sichtbarkeit',
    private: 'Privat: Download nur mit Berechtigung',
    public: 'Öffentlich: Jeder mit dem Link kann herunterladen',
    maxFileSize: 'Max. Dateigröße',
    megabytes: 'MB',
  },
  errors: {
    required: 'Geben Sie einen Wert ein.',
    type: 'Dieser Wert ist ungültig.',
    option: 'Wählen Sie eine der Optionen.',
    min: 'Geben Sie {{min}} oder mehr ein.',
    max: 'Geben Sie {{max}} oder weniger ein.',
    immutable:
      'Dies kann nach dem Anlegen des Datenträgers nicht mehr geändert werden.',
    addressChanged:
      'Die Adresse wurde geändert. Geben Sie diesen Wert erneut ein.',
    deployment:
      'Dieser Wert wird im Deployment festgelegt und kann nur dort geändert werden.',
    builtin:
      'Dieser Speicher ist integriert, daher kann nur die maximale Dateigröße geändert werden.',
  },
};

export default deDE;
