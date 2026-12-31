import type { MailPagesResource } from './pages.en-US.js';

const pagesPtBR: MailPagesResource = {
  navigation: {
    mail: 'Caixas de correio',
    mailTeam: 'Caixas de correio da equipe',
    mailAccounts: 'Configurações de e-mail',
    mailAccountsDescription:
      'Conecte suas caixas de correio e gerencie assinaturas, modelos e etiquetas.',
    mailSettings: 'Caixas de correio',
    mailAdministration: 'Administração de e-mail',
    mailSettingsDescription:
      'Provedores de e-mail, o status de cada conta e os registros de sincronização e envio.',
  },
  access: {
    denied: 'Você não tem permissão para ver esses dados de e-mail.',
    workspace: {
      title: 'Caixas de correio',
      actions: { use: 'Usar a caixa de correio', send: 'Enviar e-mails' },
    },
    section: 'Caixas de correio',
    team: {
      title: 'Caixas de correio da equipe',
      description:
        'E-mails sincronizados dos membros, exceto rascunhos não enviados.',
      actions: {
        view: 'Visualizar',
        process: 'Processar',
        processDescription:
          'Marcar como lido ou não lido, marcar com estrela, arquivar; mover ou excluir pela API',
      },
    },
    settings: {
      title: 'Caixas de correio',
      actions: {
        read: 'Visualizar',
        manage: 'Gerenciar',
        manageDescription:
          'Tentar novamente e cancelar sincronizações e envios dos membros',
      },
    },
    configuration: {
      title: 'Configuração das caixas de correio',
      actions: {
        manage: 'Alterar configurações',
        manageDescription: 'Alterar provedores e configurações de execução',
      },
    },
  },
  pages: {
    loading: 'Carregando…',
    empty: 'Nada para mostrar.',
    member: 'Membro',
    allMembers: 'Todos os membros',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} precisa ser reconectado: até lá, não sincroniza nem envia.',
      reauthorize: 'Reconectar em Configurações de e-mail',
      needsReauthorization: 'Precisa de reautorização',
    },
    accounts: {
      title: 'Configurações de e-mail',
      description:
        'Conecte suas caixas de correio para enviar e receber e-mails. Membros com permissão para visualizar as Caixas de correio da equipe podem ler seus e-mails sincronizados, exceto rascunhos não enviados. Os que podem processá-los também podem alterar o status de leitura e a estrela, arquivá-los e, pela API, movê-los ou excluí-los.',
      reauthorizationNotice:
        'A autorização de {{addresses}} não é mais aceita: não sincroniza nem envia até que você a conecte novamente com o mesmo provedor.',
      reauthorize: 'Reconectar',
      tabs: {
        accounts: 'Contas',
        signatures: 'Assinaturas',
        templates: 'Modelos',
        labels: 'Etiquetas',
        activity: 'Atividade',
      },
    },
    activity: {
      sends: 'Envios',
      syncs: 'Sincronizações',
      emptySends: 'Nenhum envio ainda',
      emptySendsHint:
        'As mensagens enviadas por este aplicativo aparecem aqui com o resultado.',
      emptySyncs: 'Nenhuma sincronização ainda',
      emptySyncsHint:
        'Cada sincronização das suas contas aparece aqui com o resultado.',
    },
    logs: {
      started: 'Início',
      time: 'Horário',
      account: 'Conta',
      accountMember: 'Conta · membro',
      mode: 'Modo',
      initial: 'Primeira sincronização',
      incremental: 'Incremental',
      result: 'Resultado',
      allResults: 'Todos os resultados',
      detail: 'Detalhe',
      reason: 'Motivo',
      processed_one: '{{count}} mensagem',
      processed_other: '{{count}} mensagens',
      processed_many: '{{count}} mensagens',
      subject: 'Assunto',
      recipients: 'Destinatários',
      recipientCount: 'Destinatários',
      bulk: 'Envio em massa',
      bulkCount: '{{count}} (em massa)',
      showRecipients: 'Mostrar destinatários',
      hideRecipients: 'Ocultar destinatários',
      scheduled: 'Programado',
      retry: 'Tentar novamente',
      cancel: 'Cancelar',
      window: 'Período',
      windows: {
        day: 'Últimas 24 horas',
        week: 'Últimos 7 dias',
        month: 'Últimos 30 dias',
        all: 'Todo o período',
      },
    },
    team: {
      anyFolder: 'Todas as pastas',
      anyReadState: 'Lidas e não lidas',
      attachments: 'Anexos ({{count}})',
      batchActions: 'Ações para as mensagens selecionadas',
      cancel: 'Cancelar',
      cc: 'Cc',
      clearSelection: 'Limpar seleção',
      confirmArchive_one: 'Arquivar {{count}} mensagem?',
      confirmArchive_other: 'Arquivar {{count}} mensagens?',
      confirmArchive_many: 'Arquivar {{count}} mensagens?',
      confirmDescription:
        'Isso altera as caixas de correio dos membros. As alterações são enviadas imediatamente aos provedores de e-mail deles.',
      confirmMarkRead_one: 'Marcar {{count}} mensagem como lida?',
      confirmMarkRead_other: 'Marcar {{count}} mensagens como lidas?',
      confirmMarkRead_many: 'Marcar {{count}} mensagens como lidas?',
      download: 'Baixar {{name}}',
      folder: 'Pasta',
      from: 'De',
      hasAttachments: 'Tem anexos',
      nextMessage: 'Próxima mensagem',
      participantInvalid:
        'Digite um endereço de e-mail completo ou @domínio. A lista não é filtrada até que seja válido.',
      position: '{{index}} de {{total}}',
      previousMessage: 'Mensagem anterior',
      read: 'Lidas',
      readState: 'Status de leitura',
      received: 'Recebida',
      resetFilters: 'Redefinir filtros',
      filter: 'Filtrar',
      removeFilter: 'Remover o filtro {{value}}',
      selectedCount: '{{count}} selecionadas',
      sent: 'Enviada',
      starredOnly: 'Somente com estrela',
      to: 'Para',
      unread: 'Não lidas',
      title: 'Caixas de correio da equipe',
      description:
        'Leia os e-mails que os membros sincronizaram, para passagens de trabalho e verificações de conformidade. Abrir uma mensagem não a marca como lida e não é possível responder.',
      account: 'Conta',
      allAccounts: 'Todas as contas',
      participant: 'Endereço ou @domínio',
      keyword: 'Palavra-chave do assunto',
      memberAccount: 'Membro · conta',
      counterpart: 'Com',
      selectAll: 'Selecionar tudo nesta página',
      empty: 'Nenhum e-mail sincronizado corresponde',
      readOnly: 'Somente leitura. Abrir não marca como lida.',
      applied: '{{succeeded}} atualizados, {{failed}} com falha.',
      actions: {
        markUnread: 'Marcar como não lida',
        unstar: 'Remover estrela',
        markRead: 'Marcar como lida',
        star: 'Marcar com estrela',
        archive: 'Arquivar',
      },
    },
    settings: {
      title: 'Caixas de correio',
      description:
        'Os provedores de e-mail que os membros podem conectar e o status de conexão, sincronização e envio de cada conta. Nenhum conteúdo de mensagem é exibido aqui.',
      refresh: 'Atualizar',
      retry: 'Tentar novamente',
      close: 'Fechar',
      copy: 'Copiar',
      copied: 'Copiado',
      copyItem: 'Copiar {{item}}',
      callbackUrl: 'URL de redirecionamento OAuth',
      copyCallbackUrl: 'Copiar a URL de redirecionamento OAuth',
      howToChange: 'Como alterar',
      set: 'Definido',
      notSet: 'Não definido',
      on: 'Ativada',
      off: 'Desativada',
      clearSearch: 'Limpar busca',
      clearFilters: 'Limpar filtros',
      locked:
        'Definido pela implantação, então só pode ser alterado na configuração dela.',
      noMatches: 'Nenhum resultado',
      tabs: {
        providers: 'Provedores',
        accounts: 'Contas',
        syncRuns: 'Registros de sincronização',
        submissions: 'Registros de envio',
        runtime: 'Configuração de execução',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'O Outlook.com e o Hotmail não aceitam mais senhas por IMAP/SMTP. Para conectá-los, escolha o tipo Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          '{{count}} conta precisa ser reautorizada e não sincronizará nem enviará até que seu membro a reconecte',
        reauthorization_other:
          '{{count}} contas precisam ser reautorizadas e não sincronizarão nem enviarão até que seus membros as reconectem',
        reauthorization_many:
          '{{count}} contas precisam ser reautorizadas e não sincronizarão nem enviarão até que seus membros as reconectem',
        syncFailures_one: '{{count}} sincronização falhou nas últimas 24 horas',
        syncFailures_other:
          '{{count}} sincronizações falharam nas últimas 24 horas',
        syncFailures_many:
          '{{count}} sincronizações falharam nas últimas 24 horas',
        sendFailures_one: '{{count}} envio falhou nas últimas 24 horas',
        sendFailures_other: '{{count}} envios falharam nas últimas 24 horas',
        sendFailures_many: '{{count}} envios falharam nas últimas 24 horas',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'Ver contas',
        showSyncFailures: 'Ver sincronizações com falha',
        showSendFailures: 'Ver envios com falha',
        dismiss: 'Dispensar os avisos de falha',
      },
      notes: {
        certificateCheckOff:
          'A verificação de certificados TLS está desativada (rejectUnauthorized: false). Use apenas com certificados autoassinados em rede interna; caso contrário, as conexões podem ser interceptadas.',
        reauthorization_one:
          '{{count}} conta precisa que seu membro a reautorize.',
        reauthorization_other:
          '{{count}} contas precisam que seus membros as reautorizem.',
        reauthorization_many:
          '{{count}} contas precisam que seus membros as reautorizem.',
        disabledWithAccounts_one:
          'Desativado; {{count}} conta conectada parou de sincronizar e enviar.',
        disabledWithAccounts_other:
          'Desativado; {{count}} contas conectadas pararam de sincronizar e enviar.',
        disabledWithAccounts_many:
          'Desativado; {{count}} contas conectadas pararam de sincronizar e enviar.',
        secretMissing:
          '{{secret}} não está definido, então os membros não conseguem se conectar.',
        noPushTopic:
          'Sem pushTopicName: novos e-mails são verificados no intervalo de sincronização.',
      },
      providers: {
        disabled: 'Desativado',
        accountCount_one: '{{count}} conta',
        accountCount_other: '{{count}} contas',
        accountCount_many: '{{count}} contas',
        view: 'Ver',
        howToAdd: 'Como adicionar um provedor',
        emptyTitle: 'Ainda não há provedores de e-mail',
        add: 'Adicionar provedor',
        search: 'Buscar provedores',
        allTypes: 'Todos os tipos',
        allStatuses: 'Todos os status',
        actionsFor: 'Ações de {{name}}',
        edit: 'Editar',
        enable: 'Ativar',
        disable: 'Desativar',
        delete: 'Excluir',
        saved: '{{name}} salvo',
        enabledDone: '{{name}} ativado',
        disabledDone: '{{name}} desativado',
        deleted: '{{name}} excluído',
        disableTitle: 'Desativar {{name}}?',
        deleteTitle: 'Excluir {{name}}?',
        deleteDescription:
          'Os membros não poderão mais conectar caixas de correio por ele.',
        inUseTitle: '{{name}} está em uso',
        disableDescription_one:
          '{{count}} conta conectada deixará de sincronizar e enviar até você ativá-lo novamente.',
        disableDescription_many:
          '{{count}} contas conectadas deixarão de sincronizar e enviar até você ativá-lo novamente.',
        disableDescription_other:
          '{{count}} contas conectadas deixarão de sincronizar e enviar até você ativá-lo novamente.',
        inUseDescription_one:
          'Ainda há {{count}} conta conectada. O membro precisa removê-la primeiro.',
        inUseDescription_many:
          'Ainda há {{count}} contas conectadas. Os membros precisam removê-las primeiro.',
        inUseDescription_other:
          'Ainda há {{count}} contas conectadas. Os membros precisam removê-las primeiro.',
        emptyHint:
          'Os membros poderão conectar suas caixas de correio depois que um provedor for adicionado.',
      },
      provider: {
        title: 'Configuração do provedor',
        name: 'Nome',
        type: 'Tipo',
        status: 'Status',
        enabled: 'Ativado',
        accounts: 'Contas conectadas',
        settings: 'Configurações',
        capabilities: 'Recursos',
        key: 'Chave de configuração',
        copyKey: 'Copiar a chave de configuração',
        sentCopyServer: 'Salvas pelo servidor de e-mail',
        sentCopyClient: 'Salvas pelo aplicativo em {{folder}}',
        noPushTopic:
          'Não definido; novos e-mails são verificados no intervalo de sincronização',
        quotaPerUser_one: '{{count}} unidade por usuário por minuto',
        quotaPerUser_other: '{{count}} unidades por usuário por minuto',
        quotaPerUser_many: '{{count}} unidades por usuário por minuto',
        quotaPerProject_one: '{{count}} unidade por projeto por minuto',
        quotaPerProject_other: '{{count}} unidades por projeto por minuto',
        quotaPerProject_many: '{{count}} unidades por projeto por minuto',
        defaultQuota: 'Padrões do Gmail',
        noSettings: 'Este provedor não tem configurações para exibir.',
        fields: {
          imap: 'Servidor IMAP',
          smtp: 'Servidor SMTP',
          certificateCheck: 'Verificação de certificados',
          sentCopy: 'Cópias enviadas',
          clientId: 'ID do cliente',
          clientSecret: 'Segredo do cliente',
          pushTopic: 'Tópico de push',
          quota: 'Cota',
          tenant: 'Locatário',
          password: 'Senha',
          apiKey: 'Chave de API',
          secret: 'Segredo',
        },
      },
      guide: {
        title: 'Configurar no config.yml',
        description:
          'As configurações escritas no config.yml entram em vigor após reiniciar o aplicativo.',
        configYml: 'config.yml',
        environment: 'Variáveis de ambiente',
        prompt: 'Prompt para um agente de desenvolvimento',
        'imap-smtp': {
          step1:
            'Consulte os endereços, as portas e a criptografia dos servidores IMAP e SMTP do seu serviço de e-mail.',
          step2:
            'Adicione uma instância em mail.providers no config.yml como no exemplo abaixo e reinicie o aplicativo.',
          step3:
            'Os membros se conectam com o próprio endereço e senha em Caixas de correio › Configurações de e-mail; nenhum segredo compartilhado é armazenado aqui.',
          prompt:
            'Adicione um provedor de e-mail IMAP / SMTP a este aplicativo NocoBase 3:\n- Adicione uma instância em mail.providers no config.yml com type: imap-smtp\n- Preencha host, port e secure de imap e smtp do nosso serviço de e-mail e mantenha a verificação de certificados ativada\n- Se o servidor SMTP não guardar os e-mails enviados, defina sentCopyMode: client e sentFolder\nDepois, verifique se a configuração passa na validação de inicialização.',
        },
        gmail: {
          step1:
            'No Google Cloud Console, ative a API do Gmail e crie um cliente OAuth do tipo "Aplicativo da Web".',
          step2:
            'Registre a URL de redirecionamento OAuth abaixo como URI de redirecionamento autorizado.',
          step3:
            'Escreva o Client ID e o Client Secret diretamente no config.yml como abaixo e reinicie o aplicativo. O config.yml é um arquivo privado do servidor: não faça commit dele no repositório.',
          prompt:
            'Adicione o Gmail como provedor de e-mail a este aplicativo NocoBase 3:\n- Adicione uma instância gmail em mail.providers no config.yml com type: gmail\n- Escreva os valores de clientId e clientSecret diretamente no config.yml; ele é um arquivo privado do servidor, então nunca faça commit dele no repositório. Se este aplicativo guarda as configurações do servidor de outra forma, mapeie os valores por esse mecanismo\n- Informe a URL de redirecionamento OAuth a registrar no Google Cloud Console: {{callbackUrl}}\n- Para push em tempo real, explique como pushTopicName e mail.pushWebhookUrl devem ser definidos\nDepois, verifique se a configuração passa na validação de inicialização.',
        },
        microsoft: {
          step1:
            'No Centro de administração do Microsoft Entra, registre um aplicativo e adicione uma plataforma Web.',
          step2:
            'Registre a URL de redirecionamento OAuth abaixo como URI de redirecionamento e crie um segredo do cliente.',
          step3:
            'Escreva o ID do aplicativo (cliente) e o segredo diretamente no config.yml como abaixo e reinicie o aplicativo. O config.yml é um arquivo privado do servidor: não faça commit dele no repositório.',
          prompt:
            'Adicione o Microsoft 365 como provedor de e-mail a este aplicativo NocoBase 3:\n- Adicione uma instância microsoft em mail.providers no config.yml com type: microsoft\n- Escreva os valores de clientId e clientSecret diretamente no config.yml; ele é um arquivo privado do servidor, então nunca faça commit dele no repositório. Se este aplicativo guarda as configurações do servidor de outra forma, mapeie os valores por esse mecanismo\n- Defina tenant como common, organizations ou o ID do nosso diretório (locatário)\n- Informe a URL de redirecionamento OAuth a registrar no Microsoft Entra: {{callbackUrl}}\nDepois, verifique se a configuração passa na validação de inicialização.',
        },
        runtime: {
          step1:
            'Defina a configuração de execução diretamente em mail no config.yml ou com as variáveis de ambiente MAIL_* abaixo; uma variável de ambiente tem prioridade sobre o config.yml.',
          step2:
            'Mantenha o segredo de push apenas em uma variável de ambiente.',
          step3: 'Reinicie o aplicativo para que a alteração entre em vigor.',
          prompt:
            'Ajuste a configuração de execução de e-mail deste aplicativo NocoBase 3:\n- Altere as configurações em mail no config.yml ou as variáveis de ambiente MAIL_* correspondentes\n- Mantenha segredos como MAIL_PUSH_WEBHOOK_SECRET apenas em variáveis de ambiente\nDepois, verifique se a configuração passa na validação de inicialização e liste o que mudou.',
        },
        custom: {
          step1:
            '{{title}} é registrado por um plugin deste aplicativo. Consulte a documentação desse plugin para ver as configurações.',
          step2:
            'Adicione uma instância em mail.providers no config.yml com type: {{type}} e reinicie o aplicativo.',
          step3: '',
          prompt:
            'Adicione um provedor de e-mail do tipo {{type}} ({{title}}) a este aplicativo NocoBase 3:\n- Adicione uma instância em mail.providers no config.yml com type: {{type}}\n- Preencha as configurações exigidas pelo plugin que o registra; o config.yml é um arquivo privado do servidor, então nunca faça commit dele no repositório\nDepois, verifique se a configuração passa na validação de inicialização.',
        },
      },
      accounts: {
        filter: {
          all: 'Todas',
        },
        statuses: {
          active: 'Ativa',
          reauthorizationRequired: 'Requer reautorização',
          connecting: 'Conectando',
          suspended: 'Desativada',
          revoked: 'Autorização revogada',
          removing: 'Removendo',
          removalFailed: 'Falha ao remover',
        },
        provider: 'Provedor',
        allProviders: 'Todos os provedores',
        search: 'Membro ou endereço',
        lastSynced: 'Última sincronização',
        status: 'Status',
        showRuns: 'Registros de sincronização',
        showRunsOf: 'Registros de sincronização de {{address}}',
        empty: 'Nenhum membro conectou uma conta ainda',
        note: 'Administradores não podem autorizar nem remover contas de membros. Cada membro reconecta a própria conta em Caixas de correio › Configurações de e-mail.',
        emptyHint:
          'As contas aparecem aqui depois que os membros conectam suas caixas de correio.',
      },
      logs: {
        accountFilter: 'Conta: {{address}}',
        removeAccountFilter: 'Remover o filtro de conta',
        asOf: 'Até {{time}}; não muda ao paginar',
        empty: 'Nenhum registro neste período',
        keep: 'Voltar',
        retrySyncTitle: 'Tentar esta sincronização novamente?',
        retrySyncDescription:
          'Uma nova sincronização começa para a conta deste membro.',
        retrySyncDone: 'Sincronização iniciada novamente.',
        cancelSyncTitle: 'Cancelar esta sincronização?',
        cancelSyncDescription:
          'A execução para. As mensagens já importadas são mantidas e a próxima sincronização automática continua a partir daí.',
        cancelSync: 'Cancelar sincronização',
        cancelSyncDone: 'Sincronização cancelada.',
        retrySendTitle: 'Enviar esta mensagem novamente?',
        retrySendDescription:
          'A mensagem é entregue novamente ao provedor a partir da conta deste membro.',
        retryUnknownDescription:
          'Não se sabe se o provedor aceitou a primeira tentativa, então os destinatários podem receber esta mensagem duas vezes.',
        retrySend: 'Enviar novamente',
        retrySendDone: 'A mensagem voltou para a fila de envio.',
        cancelSendTitle: 'Cancelar este envio?',
        cancelSendDescription:
          'A mensagem não é enviada. O membro ainda a vê no histórico de envios.',
        cancelSend: 'Cancelar envio',
        cancelSendDone: 'Envio cancelado.',
        emptyHint: 'Escolha um período maior para ver registros anteriores.',
      },
      runtime: {
        groups: {
          sync: 'Sincronização e registros',
          oauth: 'Conexão do Gmail e do Microsoft 365',
          push: 'E-mails novos na hora',
        },
        automaticSyncInterval: 'Intervalo de sincronização automática',
        automaticSyncIntervalEffect:
          'Com que frequência cada caixa é verificada.',
        syncBatchSize: 'Mensagens por lote de sincronização',
        syncBatchSizeEffect:
          'Quantas mensagens são buscadas por vez. Reduza se um provedor limitar as solicitações.',
        logRetention: 'Retenção de registros',
        logRetentionEffect:
          'Por quanto tempo os registros são mantidos; com 0, para sempre. Os e-mails nunca são excluídos.',
        oauthCallbackUrl: 'URL de redirecionamento OAuth',
        oauthCallbackUrlEffect:
          'Informe-a no console do Google ou da Microsoft ao adicionar um provedor Gmail ou Microsoft 365.',
        oauthReturnUrl: 'Página após a conexão',
        oauthReturnUrlEffect:
          'Para onde os membros vão depois de conectar uma caixa.',
        minutes_one: '{{count}} minuto',
        minutes_other: '{{count}} minutos',
        minutes_many: '{{count}} minutos',
        days_one: '{{count}} dia',
        days_other: '{{count}} dias',
        days_many: '{{count}} dias',
        keepForever: 'Mantidos para sempre',
        minutesUnit: 'minutos',
        messagesUnit: 'mensagens',
        daysUnit: 'dias',
        saved: 'Configurações salvas',
        push: 'Receber e-mails novos na hora',
        pushEffect:
          'O Gmail e o Microsoft 365 avisam sobre e-mails novos sem esperar a próxima verificação. Requer um endereço HTTPS público.',
        pushAddress: 'Endereço que recebe os avisos',
        pushGmailAddress: 'Endereço para informar no Google Cloud',
        pushGmailTokenHint:
          'Use-o como endpoint de uma assinatura push do Pub/Sub autenticada que assine como a conta de serviço configurada.',
        pushGmailHint:
          'Copie-o para sua assinatura push do Pub/Sub antes de salvar; ele não será exibido novamente.',
        pushGmailTopic:
          '{{name}} também precisa de um tópico push, em Avançado ao editá-lo.',
        pushRegenerate: 'Gerar um novo endereço',
        pushGmailNeedsAddress:
          'Informe acima um endereço válido para obter o endereço do Google Cloud.',
        copyPushGmailAddress: 'Copiar o endereço de {{name}}',
        copyPushAddress: 'Copiar o endereço que recebe as notificações',
        setByEnvironment: 'Definido pela variável de ambiente {{name}}',
      },
      change: {
        reverted: 'Os campos esvaziados usam o valor definido na implantação.',
        shadowed:
          'Ainda não está em uso: a variável de ambiente {{name}} tem prioridade.',
        overridden:
          'Ainda não está em uso: a configuração da implantação tem prioridade.',
        restart: 'Entra em vigor após reiniciar o aplicativo.',
      },
      form: {
        addTitle: 'Adicionar provedor',
        editTitle: 'Editar provedor',
        save: 'Salvar',
        discard: 'Descartar alterações',
        unsaved: 'Alterações não salvas',
        cancel: 'Cancelar',
        keepSecret: 'Sem alteração',
        conflict:
          'Outra pessoa alterou a configuração antes. Ela foi carregada novamente; salve de novo para aplicar suas alterações.',
        preset: 'Modelo',
        presetCustom: 'Personalizado',
        presetHints: {
          'gmail-imap':
            'Os membros ativam a verificação em duas etapas e se conectam com uma senha de app. Para uma equipe ou o Google Workspace, prefira o tipo Gmail (OAuth).',
          'yahoo-mail':
            'Os membros se conectam com uma senha de app gerada nas configurações de segurança da conta do Yahoo.',
          'icloud-mail':
            'O SMTP funciona somente na porta 587 com STARTTLS, já preenchida. Os membros se conectam com uma senha específica de app da Apple.',
          'zoho-mail':
            'Estes são os servidores das contas dos EUA (.com). Para contas da UE, da Índia ou da China, altere o sufixo do host para .eu, .in ou .com.cn.',
          fastmail:
            'Os membros se conectam com uma senha de app criada para aplicativos de terceiros nas configurações do Fastmail.',
          'tencent-exmail':
            'Os membros primeiro ativam o IMAP/SMTP no webmail e depois se conectam com um código de autorização ou uma senha específica do cliente.',
          'aliyun-qiye':
            'Os membros primeiro ativam o IMAP/SMTP no webmail e depois se conectam com um código de autorização ou uma senha específica do cliente.',
          'qq-mail':
            'Os membros primeiro ativam o IMAP/SMTP no webmail e depois se conectam com um código de autorização ou uma senha específica do cliente.',
          custom:
            'Informe os endereços, as portas e a criptografia fornecidos pelo seu serviço de e-mail.',
        },
        typeFixed: 'O tipo não pode ser alterado depois de adicionado.',
        advanced: 'Avançado',
        port: 'Porta',
        encryption: 'Criptografia',
        sentCopyServer: 'Salvas pelo servidor',
        sentCopyClient: 'Salvas pelo aplicativo',
        sentFolder: 'Pasta de enviados',
        verifyCertificate: 'Verificar o certificado do servidor',
        quotaProject: 'Projeto de cota',
        quotaPerUser: 'Unidades por usuário por minuto',
        quotaPerProject: 'Unidades por projeto por minuto',
        errors: {
          required: 'Este campo é obrigatório.',
          nameTaken: 'Este nome já está em uso.',
          port: 'Informe uma porta de 1 a 65535.',
          positiveInteger: 'Informe um número inteiro maior que 0.',
          range: 'Informe um número inteiro de {{min}} a {{max}}.',
          https: 'Informe um endereço público que comece com https://.',
          returnPage:
            'Informe um caminho como /main/mailboxes/accounts ou um endereço completo.',
          tooLong: 'Informe no máximo {{max}} caracteres.',
          secretMissing:
            'Nenhum segredo do cliente está salvo, então os membros não conseguem se conectar. Informe um.',
        },
      },
    },
  },
};

export default pagesPtBR;
