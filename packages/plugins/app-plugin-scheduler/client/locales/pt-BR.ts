import type { SchedulerResource } from './en-US.js';

const ptBR: SchedulerResource = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  authorization: { title: 'Agendamentos', read: 'Ler', manage: 'Gerenciar' },
  nav: { automation: 'Automação', schedules: 'Agendamentos' },
  page: {
    title: 'Agendamentos',
    description:
      'Acompanhe e controle as tarefas de negócio e de manutenção do sistema registradas no @nocobase/jobs.',
    loadFailed: 'Não foi possível carregar os agendamentos.',
    loading: 'Carregando…',
    retry: 'Tentar novamente',
    reset: 'Redefinir',
    refresh: 'Atualizar',
    filters: 'Filtros',
    newTask: 'Nova tarefa (fase 2)',
    newTaskHint:
      'A criação de tarefas nesta página chegará em uma versão futura.',
    close: 'Fechar',
    done: 'Concluir',
    copied: 'Copiado',
    loadMore: 'Carregar mais',
    none: '—',
    tabs: { tasks: 'Tarefas', runs: 'Execuções', config: 'Configuração' },
  },
  visibility: { business: 'Negócio', system: 'Manutenção do sistema' },
  scheduleStatus: {
    active: 'Ativa',
    paused: 'Pausada',
    inactive: 'Removida do código',
  },
  tasks: {
    attention: {
      title_one: '{{count}} tarefa falhou na última execução:',
      title_other: '{{count}} tarefas falharam na última execução:',
      title_many: '{{count}} tarefas falharam na última execução:',
      first: '{{title}} ({{reason}})',
      open: 'Ver detalhes e executar novamente',
    },
    kpi: {
      all: 'Todas as tarefas',
      allSub: 'Negócio {{business}} · Sistema {{system}}',
      enabled: 'Ativas',
      enabledSub: 'Pausadas {{paused}}',
      attention: 'Exigem atenção',
      attentionSub: 'Última execução falhou',
      healthy: 'Tudo funcionando bem',
      next: 'Próxima execução',
      nextNone: 'Nada previsto',
    },
    segments: {
      label: 'Tipo de tarefa',
      all: 'Todas',
      business: 'Negócio',
      system: 'Manutenção do sistema',
    },
    state: {
      label: 'Status',
      all: 'Todos os status',
      enabled: 'Ativa',
      paused: 'Pausada',
      attention: 'Exige atenção',
      inactive: 'Removida do código',
    },
    search: 'Pesquisar por nome, scope ou job',
    columns: {
      task: 'Tarefa e escopo',
      rule: 'Regra',
      next: 'Próxima execução',
      last: 'Última execução',
      actions: 'Ações',
    },
    noMatch: 'Nenhuma tarefa corresponde a estes filtros.',
    neverRan: 'Nunca executada',
    readOnly: {
      active: 'Somente leitura · Ativa',
      paused: 'Somente leitura · Pausada',
      inactive: 'Removida do código',
    },
    readOnlyHint:
      'O código dela não permite pausá-la nem executá-la nesta página.',
    note: 'As tarefas são somente leitura, a menos que o código defina `pausable` ou `manualTrigger`. Jobs internos em segundo plano que rodam a cada poucos segundos não são listados.',
  },
  empty: {
    title: 'Ainda não há tarefas agendadas',
    description:
      'As tarefas aparecem aqui quando um plugin ou a aplicação as registra com `scheduleExecutor.addJob()` do `@nocobase/jobs` e define `meta.visibility`. Reinicie a aplicação depois de adicionar uma.',
  },
  actions: {
    cancel: 'Cancelar',
    enable: 'Retomar “{{title}}”',
    disable: 'Pausar “{{title}}”',
    paused: '“{{title}}” pausada.',
    resumed: '“{{title}}” retomada.',
    toggleFailed: 'Não foi possível alterar a tarefa.',
    pause: {
      title: 'Pausar “{{title}}”?',
      description:
        'Ela deixa de executar conforme o agendamento até alguém retomá-la. Uma execução em andamento não é cancelada. A pausa permanece após reinícios e novas implantações.',
      confirm: 'Pausar',
    },
    run: {
      label: 'Executar agora',
      aria: 'Executar “{{title}}” agora',
      title: 'Executar esta tarefa agora?',
      description:
        'Executa “{{title}}” ({{scope}} · {{jobName}}) uma vez agora. A execução é registrada como manual e auditada; o agendamento não muda.',
      confirm: 'Executar agora',
      started: 'Execução de “{{title}}” iniciada.',
      failed: 'Não foi possível executar a tarefa.',
    },
    retry: {
      label: 'Executar novamente',
      again: 'Executar mais uma vez',
      title: 'Executar esta tarefa novamente?',
      description:
        'Inicia uma nova execução manual de “{{title}}”. A execução que falhou permanece no histórico como está.',
      confirm: 'Executar novamente',
      started: 'Nova execução de “{{title}}” iniciada.',
      failed: 'Não foi possível executar novamente.',
    },
    errors: {
      alreadyRunning:
        'A tarefa ainda está em execução e não permite execuções sobrepostas; tente novamente quando terminar.',
      operationDisabled: 'O código da tarefa não permite esta ação.',
      notRetryable:
        'Somente uma execução que falhou ou foi interrompida pode ser executada novamente.',
      inactive: 'A tarefa não é mais registrada pelo código.',
      unavailable:
        'O executor da tarefa não está disponível nesta instância no momento.',
    },
  },
  detail: {
    back: 'Voltar às tarefas',
    notFound: 'Não foi possível carregar esta tarefa.',
    readOnly: 'Somente leitura',
    running: 'Em execução',
    inactive:
      'O código não registra mais esta tarefa, então ela não é executada. O histórico é mantido.',
    facts: 'Regra e informações de execução',
    syncedFromCode: 'Sincronizada a partir do código na inicialização',
    scope: 'Scope / nome do job',
    rule: 'Regra',
    timezone: 'Fuso horário',
    backend: 'Backend',
    policy: 'O que esta página pode fazer',
    policyReadOnly:
      'Somente leitura (não pode ser pausada nem executada manualmente)',
    pausable: 'Pode ser pausada',
    notPausable: 'Não pode ser pausada',
    manual: 'Pode ser executada manualmente',
    notManual: 'Não pode ser executada manualmente',
    overlap: 'Quando a execução anterior ainda está em andamento',
    overlaps: { skip: 'Pular esta execução', allow: 'Executar mesmo assim' },
    totals: 'Execuções / com sucesso',
    totalsValue: '{{runs}} / {{succeeded}}',
    upcoming: 'Próximas 3 execuções previstas',
    noUpcoming:
      'Nada previsto: a tarefa está pausada ou não é mais registrada pelo código.',
    runs: 'Execuções desta tarefa',
    runsHint:
      'Abra uma execução para ver a linha do tempo e o resumo ocultado.',
    noRuns: 'Nenhuma execução corresponde a estes filtros.',
  },
  runs: {
    task: 'Tarefa',
    status: 'Status',
    trigger: 'Origem',
    range: 'Período',
    allTasks: 'Todas as tarefas',
    allStatuses: 'Todos os status',
    allTriggers: 'Todas as origens',
    ranges: {
      day: 'Últimas 24 horas',
      week: 'Últimos 7 dias',
      month: 'Últimos 30 dias',
      quarter: 'Últimos 90 dias',
      all: 'Todo o período',
    },
    columns: {
      time: 'Horário previsto',
      task: 'Tarefa',
      trigger: 'Origem',
      status: 'Status',
      duration: 'Duração',
      summary: 'Resumo / motivo',
      actions: 'Ações',
    },
    details: 'Detalhes',
    detailsOf: 'Detalhes da execução de {{title}} às {{time}}',
    noRuns: 'Nenhuma execução corresponde a estes filtros.',
    kept_one: 'O histórico é mantido por {{count}} dia',
    kept_other: 'O histórico é mantido por {{count}} dias',
    kept_many: 'O histórico é mantido por {{count}} dias',
  },
  trigger: {
    scheduled: 'Agendada',
    manual: 'Manual',
    manualBy: 'Manual · usuário {{user}}',
  },
  status: {
    pending: 'Na fila',
    running: 'Em execução',
    succeeded: 'Sucesso',
    failed: 'Falhou',
    skipped: 'Pulada',
    interrupted: 'Interrompida',
    waiting: 'Aguardando o resultado',
    cancelled: 'Cancelada',
    timed_out: 'Tempo esgotado',
    triggered: 'Disparada (registro antigo)',
  },
  errors: {
    SCHEDULE_ACCESS_REQUIRED:
      'Você não tem permissão para ver os agendamentos.',
    SCHEDULE_MANAGE_REQUIRED:
      'Você não tem permissão para gerenciar os agendamentos.',
    SCHEDULE_NOT_FOUND: 'A tarefa não foi encontrada.',
    OCCURRENCE_NOT_FOUND: 'A execução não foi encontrada.',
    SCHEDULER_CONFIG_READ_ONLY:
      'A configuração deste aplicativo não pode ser alterada enquanto ele está em execução.',
  },
  reason: {
    paused: 'Ignorada: a tarefa estava pausada',
    overlap: 'Pulada: a execução anterior ainda estava em andamento',
    'lease-expired':
      'Interrompida: a instância parou de responder e outra assumiu',
    interrupted: 'Interrompida: a aplicação foi encerrada',
    'handler-not-registered': 'Nenhuma instância tinha o código desta tarefa',
    'execute-failed': 'A tarefa falhou; consulte o log do servidor',
    'never-started': 'Nenhuma instância assumiu esta execução',
  },
  run: {
    timeline: 'Linha do tempo',
    planned: 'Prevista',
    started: 'Iniciada',
    end: {
      succeeded: 'Sucesso',
      failed: 'Falhou',
      skipped: 'Pulada',
      interrupted: 'Interrompida',
      unfinished: 'Ainda não terminou',
      finished: 'Terminada',
    },
    notYet: 'Ainda em andamento',
    duration: 'Levou {{duration}}',
    reason: 'Motivo (ocultado)',
    summary: 'O que a tarefa retornou (ocultado)',
    noSummary: 'Nada retornado',
    copyJson: 'Copiar JSON',
    executions_one: 'Entregue {{count}} vez.',
    executions_other:
      'Entregue {{count}} vezes: uma instância a assumiu ou tentou novamente.',
    executions_many:
      'Entregue {{count}} vezes: uma instância a assumiu ou tentou novamente.',
  },
  config: {
    backend: {
      title: 'Backend de agendamento (@nocobase/jobs)',
      reachable: 'Backend compartilhado · acessível',
      unreachable: 'Backend compartilhado · inacessível',
      unverified: 'Backend compartilhado · não verificado',
      single: 'Somente uma instância',
      configuration: 'Configuração do Jobs',
      builtIn: 'memory (padrão embutido)',
      adapter: 'Adaptador',
      multiInstance: 'Várias instâncias',
      supported:
        'Suportado (fila compartilhada, cada execução em uma instância)',
      unsupported: 'Não suportado (memória de um único processo)',
      stateDirectory: 'Diretório de estado',
      connection: 'Conexão',
      namespace: 'Namespace',
      concurrency: 'Concorrência / tentativas',
      clusterNote:
        'Regras e execuções manuais são compartilhadas por todas as instâncias, e cada execução acontece em uma delas.',
      memoryNote:
        'O modo memory atende ao desenvolvimento e a implantações de uma única instância. Para executar várias instâncias, instale `@nocobase/app-plugin-jobs-redis` e troque o backend em `config.yml`:',
    },
    queues: {
      title: 'Saúde das filas',
      empty: 'Nenhuma fila de jobs está ativa nesta instância.',
      noCounts: 'Este backend não informa contagens.',
      unreachable:
        'Esta instância não conseguiu ler as filas de jobs agora; veja o log do servidor.',
      waiting: 'Aguardando {{count}}',
      active: 'Ativos {{count}}',
      delayed: 'Atrasados {{count}}',
      failed: 'Com falha {{count}}',
    },
    retention: {
      title: 'Retenção do histórico',
      description:
        'Definida por `scheduler.retentionDays` e `scheduler.maxOccurrencesPerSchedule`. A tarefa de sistema embutida “Limpar o histórico de agendamentos” exclui as execuções antigas todos os dias.',
      label: 'Manter execuções por',
      days_one: '{{count}} dia',
      days_other: '{{count}} dias',
      days_many: '{{count}} dias',
      custom: 'Dias',
      maxLabel: 'Máximo de execuções mantidas por tarefa',
      maxHint:
        '100–50.000; execuções com falha dentro do período de retenção são mantidas primeiro.',
      invalid:
        'Informe números inteiros: de 1 a 3.650 dias e de 100 a 50.000 execuções por tarefa.',
      save: 'Salvar',
      saved: 'Retenção salva.',
      saveFailed: 'Não foi possível salvar a retenção.',
      conflict:
        'Outra pessoa alterou a configuração antes; ela foi recarregada. Tente novamente.',
      shadowed:
        'Salvo, mas uma variável de ambiente ainda define o valor em uso.',
      restore: 'Restaurar padrões',
      restored: 'Retenção restaurada para os valores da implantação.',
      source: 'Origem: {{source}}',
    },
    sources: {
      default: 'Padrão',
      config: 'config.yml',
      environment: 'Variável de ambiente',
      environmentNamed: 'Variável de ambiente {{env}}',
      store: 'Salvo nesta página',
      code: 'Código',
    },
    readonly: {
      permission: 'Você precisa da permissão Gerenciar para alterar.',
      storeDisabled:
        'Esta aplicação não salva configurações em tempo de execução; altere em config.yml.',
      locked: 'A implantação bloqueia esta configuração.',
      shadowedByEnv: 'Uma variável de ambiente a define.',
      notWritable:
        'A configuração da aplicação não permite que esta página a altere; defina em config.yml.',
    },
    safety: {
      title: 'Padrões seguros e sincronização automática',
      declare:
        'As tarefas são declaradas no código com `scheduleExecutor.addJob()` do `@nocobase/jobs`; `meta.visibility` as adiciona a esta página.',
      readOnly:
        '**Somente leitura por padrão** (`pausable: false`, `manualTrigger: false`): só uma tarefa cujo código permita mostra um interruptor ou “Executar agora”, e apenas para administradores com Gerenciar.',
      sync: 'Cada inicialização sincroniza tarefas adicionadas, alteradas e removidas e limpa suas regras. Nenhum comando precisa ser executado.',
      idempotent:
        'Uma tarefa com efeitos fora da aplicação deve ser idempotente: em casos raros uma execução pode acontecer duas vezes.',
      autoPrune:
        'arquiva tarefas de plugins que não são mais carregados: {{value}} ({{source}}).',
      on: 'ativado',
      off: 'desativado',
    },
  },
  every: {
    milliseconds_one: 'A cada {{count}} milissegundo',
    milliseconds_other: 'A cada {{count}} milissegundos',
    milliseconds_many: 'A cada {{count}} milissegundos',
    seconds_one: 'A cada segundo',
    seconds_zero: 'A cada {{count}} segundos',
    seconds_other: 'A cada {{count}} segundos',
    seconds_many: 'A cada {{count}} segundos',
    minutes_one: 'A cada minuto',
    minutes_zero: 'A cada {{count}} minutos',
    minutes_other: 'A cada {{count}} minutos',
    minutes_many: 'A cada {{count}} minutos',
    hours_one: 'A cada hora',
    hours_zero: 'A cada {{count}} horas',
    hours_other: 'A cada {{count}} horas',
    hours_many: 'A cada {{count}} horas',
    days_one: 'Todos os dias',
    days_zero: 'A cada {{count}} dias',
    days_other: 'A cada {{count}} dias',
    days_many: 'A cada {{count}} dias',
  },
  cron: {
    everyMinute: 'A cada minuto',
    everyMinutes: 'A cada {{count}} minutos',
    everyHour: 'A cada hora, no minuto {{minute}}',
    everyHours: 'A cada {{count}} horas',
    daily: 'Todos os dias às {{time}}',
    weekdays: 'De segunda a sexta às {{time}}',
    weekly: 'Toda semana, {{day}} às {{time}}',
    monthly: 'Dia {{day}} de cada mês às {{time}}',
  },
};

export default ptBR;
