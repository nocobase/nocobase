import type { DirectoryResource } from './en-US.js';

const frFR: DirectoryResource = {
  Departments: 'Services',
  Read: 'Consulter',
  Manage: 'Gérer',
  recordAccess: {
    myDepartment: 'Mes services',
    myDepartmentHint: 'Enregistrements affectés à l’un de vos services.',
    myDepartmentAndBelow: 'Mes services et leurs sous-services',
    myDepartmentAndBelowHint:
      'Enregistrements affectés à l’un de vos services ou à ses sous-services.',
  },
  userScopes: {
    members: 'Membres des services',
    leaders: 'Responsables des services',
    subjectLeaders: 'Responsables du service principal',
    subjectSuperiors: 'Supérieurs',
    fixedLeaders: 'Responsables de services précis',
    fixedMembers: 'Membres de services précis',
    edit: {
      department: 'Service de {{subject}}',
      own: 'Son service',
      up: 'Service parent, niveau {{up}}',
      onVacant: 'Si personne ne le dirige',
      ascend: 'Chercher dans le service supérieur',
      stop: 'Traiter comme vacant',
      ledBySubject:
        'Si {{subject}} dirige ce service, le service supérieur est utilisé.',
      superior: 'Supérieur de {{subject}}',
      directSuperior: 'Supérieur direct',
      superiorLevel: 'Supérieur, niveau {{level}}',
      otherLevel: 'Autre niveau…',
      level: 'Niveau',
      levelRange: 'Saisissez un nombre entier de 1 à {{max}}.',
      levelMinimum: 'Saisissez un nombre entier supérieur ou égal à 1.',
      findBy: 'Trouver les supérieurs selon',
      byDepartment: 'Structure des services',
      direct: 'Supérieurs directs d’abord',
      primaryOnly:
        'Seul le service principal de {{subject}} est utilisé, même si personne ne le dirige.',
    },
    describe: {
      leadersOwn: 'Responsables du service de {{subject}}',
      leadersUp:
        'Responsables du service parent (niveau {{up}}) de {{subject}}',
      leadersPrimary: 'Responsables du service principal de {{subject}}',
      membersOwn: 'Membres du service de {{subject}}',
      membersUp: 'Membres du service parent (niveau {{up}}) de {{subject}}',
      below: '{{people}} (avec les sous-services)',
      stop: '{{people}} (vacant si personne ne le dirige)',
      superior: 'Supérieur direct de {{subject}}',
      superiorLevel: 'Supérieur (niveau {{level}}) de {{subject}}',
      direct: '{{people}} (supérieurs directs d’abord)',
      fixedLeaders: 'Responsables de {{departments}}',
      fixedMembers: 'Membres de {{departments}}',
      separator: ', ',
    },
  },
  peopleTrace: {
    up: 'Service parent, niveau {{up}} : {{department}}',
    level: 'Supérieur, niveau {{level}}',
    directSuperior: 'Supérieur direct',
    vacant: 'aucun responsable',
    self: 'le dirige en personne',
    below: 'avec les sous-services',
    noPrimary: 'Aucun service principal',
    beyondRoot: 'Aucun service parent au niveau {{up}}',
    noSuperior: 'aucun',
    byDepartment: 'aucun supérieur direct défini, trouvé par service',
  },
  choose: 'Choisir des services',
  noDepartmentOptions: 'Aucun service trouvé',
  missing: 'Service introuvable ({{id}})',
  loadError: 'Impossible de charger les services.',
  below: 'Inclure les sous-services',
};

export default frFR;
