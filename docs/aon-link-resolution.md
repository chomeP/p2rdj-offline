# AoN リンク決定フロー設計図

> [!NOTE]
> 生成側（`convert.py` および参照 JSON テーブル群）は本リポジトリ外で管理されています。本ドキュメントは **Issue #16 / PR #21（第 1〜3 段階）時点の確定仕様**（生成側と事実確認済み）を、リポジトリ側からも人間・AI が追跡できるようまとめたものです。

---

## 1. AoN リンク解決フロー（目的別索引 `subject-index.html`）

基本方針として、**英語名から AoN の URL を推測・捏造することは一切行わず**、根拠のある出典のみから決定する。  
実装上は、行の生成経路（見出し由来の通常行 vs 基本武器・防具の `#gen-*` 生成行）ごとに解決経路が分かれており、最後に例外テーブルが全経路へ最優先で一括適用される。

```mermaid
flowchart TD
    Start["目的別索引の対象行<br/>（原語名あり）"] --> P0{"例外テーブルに一致？<br/>aon-link-exceptions.json<br/>キー: (ページID#アンカーID)<br/>※全行収集後・重複統合前に一括適用"}

    P0 -->|"一致（最優先・上書き可）"| REx["例外 URL を採用<br/>出典: exception"]
    P0 -->|"不一致"| Split{"行の生成経路は？"}

    Split -->|"見出し由来の通常行"| H1{"1. 自見出しに AoN リンクあり？"}
    H1 -->|"あり"| REntry["見出しの AoN URL を採用<br/>出典: entry"]
    H1 -->|"なし"| H2{"2. 装備行で<br/>weapon-meta-aon.json に完全一致？"}
    H2 -->|"一致（武器 214 件）"| RWM1["AoN ID から URL を組み立て<br/>出典: weapon-meta"]
    H2 -->|"不一致"| H3{"3. 装備の子見出し（h5 等）で<br/>同一節の直近親に許可記事 URL あり？<br/>（Equipment / Weapons / Shields のみ）"}
    H3 -->|"あり"| RPar["親見出しの AoN URL を継承<br/>出典: parent（※索引行のみ）"]
    H3 -->|"なし / 章見出し・Armor 等"| RNone["未リンクのまま出力<br/>（名前からの URL 推測はしない）"]

    Split -->|"生成行（基本武器・防具 #gen-*）"| G1{"1. 英語名が<br/>aon-engname-supplement.json 由来？"}
    G1 -->|"一致（7 件）"| RSup["記録済み記事パスを採用<br/>出典: supplement"]
    G1 -->|"不一致"| G2{"2. weapon-meta-aon.json に<br/>英語名が完全一致？"}
    G2 -->|"一致（武器 214 件）"| RWM2["AoN ID から URL を組み立て<br/>出典: weapon-meta"]
    G2 -->|"不一致"| RNone

    REx --> Merge["重複コピー統合<br/>（リンク優先度の勝者コピーの<br/>aon_url / aon_src を採用）"]
    REntry --> Merge
    RWM1 --> Merge
    RPar --> Merge
    RSup --> Merge
    RWM2 --> Merge

    Merge --> Out["subject-index.html へ反映<br/>（.c-eng / .c-eng-inline）<br/>＋ manifest.json の aon_eng_links に集計"]
```

※ `parent`（見出し由来の通常行専用）と `supplement`（`#gen-*` 生成行専用）は適用対象の行が重ならず、同一行上で競合しない。

---

## 2. 出典区分・データソース一覧

