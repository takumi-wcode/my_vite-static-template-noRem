#!/usr/bin/env node

/**
 * 画像自動リネーム＆リサイズスクリプト
 * 
 * Figma MCPでダウンロードしたハッシュ名画像を、
 * ノード名に基づいて自動でリネーム＆2倍リサイズします。
 * 
 * 使用方法:
 *   node coding-md/02-image-export/auto-rename-images.cjs <画像ディレクトリ> [オプション]
 * 
 * オプション:
 *   --mapping <JSONファイル>   MCP取得時の画像マッピング情報（省略時は対話形式）
 *   --resize                   2倍リサイズを実行（デフォルト: 実行しない）
 *   --dry-run                  実際には実行せず、処理内容を表示
 *   --prefix <名前>            ファイル名のプレフィックス（例: fv, hero, member）
 * 
 * 例:
 *   node coding-md/02-image-export/auto-rename-images.cjs src/images/company --resize
 *   node coding-md/02-image-export/auto-rename-images.cjs src/images/about --mapping mapping.json --resize
 */

const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')
const readline = require('readline')

// コマンドライン引数のパース
function parseArgs() {
  const args = process.argv.slice(2)
  const options = {
    directory: null,
    mapping: null,
    resize: false,
    dryRun: false,
    prefix: null
  }

  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      switch (args[i]) {
        case '--mapping':
          options.mapping = args[++i]
          break
        case '--resize':
          options.resize = true
          break
        case '--dry-run':
          options.dryRun = true
          break
        case '--prefix':
          options.prefix = args[++i]
          break
      }
    } else if (!options.directory) {
      options.directory = args[i]
    }
  }

  return options
}

// ハッシュ名ファイルを検出（40文字の16進数）
function findHashFiles(directory) {
  const files = fs.readdirSync(directory)
  const hashPattern = /^[0-9a-f]{40}\.(png|jpg|jpeg|svg|webp)$/i

  return files
    .filter(file => hashPattern.test(file))
    .map(file => ({
      name: file,
      path: path.join(directory, file),
      ext: path.extname(file).toLowerCase()
    }))
}

// 画像の解像度を取得（macOS sips使用）
function getImageDimensions(filePath) {
  try {
    const width = execSync(`sips -g pixelWidth "${filePath}" | grep pixelWidth | awk '{print $2}'`, { encoding: 'utf-8' }).trim()
    const height = execSync(`sips -g pixelHeight "${filePath}" | grep pixelHeight | awk '{print $2}'`, { encoding: 'utf-8' }).trim()
    return { width: parseInt(width), height: parseInt(height) }
  } catch (e) {
    return null
  }
}

// 画像を2倍にリサイズ（macOS sips使用）
function resizeImage2x(filePath, dryRun = false) {
  const dims = getImageDimensions(filePath)
  if (!dims) {
    console.log(`    ⚠️ 解像度取得失敗: ${path.basename(filePath)}`)
    return false
  }

  const newWidth = dims.width * 2
  const newHeight = dims.height * 2

  if (dryRun) {
    console.log(`    [DRY-RUN] リサイズ: ${dims.width}x${dims.height} → ${newWidth}x${newHeight}`)
    return true
  }

  try {
    execSync(`sips -z ${newHeight} ${newWidth} "${filePath}" > /dev/null 2>&1`)
    console.log(`    ✅ リサイズ: ${dims.width}x${dims.height} → ${newWidth}x${newHeight}`)
    return true
  } catch (e) {
    console.log(`    ❌ リサイズ失敗: ${e.message}`)
    return false
  }
}

// PNG→JPG変換（顔写真など用）
function convertToJpg(pngPath, jpgPath, dryRun = false) {
  if (dryRun) {
    console.log(`    [DRY-RUN] PNG→JPG変換: ${path.basename(jpgPath)}`)
    return true
  }

  try {
    execSync(`sips -s format jpeg "${pngPath}" --out "${jpgPath}" > /dev/null 2>&1`)
    return true
  } catch (e) {
    return false
  }
}

