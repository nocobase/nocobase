import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Redefinir dados de demonstração',
      description:
        'Verificar o horário diário de redefinição e restaurar os dados na hora prevista.',
    },
  },
  authorization: {
    title: 'Dados de demonstração',
    read: 'Visualizar',
    manage: 'Gerar e limpar',
    configuration: 'Configuração de demonstração',
    configure: 'Configurar',
  },
  errors: {
    readOnly: 'Esta é uma demonstração. As alterações não podem ser salvas.',
  },
};
export default resource;
