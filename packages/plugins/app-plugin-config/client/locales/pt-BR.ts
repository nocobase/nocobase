import type { ConfigClientResource } from './en-US.js';

const ptBR: ConfigClientResource = {
  fileUsage: 'Imagens da marca',
  access: {
    settings: { appearance: 'Aparência' },
    actions: { read: 'Ver', manage: 'Alterar' },
  },
  common: { loading: 'Carregando' },
  workspace: {
    leaveTitle: 'Descartar alterações não salvas?',
    stay: 'Continuar editando',
  },
  page: {
    retry: 'Tentar novamente',
    noStore: {
      description:
        'Altere config.yml ou as variáveis de ambiente e reinicie. Para permitir alterações com o aplicativo em execução, defina config.store.type: database.',
    },
  },
  item: {
    reset: 'Restaurar padrão',
    willReset: 'Será restaurado para {{value}}',
  },
  settings: {
    shorthand:
      'O config.yml define {{setting}} como {{value}}. Remova-o de lá para alterá-lo aqui.',
    leaveDescription: 'As alterações ainda não salvas serão perdidas.',
    leave: 'Descartar e sair',
    loadFailed: 'Não foi possível carregar as configurações.',
    saved: 'Salvo.',
    savedReloading: 'Salvo. Recarregando a página para aplicar a alteração…',
    savedRestart:
      'Salvo. A alteração entra em vigor depois que o aplicativo reiniciar.',
    pendingRestart:
      'Algumas alterações salvas entram em vigor após reiniciar o aplicativo.',
    valueRefused: 'Este valor não foi aceito.',
    invalid: 'Verifique estes valores: {{settings}}',
    conflict:
      'Outra pessoa alterou a configuração antes. Suas alterações foram mantidas; salve novamente para aplicá-las.',
    save: 'Salvar',
  },
  draft: { discard: 'Descartar' },
  save: {
    saving: 'Salvando…',
    failed: 'Não foi possível salvar as alterações.',
  },
  sections: {
    client: {
      title: 'Aparência',
      description:
        'Defina o nome do aplicativo, as imagens da marca, a aparência padrão e o layout de navegação.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Esquema de cores da prévia',
      sidebar: 'Barra lateral da prévia',
      expanded: 'Expandida',
      collapsed: 'Recolhida',
      label: 'Pré-visualização ao vivo',
      unsaved: 'Inclui alterações não salvas',
      settings: 'Configurações do sistema',
      inHeader: 'Configurações',
    },
    basics: { title: 'Informações básicas' },
    brand: {
      hint: 'Envie uma imagem ou informe um caminho que comece com / em public/ ou um link https://',
      hintNoUploads:
        'Informe um caminho que comece com / em public/ ou um link https://. Enviar imagens exige um disco de armazenamento padrão.',
      darkPreview: 'Prévia escura',
      watermarkBuiltin: 'Padrão: NocoBase',
      watermarkNone: 'Vazio: sem marca d’água',
      watermarkHide: 'Ocultar a marca d’água',
      fallbacks: {
        dark: 'Logo do modo claro',
        mark: 'Logo do modo claro',
        markDark: 'Símbolo do modo claro',
      },
      image: {
        upload: 'Enviar',
        invalid:
          'Um caminho local começa com /, como /logo.svg, ou use um link https://',
        failed: 'Não foi possível carregar a imagem. Verifique o endereço.',
        type: 'Use uma imagem PNG, JPEG, WebP, SVG ou ICO.',
        size: 'A imagem pode ter no máximo 2 MB.',
        uploadFailed: 'Não foi possível enviar a imagem. Tente novamente.',
      },
      title: 'Marca',
      logo: 'Logotipo',
      appTitle: 'Título do aplicativo',
      favicon: 'Ícone da aba do navegador',
      imagePlaceholder: '/logo.svg ou https://…',
      watermark: 'Marca d’água da marca',
      logos: {
        light: 'Logo (modo claro)',
        dark: 'Logo (modo escuro)',
        mark: 'Símbolo do logo (modo claro)',
        markDark: 'Símbolo do logo (modo escuro)',
      },
    },
    appearance: {
      hint: 'As preferências pessoais têm prioridade sobre estes padrões.',
      preferences: 'Ir para Preferências',
      title: 'Esquema de cores e tema',
      scheme: 'Esquema de cores padrão',
      schemes: {
        system: { title: 'Seguir o sistema' },
        light: { title: 'Claro' },
        dark: { title: 'Escuro' },
      },
      theme: 'Tema padrão',
      themes: {
        default: { title: 'Espaçoso' },
        compact: { title: 'Compacto' },
      },
    },
    layout: {
      openModeHint: 'Como as configurações pessoais abrem pelo menu da conta',
      title: 'Navegação e layout',
      sidebar: 'Estilo da barra lateral',
      sidebars: {
        sidebar: { title: 'Junto à borda' },
        floating: { title: 'Flutuante' },
        inset: { title: 'Embutida' },
      },
      entry: 'Acesso às configurações do sistema',
      entries: {
        sidebar: { title: 'Barra lateral, canto inferior esquerdo' },
        header: { title: 'Cabeçalho, ao lado do avatar' },
        none: {
          title: 'Oculto',
          description:
            'Salve o endereço das configurações do sistema antes de ocultar o acesso.',
        },
      },
      openModes: { page: 'Página', dialog: 'Caixa de diálogo' },
      footer: 'Rodapé da barra lateral',
      footerTitle: 'Título',
      footerSubtitle: 'Subtítulo',
      footerHref: 'Link',
    },
  },
  panel: { readOnly: 'Somente leitura' },
  catalog: {
    defaultLocale: { title: 'Idioma padrão' },
    personalSettingsOpenMode: {
      title: 'Modo de abertura das configurações pessoais',
    },
    sidebarFooterTitle: { title: 'Título do rodapé da barra lateral' },
    sidebarFooterSubtitle: { title: 'Subtítulo do rodapé da barra lateral' },
    sidebarFooterHref: { title: 'Link do rodapé da barra lateral' },
  },
};

export default ptBR;