// 対話形式でリネーム情報を取得
async function interactiveRename(hashFiles, directory, options) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  })

  const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve))

  console.log('\n📋 ハッシュ名ファイル一覧:')
  hashFiles.forEach((file, index) => {
    const dims = getImageDimensions(file.path)
    const sizeStr = dims ? `${dims.width}x${dims.height}` : '不明'
    console.log(`  ${index + 1}. ${file.name} (${sizeStr})`)
  })

  console.log('\n🖼️  画像を確認するには、Finderで開いてください:')
  console.log(`   open "${directory}"`)

  const renameMap = []
  let counter = 1

  for (const file of hashFiles) {
    console.log(`\n--- ${file.name} ---`)
    
    const action = await question('  アクション (r=リネーム, s=スキップ, d=削除, q=終了): ')
    
    if (action === 'q') break
    if (action === 's') continue
    if (action === 'd') {
      renameMap.push({ ...file, action: 'delete' })
      continue
    }
    
    if (action === 'r') {
      const defaultPrefix = options.prefix || 'img'
      const newName = await question(`  新しいファイル名 (例: ${defaultPrefix}_${String(counter).padStart(2, '0')}): `)
      
      if (newName) {
        // 拡張子の処理
        let finalExt = file.ext
        const wantJpg = await question('  JPGに変換? (y/n, デフォルト: n): ')
        if (wantJpg === 'y' && file.ext === '.png') {
          finalExt = '.jpg'
        }
        
        renameMap.push({
          ...file,
          action: 'rename',
          newName: newName + finalExt,
          convertToJpg: finalExt === '.jpg' && file.ext === '.png'
        })
        counter++
      }
    }
  }

  rl.close()
  return renameMap
}

// マッピングファイルからリネーム情報を取得
function loadMappingFile(mappingPath) {
  try {
    const content = fs.readFileSync(mappingPath, 'utf-8')
    return JSON.parse(content)
  } catch (e) {
    console.error(`❌ マッピングファイル読み込みエラー: ${e.message}`)
    return null
  }
}

// 自動マッピング（MCPレスポンスのassets情報から）
function autoMapFromMcpAssets(assetsInfo, hashFiles) {
  /**
   * MCPの get_design_context レスポンスの assets 部分を解析
   * 形式例:
   * {
   *   "downloadUrls": {
   *     "node_123:456": "https://...",
   *     "hero_image": "https://..."
   *   }
   * }
   */
  const renameMap = []
  
  if (!assetsInfo || !assetsInfo.downloadUrls) {
    return renameMap
  }

  // URLからハッシュを抽出して対応付け
  for (const [nodeName, url] of Object.entries(assetsInfo.downloadUrls)) {
    // URLからファイル名を抽出
    const urlParts = url.split('/')
    const fileName = urlParts[urlParts.length - 1]
    
    // ハッシュファイルと照合
    const matchingFile = hashFiles.find(f => f.name === fileName || url.includes(f.name.split('.')[0]))
    
    if (matchingFile) {
      // ノード名をファイル名に変換（スペースをアンダースコアに、特殊文字を除去）
      const safeName = nodeName
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
      
      renameMap.push({
        ...matchingFile,
        action: 'rename',
        newName: safeName + matchingFile.ext,
        nodeName: nodeName
      })
    }
  }

  return renameMap
}

// リネーム実行
function executeRename(renameMap, directory, options) {
  console.log('\n🔄 リネーム処理を実行中...\n')

  for (const item of renameMap) {
    const oldPath = item.path
    
    if (item.action === 'delete') {
      if (options.dryRun) {
        console.log(`  [DRY-RUN] 削除: ${item.name}`)
      } else {
        fs.unlinkSync(oldPath)
        console.log(`  🗑️  削除: ${item.name}`)
      }
      continue
    }

    if (item.action === 'rename') {
      const newPath = path.join(directory, item.newName)
      
      console.log(`  📝 ${item.name} → ${item.newName}`)
      
      if (!options.dryRun) {
        // JPG変換が必要な場合
        if (item.convertToJpg) {
          convertToJpg(oldPath, newPath, options.dryRun)
          fs.unlinkSync(oldPath) // 元のPNGを削除
        } else {
          fs.renameSync(oldPath, newPath)
        }
        
        // 2倍リサイズ
        if (options.resize && !item.newName.endsWith('.svg')) {
          resizeImage2x(newPath, options.dryRun)
        }
      } else {
        if (item.convertToJpg) {
          console.log(`    [DRY-RUN] PNG→JPG変換`)
        }
        if (options.resize && !item.newName.endsWith('.svg')) {
          console.log(`    [DRY-RUN] 2倍リサイズ実行予定`)
        }
      }
    }
  }
}

