import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Fluxo',
  },
  enable: 'Ativar',
  flowSwitch: 'Ativar fluxo de aprovação',
  invalidVersion: 'A versão “{{version}}” não existe',
  versionFailed: 'Não foi possível carregar esta versão',
  noVersion: 'Esta aprovação ainda não tem versões',
  noVersionHint:
    'Importe a definição do repositório para criar a primeira versão.',
  versions: {
    activate: 'Usar esta versão',
    activated: 'A V{{no}} agora é a versão atual',
    history: 'Histórico de versões',
    viewing: 'Visualizando',
    view: 'Ver',
    actionsOf: 'Ações da V{{no}}',
    remove: 'Excluir versão',
    deleteCurrent: 'Ative outra versão antes de excluir esta.',
  },
};

export default versionPage;
