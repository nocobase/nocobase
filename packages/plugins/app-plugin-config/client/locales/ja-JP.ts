import type { ConfigClientResource } from './en-US.js';

const jaJP: ConfigClientResource = {
  access: {
    settings: { appearance: 'インターフェースと外観' },
    actions: { read: '表示', manage: '変更' },
  },
  common: { loading: '読み込み中' },
  workspace: {
    leaveTitle: '未保存の変更を破棄しますか？',
    stay: '編集を続ける',
  },
  page: {
    retry: '再試行',
    noStore: {
      description:
        'config.yml または環境変数を変更して再起動してください。アプリケーションの実行中に変更できるようにするには、config.store.type: database を設定します。',
    },
  },
  item: {
    reset: 'デフォルトに戻す',
    willReset: '{{value}} に戻ります',
  },
  settings: {
    shorthand:
      'config.yml で{{setting}}が {{value}} に設定されています。config.yml から削除すると、ここで変更できます。',
    leaveDescription: 'まだ保存していない変更は失われます。',
    leave: '破棄して移動',
    loadFailed: '設定を読み込めませんでした。',
    saved: '保存しました。',
    savedReloading:
      '保存しました。変更を反映するためにページを再読み込みします…',
    savedRestart: '保存しました。アプリケーションの再起動後に反映されます。',
    pendingRestart:
      '保存した変更の一部は、アプリケーションの再起動後に反映されます。',
    invalid: '次の値を確認してください：{{settings}}',
    conflict:
      '他の人が先に設定を変更しました。あなたの変更は残っています。もう一度保存すると適用されます。',
    save: '保存',
  },
  draft: { discard: '破棄' },
  save: { saving: '保存中…', failed: '変更を保存できませんでした。' },
  sections: {
    client: {
      title: 'インターフェースと外観',
      description:
        'アプリ名、ブランド画像、既定の外観、ナビゲーションのレイアウトを設定します。',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'プレビューの配色',
      sidebar: 'プレビューのサイドバー',
      expanded: '展開',
      collapsed: '折りたたみ',
      label: 'ライブプレビュー',
      unsaved: '未保存の変更を含みます',
      settings: 'システム設定',
      inHeader: '設定',
    },
    basics: { title: '基本情報' },
    brand: {
      hint: '画像をアップロードするか、/ で始まる public/ のパスまたは https:// のリンクを入力します',
      hintNoUploads:
        '/ で始まる public/ のパスまたは https:// のリンクを入力します。アップロードには既定のファイルストレージディスクが必要です。',
      darkPreview: 'ダーク背景',
      watermarkBuiltin: '既定：NocoBase の透かし',
      watermarkNone: '空欄：透かしを表示しない',
      watermarkHide: '透かしを表示しない',
      fallbacks: {
        dark: '未設定（ライトのロゴを使用）',
        mark: '未設定（ライトのロゴを使用）',
        markDark: '未設定（ライトのマークを使用）',
      },
      image: {
        upload: 'アップロード',
        invalid:
          'ローカルパスは /logo.svg のように / で始めるか、https:// のリンクを使用してください',
        failed: '画像を読み込めませんでした。アドレスを確認してください。',
        type: 'PNG、JPEG、WebP、SVG、ICO の画像を使用してください。',
        size: '画像は 2 MB 以下にしてください。',
        uploadFailed:
          '画像をアップロードできませんでした。もう一度お試しください。',
      },
      title: 'ブランド',
      logo: 'ロゴ',
      appTitle: 'アプリケーション名',
      favicon: 'ブラウザタブのアイコン',
      imagePlaceholder: '/logo.svg または https://…',
      watermark: 'ブランドの透かし',
      logos: {
        light: 'ロゴ（ライトモード）',
        dark: 'ロゴ（ダークモード）',
        mark: 'ロゴマーク（ライトモード）',
        markDark: 'ロゴマーク（ダークモード）',
      },
    },
    appearance: {
      hint: '個人設定はこの既定値より優先されます。',
      preferences: '個人設定を開く',
      title: '配色とテーマ',
      scheme: '既定の配色',
      schemes: {
        system: { title: 'システムに合わせる' },
        light: { title: 'ライト' },
        dark: { title: 'ダーク' },
      },
      theme: '既定のテーマ',
      themes: {
        default: { title: 'ゆったり' },
        compact: { title: 'コンパクト' },
      },
    },
    layout: {
      openModeHint: 'アカウントメニューから個人設定を開く方法',
      title: 'ナビゲーションとレイアウト',
      sidebar: 'サイドバーのスタイル',
      sidebars: {
        sidebar: { title: '端に沿う' },
        floating: { title: 'フローティング' },
        inset: { title: 'インセット' },
      },
      entry: 'システム設定の入口',
      entries: {
        sidebar: { title: 'サイドバーの左下' },
        header: { title: 'ヘッダーのアバターの横' },
        none: {
          title: '非表示',
          description:
            '入口を非表示にする前に、システム設定のアドレスを控えてください。',
        },
      },
      openModes: { page: 'ページ', dialog: 'ダイアログ' },
      footer: 'サイドバーのフッター',
      footerTitle: 'タイトル',
      footerSubtitle: 'サブタイトル',
      footerHref: 'リンク',
    },
  },
  panel: { readOnly: '読み取り専用' },
  catalog: {
    defaultLocale: { title: 'デフォルト言語' },
    personalSettingsOpenMode: { title: '個人設定の開き方' },
    sidebarFooterTitle: { title: 'サイドバーフッターのタイトル' },
    sidebarFooterSubtitle: { title: 'サイドバーフッターのサブタイトル' },
    sidebarFooterHref: { title: 'サイドバーフッターのリンク' },
  },
};

export default jaJP;
