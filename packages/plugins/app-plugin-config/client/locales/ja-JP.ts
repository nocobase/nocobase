import type { ConfigClientResource } from './en-US.js';

const jaJP: ConfigClientResource = {
  fileUsage: 'ブランド画像',
  access: {
    settings: { appearance: '外観' },
    actions: { read: '表示', manage: '変更' },
  },
  common: { loading: '読み込み中' },
  workspace: {
    leaveTitle: '保存していない変更を破棄しますか？',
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
    reset: '既定値に戻す',
    willReset: '「{{value}}」に戻ります',
  },
  settings: {
    shorthand:
      'config.yml で「{{setting}}」が「{{value}}」に設定されています。ここで変更するには、config.yml からこの設定を削除してください。',
    leaveDescription: '保存していない変更は失われます。',
    leave: '破棄して移動',
    loadFailed: '設定を読み込めませんでした。',
    saved: '保存しました。',
    savedReloading:
      '保存しました。変更を反映するため、ページを再読み込みしています…',
    savedRestart:
      '保存しました。変更はアプリケーションの再起動後に反映されます。',
    pendingRestart:
      '保存した変更の一部は、アプリケーションの再起動後に反映されます。',
    valueRefused: 'この値は受け付けられませんでした。',
    invalid: '次の値を確認してください：{{settings}}',
    conflict:
      'ほかのユーザーが先に設定を変更しました。入力した内容は残っているので、もう一度保存すると適用されます。',
    save: '保存',
  },
  draft: { discard: '破棄' },
  save: { saving: '保存中…', failed: '変更を保存できませんでした。' },
  sections: {
    client: {
      title: '外観',
      description:
        'アプリケーション名、ブランド画像、既定の外観、ナビゲーションのレイアウトを設定します。',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'プレビューの配色',
      sidebar: 'プレビューのサイドバー',
      expanded: '展開',
      collapsed: '折りたたみ',
      label: 'ライブプレビュー',
      unsaved: '保存していない変更を含みます',
      settings: 'システム設定',
      inHeader: '設定',
    },
    basics: { title: '基本情報' },
    brand: {
      hint: '画像をアップロードするか、HTTPS の URL またはローカルパスを入力してください。\nローカルファイル public/logo.svg のパスは /logo.svg です。',
      hintNoUploads:
        'HTTPS の URL またはローカルパスを入力してください。アップロードには、既定のファイルストレージディスクが必要です。\nローカルファイル public/logo.svg のパスは /logo.svg です。',
      darkPreview: '暗い背景でのプレビュー',
      watermarkBuiltin: '既定：NocoBase',
      watermarkNone: '空欄：透かしなし',
      watermarkHide: '透かしを非表示にする',
      fallbacks: {
        dark: 'ライトモードのロゴを使用',
        mark: 'ライトモードのロゴを使用',
        markDark: 'ライトモード用を使用',
      },
      image: {
        upload: 'アップロード',
        invalid:
          'ローカルパスは /logo.svg のように / で始めてください。https:// の URL も使用できます。',
        failed: '画像を読み込めませんでした。URL を確認してください。',
        type: 'PNG、JPEG、WebP、SVG、ICO の画像を使用してください。',
        size: '画像のサイズは 2 MB 以下にしてください。',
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
      hint: '個人設定がこの既定値より優先されます。',
      preferences: '個人設定へ',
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
      openModeHint: 'アカウントメニューから個人設定を開くときの表示方法',
      title: 'ナビゲーションとレイアウト',
      sidebar: 'サイドバーのスタイル',
      sidebars: {
        sidebar: { title: '画面の端に固定' },
        floating: { title: 'フローティング' },
        inset: { title: 'コンテンツ領域を枠で囲む' },
      },
      entry: 'システム設定の表示場所',
      entries: {
        sidebar: { title: 'サイドバーの左下' },
        header: { title: 'ヘッダーのアバターの横' },
        none: {
          title: '非表示',
          description:
            '非表示にする前に、システム設定の URL を控えておいてください。',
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
    defaultLocale: { title: '既定の言語' },
    personalSettingsOpenMode: { title: '個人設定の開き方' },
    sidebarFooterTitle: { title: 'サイドバーフッターのタイトル' },
    sidebarFooterSubtitle: { title: 'サイドバーフッターのサブタイトル' },
    sidebarFooterHref: { title: 'サイドバーフッターのリンク' },
  },
};

export default jaJP;
