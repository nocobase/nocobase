import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  inbox: {
    title: 'Caixa de entrada',
    views: {
      all: 'Todas',
      unread: 'Não lidas',
      todo: 'Pendentes',
    },
    categories: 'Categorias',
    notificationCategories: 'Categorias de notificação',
    readAll: 'Marcar todas como lidas',
    readAllFailed:
      'Não foi possível marcar todas como lidas. Tente novamente mais tarde.',
    open: 'Abrir',
    actions: {
      read: 'Marcar como lida',
      unread: 'Marcar como não lida',
      delete: 'Excluir',
    },
    tabs: {
      today: 'Hoje',
      info: 'Anteriores',
      decision: 'Pendentes',
    },
    actionsFor: 'Ações de “{{title}}”',
    allRead: 'Todas marcadas como lidas',
    back: 'Voltar à lista',
    cancel: 'Cancelar',
    clearFilter: 'Limpar filtro',
    count: '×{{count}}',
    deleted: 'Excluída',
    description: 'Notificações e solicitações enviadas a você.',
    empty: {
      decision: 'Nenhuma decisão pendente para você',
      info: 'Nenhuma notificação',
      todo: 'Nada pendente para você',
      unread: 'Tudo em dia',
    },
    emptyAll: 'Nada por aqui',
    emptyDescription:
      'As notificações e solicitações enviadas a você aparecem aqui.',
    filters: 'Filtros da caixa de entrada',
    forbidden: 'Você não tem permissão para fazer isso.',
    keyMove: 'Navegar',
    keyOpen: 'Abrir',
    kinds: {
      all: 'Todos os tipos',
      decision: 'Decisões',
      info: 'Anteriores',
      label: 'Tipo',
      today: 'Hoje',
    },
    detailsUnavailable:
      'Não foi possível carregar alguns detalhes da caixa de entrada.',
    loadFailed: 'Não foi possível carregar a caixa de entrada',
    loadFailedDescription: 'Verifique sua conexão e tente novamente.',
    loadMore: 'Carregar mais',
    loading: 'Carregando',
    noMatchDescription: 'Limpe o filtro para ver todos os tipos.',
    nothingSelected: 'Selecione um item para visualizá-lo',
    notification: 'Notificação',
    outcomes: {
      approved: 'Aprovada',
      rejected: 'Recusada',
      withdrawn: 'Retirada',
    },
    pendingDecisions: 'Pendentes: {{count}}',
    request: {
      approve: 'Aprovar',
      commentFor: '{{action}}: {{title}}',
      commentPlaceholder: 'Escreva uma mensagem…',
      newLine: 'para nova linha',
      quickSend: 'para enviar',
      reject: 'Recusar',
    },
    requestFailed: 'A solicitação falhou. Tente novamente.',
    resolved: 'Tratada',
    retry: 'Tentar novamente',
    unread: 'Não lida',
    unreadCount: 'Não lidas: {{count}}',
  },
  inboxButton: {
    title: 'Caixa de entrada',
    viewAll: 'Abrir a caixa de entrada',
    empty: 'Ainda não há mensagens',
    pending: 'Caixa de entrada, pendentes: {{count}}',
    recent: 'Mensagens recentes',
    unread: 'Caixa de entrada, não lidas: {{count}}',
  },
  nav: {
    inbox: 'Caixa de entrada',
  },
  common: { loading: 'Carregando' },
};

export default ptBR;
