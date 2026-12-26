# p2rdj-offline CI/CD デプロイ設計図

開発のメインブランチ（`master`）と本番公開ブランチ（`production`）の分離構成 → Cloudflare Pages（`/p2rdj/`）

---

## 1. リリース・デプロイ パイプライン全体図

```mermaid
flowchart LR
    subgraph Local["ローカル環境（Git / SHA-1 形式リポジトリ）"]
        direction TB
        L_Master["<b>master ブランチ</b><br/>★ 開発のメインブランチ<br/>普段の編集・コミット（本番非公開）"]
        L_Prod["<b>production ブランチ</b><br/>公開する完成状態（本番リリース用）"]
        L_Master -->|"公開時のみマージ"| L_Prod
    end

    subgraph GitHub["GitHub リモート（magelixir/p2rdj-offline）"]
        direction TB
        GH_Master["<b>master（開発メイン）</b><br/>Cloudflare Pages 監視対象外"]
        subgraph GH_Prod["production"]
            GH_Site["<b>site-public/</b><br/>index.html, CSS, 画像, JS など一式"]
        end
    end

    subgraph CF["Cloudflare Pages（Build環境）<br/>Project: p2rdj-offline / Framework: None"]
        direction TB
        CF_Build["<b>Build command 実行</b><br/><code>mkdir -p dist/p2rdj &&</code><br/><code>cp -r site-public/* dist/p2rdj/</code>"]
        CF_Out["<b>出力ディレクトリ: /dist</b><br/>dist/p2rdj/ ← 配信対象"]
        CF_Build --> CF_Out
    end

    subgraph Live["公開サイト（CDN）<br/>自動HTTPS・高速配信"]
        direction TB
        Live_Root["<b>ルート (/)</b><br/>（ファイルなし・404）"]
        Live_Sub["<b>/p2rdj/</b><br/>最新版を公開"]
    end

    L_Master -.->|"Push（任意）"| GH_Master
    L_Prod -->|"Push"| GH_Prod
    GH_Prod -->|"自動検知（Webhook）"| CF_Build
    CF_Out -->|"配信"| Live_Sub
```

---

## 2. デプロイ構成・設定仕様

| 項目 | 設定値・仕様 |
| :--- | :--- |
| **ソース管理（ローカル）** | Git（Git形式：`SHA-1`） |
| **GitHub リポジトリ** | `magelixir/p2rdj-offline` |
| **開発メインブランチ** | `master`（日々の開発・編集・コミットをここで進行） |
| **本番公開ブランチ** | `production`（Production branch / 自動監視・リリース用） |
| **ホスティング基盤** | Cloudflare Pages（Legacy workflow） |
| **プロジェクト名** | `p2rdj-offline` |
| **Framework preset** | `None`（静的HTML/CSSサイト） |
| **Build command** | `mkdir -p dist/p2rdj && cp -r site-public/* dist/p2rdj/` |
| **Build output directory** | `dist` |
| **配信パス** | `/p2rdj/`（`site-public/` の中身を配置） |

---

## 3. 日常の更新手順（3ステップ）

1. **STEP 1：`master` で開発・コミット**
   開発のメインである `master` ブランチで編集・コミットを進めます（この段階では本番サイトに影響しません）。
2. **STEP 2：`production` へマージ**
   公開したいタイミングで `production` ブランチに切り替え、`master` の変更をマージします。
3. **STEP 3：GitHub へ Push（自動公開）**
   `production` を Push すると Cloudflare Pages が自動でビルドを実行し、数秒〜1分ほどで `/p2rdj/` に反映されます。

### 設計のポイント
- 開発のメイン（`master`）と本番公開用（`production`）を明確に分離し、書きかけデータの誤公開を防止。
- ビルド時の `cp` 処理により、リポジトリ構造を変えずにサブディレクトリ `/p2rdj/` 配信を実現。

---

*p2rdj-offline デプロイ設計ドキュメント（ドメイン・DNS設定を除く構成）*