// ハッシュファイル一括削除
function cleanupHashFiles(directory, dryRun = false) {
  const hashFiles = findHashFiles(directory)
  
  if (hashFiles.length === 0) {
    console.log('  ✅ 削除対象のハッシュファイルはありません')
    return
  }

  for (const file of hashFiles) {
    if (dryRun) {
      console.log(`  [DRY-RUN] 削除: ${file.name}`)
    } else {
      fs.unlinkSync(file.path)
      console.log(`  🗑️  削除: ${file.name}`)
    }
  }
}

// メイン処理
async function main() {
  const options = parseArgs()

  if (!options.directory) {
    console.log(`
画像自動リネームスクリプト

使用方法:
  node auto-rename-images.cjs <画像ディレクトリ> [オプション]

オプション:
  --mapping <JSONファイル>   MCP取得時の画像マッピング情報
  --resize                   2倍リサイズを実行
  --dry-run                  実際には実行せず、処理内容を表示
  --prefix <名前>            ファイル名のプレフィックス

例:
  node auto-rename-images.cjs src/images/company --resize
  node auto-rename-images.cjs src/images/about --prefix hero --resize --dry-run
    `)
    process.exit(1)
  }

  // ディレクトリ存在確認
  if (!fs.existsSync(options.directory)) {
    console.error(`❌ ディレクトリが存在しません: ${options.directory}`)
    process.exit(1)
  }

  console.log('🖼️  画像自動リネームスクリプト')
  console.log(`   ディレクトリ: ${options.directory}`)
  console.log(`   2倍リサイズ: ${options.resize ? 'ON' : 'OFF'}`)
  console.log(`   DRY-RUN: ${options.dryRun ? 'ON' : 'OFF'}`)

  // ハッシュファイルを検出
  const hashFiles = findHashFiles(options.directory)
  
  if (hashFiles.length === 0) {
    console.log('\n✅ ハッシュ名のファイルはありません（リネーム済みか、画像がない可能性）')
    process.exit(0)
  }

  console.log(`\n📁 ハッシュファイル: ${hashFiles.length}件検出`)

  let renameMap = []

  // マッピングファイルがある場合
  if (options.mapping) {
    const mapping = loadMappingFile(options.mapping)
    if (mapping) {
      renameMap = autoMapFromMcpAssets(mapping, hashFiles)
      console.log(`   マッピングから ${renameMap.length}件の対応を検出`)
    }
  }

  // マッピングがない or 不完全な場合は対話形式
  if (renameMap.length < hashFiles.length) {
    console.log('\n📝 対話形式でリネーム情報を入力してください')
    renameMap = await interactiveRename(hashFiles, options.directory, options)
  }

  // 実行
  if (renameMap.length > 0) {
    executeRename(renameMap, options.directory, options)
  }

  // 残りのハッシュファイルを確認
  const remainingHash = findHashFiles(options.directory)
  if (remainingHash.length > 0) {
    console.log(`\n⚠️ 未処理のハッシュファイルが ${remainingHash.length}件残っています`)
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    })
    
    const answer = await new Promise(resolve => 
      rl.question('すべて削除しますか? (y/n): ', resolve)
    )
    rl.close()
    
    if (answer === 'y') {
      cleanupHashFiles(options.directory, options.dryRun)
    }
  }

  console.log('\n✅ 完了!')
}

main().catch(console.error)
