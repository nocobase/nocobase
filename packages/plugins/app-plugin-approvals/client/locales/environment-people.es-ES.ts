import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modificado en este entorno',
  edit: 'Cambiar personas',
  save: 'Guardar',
  restore: 'Restaurar valor predeterminado',
  restored: '«{{step}}» vuelve a usar sus personas predeterminadas',
  restoreTitle: '¿Restaurar las personas predeterminadas de «{{step}}»?',
  restoreDescription:
    'Se quitarán las personas definidas en este entorno y volverán a participar:',
  saved: 'Personas de «{{step}}» guardadas',
  discardTitle: '¿Descartar los cambios?',
  keepEditing: 'Seguir editando',
  discard: 'Descartar',
  liveHint:
    'Esta versión está en uso. Los cambios se aplican a las nuevas solicitudes en cuanto guarda.',
  everyoneLocked:
    'Solo la definición del flujo puede permitir que todos inicien esta aprobación.',
  applicantNote: 'La persona que envió la solicitud.',
  needPeople: 'Añada al menos una condición.',
  incomplete: 'Complete o quite las condiciones sin terminar.',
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
  frozenStep:
    'Esta versión ya se ha usado. Cópiela como nueva versión para hacer cambios.',
  activeNotice:
    'Esta versión está en uso y cambiarla directamente requiere permiso de publicación. En una nueva versión solo se pueden cambiar las personas, y se aplican a las nuevas solicitudes cuando alguien con ese permiso la ponga en uso.',
  activeStep:
    'Esta versión está en uso. Cópiela como nueva versión para hacer cambios.',
  missingNotice: 'Elija personas para estos pasos antes de usar esta versión.',
  defaultsNotice:
    'Las personas predeterminadas de estos pasos han cambiado. Este entorno sigue usando las suyas.',
  finishEditing: 'Primero guarde o cancele los cambios de personas.',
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
