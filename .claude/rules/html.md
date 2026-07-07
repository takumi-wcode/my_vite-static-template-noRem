---
paths:
  - "src/**/*.html"
---

# HTML / Handlebars 規約

- セマンティックタグを使う（`<section>`, `<article>`, `<nav>`, `<time>` など）
- リンクは必ず `<a>` タグ（`<div>` + JS でリンクを実装しない）
- `alt` 属性は画像の内容を具体的に記述（装飾画像は `alt=""`）
- クラス名は BEM 記法（`__` エレメント / `--` モディファイア）+ プレフィックス（`p-` / `c-` / `l-` / `u-`）
- 画像は `width` / `height` 属性を必ず指定し、ファーストビュー以外は `loading="lazy" decoding="async"`
- 共通パーツ（head / header / footer / mv 等）は `src/components/` の Handlebars パーシャルを使う。新規ページに直書きしない
- ページのメタ情報は `src/data/meta.json` に追加する
