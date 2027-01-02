# p2rdj-offline プロジェクトルール

このファイルは、`p2rdj-offline` リポジトリにおける作業ルールおよび定型処理の仕様を定義するものです。  
今後新しい処理や運用ルールを追加する場合は、このファイルの該当セクションへ追記してください。

---

## 1. 参照ファイル・基本方針

- **ファイル分類**: [`classification-index.md`](./classification-index.md)
  - セクション 1〜3（データ塊JS、静的HTML、ビルドメタデータ・レポート）は原則として自動生成物として扱い、可読性整形や不要な改変を行わない。
  - セクション 4（動作・見た目を規定するコード本体）を整理・修正の主対象とする。
- **コーディング規約**: [`.editorconfig`](./.editorconfig)（Google HTML/CSS/JS Style Guide 準拠：UTF-8 / LF / 2スペースインデント / 末尾空白削除 / 最終行改行）
- **コメント方針**:
  - コード内のコメントは最小限にとどめ、コードを読めば分かる説明・変更経緯・Issue 番号（`Issue #XX` 等）は書かない。
  - 残すのは「なぜそう書いているか」がコードから読み取りにくい制約・副作用・互換対応のみ（原則 1 行）。
- **変更時の検証**:
  - JavaScript を変更した場合は `node --check` で構文を確認し、可能な範囲で動作等価性を検証する。
  - 既存の振る舞いや表示を変えないリファクタリングでは、変更範囲をセクション 4 に限定する。
- **Git 運用・コントリビューション規約**: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
  - ブランチ命名規則（`fix/`・`data/<内容>-<YYYYMMDD>`・`feat/`・`docs/`）、コミットメッセージ推奨形式（`<prefix>: <要約>`）、PR手順の正本。
  - **管理者アカウント以外は、必ず `CONTRIBUTING.md` の手順（Fork → `master` からの作業ブランチ作成 → `master` 宛て PR）に従って作業すること**（`production` への直接変更・PR送信は不可）。
  - 意図しないバイナリや一時生成物をコミットしない。

---

## 2. 定型処理の定義

### 2-1. ZIPエクスポート（配布用書庫化）

`site-public/` を配布可能な ZIP アーカイブとして出力する処理。  
**※ 実行指示があるまで勝手に書庫化は行わない。**

