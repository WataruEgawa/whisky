# ウイスキーのアトリエ

一杯の印象を記録し、絵で香りを学べるウイスキーの手帳です。**飲酒せずにすべての学習スタンプと称号を集められます。**

[アプリを開く](https://whisky-nu.vercel.app/) · [Kagile Games](https://kagilegames.vercel.app/)

## 遊び方

- **産地の旅**　14か国・40地点（6か国の32産地と、イングランド・ウェールズ・フランス・スウェーデン・台湾・インド・南アフリカ・ニュージーランドの8か国）を収録。世界地図や国別の一覧で行き先を選び、紹介文を読んで三択問題に正解すると学習スタンプを獲得します。ホームから次の未習得地点に進めます。
- **スタンプ帳**　地点ごとのスタンプと9つの称号を確認できます。学習スタンプ数と物語の修了章数を記念カードにして画像保存・共有できます。日記の内容は画像に入りません。
- **学ぶ**　ウイスキーのスタイルをモチーフにした6人と全12章の物語を進めます。各章の確認問題に正解すると「見学のしおり」で図解と応用問題に進めます。学習クイズの復習や蒸溜工房のシミュレーションも楽しめます。
- **銘柄・日記**　20歳以上の確認後、銘柄・蒸溜所・産地・樽で検索できます。同梱した156銘柄から、掲載のある国・産地ごとに今週のおすすめを紹介します。日本時間の月曜0時に掲載順で交代し、1銘柄の場合は着目点が変わります。
- **記録**　「一杯を記録」から銘柄名だけで保存できます。候補を選べば銘柄情報が入ります。日付、好み、香りの絵、メモのほか、熟成年数・樽の種類や番号・瓶詰め業者・度数・飲み方、料理、価格、場所と味わい6項目（香り・煙の香り・樽の香り・甘み・コク・余韻）を任意で入力できます。編集・削除のほか「同じ銘柄で記録」で印象や日付を引き継がず新しい記録を作れます。日記の件数は学習スタンプや称号に影響しません。
- **振り返り**　銘柄・メモ・詳細項目や香りで絞り込み、2件の記録を比較します。香りの絵を押すと解説を開けます。香り付きの★4以上の記録が2件以上ならその中で、それ以外は全記録でよく選んだ香りを集計します。
- **香り図鑑**　6つのイラスト、18の表現例、基礎・応用各6問。解説からミニクイズと復習に進めます。
- **ラベルの読み方**　架空のラベル3枚から、各3つの用語の解説と記録のヒントを開けます。ボトルの挿絵は実在商品の写真ではありません。
- **設定**　端末連動・ライト・ダークの表示切り替え、年齢確認の解除、JSONの書き出し・読み込み、読み込み前の状態への復元ができます。年齢確認の結果と表示テーマはバックアップに含まれません。

進捗と日記はブラウザの localStorage（`whisky-atelier-v1`）に保存します。従来の日記はそのまま残り、学習スタンプは `study` に独立して保存します。端末やブラウザを移す前に設定からバックアップしてください。日記がある場合は20歳以上の確認が必要です。

## 起動と配信

ビルド不要の静的サイトです。リポジトリのルートで `python3 -m http.server 8000` を実行し、[localhost](http://localhost:8000/) を開きます。HTTPS または localhost で初回のキャッシュが完了すると、オフラインでも地図や学習、同梱の銘柄検索を利用できます。静的ファイルの追加・変更時は `sw.js` の `files` を確認し、`revision` を更新してください。

## 構成

```
index.html              画面の枠とスタイル・スクリプトの読み込み順
js/app.js               状態保存、物語、工房、図鑑、クイズ、操作処理
js/travel.js            ホーム、画面遷移、共通ナビ、サービスワーカーの登録
js/rally.js             地図、学習スタンプ、称号、年齢確認、銘柄検索、日記
js/journal.js           日記、味わい6項目、香り別の集計、2件の比較
js/bottle.js            種類に応じたボトルの挿絵
js/senses.js            香り図鑑、例文、確認クイズと復習
js/label.js             ラベルの見本、用語解説と出典
css/desk.css            表紙と学習の入口、銘柄一覧のレイアウト
assets/desk.webp        表紙。aroma、shelf、chapters は香り・瓶・章の挿絵シート
js/fieldguide.js        見学のしおり、切り替え式の図解、応用問題
js/settings.js          テーマ、バックアップ、記念カードの生成と共有
js/config.js            Supabase の URL と公開キー
data/content.js         キャラクター、物語、産地、図鑑、クイズの文章
data/geo.js             国と産地のID、座標、説明、地図の塗り分け
data/journey.js         各地点の確認問題と産地別地図のない国の説明
data/maps.js            地図の形状データ
data/catalog.js         同梱銘柄の生成データ
css/                    atelier.css の基本スタイル、travel.css の共通画面とテーマ、機能別のCSS
assets/                 ホームの journey.webp、assets/people/ の人物画
sw.js                   静的ファイルのキャッシュとオフライン対応
scripts/build-map.mjs   Natural Earth の境界データから地図を生成
scripts/build-catalog.mjs  銘柄データから同梱用の JavaScript を生成
scripts/seed-sql.mjs    銘柄データから投入用の SQL を生成
supabase/               テーブル定義（migrations/）と銘柄データ（seed/）
```

## Supabase

ワイン・日本酒アプリと同じ Supabase プロジェクト「drinks」（`https://kpspqsbavpdiycegfyjw.supabase.co`）に、別テーブル `whisky_brands` を置いている（2026-12-12 作成・156銘柄投入済み）。誰でも読めるが API からは書き込めない（RLS）。公開キー（`sb_publishable_...`）は `js/config.js` にあり、ブラウザに渡る前提のもの。secret キーや service_role キーは置かない。

### 銘柄の追加と修正

1. `supabase/seed/whisky_brands.psv` に1行追加（`銘柄|英語名|蒸溜所・メーカー|国|産地ID|地区|種類|樽・特徴,樽・特徴|説明`）。国と産地IDは `data/geo.js` のもの。地図に産地がなければ産地IDは空欄。種類は `single_malt blended_malt blended grain pot_still bourbon rye tennessee american`。
2. `node scripts/build-catalog.mjs` を実行し、更新した `data/catalog.js` と元のPSVを一緒にコミットします。
3. `node scripts/seed-sql.mjs` で `supabase/seed/whisky_brands.sql` を作り、Supabase の SQL エディタ（またはチャットから Supabase コネクタ経由）で実行。銘柄名＋蒸溜所が同じ行は上書きされる。

銘柄検索はオンラインの更新に失敗した場合も、前回取得したデータか同梱データで利用できます。週替わりの紹介には同梱データを使います。

## 地図

産地を足すときは `data/geo.js` と `data/journey.js` に同じIDで産地と問題を追加し、地図を作り直します。産地別地図のない国の問題には国IDを使います。既存のIDは保存済みの進捗と対応しています。Natural Earth の境界データはパブリックドメインです。世界地図は英国をイングランド・スコットランド・ウェールズ・北アイルランドに分けた map units のデータを使う。

```
B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -L -o ne50u.geojson  $B/ne_50m_admin_0_map_units.geojson
curl -L -o ne10a1.geojson $B/ne_10m_admin_1_states_provinces.geojson
node scripts/build-map.mjs ne50u.geojson ne10a1.geojson
```

産地の塗り分けは州・県（スコットランドは自治体と島）単位の目安で、公式の生産区分の正確な境界ではない。アイラ島・スカイ島などは島ごとに塗り分けている。キャンベルタウンはキンタイア半島がアーガイル本土と同じ形のため、ピンのみ。

---

登場人物は創作。実在の蒸溜所・銘柄の情報は公開情報をもとにした学習用の要約で、各社とは関係ありません。20歳未満の飲酒は法律で禁止されています。
