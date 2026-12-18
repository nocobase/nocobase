import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Mi cuenta',
    myDepartment: 'Mi departamento',
    nonProtected: 'Cuentas no protegidas (excepto directivos)',
  },
  actions: {
    close: 'Cerrar',
  },
  dataTable: {
    filters: 'Filtros',
    filtersApplied: 'Filtros · {{count}}',
    firstPage: 'Ir a la primera página',
    hideColumn: 'Ocultar',
    lastPage: 'Ir a la última página',
    nextPage: 'Ir a la página siguiente',
    pageOf: 'Página {{page}} de {{pageCount}}',
    previousPage: 'Ir a la página anterior',
    rowsPerPage: 'Filas por página',
    selectPage: 'Seleccionar todo en esta página',
    selectedCount: '{{selected}} de {{total}} fila(s) seleccionada(s).',
    sort: 'Ordenar',
    sortAscending: 'Asc',
    sortBy: 'Ordenar por',
    sortDescending: 'Desc',
    toggleColumns: 'Mostrar u ocultar columnas',
    view: 'Vista',
  },
  formFeedback: {
    denied:
      'No puedes enviar este formulario con tu acceso actual. Se han conservado tus datos.',
    failed:
      'No se pudo guardar. Se han conservado tus datos. Inténtalo de nuevo.',
    field: 'Este valor se ha rechazado. Revísalo e inténtalo de nuevo.',
    invalid: 'Revisa los campos resaltados e inténtalo de nuevo.',
    network:
      'No se puede conectar. Revisa tu conexión e inténtalo de nuevo. Se han conservado tus datos.',
  },
  listFeedback: {
    clear: 'Borrar filtros',
    loading: 'Cargando',
    refreshFailed: 'Error al actualizar; se muestran los datos anteriores',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    signIn: 'Iniciar sesión',
    empty: 'Aún no hay datos',
    noResults: 'Sin resultados',
    forbidden: 'Acceso denegado',
    unauthenticated: 'La sesión ha caducado',
    failed: 'No se pudo cargar la lista',
  },
  pendingFeedback: {
    longWait: 'Está tardando más de lo habitual. Puedes seguir esperando.',
    working: 'Procesando…',
  },
  routeOverlay: {
    close: 'Cerrar',
  },
  status: {
    loading: 'Cargando',
    refreshing: 'Actualizando',
  },
  management: {
    assignRoleRequired:
      'Crear un usuario también define sus roles y no tienes permiso para asignar roles. Pide ese permiso a un administrador.',
    createdAt: 'Creado',
    delete: 'Eliminar',
    deleteHint:
      'La cuenta se elimina y ya no podrá iniciar sesión. Esta acción no se puede deshacer.',
    deleteTitle: '¿Eliminar al usuario «{{name}}»?',
    edit: 'Editar',
    hidePassword: 'Ocultar contraseña',
    moreRoles: '+{{count}}',
    newPassword: 'Nueva contraseña',
    noRoleDefaultAccess:
      'No hay roles seleccionados. Este usuario conserva el acceso que tiene cualquier usuario con sesión iniciada.',
    passwordHint: 'Entre {{min}} y {{max}} caracteres.',
    refresh: 'Actualizar',
    resetPassword: 'Restablecer contraseña',
    resetPasswordRetry:
      'El último intento no terminó. Confirma para enviar de nuevo la misma contraseña.',
    resetPasswordHint:
      'Define una nueva contraseña y compártela con el usuario de forma segura. Su contraseña actual dejará de funcionar.',
    resetPasswordTitle: '¿Restablecer la contraseña de «{{name}}»?',
    showPassword: 'Mostrar contraseña',
    errors: {
      deletionNotConfigured:
        'Esta aplicación no permite eliminar usuarios. Desactiva la cuenta en su lugar.',
      emailConflict: 'Este correo ya lo usa otra cuenta.',
      invalidInvitation:
        'No se puede invitar a una o más direcciones. Revísalas e inténtalo de nuevo.',
      invitationClosed:
        'Esta invitación ya se aceptó o se revocó. Actualiza la lista.',
      invitationLinkForbidden:
        'Solo quien envió la invitación puede obtener su enlace. Reenvíala por correo en su lugar.',
      lastAssignment:
        'Es la última cuenta con un rol que siempre debe tener alguien. Asigna primero ese rol a otra cuenta.',
      precondition:
        'Esta acción no está permitida en el estado actual de la cuenta.',
      protectedRole:
        'Este rol está protegido y no se puede asignar ni quitar aquí.',
      selfDelete: 'No puedes eliminar tu propia cuenta.',
      serviceAccountPassword:
        'Una cuenta de servicio no tiene contraseña; solo accede con claves de API.',
      invalidUsername:
        'Este nombre de usuario no cumple las reglas: 3–30 caracteres, solo letras inglesas, dígitos, guiones bajos (_) y puntos (.).',
      usernameCharacters:
        'Un nombre de usuario solo puede contener letras inglesas, dígitos, guiones bajos (_) y puntos (.), sin espacios, guiones ni otros caracteres.',
      usernameLength:
        'Un nombre de usuario debe tener entre 3 y 30 caracteres.',
      usernameConflict: 'Este nombre de usuario ya lo usa otra cuenta.',
    },
    actions: 'Acciones',
    actionsFor: 'Acciones para {{name}}',
    all: 'Todos los estados',
    allRoles: 'Todos los roles',
    assignedRoles: 'Roles asignados',
    backToSource: 'Volver a la página anterior',
    cancel: 'Cancelar',
    clear: 'Borrar filtros',
    confirm: 'Confirmar',
    conflict:
      'La solicitud entra en conflicto con los datos actuales. Revisa el registro más reciente antes de volver a intentarlo.',
    create: 'Crear',
    created: 'Usuario "{{name}}" creado',
    denied: 'No tienes acceso. Ponte en contacto con un administrador.',
    disable: 'Desactivar',
    disableHint:
      'Este usuario no podrá iniciar sesión y sus sesiones activas finalizarán.',
    disableTitle: '¿Desactivar al usuario "{{name}}"?',
    disabled: 'Desactivado',
    discardHint: 'Se perderán los cambios no guardados.',
    discardTitle: '¿Descartar los cambios?',
    editUser: 'Editar usuario',
    email: 'Correo electrónico',
    enable: 'Activar',
    enableHint: 'Este usuario podrá volver a iniciar sesión.',
    enableTitle: '¿Activar al usuario "{{name}}"?',
    enabled: 'Activado',
    failed: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
    identityConflict:
      'Este correo electrónico o nombre de usuario ya está en uso.',
    invalidEmail: 'Introduce un correo electrónico válido',
    invalidRequest:
      'Algunos valores no son válidos. Revisa los datos o los filtros e inténtalo de nuevo.',
    listChanged: 'La lista ha cambiado. Inténtalo de nuevo.',
    loading: 'Cargando',
    missing: 'Este registro no existe o se ha eliminado.',
    name: 'Nombre',
    newUser: 'Nuevo usuario',
    noAssignedRoles: 'Sin roles asignados',
    noRoleAccess:
      'Este usuario aún puede iniciar sesión y usar las funciones básicas de la cuenta. Los roles no le otorgan acceso a ningún negocio.',
    noRolesFound: 'No se encontraron roles.',
    password: 'Contraseña inicial',
    passwordPolicy:
      'La contraseña no cumple la política de contraseñas actual.',
    required: 'Rellena este campo',
    retry: 'Reintentar',
    revokeHint:
      'Esta cuenta cerrará sesión en todos los navegadores y dispositivos. El usuario deberá iniciar sesión de nuevo para continuar.',
    revokeRoleHint: 'Se retirará el acceso otorgado por los roles indicados.',
    revokeRoleTitle: '¿Retirar roles a "{{name}}"?',
    revokeSessions: 'Revocar sesiones',
    revokeTitle: '¿Revocar las sesiones de "{{name}}"?',
    roleFilter: 'Filtrar por rol',
    roleFilterIncomplete:
      'Elige un ámbito de rol y un rol, o borra los filtros.',
    save: 'Guardar',
    saved: '"{{name}}" guardado',
    saving: 'Guardando…',
    searchRoles: 'Buscar roles',
    selectRoles: 'Seleccionar roles',
    sessionEnded: 'Tu sesión ha finalizado. Vuelve a iniciar sesión.',
    signInAgain: 'Volver a iniciar sesión',
    status: 'Estado',
    total_one: '{{count}} usuario',
    total_other: '{{count}} usuarios',
    userActionSaved: {
      resetPassword: 'Contraseña de «{{name}}» restablecida',
      delete: 'Usuario «{{name}}» eliminado',
      disable: 'Usuario "{{name}}" desactivado',
      enable: 'Usuario "{{name}}" activado',
      revokeSessions: 'Sesiones activas de "{{name}}" revocadas',
    },
    userSearch: 'Buscar por nombre, usuario o correo electrónico',
    outcomeUnresolved:
      'Se desconoce el resultado de un guardado anterior de este formulario y lo que se escribió ya no está aquí. Comprueba primero en la lista de usuarios si se guardó. Si no está, elige «No se guardó, continuar» para rellenar el formulario de nuevo.',
    outcomeNotSaved: 'No se guardó, continuar',
    username: 'Nombre de usuario',
    usernameHint:
      '3–30 caracteres: solo letras inglesas, dígitos, guiones bajos (_) y puntos (.).',
    outcomeUnknown:
      'Se desconoce el resultado del último guardado; se ha conservado lo que escribiste. Reintenta para enviar el mismo contenido de nuevo o revisa la lista de usuarios para comprobar si se guardó.',
    users: 'Usuarios',
    usersDescription: 'Gestiona cuentas, accesos y sesiones activas.',
    total_many: '{{count}} de usuarios',
  },
  invitations: {
    actionFailed: 'No se pudo actualizar la invitación',
    actionsFor: 'Acciones de la invitación a {{email}}',
    copyLink: 'Copiar enlace',
    copyManually:
      'No se pudo copiar automáticamente. El enlace está seleccionado; cópialo tú.',
    done: 'Listo',
    emails: 'Direcciones de correo',
    emailsPlaceholder: 'Una por línea o separadas por comas',
    emailsRequired: 'Introduce al menos una dirección de correo.',
    expired: 'Caducada',
    expiredAt: 'Caducó el {{date}}',
    expiresAt: 'Caduca el {{date}}',
    invalidEmails: 'Direcciones de correo no válidas: {{emails}}',
    invite: 'Invitar usuarios',
    inviteHint:
      'Cada dirección recibe una invitación para crear una cuenta. Las direcciones que ya tienen cuenta se omiten.',
    inviteTitle: 'Invitar usuarios',
    invitedBy: 'Invitado por {{name}}',
    inviting: 'Invitando…',
    loadingRoles: 'Cargando los roles que puede dar la invitación…',
    linkCopied: 'Enlace copiado',
    linkFor: 'Enlace de invitación para {{email}}',
    linkHint: 'Este enlace nuevo sustituye al anterior, que ya no funciona.',
    linkTitle: 'Enlace de invitación para {{email}}',
    newLink: 'Copiar enlace nuevo',
    notSent:
      'No se pudo enviar el correo de invitación a {{email}}. Inténtalo más tarde.',
    outcome: {
      emailSent: 'Correo de invitación enviado.',
      existingUser: 'Ya tiene una cuenta; no se creó ninguna invitación.',
      linkOnly:
        'No se envió ningún correo. Copia el enlace y compártelo con esta persona.',
    },
    pending: 'Pendiente',
    resend: 'Reenviar correo',
    resent: 'Invitación reenviada a {{email}}',
    results: 'Resultados de la invitación',
    resultsHint: 'Resultado de cada dirección:',
    revoke: 'Revocar',
    revokeHint:
      'Su enlace dejará de funcionar. Puedes invitar a esta dirección más adelante.',
    revokeTitle: '¿Revocar la invitación a {{email}}?',
    revoked: 'Invitación a {{email}} revocada',
    send: 'Enviar invitaciones',
    title: 'Invitaciones ({{count}})',
  },
  humanOnly: {
    manageAccounts:
      'Solo las personas que han iniciado sesión pueden modificar cuentas. Las claves de API solo pueden leer el directorio de usuarios con permiso explícito.',
  },
  page: {
    roles: 'Roles',
    loading: 'Cargando',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Usuarios',
      category: 'Cuentas',
      name: 'Invitación de usuario',
      trigger:
        'Un administrador invita a alguien, o reenvía una invitación, con el correo electrónico seleccionado.',
      recipients:
        'La persona invitada, en la dirección de correo introducida para ella.',
      businessRule:
        'Se envía cada vez que se crea o reenvía una invitación con el correo electrónico seleccionado. No hay un interruptor aparte para desactivarlo.',
      languagePolicy:
        'Se escribe en un solo idioma, elegido al invitar: el idioma de la interfaz de quien invita, salvo que se elija otro. Al reenviar se mantiene. Si ese idioma no tiene texto de correo, el correo usa el idioma predeterminado de la aplicación y el inglés.',
      channel: 'Remitente del correo de invitación',
      variables: {
        app: 'Nombre de la aplicación',
        inviter: 'Nombre de la persona que envió la invitación',
        items: 'Roles o accesos que concede la invitación',
        date: 'Cuándo caduca la invitación, en el idioma del correo y en UTC',
        url: 'Enlace para aceptar la invitación; la vista previa usa un enlace ficticio',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    types: {
      users: 'Usuarios concretos',
      role: 'Usuarios con un rol',
    },
    conditions: 'Condiciones',
    conditionLabel: 'Condición {{position}}: {{title}}',
    empty: 'Aún no hay condiciones. Añade una para elegir a quién se incluye.',
    addCondition: 'Añadir condición',
    anyCondition:
      'Se incluye a quien cumpla cualquiera de las condiciones; quien cumpla varias cuenta una sola vez.',
    reorder: 'Reordenar {{label}}',
    remove: 'Quitar {{label}}',
    unknownType:
      'El tipo de condición «{{type}}» no está disponible en esta aplicación. Quítala o instala el plugin que lo proporciona.',
    preview: 'Previsualizar usuarios',
    previewing: 'Previsualizando…',
    previewResult: 'Resultado de la previsualización',
    previewRefused:
      'No se pudo resolver una condición. Corrige la condición marcada y vuelve a previsualizar.',
    resolvedCount_one: '{{count}} usuario',
    resolvedCount_other: '{{count}} usuarios',
    andMore_one: 'y {{count}} más',
    andMore_other: 'y {{count}} más',
    resolvedCount_many: '{{count}} de usuarios',
    andMore_many: 'y {{count}} más',
    searchUsers: 'Buscar usuarios por nombre',
    searchUsersFor: 'Buscar usuarios para {{label}}',
    unavailableUser: 'Usuario no disponible',
    loading: 'Cargando…',
    searching: 'Buscando…',
    loadMore: 'Cargar más ({{shown}} de {{total}})',
    noUsersFound: 'No se encontraron usuarios',
    loadUsersFailed: 'No se pudieron cargar los usuarios.',
    searchRoles: 'Buscar roles',
    searchRolesFor: 'Buscar roles para {{label}}',
    roleScopeFor: 'Tipo de rol para {{label}}',
    multipleRoles: 'Varios roles',
    noRolesFound: 'No se encontraron roles',
    loadRolesFailed: 'No se pudieron cargar los roles.',
    missingRole: 'Rol eliminado: {{role}}',
    missingRoleScope: 'El tipo de rol «{{scope}}» ya no existe.',
    invalidCondition:
      'La configuración guardada de esta condición no es válida. Restablécela o quítala.',
    resetCondition: 'Restablecer condición',
    errors: {
      incomplete: 'Completa esta condición o quítala.',
      unavailable: 'Esta condición no está disponible aquí.',
      typeNotFound: 'Este tipo de condición no está disponible en el servidor.',
      subjectRequired:
        'Esta condición depende de quién inicia el trabajo y no hay ninguna persona para la que previsualizarla.',
      referenceNotFound:
        'Algo a lo que hace referencia esta condición ya no existe, como un rol eliminado. Actualízala o quítala.',
      invalidParams: 'Esta condición está incompleta o no es válida.',
      previewFailed:
        'No se pudo previsualizar a los usuarios. Inténtalo de nuevo.',
    },
  },
  accept: {
    title: 'Acepta la invitación',
    language: 'Idioma',
    description: '{{inviter}} te invitó.',
    summary: 'También te unirás: {{items}}',
    loading: 'Cargando la invitación…',
    email: 'Correo electrónico',
    name: 'Nombre',
    username: 'Nombre de usuario (opcional)',
    outcomeUnknown:
      'No pudimos confirmar si se creó tu cuenta. Se ha conservado lo que escribiste. Reintenta para enviar los mismos datos; nunca se creará una segunda cuenta.',
    usernameHint:
      'Puedes usar este nombre de usuario para iniciar sesión. 3–30 caracteres: solo letras inglesas, dígitos, guiones bajos (_) y puntos (.).',
    password: 'Contraseña',
    nameRequired: 'Ingrese su nombre.',
    passwordTooShort: 'La contraseña necesita al menos caracteres {{min}}.',
    submit: 'Crear cuenta y unirse',
    join: 'Aceptar invitación',
    submitting: 'Uniéndose…',
    signedIn:
      'Ha iniciado sesión como {{name}}. Cierra sesión para aceptar esta invitación con una nueva cuenta.',
    signOut: 'Cerrar sesión',
    signOutFailed: 'No se pudo cerrar sesión.',
    existingAccount:
      'Esta dirección ya tiene una cuenta. Inicia sesión con él para continuar.',
    alreadyHaveAccount: '¿Ya tienes una cuenta? Inicia sesión',
    goToLogin: 'Ir a iniciar sesión',
    accountCreated: 'Tu cuenta se ha creado. Inicia sesión para continuar.',
    errors: {
      notFound: 'Este enlace de invitación no es válido.',
      expired: 'Esta invitación ha caducado. Pide uno nuevo.',
      accepted: 'Esta invitación ya ha sido aceptada.',
      revoked: 'Esta invitación ha sido revocada.',
      password: 'La contraseña no cumple con los requisitos.',
      usernameConflict:
        'Este nombre ya se usa como nombre de usuario o correo electrónico. Elige otro.',
      accountConflict: 'No se puede crear una cuenta con esta dirección.',
      failed: 'Algo salió mal. Por favor inténtalo de nuevo.',
    },
  },
};

export default esES;
