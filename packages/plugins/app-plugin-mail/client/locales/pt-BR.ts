import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesPtBR from '../../shared/locales/pages.pt-BR.js';

const ptBR: LocaleResource<typeof enUS> = {
  ...pagesPtBR,
  content: {
    memberSyncPending:
      'O corpo ainda não terminou de ser baixado. Ele poderá ser lido após a próxima sincronização do membro.',
    tooLarge:
      'O corpo excede o limite de visualização de 16 MiB. Abra-o em sua caixa de correio original. Os anexos ainda podem ser baixados.',
    deferred:
      'Somente detalhes da mensagem são sincronizados. Baixe o corpo quando necessário.',
    failed:
      'O conteúdo da mensagem não pôde ser sincronizado. Outras mensagens continuam sendo sincronizadas.',
    size: 'Tamanho da mensagem: {{size}} MiB',
    retry: 'Carregar corpo da mensagem',
    loading: 'Carregando…',
    retryFailed:
      'O conteúdo não pôde ser carregado. Você pode tentar novamente.',
  },
  pagination: {
    label: 'Paginação',
    page: 'Página {{page}} · {{pageSize}} por página',
    total: 'Registros {{count}}',
    pageSize: 'Linhas por página',
    perPage: '{{count}} por página',
    selectPage: 'Página {{page}}',
    jumpTo: 'Vá para a página',
    go: 'Vá',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Primeira página',
    lastPage: 'Última página',
  },
  logs: {
    pagination: 'Paginação de log',
    page: 'Página {{page}} · {{pageSize}} por página',
  },
  nav: {
    myAccounts: 'Minhas caixas de correio',
    mail: 'Caixas de correio',
    unread: 'Mensagens não lidas {{count}}',
    syncLogs: 'Sincronizar registros',
    sendLogs: 'Enviar registros',
    devAccounts: 'Minhas caixas de correio',
    devBulkSend: 'Envio em massa',
  },
  actions: {
    refresh: 'Atualizar',
  },
  workspace: {
    pagination: 'Páginas de mensagens',
    pageNumber: 'Página {{page}}',
    pageRange: '{{start}}-{{end}} de {{total}}',
    noResults: '0 resultados',
    accountOfMessage: 'Conta',
    clearSearch: 'Limpar pesquisa',
    filter: 'Filtro',
    loadingConversation: 'Carregando conversa…',
    noMatchingAccounts: 'Nenhuma conta correspondente',
    participantHint: 'Mostra os e-mails que esta pessoa enviou ou recebeu.',
    participantDomainHint:
      'Digite um endereço completo, ou @domínio para todas as pessoas desse domínio.',
    removeParticipantFilter: 'Remover filtro de participante {{value}}',
    selectMessageHint:
      'Escolha uma conversa na lista ou use Filtro para restringir.',
    batch: {
      actions: 'Ações para as mensagens selecionadas',
      addLabel: 'Adicionar etiqueta',
      clear: 'Limpar seleção',
      deleteConfirm: 'Excluir {{count}} conversas selecionadas?',
      deleteDescription:
        'As mensagens vão para a Lixeira; as que já estão na Lixeira são excluídas permanentemente.',
      result: 'Sucesso: {{succeeded}}. Falha: {{failed}}.',
      select: 'Selecionar {{subject}}',
      selectAll: 'Selecionar tudo nesta página',
      selected: '{{count}} selecionadas',
    },
    imapSourceRequired:
      'Abra a pasta de origem antes de mover ou excluir esta mensagem.',
    imapTrashMissing:
      'Esta conta não tem uma pasta Lixeira. Use seu cliente de e-mail.',
    deleteUnsupported:
      'Esta conta não permite exclusão. Use seu cliente de e-mail.',
    imapScheduled: 'Cancele o envio agendado antes de excluir este rascunho.',
    invalidRecipient:
      'Corrija o endereço de e-mail ou o nome de exibição: {{value}}. Use no máximo 100 destinatários por campo.',
    senderLabel: 'De',
    attachmentNumber: 'Anexo {{number}}',
    pendingDelivery:
      'Estas solicitações de envio não puderam ser confirmadas. Seu conteúdo é preservado aqui.',
    reconcileDelivery: 'Retomar a solicitação de envio original',
    pendingDeliveryOffline:
      'Não foi possível acessar o serviço de correio. A solicitação original ainda está preservada.',
    sentContent: 'Conteúdo da mensagem',
    deleteImage: 'Excluir imagem',
    scheduledSaved: 'Agendado. Visualize ou cancele em Rascunhos.',
    scheduledCancelFailed:
      'O envio foi iniciado ou o status foi alterado. Atualize para verificar o status de envio.',
    scheduledPending: 'Programado',
    scheduledPendingCompact: 'Programado',
    cancelScheduled: 'Cancelar envio agendado',
    cancelScheduledEdit: 'Cancelar agendamento e editar',
    reviewDeliveryBeforeSending:
      'Verifique os resultados da entrega e remova os destinatários já aceitos antes de enviar novamente.',
    deliveryReviewed: 'Verifiquei a entrega e corrigi os destinatários',
    resizeImage: 'Redimensionar imagem',
    quotedContent: 'Conteúdo citado',
    removeQuote: 'Remover conteúdo citado',
    restoreQuote: 'Restaurar conteúdo citado',
    quotedMessage: 'Mensagem citada',
    uploadImage: 'Carregar imagem',
    invalidImageType: 'Escolha uma imagem PNG, JPEG, GIF ou WebP.',
    inlineImagesFailed:
      'Algumas imagens não puderam ser anexadas e continuam incorporadas à mensagem, onde alguns aplicativos de e-mail não as exibem.',
    previousPage: 'Página anterior',
    nextPage: 'Próxima página',
    submissionUnknown:
      'O resultado do envio não pôde ser confirmado. Verifique sua caixa de correio com o provedor antes de enviar novamente.',
    submissionPartial:
      'O provedor rejeitou estes destinatários: {{recipients}}. Os pedidos de envio para os demais destinatários foram aceitos. Reenvie apenas para os endereços rejeitados.',
    submissionFailed:
      'Uma ou mais mensagens não puderam ser enviadas. Verifique o resultado da entrega antes de tentar novamente.',
    keepEditing: 'Continue editando',
    closeDraftTitle: 'Fechar esta mensagem?',
    discardChanges: 'Descartar alterações não salvas',
    dismiss: 'Demitir',
    accepted: 'Mensagem na fila para entrega.',
    loadedCount: '{{count}} carregado',
    mailboxNavigation: 'Caixas de correio e pastas',
    backToMessages: 'Voltar à lista de mensagens',
    closeNavigation: 'Fechar navegação na caixa de correio',
    retry: 'Tente novamente',
    noAccountsTitle: 'Conecte sua primeira caixa de correio',
    connectAccount: 'Conectar conta de e-mail',
    title: 'Caixas de correio',
    allAccounts: 'Todas as contas',
    allMail: 'Todas as correspondências',
    search: 'Pesquisar e-mail',
    participant: 'Participante',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid:
      'Insira um endereço de e-mail completo válido ou @domínio.',
    unreadOnly: 'Não lido',
    starredOnly: 'Estrelado',
    folders: 'Pastas',
    accounts: 'Contas',
    defaultFolders: {
      inbox: 'Caixa de entrada',
      sent: 'Enviado',
      drafts: 'Rascunhos',
      trash: 'Lixo',
      junk: 'Spam',
      archive: 'Arquivar',
    },
    systemFolders: {
      allMail: 'Todas as correspondências',
      chat: 'Bate-papos',
      important: 'Importante',
      starred: 'Estrelado',
      unread: 'Não lido',
      personal: 'Pessoal',
      social: 'Sociais',
      promotions: 'Promoções',
      updates: 'Atualizações',
      forums: 'Fóruns',
    },
    noAccounts:
      'Conecte uma caixa em Minhas caixas de correio para ver as mensagens sincronizadas.',
    empty:
      'Nenhuma mensagem corresponde a esta visualização de caixa de correio.',
    selectMessage: 'Selecione uma mensagem para lê-la.',
    conversation: 'Mensagens {{count}} nesta conversa',
    subjectCount: 'Mensagens {{count}} nesta conversa',
    attachmentCount: 'Anexos {{count}}',
    unknownSender: 'Remetente desconhecido',
    noSubject: '(sem assunto)',
    loadEarlier: 'Carregar mensagens anteriores',
    loading: 'Carregando correspondência…',
    syncAll: 'Sincronizar todas as caixas de correio',
    incrementalRefresh: 'Sincronizar caixa de correio',
    syncing: 'Sincronizando…',
    archive: 'Arquivar',
    delete: 'Excluir',
    permanentlyDelete: 'Excluir permanentemente',
    permanentlyDeleteConfirm:
      'Excluir esta mensagem permanentemente? Esta ação não pode ser desfeita.',
    download: 'Baixar',
    downloadOriginal: 'Baixar original',
    downloadOriginalFailed: 'Não foi possível baixar a mensagem original.',
    downloadFailed: 'Não é possível baixar o anexo.',
    markRead: 'Marcos lidos',
    markUnread: 'Marcar como não lido',
    star: 'Estrela',
    unstar: 'Remover estrela',
    collapseMessage: 'Recolher mensagem',
    expandMessage: 'Expandir mensagem',
    compose: 'Escrever',
    composerTitle: 'Nova mensagem',
    replyLatest: 'Responder à última mensagem',
    forwardLatest: 'Encaminhar última mensagem',
    composer: {
      new: 'Nova mensagem',
      reply: 'Responder',
      forward: 'Encaminhar',
      edit: 'Editar rascunho',
    },
    closeComposer: 'Fechar editor de email',
    to: 'Para',
    cc: 'CC',
    bcc: 'Cco',
    showCc: 'CC',
    showBcc: 'Cco',
    from: 'Do endereço',
    noSenders: 'Nenhum endereço de remetente disponível',
    collapseRecipients: 'Recolher destinatários',
    expandRecipients: 'Expandir destinatários',
    subject: 'Assunto',
    messageBody: 'Escreva uma mensagem…',
    messageBodyLabel: 'Corpo da mensagem',
    forwardedMessage: 'Mensagem encaminhada',
    editor: {
      toolbar: 'Formatação',
      bold: 'Negrito',
      italic: 'Itálico',
      underline: 'Sublinhado',
      bulletList: 'Lista com marcadores',
      numberedList: 'Lista numerada',
      undo: 'Desfazer',
      redo: 'Refazer',
      clearFormatting: 'Limpar formatação',
      fontSize: 'Tamanho da fonte',
      heading: 'Nível de título',
      link: 'Inserir link',
      image: 'Inserir imagem',
      normal: 'Normal',
      heading1: 'Título 1',
      heading2: 'Título 2',
      heading3: 'Título 3',
      heading4: 'Título 4',
      heading5: 'Título 5',
      heading6: 'Título 6',
      fontSizeSmall: 'Pequeno',
      fontSizeNormal: 'Normal',
      fontSizeLarge: 'Grande',
      linkAddress: 'Endereço do link',
      imageAddress: 'Endereço da imagem',
      insert: 'Inserir',
      removeLink: 'Remover link',
      invalidAddress: 'Informe um endereço que comece com https://.',
    },
    scheduledAt: 'Enviar mais tarde (opcional)',
    scheduleSendToggle: 'Agendar envio',
    scheduledAtRequired: 'Escolha um horário de envio.',
    cancel: 'Cancelar',
    send: 'Enviar',
    sending: 'Enviando…',
    scheduleSend: 'Agendar envio',
    saveDraft: 'Salvar rascunho',
    draftSaving: 'Salvando…',
    draftSaved: 'Rascunho salvo',
    draftPending: 'Alterações não salvas',
    draftSaveFailed: 'Rascunho não salvo',
    draftConflict: {
      title: 'O rascunho remoto foi alterado durante a edição.',
      remoteSummary: 'Versão remota: {{subject}}',
      viewRemote: 'Ver versão remota',
      attachments: 'Anexos remotos {{count}}',
      useRemote: 'Descarte alterações locais e use alterações remotas',
    },
    unsavedChangesConfirm:
      'Esta mensagem contém alterações que não foram salvas. Fechar mesmo assim?',
    recoveryAvailable: 'Uma mensagem inacabada pode ser restaurada.',
    restoreDraft: 'Restaurar',
    discardRecovery: 'Descartar',
    recipientRequired: 'Adicione pelo menos um destinatário.',
    emptySubjectConfirm: 'Enviar esta mensagem sem assunto?',
    messageRequired: 'Adicione um corpo de mensagem.',
    reply: 'Responder',
    forward: 'Encaminhar',
    editDraft: 'Editar rascunho',
    applyTemplate: 'Aplicar modelo',
    uploadingAttachment: 'Carregando…',
    addAttachment: 'Adicionar anexo',
    removeAttachment: 'Remover {{fileName}}',
    labels: 'Etiquetas',
    note: 'Nota',
    notePlaceholder: 'Adicione uma nota privada…',
    more: 'Mais ações',
    saveNote: 'Salvar nota',
    todo: 'Fazer',
    markTodo: 'Marque como fazer',
    cancelTodo: 'Remover marca de tarefas',
    completeTodo: 'Marcar como concluído',
    editNote: 'Editar nota',
    addLabel: 'Adicionar rótulo',
    signature: 'Assinatura',
    template: 'Modelo',
    defaultSignature: 'Assinatura padrão',
    noSignature: 'Sem assinatura',
    templateReplaceConfirm:
      'Isto substitui o assunto e o corpo da mensagem existentes. Continuar?',
  },
  templates: {
    list: 'Modelos',
    loading: 'Carregando modelos…',
    empty: 'Ainda não há modelos.',
    emptyHint: 'Crie um modelo para reutilizá-lo no editor de email.',
    formEyebrow: 'Configuração do modelo',
    new: 'Novo modelo',
    edit: 'Editar modelo',
    name: 'Nome do modelo',
    delete: 'Excluir modelo',
    deleteTitle: 'Excluir modelo?',
    deleteDescription:
      'Isso exclui permanentemente o modelo. Esta ação não pode ser desfeita.',
    deleting: 'Excluindo…',
    close: 'Fechar',
    deleteAction: 'Excluir {{name}}',
    add: 'Adicionar modelo',
    save: 'Salvar modelo',
    cancel: 'Cancelar',
    saving: 'Salvando…',
    variablesHelp:
      'Para preencher dados do registro a partir do qual você escreve, como o nome do cliente, digite o campo entre chaves duplas: {{record.customer.name}}. Um dado que o registro não tem permanece como digitado.',
  },
  labels: {
    list: 'Etiquetas',
    loading: 'Carregando etiquetas…',
    empty: 'Ainda sem rótulos.',
    emptyHint: 'Crie um para organizar as mensagens visualmente.',
    formEyebrow: 'Configuração de etiqueta',
    new: 'Novo rótulo',
    edit: 'Editar rótulo',
    name: 'Nome da etiqueta',
    namePlaceholder: 'por ex. Clientes',
    color: 'Cor',
    colorOption: 'Escolha {{color}}',
    preview: 'Visualização',
    previewName: 'Nome da etiqueta',
    add: 'Adicionar rótulo',
    save: 'Salvar etiqueta',
    cancel: 'Cancelar',
    adding: 'Adicionando rótulo…',
    saving: 'Salvando…',
    deleting: 'Excluindo…',
    delete: 'Excluir etiqueta',
    editAction: 'Editar {{name}}',
    deleteAction: 'Excluir {{name}}',
    deleteTitle: 'Excluir rótulo?',
    deleteDescription:
      'Isso exclui o rótulo e o remove de todas as mensagens. As mensagens não serão excluídas.',
    close: 'Fechar',
    colors: {
      slate: 'Ardósia',
      red: 'Vermelho',
      orange: 'Laranja',
      amber: 'Âmbar',
      green: 'Verde',
      sky: 'Céu',
      blue: 'Azul',
      violet: 'Violeta',
      pink: 'Rosa',
    },
  },
  personal: {
    discardTitle: 'Descartar alterações não salvas?',
    discardDescription:
      'Suas alterações não foram salvas. Se continuar, elas serão perdidas.',
    keepEditing: 'Continuar editando',
    discard: 'Descartar alterações',
    clearSearch: 'Limpar pesquisa',
    searchSignatures: 'Pesquisar assinaturas',
    searchTemplates: 'Pesquisar modelos',
    searchLabels: 'Pesquisar marcadores',
    signatureSaved: 'Assinatura salva',
    templateSaved: 'Modelo salvo',
    labelSaved: 'Marcador salvo',
    defaultSignature: 'Usar como assinatura padrão',
    defaultSignatureHint:
      'Adicionada às novas mensagens escritas nesta conta. Cada conta tem uma assinatura padrão.',
    imageTooLarge: 'Escolha uma imagem de até 512 KB.',
    imageUnsupported: 'Escolha uma imagem PNG, JPEG, GIF ou WebP.',
    goToMail: 'Ir para Caixas de correio',
    goToMailSettings: 'Ir para as configurações de caixas de correio',
    goToAccounts: 'Ir para Contas',
    signaturesNeedAccount:
      'Uma assinatura pertence a uma conta de e-mail. Conecte uma conta primeiro.',
    moreActions: 'Mais ações',
    showPassword: 'Mostrar senha',
    hidePassword: 'Ocultar senha',
  },
  settings: {
    eyebrow: 'Comunicação',
    loading: 'Carregando configuração de email…',
    authorizationSuccess:
      'Conta conectada. Escolha as pastas sincronizadas para começar a importar mensagens. A sincronização inicial pode levar algum tempo; acompanhe o progresso nos registros de sincronização.',
    authorizationFailure:
      'A conta de email não pôde ser conectada. Tente novamente.',
    initialSync: {
      title: 'Data de sincronização inicial',
      description:
        'Escolha a data de início da sincronização inicial para novas contas. A data salva de cada conta é mostrada na lista de contas.',
      receivedAfter: 'Importar mensagens recebidas após',
      pickDate: 'Escolha uma data',
    },
    syncFolders: {
      title: 'Confirmar o escopo da sincronização',
      descriptionFirst:
        'A conta está conectada. Confirme o escopo para iniciar a primeira sincronização.',
      description:
        'Confirme as pastas a sincronizar. As sincronizações automáticas usarão o mesmo escopo.',
      scope: 'Escopo da sincronização',
      allFolders: 'Caixa de correio inteira',
      allFoldersHint:
        'Sincroniza todas as pastas, incluindo as criadas depois.',
      someFolders: 'Pastas selecionadas',
      someFoldersHint:
        'Sincroniza apenas as pastas marcadas; adicione novas pastas manualmente.',
      loading: 'Carregando pastas…',
      listingFailed:
        'Não foi possível ler a lista de pastas do servidor de e-mail.',
      retry: 'Tentar novamente',
      waiting: 'Obtendo a lista de pastas do servidor de e-mail…',
      selectedCount: '{{count}} de {{total}} pastas selecionadas',
      selectAll: 'Selecionar tudo',
      clearAll: 'Desmarcar tudo',
      emptySelection: 'Selecione pelo menos uma pasta.',
      sentHint:
        'Enviados não está selecionado, então suas próprias respostas podem não aparecer nas conversas. O envio de e-mails continua funcionando.',
      removeTitle: 'Excluir as mensagens locais fora do escopo?',
      removeDescription:
        'Esta alteração exclui {{count}} mensagens locais e seus dados locais. As mensagens no servidor de e-mail não são excluídas, e as que ainda estão em uma pasta selecionada são mantidas.',
      back: 'Voltar',
      confirm: 'Excluir mensagens locais e sincronizar',
      saving: 'Salvando…',
      cancel: 'Cancelar',
      submit: 'Confirmar e sincronizar',
      outcomeInitial: 'Sincroniza as mensagens desde {{date}}.',
      outcomeIncremental:
        'Sincroniza as mensagens novas e alteradas desde a última sincronização.',
      outcomeRescan:
        'Sincroniza novamente com o novo escopo; as mensagens existentes não são duplicadas.',
      pending: 'Escolha as pastas para começar a sincronizar',
    },
    providers: {
      title: 'Conectar uma caixa de correio',
      description:
        'Escolha um tipo de conta e autorize-a ou informe as credenciais da caixa de correio. Depois de conectar, escolha as pastas sincronizadas; as mensagens são importadas a partir da data de sincronização inicial. A sincronização inicial pode levar algum tempo, dependendo do número de mensagens e da rede. Acompanhe o progresso nos registros de sincronização.',
      accountType: 'Tipo de conta de correio',
      chooseAccountType: 'Selecione um tipo de conta',
      emptyTitle: 'Nenhum provedor de e-mail configurado',
      emptyDescription:
        'Peça a um administrador para configurar um provedor Gmail, Microsoft ou IMAP/SMTP.',
      connect: 'Conectar conta',
      connecting: 'Conectando…',
      connected: '{{count}} conectado',
      configurationRequired:
        'Peça a um administrador para configurar este provedor de e-mail primeiro',
      emailAddress: 'Endereço de e-mail',
      username: 'Nome de usuário (opcional)',
      usernameDescription:
        'Geralmente seu endereço de e-mail. Deixe em branco para usar o endereço de e-mail que você digitou.',
      password: 'Senha',
      displayName: 'Nome do remetente (opcional)',
    },
    accounts: {
      emptyTitle: 'Nenhuma conta conectada',
      sync: 'Sincronizar',
      syncProgress: 'Mensagens {{messages}} em lotes {{pages}}',
      deactivate: 'Desativar',
      deactivateTitle: 'Desativar conta de e-mail?',
      deactivateDescription:
        'Esta conta deixará de sincronizar e enviar e-mails e ficará oculta em Caixas de correio. Os e-mails sincronizados continuarão disponíveis em Caixas de correio da equipe. Você poderá ativar a conta novamente mais tarde.',
      deactivateCancel: 'Cancelar',
      deactivateConfirm: 'Desativar conta',
      deactivating: 'Desativando…',
      activate: 'Ativar',
      remove: 'Remover conta',
      removalFailed: 'Falha na remoção; tentando novamente automaticamente',
      removing: 'Removendo…',
      removeTitle: 'Remover conta de e-mail?',
      removeDescription:
        'Isso excluirá e-mails sincronizados, pastas, assinaturas, registros de sincronização e dados de autorização armazenados neste aplicativo. Isso não excluirá e-mails do seu provedor.',
      removeLocalDataNotice:
        'Somente os dados da conta local deste aplicativo serão removidos.',
      removeCancel: 'Cancelar',
      removeConfirm: 'Remover conta',
    },
    identities: {
      title: 'Assinaturas de contas',
      list: 'Assinaturas',
      loading: 'Carregando assinaturas…',
      empty: 'Ainda não há assinaturas.',
      emptyHint: 'Crie um para uma conta de e-mail conectada.',
      formEyebrow: 'Configuração de assinatura',
      new: 'Nova assinatura',
      edit: 'Editar assinatura',
      cancel: 'Cancelar',
      account: 'Conta de correio',
      chooseAccount: 'Selecione uma conta de e-mail',
      signatureFor: 'Texto de assinatura',
      signaturePlaceholder: 'Assinatura anexada às mensagens enviadas',
      saving: 'Salvando…',
      save: 'Salvar assinatura',
      name: 'Nome da assinatura',
      add: 'Adicionar assinatura',
      default: 'Padrão',
      clearDefault: 'Limpar padrão',
      makeDefault: 'Tornar padrão',
      delete: 'Excluir assinatura',
      deleteTitle: 'Excluir assinatura?',
      deleteDescription:
        'Isso exclui permanentemente a assinatura. Esta ação não pode ser desfeita.',
      deleting: 'Excluindo…',
      close: 'Fechar',
    },
    sendLogs: {
      eyebrow: 'Caixas de correio',
      title: 'Enviar registros',
      description:
        'Revise os envios e resultados recentes de entrega de correspondência.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Enviar separadamente',
      bulkNoCopies:
        'O envio separado não suporta Cc ou Cco. Limpe-os para enviar separadamente.',
      bulkHelp:
        'Enviar separadamente cria uma mensagem independente para cada destinatário (até 100); endereços duplicados são removidos.',
      compose: 'Escrever',
      bulk: 'Envio em massa',
      bulkSubmitted:
        'Lote enviado. Veja o progresso da entrega nos registros do Mail.',
    },
    eyebrow: 'Ferramentas de desenvolvimento',
    title: 'Parque de correio',
    description:
      'Exercite as APIs de envio e sincronização em uma conta conectada. Esta rota está excluída das compilações de produção.',
    accountsTitle: 'Minhas caixas de correio',
    accountsDescription:
      'Conecte e gerencie suas contas de e-mail e escolha quando iniciar a sincronização de mensagens.',
    connectedAccountsTitle: 'Contas conectadas',
    connectedAccountsDescription:
      'Gerenciar contas de e-mail e suas datas de sincronização iniciais salvas.',
    connectedAccountsEmptyDescription:
      'Selecione Conectar conta para conectar sua primeira caixa de correio.',
    associateAccount: 'Conectar conta',
    templateManagement: 'Modelos',
    labelManagement: 'Etiquetas',
    templateManagementTitle: 'Gerenciamento de modelos',
    templateManagementDescription: 'Gerencie modelos de correio reutilizáveis.',
    labelManagementTitle: 'Gerenciamento de etiquetas',
    labelManagementDescription: 'Gerenciar etiquetas de correio.',
    closePanel: 'Fechar',
    accountColumn: 'Conta',
    providerColumn: 'Provedor',
    statusColumn: 'Status',
    initialSyncColumn: 'Data de início da sincronização inicial',
    actionsColumn: 'Ações',
    signatureManagement: 'Assinaturas',
    signatureManagementTitle: 'Gerenciamento de assinaturas',
    signatureManagementDescription:
      'Gerenciar assinaturas para cada conta conectada.',
    syncLogsCategory: 'Histórico de tempo de execução',
    sendLogsCategory: 'Histórico de entrega',
    management: {
      pageSize: 'Mensagens por página',
      perPage: '{{count}} por página',
      providerMessageId: 'ID da mensagem do provedor',
      loadMore: 'Carregar mais mensagens',
    },
    bulkSend: {
      previousLogs: 'Página anterior',
      nextLogs: 'Próxima página',
      category: 'Operações',
      description:
        'Crie um envio independente para cada destinatário e revise cada resultado.',
      title: 'Envio em massa',
      sender: 'Do endereço',
      noSenders: 'Nenhum endereço de remetente disponível',
      recipients: 'Destinatários',
      clearRecipients: 'Limpar',
      recipientPlaceholder:
        'Um endereço por linha ou separado por vírgulas ou ponto e vírgula',
      duplicatesRemoved: 'duplicatas removidas',
      removeRecipient: 'Remover destinatário',
      body: 'Corpo da mensagem',
      bodyPlaceholder: 'Escreva uma mensagem para cada destinatário.',
      review: 'Revisar destinatários',
      signatureSelected: 'Assinatura: {{name}}',
      accountRequired: 'Selecione uma conta e um endereço de remetente.',
      recipientRequired: 'Adicione pelo menos um destinatário válido.',
      invalidRecipient:
        'Remova ou corrija primeiro endereços de destinatários inválidos.',
      tooManyRecipients:
        'O envio em massa suporta no máximo 100 destinatários.',
      contentRequired: 'Adicione primeiro um assunto e um corpo de mensagem.',
      templateConfirm:
        'Isto substitui o assunto e o corpo da mensagem existentes. Continuar?',
      reviewTitle: 'Analisar envio em massa',
      attachments: 'Anexos',
      sendNow: 'Enviar agora',
      back: 'Voltar para editar',
      confirm: 'Confirme e envie',
      sending: 'Enviando…',
      resultsTitle: 'Resultados de entrega',
      recipient: 'Destinatário',
    },
    sendPageTitle: 'Enviar e-mail',
    sendCategory: 'Operações',
    sendPageDescription:
      'Exercite o envio de e-mail API contra uma conta conectada e seu endereço principal.',
    account: 'Conta',
    send: {
      title: 'Envie uma mensagem',
      description:
        'Cada envio recebe uma nova chave de idempotência e é executado através da operação de envio de correio.',
      to: 'Para',
      toPlaceholder: 'alice@example.com, bob@example.com',
      from: 'Do endereço',
      noSenders: 'Nenhum endereço de remetente disponível',
      subject: 'Assunto',
      subjectPlaceholder: 'Teste de correio NocoBase',
      body: 'Corpo de texto simples',
      bodyPlaceholder:
        'Esta mensagem foi enviada da página de desenvolvimento do NocoBase Mail.',
      sending: 'Enviando…',
      submit: 'Enviar mensagem',
      accepted: 'Envio',
      templateConfirm:
        'Isto substitui o assunto e o corpo da mensagem existentes. Continuar?',
    },
    sync: {
      title: 'Sincronizar caixa de correio',
      description:
        'Use a sincronização inicial limitada para uma nova conta. Use a sincronização incremental após existir um cursor de linha de base.',
      mode: 'Modo',
      initial: 'Inicial',
      incremental: 'Incremental',
      receivedAfter: 'Importar mensagens recebidas após',
      start: 'Iniciar sincronização',
      run: 'Execução de sincronização',
    },
    messages: {
      title: 'Mensagens sincronizadas',
      empty:
        'Nenhuma mensagem local está disponível. Execute uma sincronização primeiro.',
      noSubject: '(sem assunto)',
      unknownSender: 'Remetente desconhecido',
    },
  },
  capabilities: {
    receive: 'Receber',
    send: 'Enviar',
    incrementalSync: 'Sincronização incremental',
    pushNotifications: 'Notificações push',
    folders: 'Pastas',
    labels: 'Rótulos de provedor',
    drafts: 'Rascunhos',
    moveMessage: 'Mover mensagens',
    aliases: 'Aliases',
    downloadOriginal: 'Baixar original',
  },
  status: {
    account: {
      connecting: 'Conectando',
      active: 'Ativo',
      reauthorizationRequired: 'Reautorização necessária',
      suspended: 'Desativado',
      revoked: 'Revogado',
      removalFailed: 'Falha na remoção; tentando novamente automaticamente',
      removing: 'Remoção',
    },
    sync: {
      partial: 'Parcialmente concluído',
      pending: 'Pendente',
      running: 'Em execução',
      completed: 'Concluído',
      failed: 'Falha',
      cancelled: 'Cancelado',
    },
    syncPhase: {
      preparing: 'Preparação',
      history: 'Sincronizando histórico',
      catchUp: 'Alcançando',
      incremental: 'Sincronização incremental',
      completed: 'Concluído',
    },
    submission: {
      partial: 'Parcialmente aceito pelo provedor',
      cancelled: 'Cancelado',
      pending: 'Pendente',
      submitting: 'Envio',
      accepted: 'Aceito pelo provedor',
      failed: 'Falha',
      unknown: 'Desconhecido',
    },
  },
  errors: {
    messageNotFound: 'A mensagem de correio não foi encontrada.',
    requestFailed: 'Falha na solicitação de correio.',
    authorizationFailed: 'Não foi possível iniciar a autorização de correio.',
    syncFailed: 'Não foi possível iniciar a sincronização da caixa de correio.',
    sendFailed: 'Não foi possível enviar a mensagem.',
    gmailRateLimitExceeded:
      'Gmail está limitando temporariamente as solicitações para esta caixa de correio. Aguarde antes de tentar novamente; reconectar não ajudará.',
    gmailUserRateLimitExceeded:
      'Esta caixa de correio atingiu o limite de solicitação por usuário de Gmail. Aguarde antes de tentar novamente; reconectar não resolverá o limite.',
    gmailDailyLimitExceeded:
      'A cota diária Gmail API foi atingida. Aguarde a redefinição da cota ou peça ao administrador do Google Workspace para revisar a cota do projeto.',
    gmailDomainPolicy:
      'Seu administrador Google Workspace está bloqueando esta operação Gmail. Peça que eles revisem a política de domínio deste aplicativo.',
    gmailInsufficientPermissions:
      'Esta conta Google não concedeu as permissões Gmail necessárias. Reconecte-o e aprove o acesso solicitado.',
    gmailAuthError:
      'Google rejeitou as credenciais da caixa de correio. Reconecte a conta Google e tente novamente.',
    gmailApiNotEnabled:
      'O Gmail API não está habilitado para este projeto Google. Peça ao administrador do aplicativo para habilitá-lo.',
    authentication:
      'A autorização da conta de e-mail é inválida ou expirou. Reconecte a conta e tente novamente.',
    configuration:
      'A configuração do provedor de e-mail está incompleta ou inválida. Peça ao administrador de e-mail para verificar as configurações da conta.',
    recipient:
      'O provedor de correio rejeitou um ou mais destinatários. Verifique os endereços e a política de destinatários.',
    content:
      'O provedor rejeitou o conteúdo da mensagem. Verifique o tamanho, formato e anexos da mensagem.',
    rateLimit:
      'O provedor de e-mail está limitando temporariamente as solicitações. Aguarde antes de tentar novamente; reconectar não resolverá o limite.',
    network:
      'Não foi possível entrar em contato com o serviço de correio. Verifique a conexão de rede e tente novamente.',
    timeout:
      'O serviço de correio não respondeu a tempo. Verifique o estado da caixa de correio antes de tentar novamente.',
    provider:
      'O provedor de correio rejeitou a operação. Verifique as configurações do provedor e o código de erro abaixo.',
    unknown:
      'A operação de correio falhou por um motivo inesperado. Compartilhe o código de erro abaixo com o administrador de e-mail.',
  },
  configForms: {
    section: {
      title: 'Caixas de correio',
      description:
        'Provedores de e-mail pelos quais os membros conectam suas caixas e como o e-mail é sincronizado',
      providers: 'Provedores de e-mail',
    },
    callback: {
      title: 'URL de redirecionamento OAuth',
      description:
        'Registre esta URL no Google Cloud Console ou no Microsoft Entra ID antes de adicionar um provedor Gmail ou Microsoft 365.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail ou Google Workspace, via Google OAuth',
        hint: 'Crie no Google Cloud Console um cliente OAuth do tipo aplicativo da Web e adicione a URL de redirecionamento OAuth mostrada acima dos provedores aos URIs de redirecionamento autorizados. Depois copie aqui o ID e a chave secreta do cliente.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online, via Microsoft Entra ID',
        hint: 'Registre um aplicativo no Microsoft Entra ID, adicione a URL de redirecionamento OAuth mostrada acima dos provedores como URI de redirecionamento Web, crie um segredo do cliente e copie aqui o ID do aplicativo (cliente) e o segredo.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Qualquer serviço de e-mail com IMAP e SMTP, como um servidor da empresa',
        hint: 'Aqui ficam só os endereços dos servidores, então nenhum segredo é necessário. Cada membro informa o próprio endereço e senha ou senha de app ao conectar uma caixa.',
      },
    },
    fields: {
      enabled: {
        title: 'Ativado',
        description:
          'Os membros podem conectar novas caixas por este provedor.',
      },
      clientId: {
        title: 'ID do cliente',
      },
      clientSecret: {
        title: 'Segredo do cliente',
        description:
          'Guardado criptografado. Ao editar, deixe vazio para manter o atual.',
      },
      scopes: {
        title: 'Escopos',
        description: 'Escopos OAuth solicitados no lugar dos padrões.',
      },
      pushTopicName: {
        title: 'Tópico Pub/Sub',
        description:
          'O tópico do Google Cloud Pub/Sub para sincronização em tempo real, como projects/<project>/topics/<topic>. Configure também a URL do webhook de push.',
      },
      tenant: {
        title: 'Locatário',
        description:
          'common, organizations ou o ID do seu diretório (locatário).',
      },
      imapHost: {
        title: 'Host IMAP',
      },
      imapPort: {
        title: 'Porta IMAP',
      },
      imapSecure: {
        title: 'IMAP com TLS',
        description:
          'Conecta com TLS desde o início, normalmente na porta 993.',
      },
      smtpHost: {
        title: 'Host SMTP',
      },
      smtpPort: {
        title: 'Porta SMTP',
      },
      smtpSecure: {
        title: 'SMTP com TLS',
        description:
          'Conecta com TLS desde o início, normalmente na porta 465.',
      },
      sentCopyMode: {
        title: 'Cópia dos enviados',
        description:
          'server: o servidor de e-mail guarda os enviados. client: o aplicativo salva uma cópia na pasta Enviados, para servidores que não guardam.',
      },
      automaticSyncIntervalMs: {
        title: 'Intervalo de sincronização automática (ms)',
        description:
          'Com que frequência as caixas conectadas são sincronizadas; no mínimo 60000.',
      },
      syncBatchSize: {
        title: 'Mensagens por lote de sincronização',
        description: 'De 1 a 200.',
      },
      logRetentionDays: {
        title: 'Retenção de registros (dias)',
        description:
          'Por quanto tempo sincronizações e envios concluídos são mantidos; 0 mantém para sempre.',
      },
      oauthCallbackUrl: {
        title: 'Caminho de redirecionamento OAuth',
        description:
          'Para onde o Google e a Microsoft voltam após a autorização. Defina em config.yml ou com MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Página após a autorização',
        description: 'Para onde os membros vão depois de conectar uma caixa.',
      },
      pushEnabled: {
        title: 'Push ativado',
        description:
          'Ativa ou desativa o recebimento imediato de novos e-mails. Também precisa da URL e do segredo do webhook de push.',
      },
      pushWebhookUrl: {
        title: 'URL do webhook de push',
        description:
          'A URL pública que recebe as notificações de push do Gmail.',
      },
      pushWebhookSecret: {
        title: 'Segredo do webhook de push',
        description:
          'Confirma que as notificações vêm da sua assinatura do Pub/Sub.',
      },
      jobs: {
        title: 'Configuração de tarefas',
        description:
          'A configuração de tarefas em que a sincronização e os envios agendados rodam; vazia, segue jobs.default.',
      },
    },
  },
};

export default ptBR;