| 出典区分（`aon_src` / `manifest.json`） | 適用経路・優先順 | 参照元（生成側） | 照合キー・条件 | 主な用途・備考 |
| --- | --- | --- | --- | --- |
| `exception` | **全経路で最優先**（上書き可・重複統合前に一括適用） | `aon-link-exceptions.json` | `(ページID#アンカーID)`<br/>例: `1887#gen-full-plate` / `2819#id_9b5ad9a6` | 個別抜け補完・タイポ吸収・Wiki 側誤リンク／Legacy リンクの上書き（26 件）。`manifest.json` に専用ブロック `aon_link_exceptions`（`entries` / `applied` / `orphans`）を記録 |
| `entry` | 通常行：1 番目 | Wiki 変換後の自見出し `<a href="https://2e.aonprd.com/...">` | 該当エントリ見出し | 全カテゴリ共通の主経路。重複コピー統合時はリンク優先度の勝者コピーを採用（PR #8） |
| `supplement` | 生成行（`#gen-*`）：1 番目（`weapon-meta` より優先） | `aon-engname-supplement.json` | 記録済み記事パス | 版内に原語ペアが存在しない基本武器・盾 7 件の補完表 |
| `weapon-meta` | 通常行（装備）：2 番目<br/>生成行（`#gen-*`）：2 番目 | `weapon-meta-aon.json` | 英語名の完全一致 | AoN 検索インデックス取得の武器メタデータ（214 件・Remaster 優先）。`#gen-*` の基本武器行等に対応 |
| `parent` | 通常行（装備の子見出し）：3 番目 | 同一ページ内の直近親見出し | 装備の子見出し（`h5` 等）かつ親 URL が `Equipment` / `Weapons` / `Shields` の 3 種のみ・節見出し非横断 | 子バリエーション（`Minor` / `Greater` / 材質別等・629 件）の親 URL 継承。**目的別索引の行のみ**に適用（詳細ページの子見出しにはアイコンを付けない）。`Armor.aspx`・`Rules.aspx` 等は非継承 |

※ `--mapping` CSV は日本語↔英語名の対応付け（個人版の編者翻訳等）用であり、AoN URL 解決には使用しない。

---

## 3. 例外テーブル収録内訳（PR #21 時点：26 件）

- **基本防具（12 件）**: `1887#gen-*`（`1887#gen-breastplate`, `1887#gen-chain-mail`, `1887#gen-full-plate` 等 → `Armor.aspx`）
- **巻物ランク別（10 件）**: `2042#id_*` → `Equipment.aspx?ID=2962`（Magic Scroll）
- **個別アイテム（2 件）**: `Goring Horn`（`2811#id_*` → `Equipment.aspx?ID=3186`）、`Boots of Bounding (Greater)`（`2051#id_*` → `Equipment.aspx?ID=3059`）
- **特技（2 件）**: `Winged Warrior Dedication`（`2819#id_*` → `Feats.aspx?ID=5527`）、`Standby Spell`（`3004#id_*` → `Feats.aspx?ID=9070`）

---

## 4. 設計ルール・品質保証

- **詳細ページへの非侵襲**: 親継承（`parent`）は目的別索引（`subject-index.html`）の原語リンクのみに適用し、詳細ページ（`pages/*.html`）の子見出し（`h5` 等）には同じ AoN アイコンを並べない。
- **誤継承ガード**: `parent` 継承は親見出しがアイテム記事 3 種（`Equipment` / `Weapons` / `Shields`）である場合のみ許可し、`Armor.aspx`・`Rules.aspx` 等や節をまたいだ継承は禁止する（防具記事は `exception` と `supplement` 経由で付与）。
- **孤立キー検知**: `aon-link-exceptions.json` のキーが元 Wiki の見出し変更等で参照先を失った場合、`manifest.json` の `aon_link_exceptions.orphans` に記録し、回帰チェックで失敗として検出する（PR #21 時点で孤立 0 件・26/26 適用済み）。
- **監査可能性**: 解決結果の出典別内訳は生成ごとに `manifest.json` の `aon_eng_links.by_src` に記録し、構造検証（親継承先と親見出し実リンクの全行一致確認等）で「URL 推測なし」を担保する。
- **公開版の到達水準（PR #21 時点）**: 全 8 カテゴリ（`feat` / `spell` / `action` / `background` / `equipment` / `condition` / `creature` / `trait`）の原語つき **5,802 / 5,802 行（100%）** がリンク済み（未リンク 0 件）。
