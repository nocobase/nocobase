import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modificado neste ambiente',
  saving: 'Salvando…',
  autoSaved: 'Salvo automaticamente',
  unsaved: 'Alterações não salvas',
  saveFailed: 'A alteração não foi salva.',
  restore: 'Restaurar padrão',
  restored: '“{{step}}” voltou a usar as pessoas padrão',
  restoreTitle: 'Restaurar as pessoas padrão de “{{step}}”?',
  restoreDescription:
    'As pessoas definidas neste ambiente serão removidas e voltam a participar:',
  discard: 'Descartar',
  everyoneLocked:
    'Somente a definição do fluxo pode permitir que todos iniciem esta aprovação.',
  applicantNote: 'A pessoa que enviou a solicitação.',
  needPeople: 'Adicione pelo menos uma condição.',
  defaultsChanged:
    'As pessoas padrão do fluxo mudaram. Este ambiente continua usando as próprias.',
  newDefault: 'Novo padrão',
  keep: 'Manter as pessoas atuais',
  kept: '“{{step}}” mantém as pessoas atuais',
  missingStep: 'Escolha pessoas para poder usar esta versão.',
  unavailableStep:
    'Uma função, departamento ou outro item escolhido aqui não existe mais. Escolha as pessoas novamente.',
  copy: 'Copiar como nova versão',
  copied: 'Copiada como V{{no}}. Ela ainda não está em uso.',
  frozenNotice:
    'Esta versão já foi usada, por isso o fluxo e as pessoas não podem mais mudar. Em uma nova versão, só as pessoas podem mudar, e elas valem para novas solicitações quando a versão entrar em uso.',
  activeNotice:
    'Esta versão está em uso, e alterá-la diretamente exige permissão para publicar. Em uma nova versão, só as pessoas podem mudar, e elas valem para novas solicitações quando alguém com essa permissão a colocar em uso.',
  frozenDraftNotice:
    'Esta versão já foi usada, por isso o fluxo e as pessoas não podem mais mudar. O rascunho V{{no}} já existe, e você pode continuar alterando as pessoas nele.',
  frozenImportedNotice:
    'Esta versão já foi usada, por isso o fluxo e as pessoas não podem mais mudar. A versão importada V{{no}} já está aguardando para entrar em uso, e você pode alterar as pessoas nela.',
  frozenDraftsNotice:
    'Esta versão já foi usada, por isso o fluxo e as pessoas não podem mais mudar. Já existem {{total}} rascunhos não publicados; o mais recente é V{{no}}.',
  activeDraftNotice:
    'Esta versão está em uso, e alterá-la diretamente exige permissão para publicar. O rascunho V{{no}} já existe, e você pode continuar alterando as pessoas nele.',
  activeImportedNotice:
    'Esta versão está em uso, e alterá-la diretamente exige permissão para publicar. A versão importada V{{no}} já está aguardando para entrar em uso, e você pode alterar as pessoas nela.',
  activeDraftsNotice:
    'Esta versão está em uso, e alterá-la diretamente exige permissão para publicar. Já existem {{total}} rascunhos não publicados; o mais recente é V{{no}}.',
  openVersion: 'Abrir V{{no}}',
  missingNotice: 'Escolha pessoas para estas etapas antes de usar esta versão.',
  defaultsNotice:
    'As pessoas padrão destas etapas mudaram. Este ambiente continua usando as próprias.',
  finishEditing: 'Conclua primeiro as alterações de pessoas.',
  group_subject: 'Relacionadas ao solicitante',
  group_fixed: 'Pessoas específicas',
  group_variables: 'Do formulário',
  previewFor: 'Pré-visualizar para o solicitante',
  on: 'Ativado',
  off: 'Desativado',
  replace: 'Substituir pessoas',
  replaceTitle: 'Substituir uma pessoa',
  replaceDescription:
    'Substitui uma pessoa por outra em todas as etapas desta versão que a mencionam. Funções, departamentos e outras condições não mudam.',
  replaceFrom: 'Substituir',
  replaceTo: 'Por',
  replaceSteps: '{{name}} aparece em: {{steps}}',
  replaceAction: 'Substituir',
  replaced: '{{from}} substituído por {{to}}',
  useTitle: 'Usar V{{no}}?',
  useDescription:
    'Novas solicitações seguirão V{{no}}. As solicitações em andamento mantêm a versão e as pessoas delas.',
  samePeople: 'Só as pessoas mudaram, mesmo fluxo de V{{no}}',
};

export default environmentPeople;
