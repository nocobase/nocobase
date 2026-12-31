import type { AuditLocaleResource } from './en-US.js';

const esES: AuditLocaleResource = {
  authenticator: {
    label: 'Clave de API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Crear una clave de API personal',
      rotatePersonalKey: 'Rotar una clave de API personal',
      revokePersonalKey: 'Revocar una clave de API personal',
      revokeMemberKey: 'Revocar la clave de API personal de un miembro',
      updateRules: 'Actualizar las reglas de las claves de API',
      createSystemKey: 'Crear una clave de API del sistema',
      updateSystemKey: 'Editar una clave de API del sistema',
      replaceSystemKeyPermissions:
        'Sustituir los permisos de una clave de API del sistema',
      rotateSystemKey: 'Rotar una clave de API del sistema',
      disableSystemKey: 'Desactivar una clave de API del sistema',
      enableSystemKey: 'Activar una clave de API del sistema',
      deleteSystemKey: 'Eliminar una clave de API del sistema',
    },
  },
};

export default esES;
