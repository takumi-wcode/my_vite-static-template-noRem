---
paths:
  - "src/**/*.scss"
---

# SCSS 規約（静的サイト・noRem 版）

**このテンプレートは `html { font-size: 100%; }` 固定（rem は常に 16px）。`rm()` は font-size 専用で、サイズ・余白は `vw()` / `vw-sp()` / `cal-clamp()` の流体関数で書く。** リキッド版テンプレートとは単位ルールが異なるので混同しないこと。

## カンプ・基準値

| 項目 | 値 | 変数 |
|------|-----|------|
| PC カンプ幅 | 1440px | `$pc-camp` |
| SP カンプ幅 | 390px | `$sp-camp` |
| PC ブレークポイント境界 | 768px | `$breakpoint` |
| PC inner 幅 | 1000px | `$pc-inner` |
| SP inner 幅 | 500px | `$sp-inner` |

## 関数（`src/assets/styles/global/_functions.scss`）

| 関数 | 定義 | 用途 |
|------|------|------|
| `rm($arg)` | `calc($arg / 16 * 1rem)` | **font-size のみ** |
| `vw($arg)` | `calc($arg / $pc-camp * 100vw)` | 1440px基準の直接vw（PC流体） |
| `vw-sp($arg)` | `calc($arg / $sp-camp * 100vw)` | 390px基準の直接vw（SP流体） |
| `px($arg)` | `calc($arg * 1px)` | px値をそのまま |
| `cal-clamp($min, $max)` | clamp() 自動生成（375〜1440px） | 全画面スケール |
| `cal-clamp-pc($min, $max)` | clamp() 自動生成（768〜1440px） | PC幅スケール |

## 数値・単位

| 対象 | 正 | 禁止 |
|------|-----|------|
| font-size | `rm()` / `vw()` / `cal-clamp()` | px直書き, rem直書き |
| サイズ・余白・位置 | `vw()` / `vw-sp()` / `cal-clamp()` / `px()` | `rm()`, px直書き, rem直書き |
| letter-spacing | `calc(Figmapx / font-sizepx * 1em)` | `rm()`, rem単位 |

```scss
// font-size（rm() が使える唯一の場所）
font-size: rm(32);

// 流体 font-size
font-size: vw(32);              // PC（1440pxカンプ基準）
font-size: cal-clamp(18, 32);   // 375〜1440px でスケール
font-size: cal-clamp-pc(24, 40); // 768〜1440px でスケール

// サイズ・余白（rm() 禁止）
padding-block: vw(40);
row-gap: vw-sp(16);             // SP 流体（390pxカンプ基準）
width: cal-clamp(200, 400);

// letter-spacing（font-size 32px・Figma 6.4px）
letter-spacing: calc(6.4 / 32 * 1em);
```

## ブレークポイント（PCファースト・max-width）

| キー | 条件 | 主な用途 |
|------|------|---------|
| `"sm"` | max-width: 767px | SP（メイン分岐） |
| `"xs"` | max-width: 500px | 小SP |
| `"xxs"` | max-width: 400px | 極小SP |
| `"md"` | max-width: 900px | タブレット |
| `"lg"` | max-width: 1023px | 中間 |
| `"xl"` | max-width: 1100px | 広め中間 |
| `"xxl"` | max-width: 1200px | 大きめ中間 |

```scss
.p-section__title {
  font-size: rm(32);        // font-size は rm() 可
  padding-block: vw(40);    // 余白は vw() 等（rm() 禁止）

  @include mq("sm") {
    font-size: rm(20);
    padding-block: vw-sp(24);
  }
}
```

メディアクエリは `@include mq("sm")` 等を各クラスブロックの**末尾**に記述する。

## ファイル

- 先頭は `@use "../global" as *;` の1行のみ（`@import` 禁止）
- 新規ファイルは `layouts` / `components` / `projects` / `utilities` に置けば `style.scss` の glob で自動読み込みされる（`_index.scss` への追記が要るのは `global` / `foundation` のみ）
- プレフィックス: `p-`（projects）/ `c-`（components）/ `l-`（layouts）/ `u-`（utilities）

## BEM・命名

```scss
.p-block__element { }       // __ エレメント
.p-block__element--mod { }  // -- モディファイア
```

## ネスト

各 BEM クラスは**トップレベルにフラット**で記述する。ネストすると grep で追えず保守性が落ちるため。
許可されるネストは、疑似要素・疑似クラス / `&.block--modifier` / 状態クラス（`&.is-○○`）/ `@include mq` のみ。3段以上のネスト禁止。

```scss
.p-section__title {
  font-size: rm(32);
  &:hover { opacity: 0.8; }
  @include mq("sm") { font-size: rm(20); }
}

// .p-section__body はフラットに別ブロックで書く
```

## 色・フォント・z-index

```scss
color: var(--color-primary);        // 色は CSS 変数（--color-*）
font-weight: var(--fw-bold);        // フォントウェイトも CSS 変数
transition-duration: var(--duration);
@include layer(header);             // z-index は layer() mixin
```

CSS 変数一覧（`src/assets/styles/global/_variables.scss`）:

| 変数 | 値 |
|------|-----|
| `--color-white` / `--color-black` | #fff / #000 |
| `--color-gray` / `--color-border-gray` | #f0f0f0 / #aaaaaf |
| `--color-accent` / `--color-primary` | #408f95 / #234f5e |
| `--color-secondary` / `--color-orange` | #00f / #de8430 |
| `--fw-light` / `--fw-regular` / `--fw-medium` / `--fw-bold` | 300 / 400 / 500 / 700 |
| `--inner` / `--inner-sp` | min(1080px, 100%) / min(500px, 100%) |
| `--padding-inner` | 20px |
| `--duration` | 0.3s |

## その他のルール

- `gap` shorthand 禁止。`row-gap` / `column-gap` に分けて書く
- `padding: 0` / `margin: 0` / `list-style: none` 等はリセットCSS済みのため書かない。冗長・重複プロパティも書かない
- `position: absolute` は原則禁止。Flexbox / Grid で実装
- プロパティ順は Stylelint に任せる（`yarn stylelint --fix`）

## 実装後チェックリスト

- [ ] `@use "../global" as *;` のみ（`@import` なし）
- [ ] font-size のみ `rm()`。サイズ・余白は `vw()` / `vw-sp()` / `cal-clamp()` 等（px直書き禁止）
- [ ] `letter-spacing` は `calc(〇 / △ * 1em)` のみ
- [ ] `gap` は `row-gap` / `column-gap` に分けて記述
- [ ] BEM ブロックはトップレベルにフラット、`&__` / `&--` ネストなし
- [ ] メディアクエリは各ブロック末尾に `@include mq("sm")` 等
- [ ] 色・フォントは `var(--...)`、z-index は `@include layer()`
- [ ] 新規ファイルを glob 対象ディレクトリに配置済み
