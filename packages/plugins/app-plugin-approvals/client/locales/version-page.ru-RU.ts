import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Маршрут',
  },
  enable: 'Включить',
  flowSwitch: 'Включить маршрут согласования',
  invalidVersion: 'Версия «{{version}}» не существует',
  versionFailed: 'Не удалось загрузить эту версию',
  noVersion: 'У этого маршрута пока нет версий',
  noVersionHint:
    'Чтобы создать первую версию, импортируйте описание маршрута из репозитория.',
  versions: {
    activate: 'Использовать эту версию',
    activated: 'Текущая версия теперь V{{no}}',
    history: 'История версий',
    viewing: 'Просматривается',
    view: 'Просмотреть',
    actionsOf: 'Действия с V{{no}}',
    remove: 'Удалить версию',
    deleteCurrent: 'Прежде чем удалить эту версию, переключитесь на другую.',
  },
};

export default versionPage;
