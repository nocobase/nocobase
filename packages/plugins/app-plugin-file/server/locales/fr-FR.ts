import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Disque local',
      description:
        'Un répertoire du serveur. S’il y a plusieurs serveurs, ils doivent tous le partager.',
      hint: 'Les fichiers sont stockés dans storage/uploads/{{name}}.',
    },
    s3: {
      label: 'Stockage compatible S3',
      description:
        'Amazon S3, MinIO, Cloudflare R2 et d’autres services compatibles.',
      iamRole: 'Rôle IAM du serveur (identifiants par défaut)',
      credentialsHelp:
        'Choisissez le rôle IAM si le serveur en possède un, par exemple sur AWS EC2 ou EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Stockage d’objets d’Alibaba Cloud.',
      ramRole: 'Rôle RAM du serveur ECS',
    },
    units: { ms: 'ms' },
    fields: {
      accessKeys: 'Clés d’accès',
      bucket: 'Bucket',
      accessKeyId: 'ID de clé d’accès',
      supportsACL: 'Définir l’accès par fichier (ACL)',
      supportsACLHelp:
        'À désactiver si le bucket ou le service refuse les ACL.',
      url: 'Adresse publique',
      urlHelp:
        'L’adresse où un serveur web publie ce répertoire. Si elle est vide, les fichiers sont téléchargés via l’application.',
      region: 'Région',
      regionHelp:
        'Un service compatible sans régions accepte généralement us-east-1 ou auto.',
      endpoint: 'Point de terminaison',
      endpointHelp:
        'Uniquement pour un service compatible. Laissez vide pour Amazon S3.',
      secretAccessKey: 'Clé d’accès secrète',
      cdnUrl: 'Adresse publique de téléchargement',
      cdnUrlHelp:
        'Un CDN ou un domaine placé devant le bucket, utilisé pour les liens vers les fichiers publics.',
      forcePathStyle: 'Adresses avec le bucket dans le chemin',
      forcePathStyleHelp:
        'Désactivé : https://bucket.s3.example.com/file. Activé : https://s3.example.com/bucket/file (généralement nécessaire pour MinIO).',
      encryption: 'Chiffrement côté serveur',
      encryptionHelp:
        'La méthode avec laquelle le stockage chiffre les nouveaux fichiers.',
      credentials: 'Identifiants',
      accessKeySecret: 'Secret de la clé d’accès',
      roleName: 'Nom du rôle',
      roleNameHelp:
        'Si le champ est vide, le rôle attribué au serveur est recherché.',
      domain: 'Domaine personnalisé',
      domainHelp: 'Un domaine HTTPS associé au bucket.',
      internal: 'Utiliser le réseau interne',
      internalHelp:
        'Uniquement pour un serveur situé dans la même région d’Alibaba Cloud.',
      timeout: 'Délai d’expiration des requêtes',
    },
    errors: {
      ossRegion: 'Utilisez la forme oss-<region>.',
      httpsOrigin: 'Saisissez une adresse https sans chemin.',
      publicAddress:
        'Saisissez une adresse http ou https sans nom d’utilisateur ni mot de passe, ou un chemin commençant par /.',
      webAddress:
        'Saisissez une adresse http ou https sans nom d’utilisateur ni mot de passe.',
    },
  },
  disk: {
    visibility: 'Visibilité',
    private: 'Privé : téléchargement soumis à autorisation',
    public: 'Public : toute personne disposant du lien peut télécharger',
    maxFileSize: 'Taille max. de fichier',
    megabytes: 'Mo',
  },
  errors: {
    required: 'Saisissez une valeur.',
    type: 'Cette valeur n’est pas valide.',
    option: 'Choisissez l’une des options.',
    min: 'Saisissez {{min}} ou plus.',
    max: 'Saisissez {{max}} ou moins.',
    immutable: 'Cet élément ne peut plus changer une fois le disque créé.',
    addressChanged: 'L’adresse a changé. Saisissez à nouveau cette valeur.',
    deployment:
      'Cette valeur est définie par le déploiement et ne peut être modifiée que là.',
    builtin:
      'Ce stockage est intégré : seule la taille maximale de fichier peut être modifiée.',
  },
};

export default frFR;
