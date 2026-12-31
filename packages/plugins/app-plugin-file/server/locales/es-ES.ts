import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Disco local',
      description:
        'Un directorio del servidor. Si hay varios servidores, todos deben compartirlo.',
      hint: 'Los archivos se guardan en storage/uploads/{{name}}.',
    },
    s3: {
      label: 'Almacenamiento compatible con S3',
      description:
        'Amazon S3, MinIO, Cloudflare R2 y otros servicios compatibles.',
      iamRole: 'Rol de IAM del servidor (credenciales predeterminadas)',
      credentialsHelp:
        'Elige el rol de IAM si el servidor tiene uno asignado, por ejemplo en AWS EC2 o EKS.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Almacenamiento de objetos de Alibaba Cloud.',
      ramRole: 'Rol RAM del servidor ECS',
    },
    units: { ms: 'ms' },
    fields: {
      accessKeys: 'Claves de acceso',
      bucket: 'Bucket',
      accessKeyId: 'ID de clave de acceso',
      supportsACL: 'Definir el acceso por archivo (ACL)',
      supportsACLHelp: 'Desactívalo si el bucket o el servicio no admite ACL.',
      url: 'Dirección pública',
      urlHelp:
        'Donde un servidor web publica este directorio. Si se deja vacío, los archivos se descargan a través de la aplicación.',
      region: 'Región',
      regionHelp:
        'Un servicio compatible sin regiones suele usar us-east-1 o auto.',
      endpoint: 'Endpoint',
      endpointHelp:
        'Solo para un servicio compatible. Déjalo vacío para Amazon S3.',
      secretAccessKey: 'Clave de acceso secreta',
      cdnUrl: 'Dirección pública de descarga',
      cdnUrlHelp:
        'Una CDN o un dominio delante del bucket, usado en los enlaces a archivos públicos.',
      forcePathStyle: 'Direcciones con el bucket en la ruta',
      forcePathStyleHelp:
        'Desactivado: https://bucket.s3.example.com/file. Activado: https://s3.example.com/bucket/file (normalmente necesario para MinIO).',
      encryption: 'Cifrado en el servidor',
      encryptionHelp:
        'El método con el que el almacenamiento cifra los archivos nuevos.',
      credentials: 'Credenciales',
      accessKeySecret: 'Secreto de la clave de acceso',
      roleName: 'Nombre del rol',
      roleNameHelp: 'Si se deja vacío, se busca el rol asignado al servidor.',
      domain: 'Dominio personalizado',
      domainHelp: 'Un dominio HTTPS vinculado al bucket.',
      internal: 'Usar la red interna',
      internalHelp:
        'Solo para un servidor en la misma región de Alibaba Cloud.',
      timeout: 'Tiempo de espera de las solicitudes',
    },
    errors: {
      ossRegion: 'Usa el formato oss-<region>.',
      httpsOrigin: 'Introduce una dirección https sin ruta.',
      publicAddress:
        'Introduce una dirección http o https sin usuario ni contraseña, o una ruta que empiece por /.',
      webAddress:
        'Introduce una dirección http o https sin usuario ni contraseña.',
    },
  },
  disk: {
    visibility: 'Visibilidad',
    private: 'Privado: se descarga con permiso',
    public: 'Público: cualquiera con el enlace puede descargarlo',
    maxFileSize: 'Tamaño máximo de archivo',
    megabytes: 'MB',
  },
  errors: {
    required: 'Introduce un valor.',
    type: 'Este valor no es válido.',
    option: 'Elige una de las opciones.',
    min: 'Introduce {{min}} o más.',
    max: 'Introduce {{max}} o menos.',
    immutable: 'No se puede cambiar una vez creado el disco.',
    addressChanged: 'La dirección cambió. Vuelve a introducir este valor.',
    deployment:
      'El despliegue define este valor, así que solo se puede cambiar allí.',
    builtin:
      'Este almacenamiento está integrado, así que solo se puede cambiar el tamaño máximo de archivo.',
  },
};

export default esES;
