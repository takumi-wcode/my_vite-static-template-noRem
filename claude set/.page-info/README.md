# ページ一覧

## 環境情報

| 項目 | 値 |
|------|-----|
| ローカルURL | <!-- http://localhost:3000/ --> |
| WP管理画面 | <!-- http://localhost:3000/wp-admin/ --> |
| ユーザー名 | <!-- admin --> |
| パスワード | <!-- password --> |
| 本番URL | <!-- https://example.com/ --> |

> **AI向け**: 上記が未記入のままPlaywright操作が必要になった場合、**ユーザーに質問して記入すること**。

---

## 使い方
このフォルダにFigma URLとデザイン画像を記録しておくと、MCPで一括コーディング＆差分比較ができます。

例: 「TOPページをコーディングして」「アクセスページの差分を比較して」

### デザイン画像の保存場所
`designs/` フォルダに保存してください。ファイル名はスラッグ名で統一。

### 差分比較コマンド
```bash
node .coding-md/05-screenshot-comparison/compare-screenshots.cjs \
  .coding-md/screenshots/実装.png \
  .page-info/designs/デザイン.png \
  --report
```

---

## TOP（トップページ）
- **テンプレート**: `front-page.php`
- **SCSS**: `src/sass/page/_top.scss`
- **デザイン画像**: `designs/front-page.png`
- **PC**: <!-- Figma URL -->
- **SP**: <!-- Figma URL（あれば） -->
- **状態**: ⬜ 未着手

---

## {ページ名}
- **テンプレート**: `page-{slug}.php`
- **SCSS**: `src/sass/page/_{slug}.scss`
- **デザイン画像**: `designs/{slug}.png`
- **PC**: <!-- Figma URL -->
- **状態**: ⬜ 未着手

---

<!-- 以下、ページを追加 -->

---

## 凡例
- ✅ 完了
- 🟡 作成中
- ⬜ 未着手

## 画像ファイル命名規則
- 基本: `{スラッグ名}.png` (例: `access.png`)
- フォーム: `{スラッグ名}_{状態}.png` (例: `contact_input.png`, `contact_confirm.png`, `contact_complete.png`)
