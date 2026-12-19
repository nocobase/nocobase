import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'es-ES', {
    rules: {
      restored: 'Regla restaurada',
      allowed: 'permitido',
      notAllowed: 'no permitido',
      sourceLabel: 'Origen:',
      source: {
        default: 'Predeterminado',
        config: 'config.yml',
        environment: 'Variable de entorno',
        store: 'Guardado aquí',
        code: 'Código de la aplicación',
      },
      reason: {
        environment: 'Cambia {{name}} para cambiar esta regla.',
        locked: 'Bloqueada por el despliegue (config.locked).',
        notWritable: 'La define el despliegue; cámbiala en config.yml.',
      },
      restoreConfig: 'Restaurar el valor de config.yml ({{value}})',
      restoreDefault: 'Restaurar el valor predeterminado ({{value}})',
      storeDisabled:
        'Esta aplicación no guarda ajustes mientras se ejecuta (config.store.type: none). Cambia las reglas en config.yml o en las variables de entorno API_KEYS_* y reinicia.',
      shadowed:
        'Guardado, pero una variable de entorno mantiene el valor en uso: {{names}}.',
      errors: {
        conflict:
          'Otra persona cambió los ajustes primero. Se cargaron las reglas más recientes; revísalas y vuelve a guardar.',
        conflictPending:
          'Otra persona cambió los ajustes primero y este servidor aún no ha cargado su cambio. Tus cambios se conservan; vuelve a guardar en un momento.',
        readOnly:
          'Esta aplicación no puede guardar las reglas mientras se ejecuta.',
        locked: 'El despliegue bloquea una regla que cambiaste.',
        invalid:
          'Una regla está fuera de rango. Revisa los valores y vuelve a guardar.',
        forbidden: 'No puedes cambiar las reglas.',
        failed: 'No se pudieron guardar las reglas.',
      },
      leave: {
        title: '¿Descartar los cambios sin guardar?',
        description: 'Tus cambios en las reglas de claves no se han guardado.',
        keep: 'Seguir editando',
        discard: 'Descartar cambios',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
