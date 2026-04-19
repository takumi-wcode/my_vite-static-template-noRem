# コーディング規約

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

## サイズ指定パターン

`html { font-size: 100%; }` のため rem は常に 16px 固定。

### font-size のみ: `rm()`

`rm()` は **font-size にのみ使用**。余白・サイズには使わない。

```scss
font-size: rm(32);   // = 2rem = 32px
```

### サイズ・余白: `vw()` / `vw-sp()` / `cal-clamp()`

font-size 以外のサイズ・余白は流体関数または `px()` を使う。

```scss
padding-block: vw(40);               // PC 流体
gap: vw-sp(16);                      // SP 流体
width: cal-clamp(200, 300);          // 範囲スケール
```

### 流体サイズ: `vw()` / `vw-sp()`

```scss
// PC（1440pxカンプ基準）
font-size: vw(32);

// SP（390pxカンプ基準）
@include mq("sm") {
  font-size: vw-sp(18);
}
```

### 範囲スケール: `cal-clamp()`

```scss
font-size: cal-clamp(18, 32);         // 375〜1440px でスケール
font-size: cal-clamp-pc(24, 40);      // 768〜1440px でスケール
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

## SCSS ルール

### ファイル先頭（必須）

```scss
@use "global" as *;  // 1行目のみ、@import 禁止
```

新規ファイルは対応する `_index.scss` に `@use "ファイル名";` を追加（またはワイルドカード対象ディレクトリに配置）。  
プレフィックス: `p-`（projects）、`c-`（components）、`l-`（layouts）、`u-`（utilities）

### 数値・単位

| 対象 | 正 | 禁止 |
|------|-----|------|
| font-size | `rm()` / `vw()` / `cal-clamp()` | px直書き, rem直書き |
| サイズ・余白・位置 | `vw()` / `vw-sp()` / `cal-clamp()` / `px()` | `rm()`, px直書き, rem直書き |
| letter-spacing | `calc(Figmapx / font-sizepx * 1em)` | `rm()`, rem単位 |

```scss
// font-size（rm() が使える唯一の場所）
font-size: rm(32);

// サイズ・余白（rm() 禁止）
padding-block: vw(40);
width: cal-clamp(200, 400);

// letter-spacing 例（font-size 32px・Figma 6.4px）
letter-spacing: calc(6.4 / 32 * 1em);
```

### BEM

```scss
.p-block__element { }       // __ エレメント
.p-block__element--mod { }  // -- モディファイア
```

### ネスト

各 BEM クラスはトップレベルでフラットに記述。ネストは `&` / 状態クラス内 / `@include mq` のみ許可。

```scss
.p-section__title {
  font-size: rm(32);
  &:hover { opacity: 0.8; }
  @include mq("sm") { font-size: rm(20); }
}
// .p-section__body はフラットに別ブロックで書く
```

### 色・フォント・z-index

```scss
color: var(--color-primary);        // 色は CSS 変数（--color-*）
font-weight: var(--fw-bold);        // フォントウェイトも CSS 変数
transition-duration: var(--duration);
@include layer(header);             // z-index は layer() mixin
```

主な CSS 変数（`src/assets/styles/global/_variables.scss`）:

```scss
--color-white / --color-black / --color-gray
--color-primary / --color-accent / --color-secondary
--color-border-gray / --color-orange
--fw-light / --fw-regular / --fw-medium / --fw-bold
--duration   /* トランジション: 0.3s */
--inner      /* PC inner: min(1080px, 100%) */
--inner-sp   /* SP inner: min(500px, 100%) */
```

## チェックリスト

- [ ] `@use "global" as *;` のみ（`@import` なし）
- [ ] font-size のみ `rm()` を使用。サイズ・余白は `vw()` / `cal-clamp()` 等を使用（px直書き禁止）
- [ ] `letter-spacing` は `calc(〇 / △ * 1em)` のみ
- [ ] BEM（`__` / `--`）を遵守
- [ ] BEM ブロックはフラット、深いネスト禁止
- [ ] メディアクエリはブロック末尾に `@include mq("sm")` 等
- [ ] 色・フォントは `var(--...)`、z-index は `@include layer()`
- [ ] 新規ファイルを対応 `_index.scss` またはワイルドカード対象ディレクトリに追加済み
