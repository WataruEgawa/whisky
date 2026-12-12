# ウイスキーのアトリエ

飲んだウイスキーを記録して世界の産地にスタンプを集める「蒸溜所めぐりスタンプ帖」と、6つのスタイルのキャラクターと学ぶ物語・蒸溜工房・クイズの静的Webアプリ。ワインのアトリエ（`WataruEgawa/wine`）と同じ作り。ビルド不要（`index.html` をそのまま配信）。

- **地図**：本物の国境・州県の形の世界地図（ヨーロッパ拡大あり）から国を選び、国ごとの産地地図（6か国・32産地）で産地を選ぶ。記録すると国と産地にスタンプが押される。対象は14か国（イングランド・ウェールズ・フランス・スウェーデン・台湾・インド・南アフリカ・ニュージーランドは国のスタンプのみ）。スコットランドはスペイサイド・ハイランド・ローランド・アイラ・キャンベルタウン・アイランズの6産地。
- **銘柄**：Supabase の銘柄データベース（`whisky_brands`、156銘柄）を、銘柄・蒸溜所・産地・樽で検索（ひらがな・アルファベットでも可）。国・種類（シングルモルト、バーボンなど）で絞り込み、「飲んだ！」でそのまま記録。リストにないウイスキーも国・産地を選んで記録できる。
- **記録**：飲んだ日・おいしさ（★5）・メモ。編集・削除、称号。記録はこの端末のブラウザ内（localStorage）だけに保存。記録の前に20歳以上の確認。
- **物語・蒸溜工房・図鑑・クイズ**：12章の物語（製麦から熟成・テイスティングまで）、ピート・蒸溜器・樽・熟成年数を選ぶ蒸溜工房、種類と樽の図鑑、学習クイズ。

## 構成

```
index.html          画面の枠
js/app.js           入口・物語・蒸溜工房・図鑑・クイズ・ルーティング（スタンプラリーの画面を RALLY_PAGES から読み込む）
js/rally.js         スタンプラリー（地図・国・産地・銘柄検索・記録・称号）
js/config.js        Supabase の URL と公開キー
data/content.js     キャラクター・物語・産地・図鑑・クイズの文章
data/geo.js         国と産地の定義（ID・名前・座標・説明・地図で塗る州県）。DB の country / area と対応
data/maps.js        地図の形（生成物。地図を開いたときに読み込む）
css/atelier.css     全体と物語の見た目（ワインのアトリエと共通の土台＋ウイスキーの配色）
css/rally.css       スタンプラリーの見た目
scripts/build-map.mjs   data/maps.js を Natural Earth の境界データから生成
scripts/seed-sql.mjs    supabase/seed/whisky_brands.psv から投入用 SQL を生成
supabase/           テーブル定義（migrations/）と銘柄データ（seed/）
```

キャラクターの絵はボトル型の SVG を `js/app.js`（`charSvg`）で描いている。画像に差し替えるときは `portrait()` を書き換える。

## Supabase

ワイン・日本酒アプリと同じ Supabase プロジェクト「drinks」（`https://kpspqsbavpdiycegfyjw.supabase.co`）に、別テーブル `whisky_brands` を置いている（2026-12-12 作成・156銘柄投入済み）。誰でも読めるが API からは書き込めない（RLS）。公開キー（`sb_publishable_...`）は `js/config.js` にあり、ブラウザに渡る前提のもの。secret キーや service_role キーは置かない。

銘柄を足す・直すとき：

1. `supabase/seed/whisky_brands.psv` に1行追加（`銘柄|英語名|蒸溜所・メーカー|国|産地ID|地区|種類|樽・特徴,樽・特徴|説明`）。国と産地IDは `data/geo.js` のもの。地図に産地がなければ産地IDは空欄。種類は `single_malt blended_malt blended grain pot_still bourbon rye tennessee american`。
2. `node scripts/seed-sql.mjs` で `supabase/seed/whisky_brands.sql` を作り、Supabase の SQL エディタ（またはチャットから Supabase コネクタ経由）で実行。銘柄名＋蒸溜所が同じ行は上書きされる。

アプリは読み込んだ銘柄を端末にキャッシュするので、オフラインでも前回のデータで検索できる。

## 地図

産地を足すときは `data/geo.js` に追加し、地図を作り直す（Natural Earth はパブリックドメイン）。世界地図は英国をイングランド・スコットランド・ウェールズ・北アイルランドに分けた map units のデータを使う。

```
B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -L -o ne50u.geojson  $B/ne_50m_admin_0_map_units.geojson
curl -L -o ne10a1.geojson $B/ne_10m_admin_1_states_provinces.geojson
node scripts/build-map.mjs ne50u.geojson ne10a1.geojson
```

産地の塗り分けは州・県（スコットランドは自治体と島）単位の目安で、公式の生産区分の正確な境界ではない。アイラ島・スカイ島などは島ごとに塗り分けている。キャンベルタウンはキンタイア半島がアーガイル本土と同じ形のため、ピンのみ。

---

登場人物は創作。実在の蒸溜所・銘柄の情報は公開情報をもとにした学習用の要約で、各社とは関係ありません。20歳未満の飲酒は法律で禁止されています。
