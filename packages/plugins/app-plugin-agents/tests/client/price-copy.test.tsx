import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { PriceCells } from '../../client/pages/usage/prices/price-cells.js';
import locales from '../../client/locales/index.js';

it('names the cache read price in every language, types into the draft and saves on Enter', async () => {
  const namespace = '@nocobase/app-plugin-agents';
  const runtime = await createTestI18nRuntime({
    namespaces: { [namespace]: locales },
  });
  const onChange = vi.fn();
  const onSubmit = vi.fn();
  render(
    <TestI18nProvider runtime={runtime} namespace={namespace}>
      <table>
        <tbody>
          <tr>
            <PriceCells
              model='Example'
              price={null}
              exact
              canEdit
              texts={{ input: '2', cacheRead: '', output: '3' }}
              onChange={onChange}
              onSubmit={onSubmit}
            />
          </tr>
        </tbody>
      </table>
    </TestI18nProvider>,
  );
  const labels = {
    'en-US': 'Cache read price of Example, per million tokens',
    'zh-CN': 'Example 的缓存读取价格（每百万 tokens）',
    'zh-TW': 'Example 的快取讀取價格（每百萬 tokens）',
    'ja-JP': 'Example のキャッシュ読み取り価格（100 万トークンあたり）',
    'es-ES': 'Precio de lectura de caché de Example, por millón de tokens',
    'pt-BR': 'Preço de leitura de cache de Example, por milhão de tokens',
    'fr-FR': 'Prix de lecture cache de Example, par million de tokens',
    'de-DE': 'Cache-Lesepreis von Example je Million Token',
    'vi-VN': 'Giá đọc cache của Example, mỗi triệu token',
    'id-ID': 'Harga baca cache Example, per sejuta token',
    'ru-RU': 'Цена чтения кэша Example за миллион токенов',
    'ko-KR': 'Example의 캐시 읽기 가격(100만 토큰당)',
  };
  for (const [language, label] of Object.entries(labels)) {
    await act(() => runtime.changeLanguage(language));
    const box = await waitFor(() =>
      screen.getByRole('textbox', { name: label, exact: true }),
    );
    fireEvent.change(box, { target: { value: '0.5' } });
    expect(onChange).toHaveBeenLastCalledWith({
      input: '2',
      cacheRead: '0.5',
      output: '3',
    });
    fireEvent.keyDown(box, { key: 'Enter' });
  }
  expect(onSubmit).toHaveBeenCalledTimes(Object.keys(labels).length);
});

it('keeps all model-family API routing information in the OpenCode help', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-agents': locales },
  });
  for (const language of Object.keys(locales)) {
    await runtime.changeLanguage(language);
    const message = runtime.getFixedT(
      '@nocobase/app-plugin-agents',
      language,
    )('services.connection.openCodeHint');
    for (const term of [
      'x-opencode-session',
      'DeepSeek',
      'GLM',
      'Kimi',
      'MiMo',
      'Claude',
      'MiniMax',
      'Qwen',
      'Anthropic',
      'GPT',
      'Grok',
      'OpenAI',
    ])
      expect(message).toContain(term);
  }
});
