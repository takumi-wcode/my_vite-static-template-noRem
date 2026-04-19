# 新規プロジェクト開始

このファイルを読んだ AI エージェントは、以下のフローを**自律的に**実行する。
ユーザーに必要な情報を 1 回で質問し、回答を得たら最後まで自動で進める。

---

## Phase 1: 情報収集（ユーザーに質問）

以下を**1 回のメッセージ**でまとめて質問する:

```
プロジェクトを開始します。以下の情報を教えてください:

【必須】
1. プロジェクト名:
2. Figma URL 一覧（ページ名と URL）:
   例:
   - TOP（PC）: https://www.figma.com/design/xxx?node-id=xxx
   - TOP（SP）: https://www.figma.com/design/xxx?node-id=xxx
   - アクセス（PC）: https://www.figma.com/design/xxx?node-id=xxx

3. ローカル開発 URL: http://localhost:5173/

【任意】
4. 本番 URL（あれば）:
5. 特記事項（デザイン上の注意点など）:
```

---

## Phase 2: セットアップ（AI 自動実行）

### 2-1. テンプレートのコピー

```bash
cp -r ~/desk/web-production/ベースファイル/my_vite-static-template/. ~/案件対応/{プロジェクト名}/
```

### 2-2. `.page-info/README.md` を更新

- 環境情報セクション（URL 等）を記入
- 各ページの Figma URL・HTML ファイル名・SCSS ファイル名・デザイン画像パスを記入

### 2-3. `CLAUDE.md` を更新

- `{プロジェクト名}` を置換
- Figma MCP でデザインからフォント・カラー情報を取得し、CSS 変数一覧を更新

### 2-4. 開発環境の確認

```bash
yarn install
yarn dev   # http://localhost:5173/ で起動確認
```

- `vite.config.js` / `package.json` の存在確認
- `src/assets/styles/` のディレクトリ構造を確認

### 2-5. Figma からデザイン画像を取得

- Figma MCP の `get_screenshot` で各ページのデザイン画像を取得
- `.page-info/designs/{スラッグ名}.png` に保存
- 命名規則: `index.png`, `access.png`, `contact.png` 等

---

## Phase 3: 共通コンポーネント構築（AI 自動実行）

全ページのデザインを横断的に確認し、**共通コンポーネントを先に構築する**。

### 3-1. コンポーネント検出

- 全ページの Figma デザインを確認し、再利用可能な UI パーツを洗い出す
- 共通（`c-` / `l-`）/ ページ固有（`p-`）の切り分けを行う
- `CLAUDE.md` の「既存コンポーネント」に一覧を記録

### 3-2. 共通コンポーネントの実装

- header / footer / ボタン / カード等の共通パーツを実装
- Handlebars パーシャル（`src/components/`）+ SCSS（`src/assets/styles/components/`）で作成
- **`index.html` に全コンポーネントをまとめて配置して表示確認**
  - TOP に含まれないコンポーネントがある場合は末尾に仮配置する
- `yarn dev` でブラウザ確認

### 3-3. ユーザー確認を依頼（ここで一度止まる）

```
共通コンポーネントの構築が完了しました。
ブラウザで確認をお願いします:

確認 URL: http://localhost:5173/

作成したコンポーネント:
- p-header（全ページ共通）
- p-footer（全ページ共通）
- ...（作成したコンポーネント一覧）

問題なければ「OK」と返信してください。全ページの構築を開始します。
修正点があれば教えてください。
```

**ユーザーから「OK」が出るまで Phase 4 に進まないこと。**

---

## Phase 4: 全ページ自動構築（ユーザー確認後に実行）

`.page-info/README.md` に登録された全ページを**上から順に**処理する。
各ページの完了後、`.page-info/README.md` のステータスを更新する。

### ページごとの処理サイクル

```
1. Figma MCP でデザイン取得（セクション単位）
2. 共通 Handlebars パーシャルを {{> p-header}} 等で配置
3. ページ固有セクションをコーディング（HTML → SCSS）
4. スクリーンショット比較 → 修正
5. 品質チェック（コーディング規約・BEM・CSS 変数）
6. ステータスを「完了」に更新
```

### 全ページ完了後

- ユーザーに完了報告

---

## トラブルシューティング

### デザイン画像が取得できない

Figma MCP で `get_screenshot` が失敗する場合、ユーザーに手動エクスポートを依頼:

```
以下のページのデザイン画像を Figma からエクスポートして
`.page-info/designs/` に保存してください:
- ファイル名: {スラッグ名}.png
```

### 開発サーバーが起動しない

```bash
yarn install
yarn dev
```

### Figma MCP が接続できない

Figma MCP なしでの実装が必要な場合はユーザーに確認する。
