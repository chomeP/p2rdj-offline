# p2rdj-offline 開発・リリース・配信アーキテクチャ設計図

コントリビューション（Fork → PR）、開発メインブランチ（`master`）、作業ブランチ（`feat/*` 等）、テスト環境ブランチ（`develop`）、本番公開ブランチ（`production`）、および 2 つの自動パイプライン（Cloudflare Pages / GitHub Actions Release）の全体構成。

---

## 1. 開発・リリース・配信パイプライン全体図

```mermaid
flowchart LR
    subgraph Contrib["コントリビューター（非管理者）"]
        direction TB
        C_Fork["<b>個人 Fork リポジトリ</b><br/>magelixir/p2rdj-offline を Fork"]
        C_Branch["<b>作業ブランチ作成</b><br/>fix/ · data/xxx-YYYYMMDD · feat/ · docs/"]
        C_Fork --> C_Branch
    end

    subgraph Admin["管理者（ローカル環境 / Git SHA-1）"]
        direction TB
        L_Work["<b>作業ブランチ（都度作成）</b><br/>feat/ · fix/ 等の機能開発・UI改修"]
        L_Dev["<b>develop（テスト環境専用）</b><br/>作業ブランチを反映（masterへは戻さない）"]
        L_Master["<b>master（安定開発トランク）</b><br/>PR受入・作業ブランチ統合・リリース準備"]
        L_Prod["<b>production（本番リリース用）</b><br/>--ff-only で対象コミットを取り込み"]
        L_Tag["<b>注釈付きタグ作成</b><br/>build-YYYY.MM.DD.NNN"]
        L_Master -->|"都度分岐"| L_Work
        L_Work -->|"検証時のみ反映"| L_Dev
        L_Work -->|"検証OK後マージ"| L_Master
        L_Master -->|"リリース時のみ --ff-only"| L_Prod
        L_Prod --> L_Tag
    end

    subgraph GitHub["GitHub リモート（magelixir/p2rdj-offline）"]
        direction TB
        GH_Dev["<b>develop</b><br/>テスト環境デプロイ専用"]
        GH_Master["<b>master（Default）</b><br/>PR受け入れ先 / 自動配信対象外"]
        GH_Prod["<b>production</b><br/>管理者のみ反映・直接PR不可"]
        GH_Tag["<b>build-* タグ</b><br/>Release トリガー"]
    end

    subgraph CF["Cloudflare Pages（Web配信）<br/>Project: p2rdj-offline / Framework: None"]
        direction TB
        CF_Dev["<b>Preview Build（develop）</b><br/>sh scripts/build-pages.sh<br/>出力: dist/ + _headers + TESTバッジ注入"]
        CF_Prod["<b>Production Build（production）</b><br/>sh scripts/build-pages.sh<br/>出力: dist/（無改変）"]
    end

    subgraph GHA["GitHub Actions（配布ZIP公開）<br/>.github/workflows/release.yml"]
        direction TB
        GHA_Zip["<b>配布 ZIP 生成</b><br/>site-public/ + RELEASE_NOTES.md"]
        GHA_Note["<b>リリースノート抽出</b><br/>RELEASE_NOTES.md の該当節"]
        GHA_Pub["<b>gh release create / upload</b><br/>Release ページ作成・ZIP添付"]
        GHA_Zip --> GHA_Pub
        GHA_Note --> GHA_Pub
    end

    subgraph Live["公開先"]
        direction TB
        Live_Test["<b>テスト Web サイト</b><br/>https://p2rdj-test.azlantlab.com/<br/>（noindex / localStorage独立）"]
        Live_Web["<b>本番 Web サイト</b><br/>https://p2rdj.azlantlab.com/<br/>（旧 /p2rdj/* は 301 自動転送）"]
        Live_Rel["<b>GitHub Releases</b><br/>変更履歴 + 配布 ZIP DL"]
    end

    C_Branch -->|"Fork へ Push → PR（master 宛て）"| GH_Master
    GH_Master -->|"レビュー後マージ / 同期"| L_Master
    L_Dev -->|"Push（テスト確認時）"| GH_Dev
    L_Master -->|"Push（随時）"| GH_Master
    L_Prod -->|"Push（リリース時）"| GH_Prod
    L_Tag -->|"Push（リリース時）"| GH_Tag
    GH_Dev -->|"自動検知（Preview）"| CF_Dev
    CF_Dev -->|"CNAME: develop.p2rdj-offline.pages.dev"| Live_Test
    GH_Prod -->|"自動検知（Production）"| CF_Prod
    CF_Prod -->|"CDN 配信"| Live_Web
    GH_Tag -->|"自動起動（build-*）"| GHA_Zip
    GH_Tag -->|"自動起動（build-*）"| GHA_Note
    GHA_Pub -->|"公開"| Live_Rel
```

