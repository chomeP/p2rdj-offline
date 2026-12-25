# `site-public` ファイル分類インデックス

> 対象: `site-public/`
> 目的: コード整理・リファクタリング時に「可読性の考慮が不要なデータ塊」と「動作・見た目を規定するコード本体」を区別して参照するための分類一覧。

---

## 1. 純粋なデータ塊（JSファイル：可読性考慮不要）

いずれも `site-public/assets/` に配置され、グローバル変数にインデックスや辞書データを代入するだけの自動生成ファイル。

| ファイル | 定義しているデータ | 読み込み元 |
| --- | --- | --- |
| `site-public/assets/search-index.js` | `window.P2RDJ_INDEX`（全文検索インデックス） | `assets/search.js` から遅延読込 |
| `site-public/assets/headings.js` | `window.P2RDJ_HEADINGS`（サイドバー見出し検索用） | `assets/common.js` から遅延読込 |
| `site-public/assets/tooltips.js` | `window.P2RDJ_TIPS`（特性・状態ホバー解説辞書） | `assets/common.js` から遅延読込 |
| `site-public/assets/glossary-data.js` | `window.P2RDJ_GLOSSARY`（対訳表データ） | `assets/glossary.js` から遅延読込 |
| `site-public/assets/toc-data.js` | `window.P2RDJ_TOC_TREE`（目次ツリーのJSON構造） | `assets/toc.js` から動的読込 |

---

## 2. 静的HTML（索引・一覧・本文データ）

固有の動作ロジックは持たず（共通 `<script>` 読み込みのみ）、大半が生成されたレコード群や本文HTMLで構成されている。

### 2-1. 索引・一覧HTML

| ファイル | 主なデータ内容 | 備考 |
| --- | --- | --- |
| `site-public/subject-index.html` | 目的別索引テーブルの行データ | 列幅定義データ `window.IDXCOLS` をインライン埋め込み。`assets/subject.js` を読込 |
| `site-public/splash-index.html` | 見出し一覧のリスト群 | 共通スクリプトのみ |
| `site-public/spell-list.html` | 呪文テーブルの行データ | 列幅定義データ `window.IDXCOLS` をインライン埋め込み。`assets/subject.js` を読込 |
| `site-public/index.html` | `<div class="full-toc">` 内の総目次ツリーHTML | 共通スクリプトのみ |
| `site-public/monster-index.html` | モンスター索引リスト | 共通スクリプトのみ |

### 2-2. 個別ページ群

| パス | 内容 |
| --- | --- |
| `site-public/pages/*.html` | ルール本文HTML。共通の `window.P2RDJ_BASE`・`assets/common.js`・`assets/toc.js` のみ読込（個別スクリプトなし） |

---

## 3. メタデータ・レポート

ビルド時の出力情報やレポートファイル。

| ファイル | 内容 |
| --- | --- |
| `site-public/manifest.json` | 収録ページ・変換統計・除外ページ・相互参照等のビルドメタデータ |
| `site-public/english-name-unknown.md` | 英語名未設定エントリのレポート一覧 |

---

## 4. 動作・見た目を規定するコード本体（リファクタリング主対象）

上記データ塊を除いた、実質的なロジック・スタイル・軽量UIシェル。

### 4-1. JavaScript

| ファイル | 役割 |
| --- | --- |
| `site-public/assets/subject.js` | 目的別索引・呪文リストのフィルタ、コンボボックス、列表示、ソート、URLハッシュ管理 |
| `site-public/assets/common.js` | テーマ切替、目次/アウトライン開閉、見出し検索、検索語ハイライト、見出しアンカー注入、ツールチップ |
| `site-public/assets/search.js` | 全文検索のクエリ解析・スコアリング・結果描画 |
| `site-public/assets/toc.js` | 目次ツリーDOMの遅延構築・開閉アコーディオン制御 |
| `site-public/assets/glossary.js` | 対訳表の絞り込み・描画・ハッシュ復元 |

### 4-2. CSS

| ファイル | 役割 |
| --- | --- |
| `site-public/assets/style.css` | サイト全体のスタイル定義 |
| `site-public/assets/custom.sample.css` | カスタムCSSのサンプル |

### 4-3. 軽量UIシェルHTML

| ファイル | 役割 |
| --- | --- |
| `site-public/search.html` | 全文検索UIの枠（`assets/search.js` を読込） |
| `site-public/glossary.html` | 対訳表UIの枠（`assets/glossary.js` を読込） |
| `site-public/license.html` | 出典・ライセンス説明ページ |

### 4-4. 補足（その他の静的アセット）

| ファイル | 役割 |
| --- | --- |
| `site-public/assets/favicon.svg` | ファビコン（SVG） |
| `site-public/assets/favicon.png` | ファビコン（PNG） |

---

## リファクタリング時の参照メモ

- **可読性配慮が不要（機械生成データ）**: セクション 1、セクション 2、セクション 3
- **整理・リファクタリング対象**: セクション 4
- **注意点**: `subject-index.html` と `spell-list.html` に含まれるインラインの `window.IDXCOLS` は、`assets/subject.js` が列メニューや幅計算で参照しているデータなので、コード変更時は整合性に注意すること。
