# デザイン照合チェック（/design-check）

実装完了したページ/セクションを Figma デザインと突合し、**見た目の差異**と**指定ミス（数値・色・書体の相違）**を検出してレポートする。
このコマンドを読んだエージェントは以下を自律実行する。

## 原則

- **検出に徹する。修正はレポート提出後、ユーザーの指示を受けてから**
- 差異は必ず「Figma 値 / 実装値 / 該当箇所」の3点セットで報告する
- Figma データ取得はメインエージェントが直接行う（CLAUDE.md の Figma MCP ルールに従う。サブエージェント委譲禁止）
- 数値比較は **カンプ幅と同じビューポート幅**で行う（この条件なら Figma の px と computed style の px が原則一致する。丸め誤差 ±1px は合格）

## Phase 0: 情報収集（1回のメッセージでまとめて質問）

1. 対象ページ/セクション（複数可）
2. 各対象の Figma URL（ノードID付き。PC / SP 両方）
3. ローカル開発URL
4. カンプ幅（PC / SP。既知なら質問不要。例: PC 1440 / SP 390）

## Phase 1: データ取得

### Figma 側（メインエージェントで実行）

- `get_figma_data` をセクション単位（ノードID指定）で取得（一括取得しない）
- スクリーンショットを取得しディスクに保存（`download_figma_images`）
- 取得 JSON から検証対象の**期待値リスト**を作る:
  - テキスト: font-size / font-weight / line-height / letter-spacing / color / font-family
  - ボックス: padding / gap / border-radius / background / width・height（固定要素のみ）
  - 並び順・要素構成（スクリーンショットの見た目基準。ノード座標は使わない）

### 実装側（**Playwright MCP を使用**。Chrome 拡張（Claude in Chrome）は使わない）

ブラウザ検証は必ず Playwright MCP で行う。Chrome 拡張はビューポート精度が足りず失敗するため使用しない。
Playwright MCP が未導入の場合はブラウザ検証を中断し、ユーザーに導入コマンドを伝える:
`claude mcp add playwright -s user -- npx @playwright/mcp@latest`

手順:

1. `browser_navigate` で対象ページを開く
2. `browser_resize` でビューポートを **PC=カンプ幅 / SP=SPカンプ幅** に設定（例: 1440x900 / 390x844）
3. `browser_evaluate` で対象要素ごとに `getComputedStyle` から上記と同じプロパティを取得（複数要素は1回の evaluate でまとめて取得し JSON で返す）
4. `browser_take_screenshot`（fullPage）で同条件のスクリーンショットを保存

## Phase 2: 突合

### 2-1. 数値・指定ミス検出（機械的比較）

対象要素ごとに期待値と computed 値を突合し、差異を表にする:

| 検証項目 | 判定基準 |
|---------|---------|
| font-size | ±1px 以内で一致 |
| font-weight | 完全一致（Figma の Medium=500 / SemiBold=600 / Bold=700 の対応に注意） |
| line-height | 比率換算で ±0.05 以内 |
| letter-spacing | Figma px → `calc(px / font-size * 1em)` 換算値と一致 |
| color / background | rgb→hex 変換して一致。**さらに SCSS 側が `var(--...)` を使っているか確認（hex 直書きは指定ミスとして ❌）** |
| padding / gap | ±1px 以内 |
| border-radius | 一致 |
| font-family | フォールバック先頭が一致 |

### 2-2. ビジュアル比較（スクリーンショット）

- Figma スクショと実装スクショを PC / SP それぞれ並べて比較
- 確認観点: 要素の並び順・欠落・余白バランス・改行位置・画像のトリミング/アスペクト比・ホバー前の状態
- 差異は座標や範囲を言葉で特定して列挙（「〇〇セクションの見出し下余白が広い」等）。判断に迷うものは ⚠️ として画像添付で報告

### 2-3. 規約違反の同時検出

突合中に見つけた以下も指定ミスとしてレポートに含める:

- 単位規約違反（`.claude/rules/scss.md` の単位ルールに反する書き方）
- 色・フォントの直書き（CSS 変数不使用）
- `position: absolute` の濫用
- letter-spacing の計算式ミス

## Phase 3: レポート出力

プロジェクトルートに `design-check-report.md` を作成:

1. サマリー: セクション別の ❌（要修正）/ ⚠️（要目視判断）件数
2. 数値差異表: セクション / 要素 / プロパティ / Figma 値 / 実装値 / 該当 SCSS（file:line）
3. ビジュアル差異リスト（スクリーンショットのパス付き）
4. 指定ミス・規約違反リスト
5. 修正方針（「修正して」の一言で着手できる粒度で）

レポート提出後、ユーザーの指示があれば ❌ 項目を修正 → **同条件で再検証**して差異が解消したことを確認する。
