# p2rdj オフライン版

[p2rdj](https://w.atwiki.jp/p2rdj/)（Pathfinder 2e Remaster 日本語有志翻訳）のテキストを、オフラインで閲覧できる形に整えた非公式・無料・非営利のプロジェクトです。  
Paizo Inc. および p2rdj 運営の公式製品ではありません。

## 本プロジェクトについて

- **出典**: <https://w.atwiki.jp/p2rdj/>（翻訳は p2rdj 有志）
- **許諾**: 本オフライン版は、p2rdj 管理者の許諾を得て作成しています。
- **対象範囲**: 目録で出典書籍を特定できた ORC のルール機能テキストのみ（OGL 由来・設定本文・混在ページ・Legacy・協会プレイ・PRD 外・Player's Guide・アドベンチャー内容・画像・添付・広告・サイトメニューは含みません）
- **オフライン版編集者**: 2XXP（ちょめP）（連絡先: `kurakikurakikurakikuraki@gmail.com`）
- **データ取得日・版情報**: 最新のビルド番号・版は [`site-public/license.html`](./site-public/license.html) をご覧ください。

有志翻訳と機械的な整形を含むため、誤訳・未更新・表示崩れの可能性があります。内容が食い違う場合は公式書籍が正です。

## WEB版について

- **公開 URL**: <https://p2rdj.azlantlab.com/>
- オフライン版と同じものですが、WEB版には試験的な機能などが先行して実装されていることがあります。
- **WEB版管理者**: magelixir（まげ＝えりくさ）（連絡先: `magelixir@gmail.com`）

## オフライン版のダウンロード・使い方

> [!IMPORTANT]
> **正式版の配布元は <https://w.atwiki.jp/p2rdj/pages/3028.html> です。**  
> 通常の利用には、上記ページで配布されている正式版をご利用ください。

以下は、**試験的な最新リリースをダウンロードしたい方向け**の手順です。

1. [Releases](https://github.com/magelixir/p2rdj-offline/releases) ページから最新の配布 ZIP（`p2rdj-offline-YYYY-MM-DD.zip` 等）をダウンロードします。
   - ※ 右上の `Code` → `Download ZIP` ではなく、**Releases** の配布 ZIP を利用してください。
2. ZIP を任意のフォルダに展開します。
3. 展開したフォルダ内の `site-public/index.html` をブラウザで開きます。

各ビルドの変更内容は [`RELEASE_NOTES.md`](./RELEASE_NOTES.md) に記載しています。

## 開発・コントリビューション

本プロジェクトはAIを活用して開発しています。小規模チーム内で運営しているため、外部からの Pull Request（PR）は原則として受け付けていません。  
修正・機能追加・データ更新にご協力いただける場合は、以下の資料をご参照のうえ、magelixir（`magelixir@gmail.com`）までご連絡ください。

- **コントリビューション規約**: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- **運用・リリースルール**: [`AGENTS.md`](./AGENTS.md)
- **設計図・構造ガイド**: [`docs/p2rdj-offline_deploy_architecture.md`](./docs/p2rdj-offline_deploy_architecture.md) / [`docs/`](./docs)

※ `production` ブランチへの直接変更・PR 送信はできません（反映されると本番サイトが自動更新されます）。

## 出典・ライセンス・停止方針

ORC Notice、Attribution（書籍ごとの著者クレジット）、Paizo Community Use Policy、および停止方針の詳細は [`site-public/license.html`](./site-public/license.html) をご覧ください。
