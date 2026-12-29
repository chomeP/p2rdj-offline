# p2rdj-offline 開発・リリース・配信アーキテクチャ設計図

コントリビューション（Fork → PR）、開発メインブランチ（`master`）、本番公開ブランチ（`production`）、および 2 つの自動パイプライン（Cloudflare Pages / GitHub Actions Release）の全体構成。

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
        L_Master["<b>master（開発メイン）</b><br/>編集・検証・ビルド番号・リリースノート更新"]
        L_Prod["<b>production（本番リリース用）</b><br/>--ff-only で対象コミットを取り込み"]
        L_Tag["<b>注釈付きタグ作成</b><br/>build-YYYY.MM.DD.NNN"]
        L_Master -->|"リリース時のみ --ff-only"| L_Prod
        L_Prod --> L_Tag
    end

    subgraph GitHub["GitHub リモート（magelixir/p2rdj-offline）"]
        direction TB
        GH_Master["<b>master（Default）</b><br/>PR受け入れ先 / 自動配信対象外"]
        GH_Prod["<b>production</b><br/>管理者のみ反映・直接PR不可"]
        GH_Tag["<b>build-* タグ</b><br/>Release トリガー"]
    end

    subgraph CF["Cloudflare Pages（Web配信）<br/>Project: p2rdj-offline / Framework: None"]
        direction TB
        CF_Build["<b>Build command 実行</b><br/>mkdir -p dist/p2rdj &&<br/>cp -r site-public/* dist/p2rdj/"]
        CF_Out["<b>出力: dist/p2rdj/</b><br/>site-public/ 配下のみ公開"]
        CF_Build --> CF_Out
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
        Live_Web["<b>本番 Web サイト</b><br/>https://azlantlab.com/p2rdj/<br/>（ルート / は 404）"]
        Live_Rel["<b>GitHub Releases</b><br/>変更履歴 + 配布 ZIP DL"]
    end

    C_Branch -->|"Fork へ Push → PR（master 宛て）"| GH_Master
    GH_Master -->|"レビュー後マージ / 同期"| L_Master
    L_Master -->|"Push（随時）"| GH_Master
    L_Prod -->|"Push（リリース時）"| GH_Prod
    L_Tag -->|"Push（リリース時）"| GH_Tag
    GH_Prod -->|"自動検知（Webhook）"| CF_Build
    CF_Out -->|"CDN 配信"| Live_Web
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
| **開発メインブランチ** | `master`（Default branch / PR受け入れ先 / 監視対象外） |
| **本番公開ブランチ** | `production`（`--ff-only` のみ / 管理者のみ操作 / 直接PR不可） |
| **リリースタグ** | `build-<YYYY.MM.DD.NNN>`（`site-public/license.html` の `ビルド:` 値と一致させる注釈付きタグ） |
| **コントリビューション規約** | `CONTRIBUTING.md`（Fork → 作業ブランチ → `master` 宛て PR） |
| **作業・リリースルール正本** | `AGENTS.md`（ZIP仕様 2-1 / ビルド番号 2-2 / リリース手順 2-3） |

### 本番 Web 配信（Cloudflare Pages）
| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ホスティング基盤** | Cloudflare Pages（Legacy workflow） |
| **プロジェクト名** | `p2rdj-offline` |
| **Framework preset** | `None`（静的 HTML / CSS / JS） |
| **監視ブランチ** | `production` |
| **Build command** | `mkdir -p dist/p2rdj && cp -r site-public/* dist/p2rdj/` |
| **Build output directory** | `dist` |
| **配信パス / 公開 URL** | `/p2rdj/`（`https://azlantlab.com/p2rdj/`、ルート `/` は 404） |
| **キャッシュ制御** | HTML / JS / CSS とも `Cache-Control: public, max-age=0, must-revalidate` + `ETag`（未変更時は `304 Not Modified`）<br/>※ Cloudflare ダッシュボード側の **Browser Cache TTL** を既定（4 時間）ではなく **Respect Existing Headers**（または `/p2rdj/assets/` 向け Cache Rule で `Respect origin` / `Override origin: 0`）に設定。`_headers` だけではゾーン既定の `14400` 秒に上書きされるため注意 |
| **非公開対象** | `docs/`、`AGENTS.md`、`CONTRIBUTING.md`、`RELEASE_NOTES.md`、`.github/` 等 |

