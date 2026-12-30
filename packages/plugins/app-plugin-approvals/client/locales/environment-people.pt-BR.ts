import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'Modificado neste ambiente',
  edit: 'Alterar pessoas',
  save: 'Salvar',
  restore: 'Restaurar padrão',
  restored: '“{{step}}” voltou a usar as pessoas padrão',
  restoreTitle: 'Restaurar as pessoas padrão de “{{step}}”?',
  restoreDescription:
    'As pessoas definidas neste ambiente serão removidas e voltam a participar:',
  saved: 'Pessoas de “{{step}}” salvas',
  discardTitle: 'Descartar suas alterações?',
  keepEditing: 'Continuar editando',
  discard: 'Descartar',
  liveHint:
    'Esta versão está em uso. As alterações valem para novas solicitações assim que você salvar.',
  everyoneLocked:
    'Somente a definição do fluxo pode permitir que todos iniciem esta aprovação.',
  applicantReplaced:
    'O fluxo atribui esta etapa ao solicitante. As pessoas escolhidas aqui o substituem.',
  applicantNote: 'A pessoa que enviou a solicitação.',
  needPeople: 'Adicione pelo menos uma condição.',
  incomplete: 'Complete ou remova as condições inacabadas.',
  defaultsChanged:
    'As pessoas padrão do fluxo mudaram. Este ambiente continua usando as próprias.',
  newDefault: 'Novo padrão',
  keep: 'Manter as pessoas atuais',
  kept: '“{{step}}” mantém as pessoas atuais',
  missingStep: 'Escolha pessoas para poder usar esta versão.',
  unavailableStep:
    'Uma função, departamento ou outro item escolhido aqui não existe mais. Escolha as pessoas novamente.',
  adjust: 'Ajustar pessoas',
  adjusted: 'V{{no}} criada. Altere as pessoas e depois coloque-a em uso.',
  frozenNotice:
    'Esta versão já foi usada e não pode mais mudar. Ajuste as pessoas em uma nova versão com o mesmo fluxo. As solicitações em andamento mantêm as pessoas da versão delas.',
  frozenStep: 'Esta versão já foi usada. Ajuste as pessoas em uma nova versão.',
  activeNotice:
    'Esta versão está em uso, e alterá-la diretamente exige permissão para publicar. Ajuste as pessoas em uma nova versão e peça a alguém com essa permissão para usá-la.',
  activeStep: 'Esta versão está em uso. Ajuste as pessoas em uma nova versão.',
  missingNotice: 'Escolha pessoas para estas etapas antes de usar esta versão.',
  defaultsNotice:
    'As pessoas padrão destas etapas mudaram. Este ambiente continua usando as próprias.',
  finishEditing: 'Salve ou cancele primeiro as alterações de pessoas.',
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