---

## 2. 構成・設定仕様

### リポジトリ・ブランチ運用
| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ソース管理（ローカル）** | Git（`SHA-1` 形式） |
| **GitHub リポジトリ** | `magelixir/p2rdj-offline` |
| **安定開発トランク** | `master`（Default branch / PR受け入れ先 / 監視対象外） |
| **作業ブランチ** | `feat/*`・`fix/*` 等（`master` から都度作成し、テスト検証後に `master` へマージして削除） |
| **テスト環境専用ブランチ** | `develop`（テスト反映専用 / 直接コミット・`master` への逆マージ不可 / リセット更新可） |
| **本番公開ブランチ** | `production`（`--ff-only` のみ / 管理者のみ操作 / 直接PR不可） |
| **リリースタグ** | `build-<YYYY.MM.DD.NNN>`（`site-public/license.html` の `ビルド:` 値と一致させる注釈付きタグ） |
| **コントリビューション規約** | `CONTRIBUTING.md`（Fork → 作業ブランチ → `master` 宛て PR） |
| **作業・リリースルール正本** | `AGENTS.md`（ZIP仕様 2-1 / ビルド番号 2-2 / 本番リリース 2-3 / テスト反映 2-4） |

### Web 配信（Cloudflare Pages）
| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ホスティング基盤** | Cloudflare Pages（Legacy workflow） |
| **プロジェクト名** | `p2rdj-offline`（本番・テストを単一プロジェクトの Production / Preview ブランチで分離） |
| **Framework preset** | `None`（静的 HTML / CSS / JS） |
| **監視ブランチ** | **Production**: `production` ／ **Preview**: Custom branches で `develop` のみ有効（`master`・作業ブランチは除外） |
| **Build command** | `sh scripts/build-pages.sh`（本番・テストとも `site-public/` を `dist/` へコピー。`production` は無改変、`develop` は `_headers` と `scripts/test-env-banner.js` を `dist/assets/common.js` 末尾へビルド時注入） |
| **Build output directory** | `dist` |
| **本番 URL** | `https://p2rdj.azlantlab.com/`（サブパスなし / DNS CNAME: `p2rdj-offline.pages.dev` Proxied。旧 URL `https://azlantlab.com/p2rdj/*` は Cloudflare Redirect Rules で 301 恒久転送） |
| **テスト URL** | `https://p2rdj-test.azlantlab.com/`（サブパスなし / DNS CNAME を `develop.p2rdj-offline.pages.dev` Proxied へ設定 / Preview Access policy は `Bypass: Everyone`） |
| **検索エンジン除外（テスト）** | `develop` ビルド時のみ `dist/_headers` で `X-Robots-Tag: noindex, nofollow` を付与（本番には付与しない） |
| **キャッシュ制御** | HTML / JS / CSS とも `Cache-Control: public, max-age=0, must-revalidate` + `ETag`（未変更時は `304 Not Modified`）<br/>※ Cloudflare ダッシュボード側の **Browser Cache TTL** を既定（4 時間）ではなく **Respect Existing Headers** に設定。`_headers` だけではゾーン既定の `14400` 秒に上書きされるため注意 |
| **非公開対象** | `scripts/`、`docs/`、`AGENTS.md`、`CONTRIBUTING.md`、`RELEASE_NOTES.md`、`.github/` 等 |

