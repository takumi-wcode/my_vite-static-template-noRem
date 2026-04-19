# {プロジェクト名}

Vite + Handlebars + SCSS の静的サイト。
リキッドレイアウト（html の font-size を vw 指定）を採用。

## 重要ファイル

- **.page-info/README.md**: 各ページの Figma URL・HTML ファイル名・デザイン画像・環境情報
- **.page-info/designs/**: Figma からエクスポートしたデザイン画像（スラッグ名で命名）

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

共通コンポーネント新規作成時 → 上記テーブルに追記
