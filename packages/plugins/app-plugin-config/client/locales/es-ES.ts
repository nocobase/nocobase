import type { ConfigClientResource } from './en-US.js';

const esES: ConfigClientResource = {
  fileUsage: 'Imágenes de marca',
  access: {
    settings: { appearance: 'Apariencia' },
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
    valueRefused: 'Este valor no se ha aceptado.',
    invalid: 'Revise estos valores: {{settings}}',
    conflict:
      'Otra persona cambió antes la configuración. Sus cambios se conservan; guarde de nuevo para aplicarlos.',
    save: 'Guardar',
  },
  draft: { discard: 'Descartar' },
  save: { saving: 'Guardando…', failed: 'No se pudieron guardar los cambios.' },
  sections: {
    client: {
      title: 'Apariencia',
      description:
        'Configure el nombre de la aplicación, las imágenes de marca, la apariencia predeterminada y el diseño de navegación.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Esquema de color de la vista previa',
      sidebar: 'Barra lateral de la vista previa',
      expanded: 'Expandida',
      collapsed: 'Contraída',
      label: 'Vista previa en directo',
      unsaved: 'Incluye cambios sin guardar',
      settings: 'Configuración del sistema',
      inHeader: 'Configuración',
    },
    basics: { title: 'Información básica' },
    brand: {
      hint: 'Suba una imagen o escriba una ruta que empiece por / dentro de public/ o un enlace https://',
      hintNoUploads:
        'Escriba una ruta que empiece por / dentro de public/ o un enlace https://. Para subir imágenes se necesita un disco de almacenamiento predeterminado.',
      darkPreview: 'Vista oscura',
      watermarkBuiltin: 'Por defecto: NocoBase',
      watermarkNone: 'Vacío: sin marca de agua',
      watermarkHide: 'Ocultar la marca de agua',
      fallbacks: {
        dark: 'Logotipo del modo claro',
        mark: 'Logotipo del modo claro',
        markDark: 'Símbolo del modo claro',
      },
      image: {
        upload: 'Subir',
        invalid:
          'Una ruta local empieza por /, como /logo.svg, o use un enlace https://',
        failed: 'No se pudo cargar la imagen. Compruebe la dirección.',
        type: 'Use una imagen PNG, JPEG, WebP, SVG o ICO.',
        size: 'La imagen puede tener como máximo 2 MB.',
        uploadFailed: 'No se pudo subir la imagen. Inténtelo de nuevo.',
      },
      title: 'Marca',
      logo: 'Logotipo',
      appTitle: 'Título de la aplicación',
      favicon: 'Icono de la pestaña',
      imagePlaceholder: '/logo.svg o https://…',
      watermark: 'Marca de agua de la marca',
      logos: {
        light: 'Logotipo (modo claro)',
        dark: 'Logotipo (modo oscuro)',
        mark: 'Símbolo del logotipo (modo claro)',
        markDark: 'Símbolo del logotipo (modo oscuro)',
      },
    },
    appearance: {
      hint: 'Las preferencias personales prevalecen sobre estos valores predeterminados.',
      preferences: 'Ir a Preferencias',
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
      openModeHint:
        'Cómo se abre la configuración personal desde el menú de la cuenta',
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
          description:
            'Guarde la dirección de la configuración del sistema antes de ocultar el acceso.',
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
