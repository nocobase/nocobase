import type { ConfigClientResource } from './en-US.js';

const esES: ConfigClientResource = {
  access: {
    settings: { appearance: 'Interfaz y apariencia' },
    actions: { read: 'Ver', manage: 'Modificar' },
  },
  common: { loading: 'Cargando' },
  workspace: {
    leaveTitle: '¿Descartar los cambios sin guardar?',
    stay: 'Seguir editando',
  },
  page: {
    retry: 'Reintentar',
    noStore: {
      description:
        'Cambie config.yml o las variables de entorno y reinicie. Para permitir cambios con la aplicación en ejecución, establezca config.store.type: database.',
    },
  },
  item: {
    reset: 'Restablecer valor predeterminado',
    willReset: 'Se restablece a {{value}}',
  },
  settings: {
    shorthand:
      'config.yml establece {{setting}} en {{value}}. Elimínelo allí para cambiarlo aquí.',
    leaveDescription: 'Se perderán los cambios que aún no se han guardado.',
    leave: 'Descartar y salir',
    loadFailed: 'No se pudo cargar la configuración.',
    saved: 'Guardado.',
    savedReloading: 'Guardado. Recargando la página para aplicar el cambio…',
    savedRestart:
      'Guardado. El cambio se aplicará cuando se reinicie la aplicación.',
    pendingRestart:
      'Algunos cambios guardados se aplicarán cuando se reinicie la aplicación.',
    invalid: 'Revise estos valores: {{settings}}',
    conflict:
      'Otra persona cambió antes la configuración. Sus cambios se conservan; guarde de nuevo para aplicarlos.',
    save: 'Guardar',
  },
  draft: { discard: 'Descartar' },
  save: { saving: 'Guardando…', failed: 'No se pudieron guardar los cambios.' },
  sections: { client: { title: 'Interfaz y apariencia' } },
  clientPanel: {
    preview: {
      label: 'Vista previa en directo',
      unsaved: 'Incluye cambios sin guardar',
      settings: 'Configuración del sistema',
      inHeader: 'Configuración',
    },
    basics: { title: 'Información básica' },
    brand: {
      title: 'Marca',
      logo: 'Logotipo',
      appTitle: 'Título de la aplicación',
      favicon: 'Icono de la pestaña',
      imagePlaceholder: '/logo.svg o https://…',
      watermark: 'Mostrar la marca de agua de la marca',
      logos: {
        light: 'Logotipo (modo claro)',
        dark: 'Logotipo (modo oscuro)',
        mark: 'Símbolo del logotipo (modo claro)',
        markDark: 'Símbolo del logotipo (modo oscuro)',
      },
    },
    appearance: {
      title: 'Esquema de color y tema',
      scheme: 'Esquema de color predeterminado',
      schemes: {
        system: { title: 'Seguir al sistema' },
        light: { title: 'Claro' },
        dark: { title: 'Oscuro' },
      },
      theme: 'Tema predeterminado',
      themes: { default: { title: 'Amplio' }, compact: { title: 'Compacto' } },
    },
    layout: {
      title: 'Navegación y diseño',
      sidebar: 'Estilo de la barra lateral',
      sidebars: {
        sidebar: { title: 'Pegada al borde' },
        floating: { title: 'Flotante' },
        inset: { title: 'Insertada' },
      },
      entry: 'Acceso a la configuración del sistema',
      entries: {
        sidebar: { title: 'Barra lateral, abajo a la izquierda' },
        header: { title: 'Cabecera, junto al avatar' },
        none: {
          title: 'Oculto',
          description: 'Solo se abre desde su dirección',
        },
      },
      openModes: { page: 'Página', dialog: 'Diálogo' },
      footer: 'Pie de la barra lateral',
      footerTitle: 'Título',
      footerSubtitle: 'Subtítulo',
      footerHref: 'Enlace',
    },
  },
  panel: { readOnly: 'Solo lectura' },
  catalog: {
    defaultLocale: { title: 'Idioma predeterminado' },
    personalSettingsOpenMode: {
      title: 'Modo de apertura de la configuración personal',
    },
    sidebarFooterTitle: { title: 'Título del pie de la barra lateral' },
    sidebarFooterSubtitle: { title: 'Subtítulo del pie de la barra lateral' },
    sidebarFooterHref: { title: 'Enlace del pie de la barra lateral' },
  },
};

export default esES;
