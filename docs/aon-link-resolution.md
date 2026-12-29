# AoN リンク決定フロー設計図（ドラフト）

> [!NOTE]
> 生成側（`convert.py` および参照 JSON テーブル群）は本リポジトリ外で管理されているため、本ドキュメントは **Issue #16 / PR #21（第 1〜3 段階）時点の仕様** をリポジトリ側からも人間・AI が追跡できるよう整理した図解です（ちょめPさんによる事実確認前のドラフト）。

---

## 1. AoN リンク解決フロー（目的別索引 `subject-index.html`）

基本方針として、**英語名から AoN の URL を推測・捏造することは一切行わず**、根拠のある出典から優先順に解決する。

```mermaid
flowchart TD
    Start["目的別索引の対象行<br/>（原語名あり）"] --> P1{"1. 例外テーブルに一致？<br/>aon-link-exceptions.json<br/>キー: (ページID#見出しID)"}

    P1 -->|"一致（最優先・上書き可）"| R1["例外URLを採用<br/>出典: exception"]
    P1 -->|"不一致"| P2{"2. 自見出しに AoN リンクあり？<br/>（重複統合時はリンク優先度の勝者コピー）"}

    P2 -->|"あり"| R2["見出しの AoN URL を採用<br/>出典: entry"]
    P2 -->|"なし"| P3{"3. 装備／基本武器行で<br/>weapon-meta-aon.json に完全一致？"}

    P3 -->|"一致（武器 214 件）"| R3["AoN ID から URL を組み立て<br/>出典: weapon-meta"]
    P3 -->|"不一致"| P4{"4. 装備の子見出し（h5 等）で<br/>同一節の直近親にアイテム記事 URL あり？"}

    P4 -->|"あり（Equipment / Weapons / Shields のみ）"| R4["親見出しの AoN URL を継承<br/>出典: parent（※索引行のみ）"]
    P4 -->|"なし / 章見出し等"| P5{"5. aon-engname-supplement.json<br/>に一致？（原語ペアなし基本武器・盾 7 件）"}

    P5 -->|"一致"| R5["記録済み記事パスを採用<br/>出典: supplement"]
    P5 -->|"不一致"| RNone["未リンクのまま出力<br/>（名前からの URL 推測はしない）"]

    R1 --> Out["subject-index.html へ反映<br/>（.c-eng / .c-eng-inline）<br/>＋ manifest.json の aon_eng_links に集計"]
    R2 --> Out
    R3 --> Out
    R4 --> Out
    R5 --> Out
```

---

## 2. 出典区分・データソース一覧

| 優先順 | 出典区分（`manifest.json`） | 参照元（生成側） | 照合キー・条件 | 主な用途・備考 |
| :---: | --- | --- | --- | --- |
| 1 | 例外テーブル（`exception` 等） | `aon-link-exceptions.json` | `(ページID#見出しID)` | 個別抜け補完・タイポ吸収・Wiki 側誤リンク／Legacy リンクの**最優先上書き**（26 件）。孤立キーは `aon_link_exceptions.orphans` で回帰検知 |
| 2 | `entry` | Wiki 変換後の自見出し `<a href="https://2e.aonprd.com/...">` | 該当エントリ見出し | 全カテゴリ共通の主経路。重複コピー統合時はリンク優先度の勝者コピーを採用（PR #8） |
| 3 | `weapon-meta` | `weapon-meta-aon.json` | 英語名の完全一致（装備・基本武器行） | AoN 検索インデックス取得の武器メタデータ（214 件・Remaster 優先）。`#gen-*` の武器説明行等に対応 |
| 4 | `parent` | 同一ページ内の直近親見出し | 装備の子見出し（`h5` 等）かつ親がアイテム記事（`Equipment` / `Weapons` / `Shields`）・節見出し非横断 | 子バリエーション（`Minor` / `Greater` / 材質別等・629 件）の親 URL 継承。**目的別索引の行のみ**に適用（詳細ページの子見出しにはアイコンを付けない） |
| 5 | `supplement` | `aon-engname-supplement.json` | 記録済み記事パス | 版内に原語ペアが存在しない基本武器・盾 7 件の補完表 |

※ `--mapping` CSV は日本語↔英語名の対応付け（個人版の編者翻訳等）用であり、AoN URL 解決には使用しない。

---

## 3. 設計ルール・品質保証

- **詳細ページへの非侵襲**: 親継承（`parent`）は目的別索引（`subject-index.html`）の原語リンクのみに適用し、詳細ページ（`pages/*.html`）の子見出し（`h5` 等）には同じ AoN アイコンを並べない。
- **誤継承ガード**: `parent` 継承は親見出しがアイテム記事（`Equipment` / `Weapons` / `Shields`）である場合のみ許可し、`Rules.aspx` 等の章見出しリンクや節をまたいだ継承は禁止する。
- **孤立キー検知**: `aon-link-exceptions.json` のキー（`ページID#見出しID`）が元 Wiki の見出し変更等で参照先を失った場合、`manifest.json` の `aon_link_exceptions.orphans` に記録し、回帰チェックで失敗として検出する。
- **監査可能性**: 解決結果の出典別内訳は生成ごとに `manifest.json` の `aon_eng_links` に記録し、構造検証（親継承先と親見出し実リンクの全行一致確認等）で「URL 推測なし」を担保する。
- **公開版の到達水準（PR #21 時点）**: 全 8 カテゴリ（`feat` / `spell` / `action` / `background` / `equipment` / `condition` / `creature` / `trait`）の原語つき **5,802 / 5,802 行（100%）** がリンク済み（未リンク 0 件）。

---

## 4. 事実確認メモ（生成側レビュー用）

- [ ] `manifest.json` に記録される第 3 段階の正確な出典区分名（上表では仮に `exception` と記載）
- [ ] `parent`（第 1 段階）と `supplement`（既存 7 件）の実際の評価優先順（4 番目・5 番目が逆でないか）
- [ ] `parent` 継承の親 URL 許可リストに `Armor.aspx` を含むか（現状コメント記載どおり `Equipment` / `Weapons` / `Shields` のみか）
- [ ] `#gen-*` 基本防具（12 件）は `aon-link-exceptions.json` のキー形式が `(ページID#gen-...)` で統一されているか