### 配布 ZIP / Release 自動公開（GitHub Actions）
| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ワークフロー** | `.github/workflows/release.yml` |
| **トリガー** | `build-*` タグの Push（または `workflow_dispatch` で既存タグを指定して手動実行） |
| **ZIP 収録対象** | `site-public/` 配下一式 + `RELEASE_NOTES.md` のみ（`*.zip`・ルール・設定ファイル・`docs/` 等は除外） |
| **ZIP 命名規則** | 同日 1 回目（`001`）: `p2rdj-offline-<YYYY-MM-DD>.zip`<br/>同日 2 回目以降（`002`+）: `p2rdj-offline-<YYYY-MM-DD>-<HHmm>.zip`（JST）<br/>※ 同タグ再実行時は既存アセット名を再利用して上書き（`--clobber`） |
| **リリースノート本文** | `RELEASE_NOTES.md` から `## <タグ名>` のセクションを自動抽出（該当節がない場合は `--generate-notes` へフォールバック） |
| **公開ツール** | GitHub CLI（`gh release create / upload / edit`、サードパーティ Action 不使用） |

---

## 3. ワークフロー手順

### A. 変更の取り込み（コントリビューター → `master`）
1. **Fork & ブランチ作成**: `magelixir/p2rdj-offline` を自身のアカウントへ Fork し、`master` から規約プレフィックス（`fix/`・`data/<内容>-<YYYYMMDD>`・`feat/`・`docs/`）で作業ブランチを作成します。
2. **編集・検証・コミット**: `<prefix>: <要約>` 形式でコミットし（JS 変更時は `node --check` 確認）、Fork リポジトリへ Push します。
3. **PR 送信・マージ**: 本家の **`master` 宛て**に PR を作成し、管理者が確認後に `master` へマージします（この時点では本番サイト・Release は更新されません）。

※ Public リポジトリ化すれば招待なし（Write 権限不要）で PR 受付ができ、Ruleset / Branch protection で `production` への誤 Push も技術的に防止できます。

### B. 本番リリース（管理者: `master` → `production` & `build-*` タグ）
1. **ビルド番号・リリースノート更新（`master`）**:
   - `site-public/license.html` の `ビルド: YYYY.MM.DD.NNN` を更新（同日初回は `001`、同日再更新は `+1`）。
   - `RELEASE_NOTES.md` の先頭に `## build-<YYYY.MM.DD.NNN>（<YYYY-MM-DD>）` を追記（**配布 ZIP に含まれるもの＝`site-public/` と配布 ZIP 構成の変更のみ**を記載）。
   - `master` でコミットし、`origin/master` へ Push。
2. **`production` 反映（Web サイト自動デプロイ）**:
   - `production` へ切り替え、対象コミットを `git merge --ff-only <commit>` で取り込んで `origin/production` へ Push。
   - Cloudflare Pages が自動検知し、`https://azlantlab.com/p2rdj/` を更新。
3. **タグ作成・Push（配布 ZIP / Release 自動公開）**:
   - 注釈付きタグ `build-<YYYY.MM.DD.NNN>` を `production` に作成し、`origin` へ Push。
   - GitHub Actions が自動起動し、配布 ZIP の生成・リリースノート抽出・GitHub Releases 公開を実行。
4. **`master` へ復帰**:
   - 誤コミット防止のため、作業後は必ず `git checkout master` で戻る。

### 設計のポイント
- 開発（`master`）・本番配信（`production` → Cloudflare Pages）・配布物公開（`build-*` → GitHub Actions）の責務をトリガー別に分離。
- ローカルの `.gitignore` は `dist/`（ZIP 出力先）を除外しているが、Cloudflare Pages と GitHub Actions は各ビルド環境内で都度 `dist/` を生成するため干渉しない。
- 静的アセット（特に遅延読込される `assets/tooltips.js` など）にクエリ文字列のバージョン付与を持たせない代わりに、`max-age=0, must-revalidate` + `ETag`（`304`）でデプロイ直後の即時反映と未変更時の軽量性を両立。
- `RELEASE_NOTES.md` と配布 ZIP をタグ単位で管理し、Web 公開とダウンロード配布の整合性を維持。

---

*p2rdj-offline 開発・リリース・配信アーキテクチャドキュメント（ドメイン・DNS設定を除く構成）*
