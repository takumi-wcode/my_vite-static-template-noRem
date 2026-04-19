#!/usr/bin/env node
// Watch SCSS directories and bump mtime of style.scss on add/remove
// to make Vite re-expand globs without modifying file contents.
// Also automatically adds @use "../global" as *; to new SCSS files.

import { watch } from "chokidar";
import { promises as fs } from "fs";
import { resolve, relative } from "path";

const ROOT = resolve(process.cwd());
const STYLE_ENTRY = resolve(ROOT, "src/assets/styles/style.scss");
const TARGET_DIRS = [
  resolve(ROOT, "src/assets/styles/projects"),
  resolve(ROOT, "src/assets/styles/components"),
  resolve(ROOT, "src/assets/styles/layouts"),
  resolve(ROOT, "src/assets/styles/utilities"),
];

const GLOBAL_IMPORT = '@use "../global" as *;';

async function touchStyle(reason = "") {
  try {
    // Ensure file exists, then update atime/mtime to now
    await fs.access(STYLE_ENTRY);
    const now = new Date();
    await fs.utimes(STYLE_ENTRY, now, now);
    console.log(`[watch-scss] style.scss touched${reason ? ` (${reason})` : ""}`);
  } catch (e) {
    console.error("[watch-scss] Touch failed:", e);
  }
}

async function addGlobalImport(filePath) {
  try {
    // ファイルの内容を読み込む
    const content = await fs.readFile(filePath, "utf8");

    // 既に @use "../global" が含まれているかチェック
    if (content.includes('@use "../global"') || content.includes("@use '../global'")) {
      console.log(`[watch-scss] Global import already exists: ${relative(ROOT, filePath)}`);
      return;
    }

    // ファイルの先頭に @use "../global" as *; を追加
    const newContent = `${GLOBAL_IMPORT}\n${content}`;
    await fs.writeFile(filePath, newContent, "utf8");
    console.log(`[watch-scss] Added global import to: ${relative(ROOT, filePath)}`);
  } catch (e) {
    console.error(`[watch-scss] Failed to add global import to ${relative(ROOT, filePath)}:`, e);
  }
}

async function main() {
  // Initial touch to ensure Vite expands current globs
  await touchStyle("startup");

  const watcher = watch(
    TARGET_DIRS.map(dir => `${dir}/**/*.scss`),
    {
      ignoreInitial: true,
    },
  );

  const onAdd = async path => {
    console.log(`[watch-scss] File added: ${relative(ROOT, path)}`);
    // 新しいファイルに自動で @use "../global" as *; を追加
    await addGlobalImport(path);
    await touchStyle("add");
  };
  const onUnlink = async path => {
    console.log(`[watch-scss] File removed: ${relative(ROOT, path)}`);
    await touchStyle("unlink");
  };

  watcher.on("add", onAdd);
  watcher.on("unlink", onUnlink);
}

main();
