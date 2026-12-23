import optionMessages from '../../locales/pt-BR.js';
import type { AuthorizationResource } from './en-US.js';
import components from './components-pt-BR.js';
import settings from './settings-pt-BR.js';

const ptBR: AuthorizationResource = {
  ...components,
  settings,
  audit: optionMessages.audit,
  options: optionMessages.options,
  sections: optionMessages.sections,
  permissionSets: {
    builtIn: { root: 'Administrador do sistema', member: 'Membro' },
  },
};

export default ptBR;
