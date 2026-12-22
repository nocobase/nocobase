import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Fechar',
    done: 'Concluir',
  },
  dataTable: {
    noResults: 'Nenhum resultado',
    sortAscending: 'Crescente',
    sortDescending: 'Decrescente',
    sort: 'Ordenar',
    sortBy: 'Ordenar por',
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    selectPage: 'Selecionar tudo nesta página',
    hideColumn: 'Ocultar',
    view: 'Exibição',
    toggleColumns: 'Mostrar ou ocultar colunas',
    selectedCount: 'Linhas selecionadas: {{selected}} de {{total}}',
    rowsPerPage: 'Linhas por página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Ir para a primeira página',
    previousPage: 'Ir para a página anterior',
    nextPage: 'Ir para a próxima página',
    lastPage: 'Ir para a última página',
  },
  formFeedback: {
    required: 'Preencha este campo.',
    invalidValue: 'Verifique este valor.',
    field: 'Este valor não foi aceito. Verifique-o e tente novamente.',
    invalid: 'Verifique os campos destacados e tente novamente.',
    failed:
      'Não foi possível salvar. O que você preencheu foi mantido. Tente novamente.',
    network:
      'Não foi possível conectar. Verifique sua conexão e tente novamente. O que você preencheu foi mantido.',
    denied:
      'Seu acesso atual não permite enviar este formulário. O que você preencheu foi mantido.',
  },
  listFeedback: {
    loading: 'Carregando',
    empty: 'Ainda não há dados',
    noResults: 'Nenhum resultado',
    forbidden: 'Acesso negado',
    unauthenticated: 'Sessão expirada',
    failed: 'Não foi possível carregar a lista',
    refreshFailed: 'Falha ao atualizar; exibindo os dados anteriores',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    clear: 'Limpar filtros',
    signIn: 'Entrar',
  },
  status: {
    loading: 'Carregando',
    refreshing: 'Atualizando',
  },
  pendingFeedback: {
    working: 'Processando…',
    longWait:
      'Está demorando mais que o normal. Você pode continuar esperando.',
  },
};

export default components;
