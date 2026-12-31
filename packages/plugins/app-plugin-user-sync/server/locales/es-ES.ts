import type { UserSyncServerResource } from './en-US.js';

const esES: UserSyncServerResource = {
  errors: {
    sourceNotFound: 'Esta fuente de sincronización ya no existe.',
    nameTaken: 'Ya hay otra fuente con este nombre.',
    authenticatorTaken: 'Otra fuente ya usa este método de acceso.',
    sourceChanged:
      'Otra persona cambió la configuración. Vuelve a abrirla e inténtalo de nuevo.',
    writing:
      'Se está escribiendo «{{name}}». Inténtalo de nuevo cuando termine.',
    identityLocked:
      'Ya se escribieron datos, así que no se pueden cambiar el modo de conexión, el método de acceso ni la configuración del ID externo.',
    secretRequired:
      'La dirección del servidor cambió. Vuelve a introducir la contraseña.',
    readOnly: 'Esta aplicación no puede guardar la configuración.',
    inDeployment:
      'Esta fuente está definida en el despliegue y solo se puede eliminar allí.',
    testLimit:
      'Demasiadas pruebas de conexión. Inténtalo de nuevo en un minuto.',
    testUnsupported: 'Este tipo de fuente no permite probar la conexión.',
    typeUnknown: 'El plugin de este tipo de fuente no está habilitado.',
    modeUnsupported: 'Este tipo de fuente no admite este modo de conexión.',
    authenticatorRequired: 'Elige un método de acceso.',
    authenticatorMissing: 'Este método de acceso ya no existe.',
    nothingToSync:
      'Active «Sincronizar usuarios» o «Sincronizar departamentos».',
    createAccountsRequired:
      '«Crear cuentas para usuarios nuevos» debe estar activado mientras las dos formas de vincular estén desactivadas.',
    departmentsUnavailable:
      'No se pueden sincronizar los departamentos porque el plugin de departamentos no está habilitado.',
    parentMissing: 'El departamento superior se eliminó. Elige otro.',
    parentOwn:
      'El departamento superior no puede ser uno que sincroniza esta fuente ni uno inferior.',
    parentRequired:
      'Elige un departamento superior para crear un departamento.',
    departmentNameInvalid:
      'Introduce un nombre de departamento de 100 caracteres como máximo y sin «/».',
    departmentNameTaken:
      'El departamento superior ya tiene un departamento con este nombre. Introduce otro.',
    departmentToCreateTaken:
      'El departamento superior ya tiene otro departamento con el nombre del que se debe crear para este origen. Cambia el nombre de ese departamento o el de la configuración del origen y vuelve a sincronizar.',
    fieldRequired: 'Introduce {{label}}.',
    fieldInvalid: '{{label}} no es válido.',
    fieldUnknown: 'El tipo de fuente no tiene la opción «{{field}}».',
    runSuperseded: 'Esta sincronización ya no es válida.',
    runSourceChanged:
      'El origen cambió, por lo que esta sincronización ya no es válida.',
    planOutdated:
      'La vista previa se actualizó en otra pestaña. Revísela de nuevo.',
    runNotFound: 'Esta sincronización ya no existe.',
    sourceUnavailable:
      'Este origen tiene un problema y no se puede sincronizar. Compruebe su configuración.',
    configBusy: 'Se están guardando otros ajustes. Inténtelo de nuevo.',
    choiceInvalid: 'Algunas opciones ya no son posibles. Elija de nuevo.',
  },
  connection: {
    tooManyUsers:
      'El origen tiene más de 10 000 usuarios. Divídalo en varios orígenes.',
    tooManyDepartments:
      'El origen tiene más de 2500 departamentos. Divídalo en varios orígenes.',
    CONFIG_INVALID:
      'La configuración de la fuente está incompleta o no se puede usar. Revísala.',
    UNREACHABLE:
      'No se puede acceder a la fuente. Revisa la dirección y la red.',
    ACCESS_DENIED:
      'Las credenciales son incorrectas o no tienen permiso de lectura.',
    INCOMPLETE:
      'No se pudieron leer todos los datos. Inténtalo más tarde o reduce el alcance.',
    INVALID_DATA:
      'La fuente devolvió datos no válidos. Contacta con el proveedor del plugin de la fuente.',
    UNKNOWN: 'La conexión falló. Consulta el registro del servicio.',
  },
  review: {
    renamed: ' (anterior)',
    renamedAgain: ' (anterior {{number}})',
  },
};

export default esES;
