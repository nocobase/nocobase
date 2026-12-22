import directory from '../../shared/directory-locales/pt-BR.js';
import type { DepartmentServerResource } from './en-US.js';

const ptBR: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'O registro não foi encontrado.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Falta um registro relacionado.',
    INVALID_INPUT: 'Verifique os campos enviados.',
    DEPARTMENT_NAME_TAKEN:
      'Já existe um departamento com este nome no mesmo nível.',
    DEPARTMENT_NAME_INVALID: 'O nome do departamento não pode conter “/”.',
    DEPARTMENT_HAS_CHILDREN: 'Primeiro mova ou exclua os subdepartamentos.',
    DEPARTMENT_PARENT_INVALID:
      'Um departamento não pode ser subordinado a si mesmo nem a um de seus subdepartamentos.',
    ASSIGNMENT_DUPLICATED: 'Esta pessoa já pertence a este departamento.',
    PRIMARY_DEPARTMENT_REQUIRED:
      'Escolha exatamente um departamento principal.',
    JOB_TITLE_NAME_TAKEN: 'Este cargo já existe.',
    JOB_TITLE_DISABLED: 'Escolha um cargo ativado.',
    JOB_TITLE_IN_USE: 'Este cargo já foi usado. Só é possível desativá-lo.',
    USER_NOT_ELIGIBLE: 'Esta conta não pode ser adicionada a um departamento.',
    MEMBER_DISPOSITION_REQUIRED: 'Escolha um destino para cada membro.',
    MEMBERS_CHANGED: 'Os membros mudaram. Atualize antes de continuar.',
    REPORTING_CYCLE: 'Esta alteração criaria um ciclo na hierarquia.',
    BODY_TOO_LARGE: 'A solicitação ultrapassa 4 MB.',
    LOCK_TIMEOUT:
      'Outra pessoa está alterando os departamentos. Tente novamente em instantes.',
  },
};

export default ptBR;
