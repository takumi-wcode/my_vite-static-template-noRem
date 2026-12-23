#!/usr/bin/env node
// XD プラグイン「XDcode」の書き出し（export_0001.json + PNG）を、実装に使う値へ換算して一覧表示する
//
// 使い方:
//   yarn xd:outline <書き出しフォルダ>                      … アートボードと対応 PNG の一覧
//   yarn xd:outline <export_0001.json> --board 1            … 1つ目のアートボードの中身
//     --y 0-900   … アートボード上端からの y 範囲に重なる要素だけ表示（セクション単位の確認用）
//     --depth 3   … 表示する階層の深さ
//
// 座標はアートボード左上を 0,0 とした px。行の並びは XD の重なり順（背面 → 前面）で、見た目の順ではない

import { readFile, readdir, stat } from "fs/promises";
import path from "path";
import { parseArgs } from "util";

const usage = message => {
  console.error(`${message}\n使い方: yarn xd:outline <書き出しフォルダ | export_XXXX.json> [--board 番号] [--y 開始-終了] [--depth 階層]`);
  process.exit(1);
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { board: { type: "string" }, y: { type: "string" }, depth: { type: "string" } },
});
const target = positionals[0];
if (!target) usage("書き出しフォルダか JSON を指定してください");
const info = await stat(target).catch(() => usage(`見つかりません: ${target}`));

const round = n => Math.round(n * 100) / 100;
const folder = info.isDirectory() ? target : path.dirname(target);
const entries = await readdir(folder);
const jsonFiles = info.isDirectory() ? entries.filter(f => /^export_\d+\.json$/.test(f)).sort() : [path.basename(target)];
if (!jsonFiles.length) usage(`export_XXXX.json がありません: ${folder}`);

const loadBoards = async file => {
  const { artboards } = JSON.parse(await readFile(path.join(folder, file), "utf8"));
  if (!Array.isArray(artboards)) usage(`XDcode の書き出し形式ではありません: ${file}`);
  return artboards;
};

// PNG 名の日本語は _ に潰れるため、名前ではなく「バッチ番号_連番」で対応づける
const findPng = (file, index) => {
  const batch = file.match(/^export_(\d+)\.json$/)?.[1];
  const prefix = `${batch}_${String(index + 1).padStart(3, "0")}_`;
  return entries.find(f => f.startsWith(prefix) && f.endsWith(".png")) ?? "PNG なし";
};

const size = ({ width, height }) => `${round(width)}x${round(height)}`;

// XD の色のアルファは 0〜255
function color(fill) {
  if (!fill) return "";
  if (fill.type === "image") return "画像";
  if (fill.stops) return `${fill.type}(${fill.stops.map(s => `${color(s.color)} ${round(s.offset * 100)}%`).join(", ")})`;
  if (!fill.hex) return fill.type;
  const alpha = Number(fill.rgba.match(/([\d.]+)\)$/)[1]);
  const opacity = alpha > 1 ? alpha / 255 : alpha;
  return opacity === 1 ? fill.hex : `${fill.hex} / 不透明度 ${round(opacity)}`;
}

function describe({ style = {} }) {
  const parts = [];
  const add = (label, value) => value !== undefined && value !== "" && parts.push(`${label}: ${value}`);
  if (style.fontSize) {
    add("font", [style.fontFamily, style.fontStyle, style.fontWeight].filter(Boolean).join(" "));
    add("size", round(style.fontSize));
    // 行送り 0 は XD の「自動」
    add("line-height", style.lineHeight ? `${round(style.lineHeight)} / ${round(style.fontSize)}` : "自動");
    if (style.letterSpacing) add("letter-spacing", `calc(${round(style.letterSpacing)} / 1000 * 1em)`);
    add("align", style.textAlign);
  }
  add("fill", color(style.fill));
  if (style.stroke) add("stroke", `${style.stroke.width ?? 0}px ${color(style.stroke.color)}`);
  const radii = style.cornerRadii && Object.values(style.cornerRadii).map(round);
  if (radii) add("radius", new Set(radii).size === 1 ? radii[0] : radii.join(" "));
  else add("radius", style.borderRadius);
  for (const s of style.shadow ?? []) add("shadow", `${s.x} ${s.y} ${s.blur} ${color(s.color)}`);
  if (style.blur) add("blur", `${style.blur.type ?? ""} ${style.blur.radius ?? ""}`.trim());
  add("opacity", style.opacity);
  return parts.join(" | ");
}

if (!values.board) {
  for (const file of jsonFiles) {
    (await loadBoards(file)).forEach((board, i) => {
      console.log(`${file} --board ${i + 1} | ${board.type} | ${board.name} | ${size(board.bounds)} | ${findPng(file, i)}`);
    });
  }
  process.exit(0);
}

if (info.isDirectory()) usage("--board は JSON ファイルを指定して使います");
const index = Number(values.board) - 1;
const board = (await loadBoards(jsonFiles[0]))[index];
if (!board) usage(`--board ${values.board} はありません`);
const maxDepth = values.depth === undefined ? Infinity : Number(values.depth);
const [from, to] = values.y === undefined ? [-Infinity, Infinity] : values.y.split("-").map(Number);
if (Number.isNaN(maxDepth) || !(from < to)) usage("--depth は数値、--y は 0-900 の形で指定してください");

function print(node, depth) {
  const { bounds } = node;
  const x = round(bounds.x - board.bounds.x);
  const y = round(bounds.y - board.bounds.y);
  if (y > to || y + bounds.height < from) return;
  const text = node.text === undefined ? "" : ` ${JSON.stringify(node.text)}`;
  const detail = describe(node);
  console.log(`${"  ".repeat(depth)}[${node.type}] ${node.name}${text} | x${x} y${y} ${size(bounds)}${detail && ` | ${detail}`}`);
  if (!node.children?.length) return;
  if (depth >= maxDepth) console.log(`${"  ".repeat(depth + 1)}…（子 ${node.children.length} 件を省略）`);
  else node.children.forEach(child => print(child, depth + 1));
}

console.log(`PNG: ${findPng(jsonFiles[0], index)}`);
print(board, 0);
