# `site-public` ファイル分類インデックス

> 作成日: 2026-12-26
> 対象: `site-public/`（計 1,134 ファイル）
> 目的: コード整理・リファクタリング時に「可読性の考慮が不要なデータ塊」と「動作・見た目を規定するコード本体」を明確に区別し、参照しやすくするための分類一覧。

---

## 1. 純粋なデータ塊（JSファイル：可読性考慮不要）

いずれも `site-public/assets/` に配置され、グローバル変数にインデックスや辞書データを代入するだけの自動生成1行ファイル。

| ファイル | サイズ | 行数 | 定義しているデータ | 読み込み元 |
| --- | ---: | ---: | --- | --- |
| `site-public/assets/search-index.js` | 14.4 MB (14,786 KB) | 1 | `window.P2RDJ_INDEX`（全文検索インデックス） | `assets/search.js` から遅延読込 |
| `site-public/assets/headings.js` | 1.16 MB (1,184.2 KB) | 1 | `window.P2RDJ_HEADINGS`（サイドバー見出し検索用） | `assets/common.js` から遅延読込 |
| `site-public/assets/tooltips.js` | 1.04 MB (1,064.7 KB) | 1 | `window.P2RDJ_TIPS`（特性・状態ホバー解説辞書） | `assets/common.js` から遅延読込 |
| `site-public/assets/glossary-data.js` | 810 KB (809.9 KB) | 1 | `window.P2RDJ_GLOSSARY`（対訳表データ） | `assets/glossary.js` から遅延読込 |
| `site-public/assets/toc-data.js` | 22.1 KB (22.07 KB) | 1 | `window.P2RDJ_TOC_TREE`（目次ツリーのJSON構造） | `assets/toc.js` から動的読込（旧 `toc.js` 1行目から分離済み） |

---

## 2. 静的HTML（索引・一覧・本文データ）

固有の動作ロジックは持たず（共通 `<script>` 読み込みのみ）、大半が生成されたレコード群や本文HTMLで構成されている。

### 2-1. 索引・一覧HTML

| ファイル | サイズ | 主なデータ内容 | 備考 |
| --- | ---: | --- | --- |
| `site-public/subject-index.html` | 7.85 MB (7,852.3 KB) | 大量の `<tr>` テーブル行データ | 末尾付近に列幅定義データ `window.IDXCOLS`（689 B）をインライン埋め込み。`assets/subject.js` を読込 |
| `site-public/splash-index.html` | 1.60 MB (1,596.6 KB) | 見出し一覧の大量の `<li>` 群 | 共通スクリプトのみ |
| `site-public/spell-list.html` | 1.20 MB (1,199.7 KB) | 呪文テーブルの大量の `<tr>` 群 | 列幅定義データ `window.IDXCOLS`（689 B）あり。`assets/subject.js` を読込 |
| `site-public/index.html` | 984 KB (984.3 KB) | `<div class="full-toc">` 内の総目次ツリーHTML | 共通スクリプトのみ |
| `site-public/monster-index.html` | 55 KB (54.6 KB) | モンスター索引リスト | 共通スクリプトのみ |

### 2-2. 個別ページ群

| パス | ファイル数 | 合計サイズ目安 | 内容 |
| --- | ---: | ---: | --- |
| `site-public/pages/*.html` | 1,110 | 約 45 MB | ルール本文HTML。全ファイル共通で `window.P2RDJ_BASE="../"`、`../assets/common.js`、`../assets/toc.js` のみ読込（個別スクリプトなし） |

---

## 3. メタデータ・レポート

ビルド時の出力情報やレポートファイル。サイト内のHTML/JSからは参照されていない。

| ファイル | サイズ | 行数 | 内容 |
| --- | ---: | ---: | --- |
| `site-public/manifest.json` | 331 KB (330.6 KB) | 12,333 | 収録ページ・変換統計・除外ページ・相互参照等のビルドメタデータ（サイト内未参照） |
| `site-public/english-name-unknown.md` | 4.4 KB | 73 | 英語名未設定エントリのレポート一覧 |

---

## 4. 動作・見た目を規定するコード本体（リファクタリング主対象）

上記データ塊を除いた、実質的なロジック・スタイル・軽量UIシェル。

### 4-1. JavaScript（計 約 75 KB / 約 1,515行）

| ファイル | サイズ | 行数 | 役割 |
| --- | ---: | ---: | --- |
| `site-public/assets/subject.js` | 43.2 KB | 863 | 目的別索引・呪文リストのフィルタ、コンボボックス、列表示、ソート、URLハッシュ管理 |
| `site-public/assets/common.js` | 11.7 KB | 235 | テーマ切替、目次/アウトライン開閉、見出し検索、検索語ハイライト、見出しアンカー注入、ツールチップ |
| `site-public/assets/search.js` | 8.3 KB | 152 | 全文検索のクエリ解析・スコアリング・結果描画 |
| `site-public/assets/toc.js` | 8.0 KB | 182 | 目次ツリーDOMの遅延構築・開閉アコーディオン制御（データ部は `toc-data.js` へ分離済み） |
| `site-public/assets/glossary.js` | 4.0 KB | 83 | 対訳表の絞り込み・描画・ハッシュ復元 |

### 4-2. CSS

| ファイル | サイズ | 行数 | 役割 |
| --- | ---: | ---: | --- |
| `site-public/assets/style.css` | 47.7 KB | 807 | サイト全体のスタイル定義 |
| `site-public/assets/custom.sample.css` | 1.4 KB | 19 | カスタムCSSのサンプル |

### 4-3. 軽量UIシェルHTML

| ファイル | サイズ | 役割 |
| --- | ---: | --- |
| `site-public/search.html` | 3.3 KB | 全文検索UIの枠（`assets/search.js` を読込） |
| `site-public/glossary.html` | 3.9 KB | 対訳表UIの枠（`assets/glossary.js` を読込） |
| `site-public/license.html` | 10.6 KB | 出典・ライセンス説明ページ |

### 4-4. 補足（その他の静的アセット）

| ファイル | サイズ | 役割 |
| --- | ---: | --- |
| `site-public/assets/favicon.svg` | 0.23 KB | ファビコン（SVG） |
| `site-public/assets/favicon.png` | 0.26 KB | ファビコン（PNG） |

---

## リファクタリング時の参照メモ

- **可読性配慮が不要（機械生成データ）**: セクション 1、セクション 2、セクション 3
- **整理・リファクタリング対象**: セクション 4
- **注意点**: `subject-index.html` と `spell-list.html` に含まれるインラインの `window.IDXCOLS` は、`assets/subject.js` が列メニューや幅計算で参照しているデータなので、コード変更時は整合性に注意すること。
