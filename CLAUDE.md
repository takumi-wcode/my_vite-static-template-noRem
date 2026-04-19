# bluevision

Vite + Handlebars + SCSS の静的サイト開発テンプレート。
リキッドレイアウト（html の font-size を vw 指定）を採用。

## コマンド

```bash
yarn dev          # 開発サーバー起動（SCSS watch + Vite）
yarn build        # プロダクションビルド（lint/prettier → rimraf dist → vite build）
yarn preview      # ビルド結果のプレビュー
yarn format       # lint-fix + prettier-fix（手動整形）
```

## 技術スタック

- **バンドラー**: Vite 5
- **テンプレート**: Handlebars（vite-plugin-handlebars）
- **スタイル**: SCSS → PostCSS → Autoprefixer
- **Lint/Format**: ESLint + Stylelint + Prettier

## ディレクトリ構造

```
src/
├── assets/
│   ├── styles/
│   │   ├── global/          # 変数・関数・mixin（@use "global" as *; で参照）
│   │   ├── foundation/      # リセット・ベーススタイル
│   │   ├── layouts/         # l- プレフィックス
│   │   ├── components/      # c- プレフィックス
│   │   ├── projects/        # p- プレフィックス
│   │   └── utilities/       # u- プレフィックス
│   ├── js/                  # _drawer.js, _scroll.js 等
│   └── images/
├── components/              # Handlebars パーシャル（head, p-header, p-footer 等）
├── data/                    # meta.json（ページメタ情報）
└── index.html
```

## 重要ファイル

- **.page-info/README.md**: 各ページの Figma URL・HTML ファイル名・デザイン画像・環境情報
- **.page-info/designs/**: Figma からエクスポートしたデザイン画像（スラッグ名で命名）

## Figma 実装フロー

1. MCP 経由で Figma データ（スクリーンショット含む）を取得する
2. 取得した情報を元にコードを構築する
3. **構築後、Figma のスクリーンショットと見た目を比較し、レイアウトの差異がないか確認する**
4. 差異があれば修正する

## Figma MCP ルール

**Figma のデータ取得は必ずメインエージェント（このチャット）で直接行うこと。**

- `get_figma_data` などの Figma MCP ツールは、`Agent` ツール（サブエージェント）に委譲しない
- MCP ツールはメインエージェントのセッションにのみ接続されており、サブエージェントからは使用できない
- Figma データ取得後、そのデータをサブエージェントに渡して処理させるのは OK

### 正しいフロー

```
メインエージェント
  ├── get_figma_data でデータ取得 ✅
  └── 取得データを Agent ツールに引数として渡す（任意）
```

### エージェント分担フロー（コンテキスト最適化）

```
Sonnet（メイン）
  ├── get_figma_data        ← メインのみ（MCP接続はメインのみ）
  ├── download_figma_images ← メインのみ（ディスク保存でコンテキスト節約）
  ├── Haiku（Explore）→ 既存コード調査（Glob/Grep のみ・高推論不要）
  └── Sonnet（general-purpose）→ コード生成（生JSON + 調査結果を渡す）
```

- Figma の生 JSON は要約せずそのままサブエージェントに渡す（要約すると実装精度が落ちるため）
- Figma データ取得はセクション単位（ノードID指定）で行い、一度に全取得しない

### やってはいけないこと

```
Agent ツール内で get_figma_data を呼ぼうとする ❌
→ MCP に接続できず REST API フォールバックになる
```

- `position: absolute` は原則禁止。Flexbox / Grid で実装する
- 要素の並び順・位置は Figma のノード座標ではなく**スクリーンショットの見た目**を基準にする

## コーディング規約

@.claude/rules.md

### 共通コンポーネントとページ固有クラスの使い分け

共通コンポーネント（`c-` / `l-`）は**見た目のみ**を定義し、余白（margin 等）は持たせない。
ページ固有の余白・配置は、**同じ要素**にページ固有クラス（`p-`）を併記して制御する。ラッパーで囲んで分離しない。

```html
<!-- GOOD: 同じ要素に共通クラス + 固有クラス -->
<div class="c-card p-top__card">

<!-- BAD: ラッパーで囲んで分離 -->
<div class="p-top__card-wrapper">
  <div class="c-card">
</div>
```

## CSS 変数一覧（`_variables.scss` 定義）

### カラー

- `--color-white`: #fff
- `--color-black`: #000
- `--color-gray`: #f0f0f0
- `--color-border-gray`: #aaaaaf
- `--color-accent`: #408f95
- `--color-primary`: #234f5e
- `--color-secondary`: #00f
- `--color-orange`: #de8430

### フォントウェイト

- `--fw-light`: 300
- `--fw-regular`: 400
- `--fw-medium`: 500
- `--fw-bold`: 700

### レイアウト

- `--inner`: min(1080px, 100%)（PC）
- `--inner-sp`: min(500px, 100%)（SP）
- `--padding-inner`: 20px

### トランジション

- `--duration`: 0.3s

## 既存コンポーネント

新規作成前に既存を確認し、再利用すること。

### Handlebars パーシャル（`src/components/`）

| ファイル | 用途 |
|---------|------|
| `head.html` | `<head>` タグ共通 |
| `p-header.html` | ヘッダー |
| `p-footer.html` | フッター |
| `p-mv.html` | メインビジュアル |

### SCSS コンポーネント（`src/assets/styles/components/`）

| クラス名 | ファイル | 用途 |
|---------|----------|------|
| `.c-button` | `_c-button.scss` | ボタン |
| `.c-card` | `_c-card.scss` | カード |
| `.c-section-title` | `_c-section-title.scss` | セクションタイトル |
| `.c-image-text` | `_c-image-text.scss` | 画像＋テキスト |
| `.c-accordion` | `_c-accordion.scss` | アコーディオン |
| `.c-triangle` | `_c-triangle.scss` | 三角形装飾 |

### SCSS レイアウト（`src/assets/styles/layouts/`）

| クラス名 | ファイル | 用途 |
|---------|----------|------|
| `.l-inner` | `_l-inner.scss` | コンテンツ幅制限 |
| `.l-header` | `_l-header.scss` | ヘッダーレイアウト |
| `.l-contact` | `_l-contact.scss` | お問い合わせレイアウト |

## 自動更新ルール

共通コンポーネント新規作成時 → 「既存コンポーネント」テーブルに追記
