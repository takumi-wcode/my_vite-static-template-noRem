#!/usr/bin/env node
// デザインカンプと実装スクリーンショットを重ね合わせ、位置ずれを px で検出する（Perfect Pixel 相当）
//
// 使い方:
//   yarn design:overlay <カンプ画像> <実装スクショ> --width 1440 [--name top-mv] [--out .design-check]
//
// 出力:
//   {name}-overlay.png … カンプを 50% 透過で重ねた画像
//   {name}-diff.png    … 差の絶対値（黒 = 一致）
//   標準出力           … 縦方向の帯ごとのずれ（+ は実装が下 / 右）

import { mkdir } from "fs/promises";
import path from "path";
import { parseArgs } from "util";
import sharp from "sharp";

const BAND = 80; // 1帯の高さ
const RANGE_Y = 60; // 直前の帯のずれを中心に探す縦の範囲
const RANGE_X = 30; // 横の探索範囲
const MIN_INK = 0.3; // 背景との平均差がこれ未満の帯は無地とみなして判定しない
const MAX_ERROR = 0.6; // 位置を合わせても残る差の割合（1 = 何も重なっていない）がこれを超える帯は判定しない

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    width: { type: "string" },
    name: { type: "string" },
    out: { type: "string", default: ".design-check" },
  },
});
const [designPath, actualPath] = positionals;
const width = Number(values.width);

if (!designPath || !actualPath || !Number.isInteger(width) || width <= 0) {
  console.error("使い方: yarn design:overlay <カンプ画像> <実装スクショ> --width <カンプ幅px> [--name 名前] [--out 出力先]");
  process.exit(1);
}

// 2倍書き出し等を吸収するため、どちらもカンプ幅に揃える
const load = file => sharp(file).flatten({ background: "#fff" }).toColourspace("srgb").resize({ width }).png().toBuffer();
const gray = async (buffer, blur) => {
  const image = sharp(buffer).greyscale();
  const { data, info } = await (blur ? image.blur(blur) : image).raw().toBuffer({ resolveWithObject: true });
  return { data, height: info.height, channels: info.channels };
};

const [designPng, actualPng] = await Promise.all([load(designPath), load(actualPath)]);
// 粗い探索はぼかした画像で行い、細い文字でも数 px 飛ばしで位置を見つけられるようにする
const [design, actual, designBlur, actualBlur] = await Promise.all([gray(designPng), gray(actualPng), gray(designPng, 2), gray(actualPng, 2)]);

// 帯 [top, bottom) を (dx, dy) ずらしたときの平均差。範囲外は比較しない
function bandError(from, to, top, bottom, dx, dy, stepX, stepY) {
  let sum = 0;
  let count = 0;
  for (let y = top; y < bottom; y += stepY) {
    const ay = y + dy;
    if (ay < 0 || ay >= to.height) continue;
    for (let x = Math.max(0, -dx); x < Math.min(width, width - dx); x += stepX) {
      sum += Math.abs(from.data[(y * width + x) * from.channels] - to.data[(ay * width + x + dx) * to.channels]);
      count++;
    }
  }
  const expected = Math.ceil((bottom - top) / stepY) * Math.ceil((width - Math.abs(dx)) / stepX);
  return count < expected * 0.5 ? Infinity : sum / count;
}

// 背景（最頻値）との平均差。文字や図形の量の目安
function ink(top, bottom) {
  const histogram = new Array(256).fill(0);
  let total = 0;
  for (let i = top * width; i < bottom * width; i++) {
    histogram[design.data[i * design.channels]]++;
    total++;
  }
  const background = histogram.indexOf(Math.max(...histogram));
  return histogram.reduce((sum, count, v) => sum + count * Math.abs(v - background), 0) / total;
}

// 縦横を同時に探す。同程度の候補が並ぶときは、直前の帯に近いずれを優先する
function search(center, range, step, weight, errorAt) {
  let best = { dx: center.dx, dy: center.dy, score: Infinity, error: Infinity };
  for (let dy = center.dy - range.y; dy <= center.dy + range.y; dy += step.y) {
    for (let dx = center.dx - range.x; dx <= center.dx + range.x; dx += step.x) {
      const error = errorAt(dx, dy);
      const score = error + (Math.abs(dy - previousY) + Math.abs(dx)) * weight;
      if (score < best.score) best = { dx, dy, score, error };
    }
  }
  return best;
}

const rows = [];
let previousY = 0;
for (let top = 0; top < design.height; top += BAND) {
  const bottom = Math.min(top + BAND, design.height);
  const range = `${top}-${bottom}`;
  const amount = ink(top, bottom);
  if (amount < MIN_INK) {
    rows.push({ range, note: "無地" });
    continue;
  }
  const weight = amount * 0.0005;
  const rough = search({ dx: 0, dy: previousY }, { x: RANGE_X, y: RANGE_Y }, { x: 3, y: 2 }, weight, (x, y) =>
    bandError(designBlur, actualBlur, top, bottom, x, y, 4, 2),
  );
  const { dx, dy, error } = search(rough, { x: 3, y: 3 }, { x: 1, y: 1 }, weight, (x, y) => bandError(design, actual, top, bottom, x, y, 1, 1));
  if (error > amount * MAX_ERROR) {
    rows.push({ range, note: "対応箇所を特定できず（内容の違い・欠落の可能性。画像で確認）" });
    continue;
  }
  rows.push({ range, dx, dy, step: dy - previousY });
  previousY = dy;
}

// 重ね合わせ画像と差分画像（高さは長い方に合わせる）
const height = Math.max(design.height, actual.height);
const canvas = buffer =>
  sharp({ create: { width, height, channels: 3, background: "#fff" } })
    .composite([{ input: buffer, left: 0, top: 0 }])
    .png()
    .toBuffer();
const [designCanvas, actualCanvas] = await Promise.all([canvas(designPng), canvas(actualPng)]);
const translucent = await sharp(designCanvas).removeAlpha().ensureAlpha(0.5).png().toBuffer();
const name = values.name ?? path.parse(actualPath).name;
await mkdir(values.out, { recursive: true });
const overlayFile = path.join(values.out, `${name}-overlay.png`);
const diffFile = path.join(values.out, `${name}-diff.png`);
await sharp(actualCanvas)
  .composite([{ input: translucent }])
  .toFile(overlayFile);
await sharp(actualCanvas)
  .composite([{ input: designCanvas, blend: "difference" }])
  .removeAlpha()
  .toFile(diffFile);

const signed = n => (n > 0 ? `+${n}` : String(n));
console.log(`カンプ ${width}x${design.height} / 実装 ${width}x${actual.height}（高さの差 ${signed(actual.height - design.height)}px）`);
console.log("カンプのy範囲 | 縦ずれ | 直前の帯からの増分 | 横ずれ");
for (const { range, dx, dy, step, note } of rows) {
  console.log(note ? `${range} | ${note}` : `${range} | ${signed(dy)} | ${signed(step)} | ${signed(dx)}`);
}
console.log(`重ね合わせ: ${overlayFile}\n差分: ${diffFile}`);
