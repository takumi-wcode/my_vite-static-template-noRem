# CLAUDE.md

Vite + Handlebars + SCSS の静的サイト開発テンプレート（**noRem 版**: `html { font-size: 100%; }` 固定。`rm()` は font-size 専用、流体サイズは `vw()` / `vw-sp()` / `cal-clamp()` で直接指定）。

## 規約ファイルの構成

詳細なコーディング規約は `.claude/rules/` に分割してあり、対象ファイルを扱うと自動でコンテキストに読み込まれる。

| ファイル | 内容 | ロード条件 |
| --- | --- | --- |
| `rules/scss.md` | SCSS規約（単位・vw/cal-clamp・BEM・ネスト・mq・CSS変数） | `src/**/*.scss` を扱うとき |
| `rules/html.md` | HTML/Handlebars規約（セマンティック・alt・パーシャル） | `src/**/*.html` を扱うとき |
| `rules/components.md` | 共通/固有クラスの使い分け・既存一覧・c-accordion | components / layouts 配下を扱うとき |
| `rules/git.md` | コミットメッセージ規約（日本語） | 常時 |

規約の重複記述をこのファイルに追加しないこと（矛盾の温床になる）。規約変更は rules/ 側を編集する。

## プロジェクト開始

新規プロジェクトの立ち上げは `/start-project` を実行（`.claude/commands/start-project.md` のフローを自律実行）。

## コマンド

```bash
yarn dev          # 開発サーバー起動（SCSS watch + Vite）
yarn build        # プロダクションビルド（納品時のみ。実装後に勝手に実行しない）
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
│   │   ├── global/          # 変数・関数・mixin（@use "../global" as *; で参照）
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

セクション/ページの実装完了時は `/design-check` を実行し、Figma との数値・ビジュアル差異と指定ミスを検証する。

要素の並び順・位置は Figma のノード座標ではなく**スクリーンショットの見た目**を基準にする。

## XD 実装フロー

デザインが XD の書き出しデータ（JSON + PNG のフォルダ）で渡された場合は `/xd-code` を実行する。コードの規約は Figma のときと同じ `.claude/rules/` を使う。

## Figma MCP ルール

**Figma のデータ取得は必ずメインエージェント（このチャット）で直接行うこと。**

- `get_figma_data` 等の Figma MCP ツールを `Agent` ツール（サブエージェント）に委譲しない（MCP はメインのみ接続。サブエージェントから呼ぶと REST フォールバックになり精度が落ちる）
- 取得後のデータをサブエージェントに渡して処理させるのは OK
- Figma の生 JSON は要約せずそのまま渡す（要約すると実装精度が落ちる）
- データ取得はセクション単位（ノードID指定）で行い、一度に全取得しない

### サブエージェントの使い分け

実装（コード生成）は、Figma のスクリーンショットと規約を把握しているメインエージェントが直接行う。サブエージェントは、独立して並行できるまとまった作業（多数のファイルにまたがる既存コード調査など）に限って使い、数回の検索や読み取りで済む調査は直接行う。

## 開発環境

- SCSS・JS 編集後の**ビルドは不要**（開発サーバーが即時反映）
- プロパティ順の整形は `yarn stylelint --fix`

## 実装チェック

実装後の品質チェックは `/site-check` を実行（チェックシートのエンジニア項目を自動検証し `site-check-report.md` を出力）。
