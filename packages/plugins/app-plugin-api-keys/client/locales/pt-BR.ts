import auditLabels from '../../locales/pt-BR.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'pt-BR', {
    rules: {
      restored: 'Regra restaurada',
      allowed: 'permitido',
      notAllowed: 'não permitido',
      sourceLabel: 'Origem:',
      source: {
        default: 'Padrão',
        config: 'config.yml',
        environment: 'Variável de ambiente',
        store: 'Salvo aqui',
        code: 'Código do aplicativo',
      },
      reason: {
        environment: 'Altere {{name}} para mudar esta regra.',
        locked: 'Bloqueada pela implantação (config.locked).',
        notWritable: 'Definida pela implantação; altere-a no config.yml.',
      },
      restoreConfig: 'Restaurar o valor do config.yml ({{value}})',
      restoreDefault: 'Restaurar o padrão ({{value}})',
      storeDisabled:
        'Este aplicativo não salva configurações enquanto está em execução (config.store.type: none). Altere as regras no config.yml ou nas variáveis de ambiente API_KEYS_* e reinicie.',
      shadowed:
        'Salvo, mas uma variável de ambiente mantém o valor em uso: {{names}}.',
      errors: {
        conflict:
          'Outra pessoa alterou as configurações primeiro. As regras mais recentes foram carregadas; confira e salve novamente.',
        conflictPending:
          'Outra pessoa alterou as configurações primeiro e este servidor ainda não carregou a alteração. Suas alterações foram mantidas; salve novamente em instantes.',
        readOnly:
          'Este aplicativo não pode salvar as regras enquanto está em execução.',
        locked: 'A implantação bloqueia uma regra que você alterou.',
        invalid:
          'Uma regra está fora do intervalo. Confira os valores e salve novamente.',
        forbidden: 'Você não pode alterar as regras.',
        failed: 'Não foi possível salvar as regras.',
      },
      leave: {
        title: 'Descartar alterações não salvas?',
        description: 'Suas alterações nas regras de chaves não foram salvas.',
        keep: 'Continuar editando',
        discard: 'Descartar alterações',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
