import type { TableViewsResource } from './en-US.js';

const ptBR: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'Configurações da tabela',
      title: 'Configurações da tabela',
      description:
        'Colunas, ordenação, filtro padrão e exportação pessoais nas listas que oferecem configurações da tabela.',
      customize: 'Usar configurações da tabela',
      publish: 'Definir o padrão da tabela para todos',
    },
    settings: 'Configurações da tabela',
    settingsCustomized:
      'Configurações da tabela (suas configurações estão em uso)',
    search: 'Pesquisar',
    export: 'Exportar',
    exporting: 'Exportando…',
    exportFailed: 'Não foi possível concluir a exportação. Tente novamente.',
    loadFailed: 'Não foi possível carregar as configurações da tabela.',
    retry: 'Tentar novamente',
    defaultRange: 'Intervalo padrão: {{conditions}}',
    and: '; ',
    me: 'Eu',
    ops: {
      eq: 'é',
      ne: 'não é',
      contains: 'contém',
      gte: 'é pelo menos',
      lte: 'é no máximo',
      empty: 'está vazio',
      notEmpty: 'não está vazio',
      within: 'está em',
    },
    ranges: {
      today: 'hoje',
      thisWeek: 'esta semana',
      thisMonth: 'este mês',
      lastNDays: 'os últimos N dias',
      lastDays_one: 'o último {{count}} dia',
      lastDays_many: 'os últimos {{count}} dias',
      lastDays_other: 'os últimos {{count}} dias',
    },
    errors: {
      pending:
        'O salvamento anterior pode não ter terminado. Tente novamente ou recarregue a página para verificar.',
      forbidden: 'Você não tem permissão para fazer esta alteração.',
      notFound: 'Esta tabela não oferece mais configurações.',
      fieldNotAllowed:
        'Esta tabela não pode ser filtrada ou ordenada dessa forma.',
      failed: 'Não foi possível salvar as configurações. Tente novamente.',
    },
    drawer: {
      title: 'Configurações da tabela',
      description:
        'Aplica-se só a você. As alterações valem na hora e são salvas automaticamente.',
      saving: 'Salvando…',
      saved: 'Salvo',
      tabs: {
        columns: 'Colunas',
        sort: 'Ordenação',
        filters: 'Filtro padrão',
        display: 'Exibição',
      },
      show: 'Mostrar {{name}}',
      label: 'Nome exibido de {{name}}',
      rename: 'Renomear {{name}}',
      confirmLabel: 'Salvar nome',
      originalName: 'Nome original: {{name}}',
      drag: 'Arraste para reordenar {{name}} ou use as setas',
      freeze: 'Fixar colunas iniciais',
      freezeNone: 'Nenhuma',
      freezeCount_one: 'Primeira {{count}} coluna',
      freezeCount_many: 'Primeiras {{count}} colunas',
      freezeCount_other: 'Primeiras {{count}} colunas',
      widthHint:
        'Arraste a borda de uma coluna no cabeçalho para mudar a largura; clique duas vezes para ajustar ao conteúdo.',
      addSort: 'Adicionar campo de ordenação',
      noSort: 'Sem campos de ordenação; vale a ordem padrão da tabela.',
      sortField: 'Campo de ordenação',
      direction: 'Direção',
      ascending: 'Crescente',
      descending: 'Decrescente',
      remove: 'Remover',
      filtersHint:
        'As linhas que a tabela mostra ao abrir; uma linha deve atender a todas as condições. O filtro da tabela restringe ainda mais dentro deste intervalo.',
      addFilter: 'Adicionar condição',
      noFilters: 'Sem condições; todas as linhas aparecem.',
      filterField: 'Campo',
      operator: 'Condição',
      value: 'Valor',
      days: 'Número de dias',
      density: 'Altura da linha',
      densities: {
        compact: 'Compacta',
        standard: 'Padrão',
        comfortable: 'Espaçosa',
      },
      pageSize: 'Linhas por página',
      reset: 'Restaurar padrões',
      done: 'Concluir',
      close: 'Fechar',
      cancel: 'Cancelar',
      setEveryoneDefault: 'Definir como padrão para todos',
      publishTitle: 'Definir estas configurações como padrão para todos?',
      publishDescription:
        'Quem não tiver configurações próprias verá a tabela com estas colunas, ordenação, filtro padrão e exibição. Quem já tiver configurações próprias não será afetado.',
      publishConfirm: 'Definir como padrão',
      restoreOwnDefault: 'Restaurar padrão da tabela',
      restoreTitle: 'Restaurar o padrão próprio da tabela para todos?',
      restoreDescription:
        'Quem não tiver configurações próprias voltará a ver a tabela como o aplicativo a define. Quem tiver configurações próprias não será afetado.',
      restoreConfirm: 'Restaurar',
    },
  },
};

export default ptBR;
