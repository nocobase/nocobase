import type notificationsEnUS from './notifications.en-US.js';

const notificationsEsES: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Aprobaciones',
    category: 'Aprobaciones',
    todo: {
      name: 'Tareas de aprobación',
      trigger:
        'Una solicitud de aprobación te espera, alguien te lo recuerda o una tarea necesita un responsable.',
    },
    cc: {
      name: 'Copias de aprobación',
      trigger: 'Se te envía una copia de una solicitud de aprobación.',
    },
    result: {
      name: 'Resultados de aprobación',
      trigger:
        'Tu solicitud se aprueba, se rechaza, se devuelve o se da por terminada.',
    },
    recipients:
      'Los responsables, las personas en copia o el solicitante; los administradores para una tarea sin responsable.',
    businessRule:
      'Cada tarea o resultado se notifica una sola vez por los canales que seleccione el administrador de aprobaciones.',
    languagePolicy: 'Se usa el idioma preferido de cada destinatario.',
    variables: {
      title: 'Qué ha pasado',
      body: 'Texto de la notificación',
    },
  },
  audit: {
    operations: {
      retryExternalSync: 'Reintentar una sincronización externa de aprobación',
      executeAction: 'Ejecutar una acción de aprobación personalizada',
      terminate: 'Terminar una solicitud de aprobación',
      handover: 'Traspasar tareas de aprobación',
      publish: 'Publicar un flujo de aprobación',
      createVersion: 'Crear una versión de aprobación',
      editVersion: 'Editar una versión de aprobación',
      deleteVersion: 'Eliminar una versión de aprobación',
      activate: 'Habilitar una versión de aprobación',
      rollback: 'Revertir un flujo de aprobación',
      deleteFlow: 'Eliminar un flujo de aprobación',
      settings: 'Cambiar la configuración de un flujo de aprobación',
      versionEnv: 'Asignar las personas de una versión de aprobación',
      importPackages: 'Importar paquetes de aprobación',
    },
  },
};

export default notificationsEsES;
