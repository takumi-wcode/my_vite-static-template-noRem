---
paths:
  - "src/components/**"
  - "src/assets/styles/components/**"
  - "src/assets/styles/layouts/**"
---

# コンポーネント規約

## 使い分けの原則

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

## 既存コンポーネント一覧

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

**自動更新ルール**: 共通コンポーネント（`c-` / `l-`）を新規作成したら、上の該当テーブルに追記すること。

## アコーディオン（`c-accordion`）

参考: https://www.tak-dcxi.com/article/css-only-details-animation-2025

`<details>` / `<summary>` を使った **CSS-only** 実装。JS 不要。

### HTML構造（固定）

```html
<details class="c-accordion">
  <summary class="c-accordion__summary">見出しテキスト</summary>
  <div class="c-accordion__contents">本文テキスト</div>
</details>
```

### アニメーションの仕組み

- `::details-content` 擬似要素に `display: block grid` + `overflow: hidden` を指定し、`grid-template-rows` を transition させる
  - `overflow: hidden` が無いと `0fr` でも中身が見え続け、開閉に連動しない
  - `:not([open])` → `grid-template-rows: 0fr` / `[open]` → `1fr`
- `transition-duration: 300ms`（`prefers-reduced-motion: no-preference` 時のみ）
- トグルアイコンは `summary::before` / `::after` の2本線。`::after` を `rotate: 90deg` → `[open]` で `0deg`

### 配色・テーマ変数

色や時間はコンポーネント内ローカル変数（`--_` プレフィックス）で管理し、デザイン差分は**変数の上書きだけ**で対応する（構造・アニメーションロジックは変更しない）。
