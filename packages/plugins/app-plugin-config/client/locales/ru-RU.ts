import type { ConfigClientResource } from './en-US.js';

const ruRU: ConfigClientResource = {
  fileUsage: 'Изображения бренда',
  access: {
    settings: { appearance: 'Внешний вид' },
    actions: { read: 'Просмотр', manage: 'Изменение' },
  },
  common: { loading: 'Загрузка' },
  workspace: {
    leaveTitle: 'Сбросить несохранённые изменения?',
    stay: 'Продолжить редактирование',
  },
  page: {
    retry: 'Повторить',
    noStore: {
      description:
        'Измените config.yml или переменные окружения и перезапустите приложение. Чтобы менять настройки без перезапуска, задайте config.store.type: database.',
    },
  },
  item: {
    reset: 'Восстановить по умолчанию',
    willReset: 'Будет восстановлено значение: {{value}}',
  },
  settings: {
    shorthand:
      'В config.yml задано: {{setting}} — {{value}}. Удалите этот параметр из файла, чтобы менять его здесь.',
    leaveDescription: 'Несохранённые изменения будут потеряны.',
    leave: 'Выйти без сохранения',
    loadFailed: 'Не удалось загрузить настройки.',
    saved: 'Сохранено.',
    savedReloading:
      'Сохранено. Страница перезагружается, чтобы применить изменения…',
    savedRestart:
      'Сохранено. Изменения вступят в силу после перезапуска приложения.',
    pendingRestart:
      'Часть сохранённых изменений вступит в силу после перезапуска приложения.',
    valueRefused: 'Это значение не принято.',
    invalid: 'Проверьте значения: {{settings}}',
    conflict:
      'Другой пользователь уже изменил настройки. Ваши изменения не потеряны: сохраните ещё раз, чтобы применить их.',
    save: 'Сохранить',
  },
  draft: { discard: 'Сбросить' },
  save: { saving: 'Сохранение…', failed: 'Не удалось сохранить изменения.' },
  sections: {
    client: {
      title: 'Внешний вид',
      description:
        'Настройте название приложения, логотипы, оформление по умолчанию и расположение навигации.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Цветовая схема в предпросмотре',
      sidebar: 'Боковая панель в предпросмотре',
      expanded: 'Развёрнута',
      collapsed: 'Свёрнута',
      label: 'Предпросмотр',
      unsaved: 'С несохранёнными изменениями',
      settings: 'Настройки системы',
      inHeader: 'Настройки',
    },
    basics: { title: 'Основное' },
    brand: {
      hint: 'Загрузите изображение, укажите HTTPS-адрес или локальный путь.\nНапример, для файла public/logo.svg укажите /logo.svg.',
      hintNoUploads:
        'Укажите HTTPS-адрес или локальный путь. Для загрузки файлов нужен диск файлового хранилища по умолчанию.\nНапример, для файла public/logo.svg укажите /logo.svg.',
      darkPreview: 'Предпросмотр на тёмном фоне',
      watermarkBuiltin: 'Знак NocoBase',
      watermarkNone: 'Пусто: без водяного знака',
      watermarkHide: 'Скрыть водяной знак',
      fallbacks: {
        dark: 'Как логотип светлой темы',
        mark: 'Как логотип светлой темы',
        markDark: 'Как значок светлой темы',
      },
      image: {
        upload: 'Загрузить',
        invalid:
          'Локальный путь должен начинаться с /, например /logo.svg. Ссылка https:// тоже подойдёт.',
        failed: 'Не удалось загрузить изображение. Проверьте адрес.',
        type: 'Используйте изображение в формате PNG, JPEG, WebP, SVG или ICO.',
        size: 'Размер изображения не должен превышать 2 МБ.',
        uploadFailed: 'Не удалось загрузить изображение. Повторите попытку.',
      },
      title: 'Бренд',
      logo: 'Логотип',
      appTitle: 'Название приложения',
      favicon: 'Значок вкладки браузера',
      imagePlaceholder: '/logo.svg или https://…',
      watermark: 'Водяной знак',
      logos: {
        light: 'Логотип (светлая тема)',
        dark: 'Логотип (тёмная тема)',
        mark: 'Значок логотипа (светлая тема)',
        markDark: 'Значок логотипа (тёмная тема)',
      },
    },
    appearance: {
      hint: 'Личные настройки имеют приоритет над этими значениями.',
      preferences: 'К личным настройкам',
      title: 'Цветовая схема и тема',
      scheme: 'Цветовая схема по умолчанию',
      schemes: {
        system: { title: 'Как в системе' },
        light: { title: 'Светлая' },
        dark: { title: 'Тёмная' },
      },
      theme: 'Тема по умолчанию',
      themes: {
        default: { title: 'Просторная' },
        compact: { title: 'Компактная' },
      },
    },
    layout: {
      openModeHint: 'Как открываются личные настройки из меню учётной записи',
      title: 'Навигация и расположение',
      sidebar: 'Вид боковой панели',
      sidebars: {
        sidebar: { title: 'У края экрана' },
        floating: { title: 'Плавающая' },
        inset: { title: 'Содержимое в рамке' },
      },
      entry: 'Кнопка настроек системы',
      entries: {
        sidebar: { title: 'Внизу слева, в боковой панели' },
        header: { title: 'Вверху, рядом с аватаром' },
        none: {
          title: 'Скрыта',
          description:
            'Прежде чем скрыть кнопку, сохраните адрес страницы настроек системы.',
        },
      },
      openModes: { page: 'Страница', dialog: 'Диалоговое окно' },
      footer: 'Нижняя часть боковой панели',
      footerTitle: 'Заголовок',
      footerSubtitle: 'Подзаголовок',
      footerHref: 'Ссылка',
    },
  },
  panel: { readOnly: 'Только чтение' },
  catalog: {
    defaultLocale: { title: 'Язык по умолчанию' },
    personalSettingsOpenMode: { title: 'Как открывать личные настройки' },
    sidebarFooterTitle: { title: 'Заголовок внизу боковой панели' },
    sidebarFooterSubtitle: { title: 'Подзаголовок внизу боковой панели' },
    sidebarFooterHref: { title: 'Ссылка внизу боковой панели' },
  },
};

export default ruRU;
