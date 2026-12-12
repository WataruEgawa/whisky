/* Countries and whisky areas of the stamp rally.
   id        : matches whisky_brands.country / whisky_brands.area in Supabase
   units     : Natural Earth map units painted for the country on the world map (ADM0_A3 codes; the UK is split
               into ENG / SCT / WLS / NIR from the map-units file, so Scotland and Ireland can be whisky countries)
   adm1      : Natural Earth admin-1 units drawn on the country map ("JPN" = every unit of Japan,
               "GBR:Scotland" = units of the UK whose geonunit is Scotland)
   map       : country map window [lonWest, lonEast, latSouth, latNorth] (null = no country map)
   areas     : lat/lon place the pin; tint lists admin-1 units painted for the area
               ("JP-01" = iso_3166_2 code, "r:Dublin" = every unit whose region is Dublin,
                "GB-AGB@-6.6,-5.95,55.55,55.97" = only the islands of that unit whose centre lies in the box).
               dx/dy nudge the label (map pixels) where pins sit close together; a negative dx puts the label left of the pin.
   Used by the browser (window.WHISKY_GEO) and by scripts/build-map.mjs (module.exports). */
(function (root) {
  'use strict';
  const C = (id, ja, en, units, adm1, map, areas = []) => ({ id, ja, en, units, adm1, map, areas });
  const A = (id, ja, en, lat, lon, desc, tint = [], dx = 0, dy = 0) => ({ id, ja, en, lat, lon, desc, tint, dx, dy });
  const JP = (...n) => n.map(x => 'JP-' + String(x).padStart(2, '0'));

  const countries = [
    C('scotland', 'スコットランド', 'Scotland', ['SCT'], ['GBR:Scotland'], [-7.9, -0.5, 54.55, 59.45], [
      A('speyside', 'スペイサイド', 'Speyside', 57.48, -3.2, 'スペイ川流域に蒸溜所が密集する、スコッチ最大の産地。洋梨や蜂蜜のような華やかさ、シェリー樽熟成の濃厚なモルトも多い。', ['GB-MRY']),
      A('highlands', 'ハイランド', 'Highlands', 57.05, -4.7, 'スコットランド北部の広大な産地。軽やかで華やかなものから、潮気や力強さを備えたものまで個性はさまざま。',
        ['GB-HLD', 'GB-PKN', 'GB-ABD', 'GB-ABE', 'GB-ANS', 'GB-DND', 'GB-STG']),
      A('lowlands', 'ローランド', 'Lowlands', 55.75, -3.55, 'エディンバラやグラスゴーのある南部。3回蒸溜の伝統もあり、花や草のように軽やかでやさしいモルトが多い。大規模なグレーン蒸溜所も。',
        ['GB-SCB', 'GB-DGY', 'GB-CLK', 'GB-FAL', 'GB-WLN', 'GB-EDH', 'GB-MLN', 'GB-ELN', 'GB-SAY', 'GB-NAY@-5.0,-4.0,55.2,56.0', 'GB-IVC', 'GB-RFW', 'GB-WDU', 'GB-NLK', 'GB-EDU', 'GB-GLG', 'GB-ERW', 'GB-EAY', 'GB-SLK', 'GB-FIF']),
      A('islay', 'アイラ', 'Islay', 55.78, -6.22, 'ヘブリディーズ諸島南端の島。ピート（泥炭）を焚いた麦芽による、スモーキーで潮の香りのするモルトの聖地。', ['GB-AGB@-6.6,-5.95,55.55,55.97'], -10, 8),
      A('campbeltown', 'キャンベルタウン', 'Campbeltown', 55.43, -5.6, 'キンタイア半島の港町。かつて30を超える蒸溜所が並んだ「ウイスキーの都」。いまは3つの蒸溜所が、塩気と厚みのある酒を造る。', [], -10, 10),
      A('islands', 'アイランズ', 'Islands', 57.3, -6.3, 'スカイ、オークニー、マル、ジュラ、アランなどの島々。公式の生産区分ではハイランドに含まれるが、島ごとの個性で親しまれる。',
        ['GB-ORK', 'GB-ELS', 'GB-HLD@-6.9,-5.6,56.75,57.75', 'GB-AGB@-6.7,-5.6,55.85,56.75', 'GB-NAY@-5.45,-5.0,55.4,55.75'], -10, -14)
    ]),
    C('ireland', 'アイルランド', 'Ireland', ['IRL', 'NIR'], ['IRL', 'GBR:Northern Ireland'], [-10.8, -5.2, 51.3, 55.5], [
      A('northern_ireland', '北アイルランド', 'Northern Ireland', 55.1, -6.5, 'アイルランド島の北東部（英国）。1608年の蒸溜免許にちなむブッシュミルズの地。アイリッシュウイスキーは島全体で造られる。', ['r:Northern Ireland']),
      A('dublin', 'ダブリン', 'Dublin', 53.35, -6.27, 'かつて世界のウイスキー取引の中心だった首都。2015年以降、新しい蒸溜所が次々に生まれている。', ['r:Dublin'], 14, 0),
      A('east_midlands', '東部・ミッドランド', 'East & Midlands', 53.45, -7.4, 'クーリー、キルベガン、タラモア、スレーンなど。現存最古級の蒸溜所から新しい蒸溜所までが並ぶ。', ['IE-LH', 'IE-MH', 'IE-WH', 'IE-OY', 'IE-LD', 'IE-KE'], -12, 0),
      A('cork', 'コーク', 'Cork', 51.92, -8.17, 'ミドルトン蒸溜所の地。ジェムソンやレッドブレストなど、アイリッシュの大半がここで造られる。', ['IE-CO']),
      A('south_east', '南東部', 'South East', 52.4, -7.0, 'ウォーターフォードやカーロウ。大麦の産地（畑）ごとの違いを追う蒸溜所もある。', ['r:South-East']),
      A('ireland_west', '西部', 'West', 52.6, -9.6, 'ケリー州ディングル半島からメイヨー、ゴールウェイまで。大西洋に面した小さな蒸溜所が点在する。', ['IE-KY', 'IE-G', 'IE-MO', 'IE-CE'], 0, -10)
    ]),
    C('usa', 'アメリカ', 'United States', ['USA'], ['USA'], [-125, -66.5, 24.3, 49.6], [
      A('kentucky', 'ケンタッキー', 'Kentucky', 37.7, -84.9, 'バーボンの故郷。石灰岩でろ過された水と、寒暖差の大きい気候が熟成を育む。', ['US-KY'], 0, 22),
      A('tennessee', 'テネシー', 'Tennessee', 35.8, -86.4, '樽詰め前にサトウカエデの木炭でろ過する「リンカーン郡製法」で知られるテネシーウイスキーの州。', ['US-TN'], -10, 18),
      A('indiana', 'インディアナ', 'Indiana', 39.9, -86.3, 'ローレンスバーグの大規模蒸溜所が、多くのブランドにライやバーボンの原酒を供給している。', ['US-IN'], -10, -10),
      A('texas', 'テキサス', 'Texas', 30.6, -98.2, '暑い気候で熟成が早く進む。クラフト蒸溜所による個性的なバーボンやコーンウイスキーが生まれている。', ['US-TX']),
      A('new_york', 'ニューヨーク', 'New York', 42.6, -74.8, '禁酒法以前はライの一大産地。2000年代からクラフト蒸溜が盛んになった。', ['US-NY'], -10, -10),
      A('us_west', '西部', 'West', 40.2, -110.5, 'コロラド、ユタ、ワシントン、オレゴン、カリフォルニア。アメリカン・シングルモルトなど新しいスタイルの拠点。', ['US-CO', 'US-UT', 'US-WA', 'US-OR', 'US-CA'])
    ]),
    C('canada', 'カナダ', 'Canada', ['CAN'], ['CAN'], [-136, -52, 41.5, 61], [
      A('ontario', 'オンタリオ', 'Ontario', 43.4, -80.6, 'デトロイト対岸のウィンザーにある大蒸溜所など、カナディアンウイスキーの中心地の一つ。', ['CA-ON'], 0, 20),
      A('prairies', '西部（平原州）', 'Prairies', 51.5, -105.5, 'アルバータやマニトバ。ライ麦や小麦の大産地で、ライ麦100%のウイスキーも造られる。', ['CA-AB', 'CA-SK', 'CA-MB', 'CA-BC']),
      A('nova_scotia', 'ノバスコシア', 'Nova Scotia', 45.6, -61.5, 'ケープブレトン島。スコットランド系移民の伝統を受け継ぐシングルモルト蒸溜所がある。', ['CA-NS'], -10, -14)
    ]),
    C('japan', '日本', 'Japan', ['JPN'], ['JPN'], [128.6, 146.2, 30.6, 45.8], [
      A('hokkaido', '北海道', 'Hokkaido', 43.1, 141.9, '余市と厚岸。冷涼で湿潤な気候と、海に近い熟成庫。スコットランドに似た環境として選ばれた土地。', JP(1)),
      A('tohoku', '東北', 'Tohoku', 38.9, 140.7, '宮城峡や安積。山あいの清流と霧に恵まれた蒸溜所が点在する。', JP(2, 3, 4, 5, 6, 7)),
      A('kanto', '関東', 'Kanto', 36.0, 139.1, '秩父の小さな蒸溜所が世界で評価を高め、各地にクラフト蒸溜所が続いている。', JP(8, 9, 10, 11, 12, 13, 14), 12, 6),
      A('koshinetsu', '甲信越・静岡', 'Koshinetsu & Shizuoka', 35.6, 138.4, '白州、駒ヶ岳、富士御殿場、静岡。名水の森と高地の蒸溜所が集まる。', JP(15, 19, 20, 22), -10, 18),
      A('hokuriku_tokai', '北陸・東海', 'Hokuriku & Tokai', 36.55, 137.0, '富山の三郎丸、愛知の知多など。日本酒や焼酎の蔵がウイスキー造りに挑む例も多い。', JP(16, 17, 18, 21, 23, 24), -10, -8),
      A('kinki', '近畿', 'Kinki', 34.9, 135.6, '山崎、長濱、明石。日本の本格ウイスキー造りが始まった土地。', JP(25, 26, 27, 28, 29, 30), -10, 14),
      A('chugoku_shikoku', '中国・四国', 'Chugoku & Shikoku', 34.4, 133.0, '広島の桜尾、岡山など。瀬戸内の温暖な気候で熟成する。', JP(31, 32, 33, 34, 35, 36, 37, 38, 39), 0, 18),
      A('kyushu', '九州・沖縄', 'Kyushu & Okinawa', 31.9, 130.5, '鹿児島の津貫や嘉之助など。焼酎蔵の技術と温暖な気候が、早く豊かな熟成を生む。', JP(40, 41, 42, 43, 44, 45, 46, 47))
    ]),
    C('australia', 'オーストラリア', 'Australia', ['AUS'], ['AUS'], [112, 154.5, -44, -10], [
      A('tasmania', 'タスマニア', 'Tasmania', -42.0, 146.8, '冷涼な島。1992年に禁止されていた蒸溜が再び認められて以来、クラフトウイスキーの島として知られる。', ['AU-TAS']),
      A('victoria', 'ビクトリア', 'Victoria', -37.5, 144.6, 'メルボルン周辺。ワイン産地の赤ワイン樽を使った熟成が特徴的。', ['AU-VIC'], 0, -12),
      A('western_australia', '西オーストラリア', 'Western Australia', -34.0, 117.9, '南西部のオールバニーなどに蒸溜所がある。', ['AU-WA'])
    ]),
    C('england', 'イングランド', 'England', ['ENG'], [], null),
    C('wales', 'ウェールズ', 'Wales', ['WLS'], [], null),
    C('france', 'フランス', 'France', ['FXX'], [], null),
    C('sweden', 'スウェーデン', 'Sweden', ['SWE'], [], null),
    C('taiwan', '台湾', 'Taiwan', ['TWN'], [], null),
    C('india', 'インド', 'India', ['IND'], [], null),
    C('south_africa', '南アフリカ', 'South Africa', ['ZAF'], [], null),
    C('new_zealand', 'ニュージーランド', 'New Zealand', ['NZL'], [], null)
  ];

  const geo = { countries };
  if (typeof module === 'object' && module.exports) module.exports = geo;
  else root.WHISKY_GEO = geo;
})(typeof window !== 'undefined' ? window : globalThis);