### 配布 ZIP / Release 自動公開（GitHub Actions）
| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ワークフロー** | `.github/workflows/release.yml` |
| **トリガー** | `build-*` タグの Push（または `workflow_dispatch` で既存タグを指定して手動実行） |
| **ZIP 収録対象** | `site-public/` 配下一式 + `RELEASE_NOTES.md` のみ（`*.zip`・`scripts/`・ルール・設定ファイル・`docs/` 等は除外） |
| **ZIP 命名規則** | 同日 1 回目（`001`）: `p2rdj-offline-<YYYY-MM-DD>.zip`<br/>同日 2 回目以降（`002`+）: `p2rdj-offline-<YYYY-MM-DD>-<HHmm>.zip`（JST）<br/>※ 同タグ再実行時は既存アセット名を再利用して上書き（`--clobber`） |
| **リリースノート本文** | `RELEASE_NOTES.md` から `## <タグ名>` のセクションを自動抽出（該当節がない場合は `--generate-notes` へフォールバック） |
| **公開ツール** | GitHub CLI（`gh release create / upload / edit`、サードパーティ Action 不使用） |

### テスト環境専用 UI のビルド時注入仕様（`scripts/`）

本番コード・配布 ZIP（`site-public/`）およびカスタム CSS（`assets/custom.css`）へテスト専用コードを一切混入させず、テスト環境（`develop`）だけに識別 UI と検索エンジン除外設定を自動付与するための仕組み。

| ファイル | 役割 | 公開・配布範囲 |
| :--- | :--- | :--- |
| `scripts/build-pages.sh` | Cloudflare Pages の Build command 本体。`$CF_PAGES_BRANCH` で本番／テストを分岐する | リポジトリ管理のみ（本番 Web・配布 ZIP には非公開） |
| `scripts/test-env-banner.js` | テスト環境専用 UI スクリプト（独立 IIFE）。`develop` ビルド時のみ `dist/assets/common.js` 末尾へ連結される | テスト環境（`dist/assets/common.js`）のみ |

- **`production` ビルド時の動作**: `site-public/` をそのまま `dist/` へコピーするのみ（バイト単位で無改変）。
- **`develop` ビルド時の動作**:
  1. `site-public/` を `dist/` へコピー（サブパスなし配信）。
  2. `dist/_headers` を生成し、`X-Robots-Tag: noindex, nofollow` と `Cache-Control: public, max-age=0, must-revalidate` を全パスへ付与。
  3. `scripts/test-env-banner.js` を `dist/assets/common.js` 末尾へ連結。
- **テスト環境専用 UI の表示仕様**:
  - ブラウザタブの `<title>` 先頭へ `[TEST] ` を自動付与。
  - `.utility-bar .util-actions` に専用 `<style>` と `TEST` バッジ（`position: absolute`・`pointer-events: none`）を挿入（PC: 明暗ボタンの左 / スマホ: 明暗ボタンの右）。通常フローへ一切干渉せず、既存要素の座標・高さを 0px 変化させない。
  - `assets/custom.css` は無改変のまま維持するため、カスタム CSS / スキン検証とも干渉しない。
- **保守上の利点**:
  - `develop` へのリセット更新や `master` とのマージを何度繰り返しても、テスト環境では常に自動で識別 UI が維持され、マージ競合も起きない。
  - ヘッダー構造の変更に合わせてバッジ位置を調整したい場合も、Cloudflare ダッシュボードを触らず `scripts/test-env-banner.js` の編集のみで完結する。

---

## 3. ワークフロー手順

