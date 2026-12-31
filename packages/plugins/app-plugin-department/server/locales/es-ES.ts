import directory from '../../shared/directory-locales/es-ES.js';
import type { DepartmentServerResource } from './en-US.js';

const esES: DepartmentServerResource = {
  ...directory,
  errors: {
    NOT_FOUND: 'No se encontró el registro.',
    REFERENCED_RESOURCE_NOT_FOUND: 'Falta un registro relacionado.',
    INVALID_INPUT: 'Revisa los campos enviados.',
    DEPARTMENT_NAME_TAKEN:
      'Ya existe un departamento con este nombre bajo el mismo departamento superior.',
    DEPARTMENT_NAME_INVALID:
      'El nombre del departamento no puede contener «/».',
    DEPARTMENT_HAS_CHILDREN: 'Primero mueve o elimina los subdepartamentos.',
    DEPARTMENT_PARENT_INVALID:
      'Un departamento no puede depender de sí mismo ni de uno de sus subdepartamentos.',
    ASSIGNMENT_DUPLICATED: 'Esta persona ya pertenece a este departamento.',
    PRIMARY_DEPARTMENT_REQUIRED: 'Elige un único departamento principal.',
    JOB_TITLE_NAME_TAKEN: 'Este puesto ya existe.',
    JOB_TITLE_DISABLED: 'Elige un puesto habilitado.',
    JOB_TITLE_IN_USE:
      'Este puesto ya se ha utilizado. Solo puedes desactivarlo.',
    USER_NOT_ELIGIBLE: 'Esta cuenta no se puede añadir a un departamento.',
    MEMBER_DISPOSITION_REQUIRED: 'Elige un destino para cada miembro.',
    MEMBERS_CHANGED: 'Los miembros han cambiado. Actualiza antes de continuar.',
    REPORTING_CYCLE: 'Este cambio crearía un ciclo en la jerarquía.',
    BODY_TOO_LARGE: 'La solicitud supera los 4 MB.',
    LOCK_TIMEOUT:
      'Otra persona está cambiando los departamentos. Inténtalo de nuevo en unos instantes.',
    TOO_MANY_DEPARTMENT_OPTIONS:
      'Hay más de 2000 departamentos que coinciden. Acota la búsqueda e inténtalo de nuevo.',
  },
};

export default esES;