#### 対象と除外
- **含めるもの**（ZIPルート直下に直接配置する。外側の `p2rdj-offline/` フォルダは作らない）:
  - `site-public/` 配下の配布ファイル一式
  - `RELEASE_NOTES.md`（ビルドごとの変更内容・リリースノート）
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
3. `site-public/index.html`、`RELEASE_NOTES.md` が存在することを確認する。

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
  # ルート直下のリリースノートを追加
  foreach ($metaFile in @('RELEASE_NOTES.md')) {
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
     foreach ($req in @('RELEASE_NOTES.md', 'site-public/index.html')) {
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
元データ側の基準情報である `データ取得日:`・`データ修正日:` とは異なり、`ビルド` はオフライン版側のコード修正・調整・配布更新などに応じて変化する。

#### 対象と形式
- **対象箇所**: `site-public/license.html` の `<li>プロジェクト名: ...</li>` の 1 行下
- **形式**: `<li>ビルド: YYYY.MM.DD.NNN</li>`（例: `2026.12.26.001`）
  - `YYYY.MM.DD`: 更新日
  - `NNN`: 同日内の 3 桁ゼロ埋め連番（その日最初の更新は `001`、同日内の再更新は `+1` して `002`, `003` ...）
- **注意点**: `データ取得日:`・`データ修正日:`（`license.html`・`index.html`・各ページフッター）は生成側管理の元データ基準情報のため、明示的な指示がない限り変更しない。

#### 実行前チェック
1. 現在の `site-public/license.html` の `ビルド:` 値と本日の日付を確認する。
2. 更新の指示がある場合、または配布・ZIPエクスポート時に更新が必要かユーザーに確認してから番号を決める（未指示のまま勝手にインクリメントしない）。

#### 更新手順
1. 本日の日付が現行 `ビルド` の日付より新しければ `YYYY.MM.DD.001`、同日なら末尾 3 桁を `+1` した値へ `site-public/license.html` の `<li>ビルド: ...</li>` を更新する。
2. ユーザーから具体的な番号が指定された場合はそちらを優先する。

#### 実行後チェック
1. `site-public/license.html` の `<li>ビルド: ...</li>` が `<li>プロジェクト名: ...</li>` の 1 行下にあり、形式（`YYYY.MM.DD.NNN`）が正しいことを確認する。
2. 変更後、旧番号 → 新番号を報告する。

---

### 2-3. ブランチ運用とリリース（`production` 反映・デプロイ）

`master` を安定開発トランク、作業ブランチ（`feat/*` 等）を機能開発用、`develop` をテスト環境デプロイ専用、`production` を本番リリース用ブランチとして運用する。  
**`origin/production` へ `push` した瞬間に本番自動デプロイが走るため、明示的なリリース指示があるまで `production` への反映・`push` は行わない。**

#### Cloudflare Pages 配信仕様（参考: [`docs/p2rdj-offline_deploy_architecture.md`](./docs/p2rdj-offline_deploy_architecture.md)）
- **本番公開 URL**: `https://p2rdj.azlantlab.com/`（旧 URL `https://azlantlab.com/p2rdj/*` は Cloudflare Redirect Rules で 301 自動転送）
- **テスト環境 URL**: `https://p2rdj-test.azlantlab.com/`（サブパスなし / `X-Robots-Tag: noindex, nofollow` 付与 / `localStorage` は本番と独立）
- **プロジェクト名**: `p2rdj-offline`（Cloudflare Pages / Legacy workflow / Framework preset: `None`）
- **監視ブランチ**:
  - **Production branch**: `production`
  - **Preview deployments**: Custom branches で `develop` のみ有効（`master`・作業ブランチはビルド対象外）
  - **カスタムドメイン**: `p2rdj.azlantlab.com`（本番 / CNAME: `p2rdj-offline.pages.dev`）、`p2rdj-test.azlantlab.com`（テスト / CNAME: `develop.p2rdj-offline.pages.dev`・Proxied、Preview Access policy は `Bypass: Everyone`）
- **Build command**: `sh scripts/build-pages.sh`（本番・テストとも `dist/` 直下へ出力。`production` は `site-public/` を無改変コピー、`develop` は加えて `_headers` の `noindex` / `Cache-Control` と `scripts/test-env-banner.js` のテスト環境バッジ・`[TEST] ` タイトルを `dist/assets/common.js` 末尾へビルド時注入。`site-public/` や配布 ZIP には含めない）
- **Build output directory**: `dist`（`site-public/` 配下のみを公開。`scripts/`・`docs/`・`AGENTS.md`・`CONTRIBUTING.md` 等は非公開）
- **補足**: ローカルの `.gitignore` は ZIP 出力先の `dist/` を除外しているが、Cloudflare Pages 側ではビルド時に生成するため干渉しない。
- **Clean URLs（拡張子 `.html` 省略）への配慮**:
  - Cloudflare Pages では `/subject-index.html` → `/subject-index` や `/pages/1866.html` → `/pages/1866` のように拡張子なし URL へリダイレクトされる。
  - JavaScript で `location.pathname` を判定する際は `.html` 付きに固定せず、拡張子あり（ローカル `file://`）・なし（Web 版）の両方に一致させ、テストでも両形式を確認する。

#### ブランチの役割と基本原則
- **`master`（安定開発トランク）**:
  - PR 受け入れ先・小規模修正・リリース準備（ビルド番号・リリースノート更新）の正本。
  - `git push origin master` はデプロイされないため、区切りごとに反映してよい。
- **作業ブランチ（`feat/*`・`fix/*` 等）**:
  - 複数コミットにわたる機能追加や UI 改修は `master` から都度作業ブランチを作成して進める。
  - テスト環境で検証完了後、作業ブランチを `master` へマージして削除する。
- **`develop`（テスト環境デプロイ専用 / 自動デプロイ）**:
  - `develop` 上で直接編集・コミットしない。テスト環境（`https://p2rdj-test.azlantlab.com/`）へ載せたい作業ブランチ（または `master`）を反映して `push` する用途に限定する。
  - **`develop` から `master` へはマージしない**（試作・検証途中コードの混入防止。正本は常に作業ブランチ → `master`）。
  - テスト専用ブランチのため、検証対象の切り替え時は対象ブランチへリセット更新（`--force-with-lease`）してよい。作業後は必ず元の作業ブランチまたは `master` へ戻る。
- **`production`（本番公開用 / 自動デプロイ）**:
  - `production` 上で直接編集・コミットしない。
  - 必ず `master` 上のコミットを `--ff-only`（fast-forward）で取り込む。
  - 作業後は必ず `master` へ戻る（`production` に居残ったまま編集・コミットしない）。
- **切り戻し方針（本番）**:
  - force-push で履歴を書き換えず、`master` で `git revert <対象コミット>` を作成し、通常リリース手順で反映する。

#### チャット指示からのリリース（例: 「`9792a05` でリリースしてください」）
ユーザーから `<commit>`（コミットハッシュ等）を指定したリリース指示を受けた場合、そのコミットを `production` へ反映・`push` する。

#### 対象と除外
- **対象**: 指定されたコミット `<commit>`（`master` 上にあり、`production` から fast-forward 可能なもの）
- **除外**: 未コミット変更、`production` からの直接コミット、`--ff-only` できない分岐・巻き戻し（該当時は中断して確認する）

#### 実行前チェック
1. `git status` を確認し、未コミット変更が残っていないことを確認する（残っている場合は中断して確認する）。
2. 指定された `<commit>` が実在し、`master` に含まれ、かつ `production` から fast-forward 可能であることを確認する。
   ```powershell
   git cat-file -e "<commit>^{commit}"
   git merge-base --is-ancestor "<commit>" master
   git merge-base --is-ancestor production "<commit>"
   ```
3. 前回ビルドタグ（なければ初回コミット）から `<commit>` までのコミット一覧と、`site-public/license.html` の `ビルド:` 値を確認する。
   ```powershell
   $prevTag = git tag --list "build-*" --sort=-v:refname | Select-Object -First 1
   if ($prevTag) {
     git log --oneline "${prevTag}..<commit>"
   } else {
     git log --oneline "<commit>"
   }
   git show "<commit>:site-public/license.html" | Select-String "<li>ビルド:"
   ```

#### リリースノート（`RELEASE_NOTES.md`）の更新
- タグ付けを行うタイミングで、`RELEASE_NOTES.md` の先頭（既存ビルド見出しの直上）に新セクションを追加する。
- **見出し形式**: `## build-<YYYY.MM.DD.NNN>（<YYYY-MM-DD>）`
- **記載対象（重要）**:
  - **配布 ZIP に含まれるもの（`site-public/` 配下および配布 ZIP 構成）の変更のみ**を記載する。
  - `AGENTS.md` / `CONTRIBUTING.md` / `docs/` / `scripts/` / `.github/` / `.editorconfig` / `.gitignore` / `classification-index.md` など、開発・運用・ビルド・リポジトリ管理のみの変更は記載しない。
  - `site-public/` に内容変更がないリリースは、その旨（例: ビルド番号更新のみ／配布 ZIP 構成変更のみ）を簡潔に記載する。
- **記載内容**:
  - `比較対象:` 前回ビルドタグ（例: `` `build-2026.12.26.001` ～ `<commit>` ``）。初回ビルドは初回コミットからの差分とする。
  - 前回ビルドからの変更点を簡潔な箇条書きでまとめる。
- 原則として `production` へ反映・タグ付けする**前**に `master` で `RELEASE_NOTES.md` を更新・コミット・`push` し、そのコミットをリリース対象とする（既にタグを作成済みで、指定コミットへ後追いで追記する場合は、`production` の履歴や既存タグを書き換えず `master` 側で更新する）。

#### 実行コマンド / 手順
```powershell
$target = '<commit>'
# 対象コミットのビルド番号を取得（例: 2026.12.26.001）
$buildLine = (git show "${target}:site-public/license.html" | Select-String "<li>ビルド:\s*([^<\s]+)\s*</li>").Matches
if (-not $buildLine) { throw "Build number not found in license.html" }
$buildNo = $buildLine[0].Groups[1].Value
$tagName = "build-$buildNo"

# 同名タグが既にある場合は中断して確認すること
if (git tag -l $tagName) { throw "Tag already exists: $tagName" }

# リリースノートに該当ビルドの見出しが記載されていることを確認する
if (-not (git show "${target}:RELEASE_NOTES.md" | Select-String "^##\s+$([regex]::Escape($tagName))(\s|（|$)")) {
  throw "Release notes entry not found for $tagName in ${target}:RELEASE_NOTES.md"
}

git checkout production
if ($LASTEXITCODE -ne 0) { throw "checkout production failed" }
git merge --ff-only $target
if ($LASTEXITCODE -ne 0) { throw "ff-only merge failed" }
git push origin production
if ($LASTEXITCODE -ne 0) { throw "push production failed" }
git tag -a $tagName -m "ビルド $buildNo" production
if ($LASTEXITCODE -ne 0) { throw "git tag failed" }
git push origin $tagName
if ($LASTEXITCODE -ne 0) { throw "push tag failed" }
git checkout master
```
- **※ タグ付けの原則**: リリース時は必ず `RELEASE_NOTES.md` の更新を確認したうえで、対象コミットの `ビルド:` 番号から注釈付きタグ `build-<YYYY.MM.DD.NNN>` を `production` に作成して `push` する。同名タグが既に存在する場合は（ビルド番号の更新漏れ等の可能性があるため）中断してユーザーに確認する。

#### 実行後チェック
1. 現在のブランチが `master` に戻っていることを確認する。
2. `git branch -vv` および `git log --oneline --decorate -n 5` で、`production` と `origin/production` が指定の `<commit>` を指していることを確認する。
3. `git show --stat --no-patch "build-<YYYY.MM.DD.NNN>"` でタグが対象コミットに作成され、リモートへ `push` 済みであることを確認する。
4. `RELEASE_NOTES.md` に該当ビルドのセクション（前回ビルドからの差分箇条書き）が記載されていることを確認する。
5. 完了後、反映したコミット・含まれる変更コミット一覧・ビルド番号・作成したタグ名・リリースノート更新内容を報告する。

---

### 2-4. テスト環境への反映（`develop` デプロイ）

作業ブランチ（または `master`）のコミットをテスト環境（`https://p2rdj-test.azlantlab.com/`）へ反映する処理。  
**明示的な指示があるまで `origin/develop` への反映・`push` は行わない。**

#### 対象と除外
- **対象**: 検証したい作業ブランチ（`feat/*`・`fix/*` 等）または `master` のコミット済み状態
- **除外**: 未コミット変更、`develop` 上での直接コミット、`develop` → `master` への逆マージ

#### 実行前チェック
1. `git status` を確認し、未コミット変更が残っていないことを確認する。
2. 対象ブランチ（またはコミット）がローカルに存在し、JS 変更がある場合は `node --check` を通過していることを確認する。

#### 実行コマンド / 手順
```powershell
$sourceBranch = '<作業ブランチ名またはmaster>'
$prevBranch = (git branch --show-current).Trim()

git checkout develop
if ($LASTEXITCODE -ne 0) { throw "checkout develop failed" }
git reset --hard $sourceBranch
if ($LASTEXITCODE -ne 0) { throw "reset develop failed" }
git push --force-with-lease origin develop
if ($LASTEXITCODE -ne 0) { throw "push develop failed" }
git checkout $prevBranch
if ($LASTEXITCODE -ne 0) { throw "checkout back failed" }
```

#### 実行後チェック
1. 元の作業ブランチ（または `master`）へ戻っていることを確認する。
2. `git log --oneline --decorate -n 3 develop` で `develop` と `origin/develop` が対象コミットを指していることを確認する。
3. 完了後、反映コミットと確認 URL（`https://p2rdj-test.azlantlab.com/`）を報告する。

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
