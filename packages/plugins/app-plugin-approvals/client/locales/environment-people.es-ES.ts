import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modificado en este entorno',
  saving: 'Guardando…',
  autoSaved: 'Guardado automáticamente',
  unsaved: 'Cambios sin guardar',
  saveFailed: 'El cambio no se guardó.',
  restore: 'Restaurar valor predeterminado',
  restored: '«{{step}}» vuelve a usar sus personas predeterminadas',
  restoreTitle: '¿Restaurar las personas predeterminadas de «{{step}}»?',
  restoreDescription:
    'Se quitarán las personas definidas en este entorno y volverán a participar:',
  discard: 'Descartar',
  everyoneLocked:
    'Solo la definición del flujo puede permitir que todos inicien esta aprobación.',
  applicantNote: 'La persona que envió la solicitud.',
  needPeople: 'Añada al menos una condición.',
  defaultsChanged:
    'Las personas predeterminadas del flujo han cambiado. Este entorno sigue usando las suyas.',
  newDefault: 'Nuevo valor predeterminado',
  keep: 'Mantener las personas actuales',
  kept: '«{{step}}» mantiene sus personas actuales',
  missingStep: 'Elija personas para poder usar esta versión.',
  unavailableStep:
    'Un rol, departamento u otro elemento elegido aquí ya no existe. Vuelva a elegir las personas.',
  copy: 'Copiar como nueva versión',
  copied: 'Copiada como V{{no}}. Todavía no está en uso.',
  frozenNotice:
    'Esta versión ya se ha usado, por lo que su flujo y sus personas no se pueden cambiar. En una nueva versión solo se pueden cambiar las personas, y se aplican a las nuevas solicitudes cuando se ponga en uso.',
  activeNotice:
    'Esta versión está en uso y cambiarla directamente requiere permiso de publicación. En una nueva versión solo se pueden cambiar las personas, y se aplican a las nuevas solicitudes cuando alguien con ese permiso la ponga en uso.',
  frozenDraftNotice:
    'Esta versión ya se ha usado, por lo que su flujo y sus personas no se pueden cambiar. Ya existe el borrador V{{no}}, donde puedes seguir cambiando las personas.',
  frozenImportedNotice:
    'Esta versión ya se ha usado, por lo que su flujo y sus personas no se pueden cambiar. La versión importada V{{no}} ya está pendiente de ponerse en uso, y puedes cambiar sus personas.',
  frozenDraftsNotice:
    'Esta versión ya se ha usado, por lo que su flujo y sus personas no se pueden cambiar. Ya hay {{total}} borradores sin publicar; el más reciente es V{{no}}.',
  activeDraftNotice:
    'Esta versión está en uso y cambiarla directamente requiere permiso de publicación. Ya existe el borrador V{{no}}, donde puedes seguir cambiando las personas.',
  activeImportedNotice:
    'Esta versión está en uso y cambiarla directamente requiere permiso de publicación. La versión importada V{{no}} ya está pendiente de ponerse en uso, y puedes cambiar sus personas.',
  activeDraftsNotice:
    'Esta versión está en uso y cambiarla directamente requiere permiso de publicación. Ya hay {{total}} borradores sin publicar; el más reciente es V{{no}}.',
  openVersion: 'Abrir V{{no}}',
  missingNotice: 'Elija personas para estos pasos antes de usar esta versión.',
  defaultsNotice:
    'Las personas predeterminadas de estos pasos han cambiado. Este entorno sigue usando las suyas.',
  finishEditing: 'Primero termine los cambios de personas.',
  group_subject: 'Relacionadas con el solicitante',
  group_fixed: 'Personas concretas',
  group_variables: 'Del formulario',
  previewFor: 'Vista previa para el solicitante',
  on: 'Activado',
  off: 'Desactivado',
  replace: 'Reemplazar personas',
  replaceTitle: 'Reemplazar a una persona',
  replaceDescription:
    'Reemplaza a una persona por otra en todos los pasos de esta versión que la nombran. Los roles, departamentos y demás condiciones no cambian.',
  replaceFrom: 'Reemplazar',
  replaceTo: 'Por',
  replaceSteps: '{{name}} aparece en: {{steps}}',
  replaceAction: 'Reemplazar',
  replaced: '{{from}} se ha reemplazado por {{to}}',
  useTitle: '¿Usar V{{no}}?',
  useDescription:
    'Las nuevas solicitudes seguirán V{{no}}. Las solicitudes en curso conservan su versión y sus personas.',
  samePeople: 'Solo cambian las personas, mismo flujo que V{{no}}',
};

export default environmentPeople;
