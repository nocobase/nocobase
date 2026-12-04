import { I18nProvider, I18nRuntime } from '@nocobase/i18n/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { revealScrollbarsWhileScrolling } from '@nocobase/app-template-default/client/lib/scrollbar';
import './styles.css';
import { App } from './app';

// An application starts on the Compact preset and shows its scrollbars only while they are needed; so does the preview.
document.documentElement.dataset.theme = 'compact';
revealScrollbarsWhileScrolling();

// Registry items translate through @nocobase/i18n, so the preview mounts a runtime the way an application does.
// Many demos sit on one long page, and a form that focuses a field when it mounts (the sign-in form's autoFocus)
// would scroll the page to itself. Focus that no recent click or key press asked for keeps the page where it is.
let lastInput = Number.NEGATIVE_INFINITY;
const noteInput = () => {
  lastInput = performance.now();
};
window.addEventListener('pointerdown', noteInput, true);
window.addEventListener('keydown', noteInput, true);
const { focus } = HTMLElement.prototype; // eslint-disable-line @typescript-eslint/unbound-method -- called with .call
HTMLElement.prototype.focus = function focusWithoutJump(
  this: HTMLElement,
  options?: FocusOptions,
) {
  const unprompted = performance.now() - lastInput > 1000;
  focus.call(this, unprompted ? { preventScroll: true, ...options } : options);
};

const i18n = new I18nRuntime({
  defaultLocale: 'en-US',
  locales: ['en-US', 'zh-CN'],
});
// `?lang=zh-CN` previews the blocks that ship locale files in Chinese, the way an application merges them.
i18n.registerApplicationNamespace('@nocobase/ui-library-preview', {
  'en-US': () => import('../registry/agents/agent-chat/locales/en-US.js'),
  'zh-CN': () => import('../registry/agents/agent-chat/locales/zh-CN.js'),
});
// The panel reads a failed run's reason in the agents plugin's own namespace (`failures.<reason>`), as in an application.
i18n.registerNamespace('@nocobase/app-plugin-agents', {
  'en-US': () =>
    import('../../packages/plugins/app-plugin-agents/client/locales/en-US.js'),
  'zh-CN': () =>
    import('../../packages/plugins/app-plugin-agents/client/locales/zh-CN.js'),
});
const lang = new URLSearchParams(window.location.search).get('lang');

void i18n.init(lang === 'zh-CN' ? 'zh-CN' : 'en-US').then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider runtime={i18n}>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
});
