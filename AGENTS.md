# p2rdj-offline プロジェクトルール

このファイルは、`p2rdj-offline` リポジトリにおける作業ルールおよび定型処理の仕様を定義するものです。  
今後新しい処理や運用ルールを追加する場合は、このファイルの該当セクションへ追記してください。

---

## 1. 参照ファイル・基本方針

- **ファイル分類**: [`classification-index.md`](./classification-index.md)
  - セクション 1〜3（データ塊JS、静的HTML、ビルドメタデータ・レポート）は原則として自動生成物として扱い、可読性整形や不要な改変を行わない。
  - セクション 4（動作・見た目を規定するコード本体）を整理・修正の主対象とする。
- **コーディング規約**: [`.editorconfig`](./.editorconfig)（Google HTML/CSS/JS Style Guide 準拠：UTF-8 / LF / 2スペースインデント / 末尾空白削除 / 最終行改行）
- **変更時の検証**:
  - JavaScript を変更した場合は `node --check` で構文を確認し、可能な範囲で動作等価性を検証する。
  - 既存の振る舞いや表示を変えないリファクタリングでは、変更範囲をセクション 4 に限定する。
- **Git 運用**: 意図しないバイナリや一時生成物をコミットしない。

---

## 2. 定型処理の定義

### 2-1. ZIPエクスポート（配布用書庫化）

`site-public/` を配布可能な ZIP アーカイブとして出力する処理。  
**※ 実行指示があるまで勝手に書庫化は行わない。**

#### 対象と除外
- **含めるもの**（ZIPルート直下に直接配置する。外側の `p2rdj-offline/` フォルダは作らない）:
  - `site-public/` 配下の配布ファイル一式
  - `AGENTS.md`（エージェント向けプロジェクトルール）
  - `classification-index.md`（ファイル分類インデックス）
  - `.editorconfig`（コーディング規約・自動整形保護ルール）
  - ※ 上記3ファイルを含めることで、受け取り側が展開したフォルダを Muse 等のエージェントで開いた際にルールと分類をそのまま読み込める。
- **除外するもの**:
  - `.git/`（Git履歴・内部データ）
  - `dist/`（出力先ディレクトリ）
  - 既存の `*.zip`
  - ※ ビルドメタデータ・レポート（`site-public/manifest.json`、`site-public/english-name-unknown.md`）の同梱可否は、エクスポート実行時にユーザー指定があればそちらを優先する（指定がなければ `site-public/` 配下としてそのまま含める）。

#### 出力先・命名規則
- **出力先**: `dist/`（リポジトリ直下に作成。Git管理外を想定）
  - 別の出力先が指定された場合はそちらを優先する。
- **ファイル名**: `p2rdj-offline-<YYYY-MM-DD>.zip`
  - 同日に再出力して上書きを避けたい場合は `p2rdj-offline-<YYYY-MM-DD>-<HHmm>.zip` を使用する。

#### 実行前チェック
1. `git status` を確認し、未コミット変更がある場合は「そのまま含めるか／先にコミットするか」をユーザーに確認する。
2. 同名の出力ファイルが既に存在する場合は、上書きするか別名にするか確認する。
3. `site-public/index.html`、`AGENTS.md`、`classification-index.md`、`.editorconfig` が存在することを確認する。

#### 実行コマンド例（Windows PowerShell 5.1）
```powershell
$repoRoot = (Get-Location).Path
$distDir = Join-Path $repoRoot 'dist'
$stamp = Get-Date -Format 'yyyy-MM-dd'
$zipPath = Join-Path $distDir "p2rdj-offline-$stamp.zip"

New-Item -ItemType Directory -Force -Path $distDir | Out-Null

# 既存ファイルがある場合は実行前に確認すること
if (Test-Path $zipPath) {
  throw "Output already exists: $zipPath"
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  # ルート直下のルール・設定ファイルを追加
  foreach ($metaFile in @('AGENTS.md', 'classification-index.md', '.editorconfig')) {
    $fullPath = Join-Path $repoRoot $metaFile
    if (Test-Path $fullPath) {
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $zip,
        $fullPath,
        $metaFile,
        [System.IO.Compression.CompressionLevel]::Optimal
      ) | Out-Null
    }
  }

  # site-public/ 配下の全ファイルを追加
  $siteDir = Join-Path $repoRoot 'site-public'
  Get-ChildItem -Path $siteDir -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($repoRoot.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip,
      $_.FullName,
      $rel,
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $zip.Dispose()
}
```

#### 実行後チェック
1. ZIPファイルが生成され、サイズが 0 でないことを確認する。
2. エントリ数と必須・除外パスを確認する。
   ```powershell
   Add-Type -AssemblyName System.IO.Compression.FileSystem
   $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
   try {
     $entries = $zip.Entries | Select-Object -ExpandProperty FullName
     Write-Output "Entry count: $($entries.Count)"
     foreach ($req in @('AGENTS.md', 'classification-index.md', '.editorconfig', 'site-public/index.html')) {
       Write-Output "Has ${req}: $($entries -contains $req)"
     }
     Write-Output "Excluded check (should be 0): $(($entries | Where-Object { $_ -match '^(\.git|dist)|\.zip$' }).Count)"
   } finally {
     $zip.Dispose()
   }
   ```
3. 完了後、出力パス・ファイルサイズ・収録件数を報告する。

---

### 2-2. ビルド番号（`ビルド`）の更新

`site-public/license.html` に記載しているリヴィジョン番号（`ビルド:`）の管理ルール。  
「版: `p2rdj-offline-<YYYY-MM-DD>`」（元データ取得・生成基準日）とは異なり、`ビルド` はオフライン版側のコード修正・調整・配布更新などに応じて変化する。

#### 対象と形式
- **対象箇所**: `site-public/license.html` の `<li>版: ...</li>` の 1 行上
- **形式**: `<li>ビルド: YYYY.MM.DD.NNN</li>`（例: `2026.12.26.001`）
  - `YYYY.MM.DD`: 更新日
  - `NNN`: 同日内の 3 桁ゼロ埋め連番（その日最初の更新は `001`、同日内の再更新は `+1` して `002`, `003` ...）
- **注意点**: `版:` やフッターの `データ取得日:`・`版:` は元データ基準情報のため、明示的な指示がない限り変更しない。

#### 実行前チェック
1. 現在の `site-public/license.html` の `ビルド:` 値と本日の日付を確認する。
2. 更新の指示がある場合、または配布・ZIPエクスポート時に更新が必要かユーザーに確認してから番号を決める（未指示のまま勝手にインクリメントしない）。

#### 更新手順
1. 本日の日付が現行 `ビルド` の日付より新しければ `YYYY.MM.DD.001`、同日なら末尾 3 桁を `+1` した値へ `site-public/license.html` の `<li>ビルド: ...</li>` を更新する。
2. ユーザーから具体的な番号が指定された場合はそちらを優先する。

#### 実行後チェック
1. `site-public/license.html` の `<li>ビルド: ...</li>` が `<li>版: ...</li>` の 1 行上にあり、形式（`YYYY.MM.DD.NNN`）が正しいことを確認する。
2. 変更後、旧番号 → 新番号を報告する。

---

## 3. 今後のルール・処理追加テンプレート

新しい処理を追加するときは、セクション 2 の下に以下の見出し構造で追記する。

```markdown
### 2-X. <処理名>

<処理の概要と前提条件>

#### 対象と除外
- ...

#### 実行前チェック
- ...

#### 実行コマンド / 手順
- ...

#### 実行後チェック
- ...
```
