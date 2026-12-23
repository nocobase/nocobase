import type { AuditLocaleResource } from './en-US.js';

const ptBR: AuditLocaleResource = {
  authenticator: {
    label: 'Chave de API',
  },
  audit: {
    operations: {
      createPersonalKey: 'Criar uma chave de API pessoal',
      rotatePersonalKey: 'Rotacionar uma chave de API pessoal',
      revokePersonalKey: 'Revogar uma chave de API pessoal',
      revokeMemberKey: 'Revogar a chave de API pessoal de um membro',
      updateRules: 'Atualizar as regras das chaves de API',
      createSystemKey: 'Criar uma chave de API do sistema',
      updateSystemKey: 'Editar uma chave de API do sistema',
      replaceSystemKeyPermissions:
        'Substituir as permissões de uma chave de API do sistema',
      rotateSystemKey: 'Rotacionar uma chave de API do sistema',
      disableSystemKey: 'Desativar uma chave de API do sistema',
      enableSystemKey: 'Ativar uma chave de API do sistema',
      deleteSystemKey: 'Excluir uma chave de API do sistema',
    },
  },
};

export default ptBR;
