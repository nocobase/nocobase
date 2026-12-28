import type { PasskeyLocaleResource } from './en-US.js';

const esES: PasskeyLocaleResource = {
  title: 'Clave de acceso',
  signIn: 'Iniciar sesión con una clave de acceso',
  description:
    'Inicia sesión con la huella dactilar, el rostro o una llave de seguridad. Cada persona añade sus claves de acceso en {{link}}.',
  errors: {
    cancelled:
      'La solicitud de la clave de acceso se canceló o caducó. Inténtalo de nuevo.',
    notSupported:
      'Este navegador no puede usar claves de acceso aquí. Abre la aplicación con HTTPS en un navegador actualizado.',
    address:
      'Las claves de acceso no funcionan en esta dirección. Pide a un administrador que revise su dominio y la dirección pública de la aplicación.',
    alreadyAdded:
      'Este dispositivo ya tiene una clave de acceso para tu cuenta.',
    notFound:
      'Esta clave de acceso no está registrada aquí. Inicia sesión de otra forma y vuelve a añadirla.',
    verification:
      'No se pudo verificar la clave de acceso. Inténtalo de nuevo.',
  },
  panel: {
    title: 'Claves de acceso',
    intro:
      'Inicia sesión con la huella dactilar, el rostro o una llave de seguridad en lugar de una contraseña.',
    empty: 'Todavía no tienes claves de acceso.',
    add: 'Añadir clave de acceso',
    addTitle: 'Añadir una clave de acceso',
    addDescription:
      'Escribe un nombre que te permita reconocerla y sigue las instrucciones del navegador.',
    name: 'Nombre',
    placeholder: 'Portátil del trabajo',
    added: 'Clave de acceso añadida',
    rename: 'Cambiar nombre',
    renameTitle: 'Cambiar el nombre de la clave de acceso',
    save: 'Guardar',
    renamed: 'Nombre de la clave de acceso cambiado',
    delete: 'Eliminar',
    deleteTitle: '¿Eliminar {{name}}?',
    deleteDescription:
      'Ya no podrás iniciar sesión con esta clave de acceso. Si sigue en tu dispositivo o gestor de contraseñas, elimínala también allí.',
    deleted: 'Clave de acceso eliminada',
    unnamed: 'Clave de acceso sin nombre',
    actions: 'Acciones para {{name}}',
    single: 'Solo este dispositivo',
    multi: 'Sincronizable entre dispositivos',
    backedUp: 'Con copia de seguridad',
    notBackedUp: 'Sin copia de seguridad',
    addedAt: 'Añadida el {{date}}',
    cancel: 'Cancelar',
    loadFailed: 'No se pudieron cargar tus claves de acceso.',
    retry: 'Reintentar',
  },
};

export default esES;
