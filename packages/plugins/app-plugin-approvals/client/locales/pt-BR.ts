import accessPtBR from '../../shared/locales/access.pt-BR.js';
import notificationsPtBR from '../../shared/locales/notifications.pt-BR.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.pt-BR.js';
import flowView from './flow-view.pt-BR.js';
import versionPage from './version-page.pt-BR.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { withManyForms } from './plural-fallback.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.pt-BR.js';

const ptBR: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessPtBR,
  ...notificationsPtBR,
  delivery: {
    pending: 'Aguardando primeira ativação',
    unpublished: 'V{{no}} não publicada',
  },
  nav: {
    center: 'Aprovações',
    groupApprovals: 'Aprovações',
    admin: 'Aprovações',
    administration: 'Administração de aprovações',
    adminDescription:
      'Revise as aprovações enviadas e gerencie os fluxos de aprovação.',
  },
  center: {
    ...withManyForms(center),
    filters: { ...center.filters, searchApprovals: 'Filtrar aprovações' },
    statusTabs: { ...center.statusTabs, draft: 'Rascunhos' },
    list: { ...center.list, retry: 'Tentar novamente' },
    dialog: { ...center.dialog, cancel: 'Cancelar' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Esta versão já foi usada em solicitações e não pode ser alterada. Altere a aprovação no repositório do aplicativo e entregue-a novamente.',
      rebuildApproval:
        'Restaure este fluxo de aprovação no repositório e recompile o aplicativo antes de usar esta versão.',
      ENV_MISSING:
        'Faltam responsáveis obrigatórios. Atribua-os antes de usar esta versão.',
      VERSION_ACTIVE:
        'O agente não pode editar a versão ativa. Copie, mude de versão ou desative a aprovação.',
      refreshForm: 'Atualizar formulário',
      fieldsInvalid: 'Corrija os campos destacados e tente novamente.',
    },
    steps: { ...center.steps, branch: 'Ramificação' },
    copy: {
      markRead: 'Marcar como lida',
      markUnread: 'Marcar como não lida',
      round: 'Envio {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'transferiu para {{name}}',
      transferFromTo: 'transferiu a tarefa de {{from}} para {{to}}',
      moreSeats_one: 'Você ainda tem {{count}} tarefa nesta aprovação.',
      moreSeats_other: 'Você ainda tem {{count}} tarefas nesta aprovação.',
      moreSeats_many: 'Você ainda tem {{count}} tarefas nesta aprovação.',

      read: 'marcou como lida',
      unread: 'marcou como não lida',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Confira a solicitação atual. Não foi possível verificar os valores originais.',
      uncertain:
        'A solicitação pode ter sido concluída. Confira o status ou tente novamente com os valores originais.',
      check: 'Conferir status',
      retrySubmit: 'Repetir envio original',
      retrySave: 'Repetir salvamento original',
      noReceipt:
        'Ainda sem resultado. Confira novamente antes de iniciar outra solicitação.',
      restore: 'Restaure os valores originais ou confira o status.',
      reviewDraft: 'Confira o rascunho salvo antes de salvar as alterações.',
      confirmed:
        'Solicitação #{{id}} ({{status}}). As edições posteriores continuam nesta página.',
      dropped: 'A aprovação mudou. Estes campos não serão enviados: {{fields}}',
      restoreRow: 'Restaurar linha',
      rowState: {
        added: 'Adicionada',
        modified: 'Alterada',
        removed: 'Removida',
      },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Há outra pessoa ativa que também se chama {{name}}. Confirme que escolheu a pessoa certa antes de continuar.',
      namesakeTag: 'Nome repetido',
      typeToSearch: 'Digite um nome para buscar',
      withUsername: '{{name}} ({{username}})',
      userId: 'ID de usuário {{id}}',
      selectAll: 'Adicionar todos os registros',
      scopeChanged:
        'O intervalo de seleção mudou. Revise os registros do intervalo anterior antes de enviar.',
      removeEarlierSelection: 'Remover seleções anteriores',
      chooseDependency: 'Selecione primeiro o valor do campo relacionado.',
      replaceRecord: 'Substituir o registro selecionado?',
      replaceHint:
        'Mantenha suas alterações ou use os valores do novo registro.',
      keepEdits: 'Manter alterações',
      useNewValues: 'Usar os valores do novo registro',
      recordsFailed: 'Não foi possível carregar os registros.',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Você ainda não pode ver nada aqui',
      deniedHint:
        'Peça a um administrador a permissão “Ver fluxos de aprovação” ou “Ver todas as solicitações”.',
    },
    designer: {
      ...admin.designer,
      back: 'Voltar para aprovações',
      notFound: 'Esta aprovação não existe',
      failed: 'Não foi possível carregar a aprovação',
    },
    people: {
      ...admin.people,
      none: 'Ninguém escolhido',
    },
    versionPage,
    flowView,
    designerView,
    list: {
      ...admin.list,
      open: 'Abrir',
      denied: 'Você não pode ver os fluxos de aprovação',
      deniedHint: 'Esta página exige a permissão “Ver fluxos de aprovação”.',
    },
    documents: {
      ...admin.documents,
      denied: 'Você não pode ver as solicitações de aprovação',
      deniedHint:
        'Ver todas as solicitações exige a permissão “Ver todas as solicitações”.',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'Selecionar arquivo',
      personPicker: 'Seletor de pessoas',
      kind: {
        text: 'Texto de uma linha',
        textarea: 'Texto de várias linhas',
        phone: 'Número de telefone',
        email: 'E-mail',
        url: 'URL',
        integer: 'Número inteiro',
        decimal: 'Número decimal',
        money: 'Valor monetário',
        percent: 'Porcentagem',
        select: 'Escolha única',
        multiSelect: 'Escolha múltipla',
        boolean: 'Sim / não',
        date: 'Data',
        datetime: 'Data e hora',
        time: 'Hora',
        user: 'Pessoa',
        record: 'Registro vinculado',
        subtable: 'Subtabela',
        file: 'Arquivo',
        json: 'JSON',
      },
    },
    events: {
      ...admin.events,
      refKey: 'Definir chave de referência',
    },
  },
  timeControl: { hour: 'Hora', minute: 'Minuto' },
  actions: { close: 'Fechar', done: 'Concluir' },
  status: { loading: 'Carregando' },
};

// Portuguese plural forms are derived once the version page's translations are merged in.
const resource: ApprovalFlowsResource = {
  ...ptBR,
  admin: withManyForms(mergeMessages(ptBR.admin, versionDetail)),
};

export default resource;
