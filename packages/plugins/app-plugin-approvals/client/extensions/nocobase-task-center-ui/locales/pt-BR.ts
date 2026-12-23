import type { TaskCenterUiLocale } from './en-US.js';

const ptBR: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Origem das tarefas',
      search: 'Pesquisar tipos de tarefa',
      noMatches: 'Nenhum tipo de tarefa encontrado',
      clearSearch: 'Limpar pesquisa',
      expand: 'Expandir {{name}}',
      collapse: 'Recolher {{name}}',
      subjects: 'Tipos de tarefa de {{name}}',
      pending: '{{count}} a fazer',
    },
    tabs: {
      pending: 'A fazer',
      closed: 'Concluídas',
      all: 'Todas',
    },
    groups: {
      today: 'Hoje',
      yesterday: 'Ontem',
      earlier: 'Anteriores',
    },
    time: {
      received: 'Recebida {{time}}',
      closed: 'Concluída {{time}}',
    },
    selection: {
      select: 'Selecionar “{{name}}”',
      lockedTask:
        '“{{name}}” não está disponível: há tarefas de {{type}} selecionadas; só é possível selecionar tarefas do mesmo tipo ao mesmo tempo',
      otherType:
        'Há tarefas de {{type}} selecionadas; só é possível selecionar tarefas do mesmo tipo ao mesmo tempo',
      unsupportedTask: '“{{name}}” não tem ações em lote',
      unsupported: 'Tarefas deste tipo são tratadas uma a uma',
    },
    bulk: {
      label: 'Ações em lote',
      selected: 'Seleção: {{count}}',
      clear: 'Limpar seleção',
      cancel: 'Cancelar',
      skipped:
        'Tarefas selecionadas que não permitem esta ação e ficarão como estão: {{count}}.',
    },
    empty: {
      pending: {
        title: 'Tudo em dia',
        description: 'Nenhuma tarefa aguarda você aqui.',
      },
      closed: {
        title: 'Nenhuma tarefa concluída',
        description:
          'As tarefas que você conclui ou que são canceladas aparecem aqui.',
      },
      all: {
        title: 'Nenhuma tarefa',
        description:
          'As tarefas deste tipo aparecem aqui quando chegam até você.',
      },
      showAll: 'Mostrar todas',
    },
    loading: 'Carregando tarefas',
    pagination: {
      label: 'Paginação',
      summary: 'Página {{page}} de {{pages}}, {{total}} tarefas',
      previous: 'Anterior',
      next: 'Próxima',
    },
  },
};

export default ptBR;