### A. 変更の取り込み（コントリビューター → `master`）
1. **Fork & ブランチ作成**: `magelixir/p2rdj-offline` を自身のアカウントへ Fork し、`master` から規約プレフィックス（`fix/`・`data/<内容>-<YYYYMMDD>`・`feat/`・`docs/`）で作業ブランチを作成します。
2. **編集・検証・コミット**: `<prefix>: <要約>` 形式でコミットし（JS 変更時は `node --check` 確認）、Fork リポジトリへ Push します。
3. **PR 送信・マージ**: 本家の **`master` 宛て**に PR を作成し、管理者が確認後に `master` へマージします（この時点では本番サイト・Release は更新されません）。

※ Public リポジトリ化すれば招待なし（Write 権限不要）で PR 受付ができ、Ruleset / Branch protection で `production` への誤 Push も技術的に防止できます。

### B. テスト環境検証（管理者: `作業ブランチ` → `develop`）
1. **作業ブランチで開発**: `master` から `feat/*`・`fix/*` 等の作業ブランチを作成して編集・コミット。
2. **`develop` へ反映・Push**: `develop` を作業ブランチへ合わせて `git push --force-with-lease origin develop` を実行（Cloudflare Pages の Preview ビルドが起動し、`https://p2rdj-test.azlantlab.com/` を自動更新）。
3. **実機確認 → `master` 統合**: テスト環境で確認完了後、**作業ブランチを `master` へマージ**し作業ブランチを削除する（`develop` から `master` へはマージしない）。

### C. 本番リリース（管理者: `master` → `production` & `build-*` タグ）
1. **ビルド番号・リリースノート更新（`master`）**:
   - `site-public/license.html` の `ビルド: YYYY.MM.DD.NNN` を更新（同日初回は `001`、同日再更新は `+1`）。
   - `RELEASE_NOTES.md` の先頭に `## build-<YYYY.MM.DD.NNN>（<YYYY-MM-DD>）` を追記（**配布 ZIP に含まれるもの＝`site-public/` と配布 ZIP 構成の変更のみ**を記載）。
   - `master` でコミットし、`origin/master` へ Push。
2. **`production` 反映（Web サイト自動デプロイ）**:
   - `production` へ切り替え、対象コミットを `git merge --ff-only <commit>` で取り込んで `origin/production` へ Push。
   - Cloudflare Pages が自動検知し、`https://p2rdj.azlantlab.com/` を更新。
3. **タグ作成・Push（配布 ZIP / Release 自動公開）**:
   - 注釈付きタグ `build-<YYYY.MM.DD.NNN>` を `production` に作成し、`origin` へ Push。
   - GitHub Actions が自動起動し、配布 ZIP の生成・リリースノート抽出・GitHub Releases 公開を実行。
4. **`master` へ復帰**:
   - 誤コミット防止のため、作業後は必ず `git checkout master` で戻る。

### 設計のポイント
- 開発（`master` / 作業ブランチ）・テスト配信（`develop` → Cloudflare Pages Preview）・本番配信（`production` → Cloudflare Pages Production）・配布物公開（`build-*` → GitHub Actions）の責務をトリガー別に分離。
- テスト環境向けの `noindex`・`TEST` バッジ・`[TEST] ` タイトル付与はすべて `scripts/build-pages.sh` / `scripts/test-env-banner.js` によるビルド時注入とし、`site-public/`（本番サイトおよび配布 ZIP）へテスト専用コードを 1 バイトも混入させない。
- ローカルの `.gitignore` は `dist/`（ZIP 出力先）を除外しているが、Cloudflare Pages と GitHub Actions は各ビルド環境内で都度 `dist/` を生成するため干渉しない。
- 静的アセット（特に遅延読込される `assets/tooltips.js` など）にクエリ文字列のバージョン付与を持たせない代わりに、`max-age=0, must-revalidate` + `ETag`（`304`）でデプロイ直後の即時反映と未変更時の軽量性を両立。
- `RELEASE_NOTES.md` と配布 ZIP をタグ単位で管理し、Web 公開とダウンロード配布の整合性を維持。

---

*p2rdj-offline 開発・リリース・配信アーキテクチャドキュメント（ドメイン・DNS設定を除く構成）*
