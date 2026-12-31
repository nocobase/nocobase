import type { LocaleResource } from '@nocobase/i18n';

import type notificationsEnUS from './notifications.en-US.js';

const notificationsEsES: LocaleResource<typeof notificationsEnUS> = {
  noticeKinds: {
    contributor: 'Aprobaciones',
    category: 'Aprobaciones',
    todo: {
      name: 'Tareas de aprobación',
      trigger:
        'Una solicitud de aprobación te espera o una tarea necesita una persona asignada.',
    },
    cc: {
      name: 'Copias de aprobación',
      trigger: 'Se te envía una copia de una solicitud de aprobación.',
    },
    result: {
      name: 'Resultados de aprobación',
      trigger:
        'Tu solicitud se aprueba, se rechaza, se devuelve o se finaliza.',
    },
    recipients:
      'Las personas asignadas, las personas en copia o el solicitante; los administradores si no se encontró a nadie para una tarea.',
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
      executeAction: 'Ejecutar una acción de aprobación personalizada',
      terminate: 'Finalizar una solicitud de aprobación',
      handover: 'Traspasar tareas de aprobación',
      publish: 'Publicar un flujo de aprobación',
      createVersion: 'Crear una versión de aprobación',
      editVersion: 'Editar una versión de aprobación',
      deleteVersion: 'Eliminar una versión de aprobación',
      activate: 'Usar una versión de aprobación',
      rollback: 'Revertir un flujo de aprobación',
      deleteFlow: 'Eliminar un flujo de aprobación',
      settings: 'Cambiar la configuración de un flujo de aprobación',
      copyVersion: 'Copiar una versión de aprobación',
      versionEnv: 'Asignar las personas de una versión de aprobación',
      importPackages: 'Importar paquetes de aprobación',
      retryExternalSync: 'Reintentar una sincronización externa de aprobación',
    },
  },
};

export default notificationsEsES;
