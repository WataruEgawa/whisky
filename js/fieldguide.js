/* Each pair illustrates an alternative or a different stage of the same chapter.
   The first answer in the source is the correct one, rotated for display. */
(function () {
  'use strict';
  const pages = [
    [
      ['製麦', 'grain', '大麦の発芽', 'sprout', '酵素が生まれる'],
      ['糖化', 'sprout', '酵素が働く', 'drop', 'デンプンが糖に'],
      '麦芽の中の酵素が、次の糖化で働きかけるのは何ですか？',
      ['デンプン', 'オーク樽', '煙の成分'],
      '発芽で生まれた酵素が、糖化の段階でデンプンを糖に変えます。'
    ],
    [
      ['ピートを使用', 'wind', '泥炭の煙', 'grain', '麦芽に煙の香り'],
      ['ノンピート', 'grain', '泥炭を使わず乾燥', 'sprout', '麦芽に仕上げる'],
      '「麦芽を乾かす時点で煙の香りが移った」と見学メモにあります。関連するのは？',
      ['ピート', 'シェリー樽', '酵母'],
      'ピートを焚いた煙の成分が、乾燥中の麦芽に移ります。ピートを使わない製法もあります。'
    ],
    [
      ['糖化', 'grain', '麦芽のデンプン', 'drop', '糖を含む麦汁'],
      ['発酵', 'drop', '麦汁', 'bubbles', 'もろみ'],
      '展示の「麦汁」と「もろみ」。糖化が終わり、まだ発酵していない段階の液体は？',
      ['ウォート', 'ウォッシュ', 'ニューポット'],
      '麦汁がウォート、発酵したもろみがウォッシュ、蒸溜したての原酒がニューポットです。'
    ],
    [
      ['酵素の働き', 'grain', 'デンプン', 'drop', '糖'],
      ['酵母の働き', 'drop', '糖', 'bubbles', 'アルコールと気体'],
      '発酵槽から泡が出ています。アルコールとともに生じる気体は？',
      ['二酸化炭素', '水素', '窒素'],
      '発酵では酵母が糖をアルコールと二酸化炭素に変えます。'
    ],
    [
      ['蒸溜器の形', 'still', '背の高いタイプ', 'wind', '軽やかになりやすい'],
      ['蒸溜の回数', 'still', '初溜', 'still', '再溜'],
      '見学先で「うちは3回蒸溜です」と説明されました。章の内容と合うのは？',
      ['一般的な2回のほかに3回の例もある', '必ず2回に限られる', 'すべての蒸溜所が3回行う'],
      'スコッチのモルトでは初溜と再溜の2回が一般的で、3回蒸溜する蒸溜所もあります。'
    ],
    [
      ['単式の例', 'still', 'ポットスチル', 'grain', 'モルトウイスキー'],
      ['連続式の例', 'tower', '柱状の蒸溜機', 'grain', 'グレーンウイスキー'],
      '小麦やトウモロコシを使った、軽やかなグレーンの展示に合う装置は？',
      ['連続式蒸溜機', '麦芽の乾燥炉だけ', '発酵槽だけ'],
      '連続式蒸溜機は、軽やかなグレーンウイスキーを効率よく造るのに使われます。'
    ],
    [
      ['バーボン樽', 'cask', '前にバーボンを熟成', 'wind', 'バニラのような香り'],
      ['シェリー樽', 'cask', '前にシェリーを熟成', 'wind', 'ドライフルーツの香り'],
      '「バニラを思わせる香り」という説明。章に登場した樽のうち、より近い例は？',
      ['バーボン樽', 'シェリー樽', '樽を使う前の麦汁'],
      'バーボン樽ではバニラ、シェリー樽ではドライフルーツなどの香りが現れやすいとされます。'
    ],
    [
      ['樽の中', 'cask', '原酒の熟成', 'drop', '時間とともに量が減る'],
      ['樽の外', 'cask', '少しずつ蒸発', 'wind', '天使の分け前'],
      '同じ期間でも蒸発による減り方が違う二つの貯蔵庫。気候の違いならどちらで減りやすい？',
      ['暑い土地の貯蔵庫', '寒い土地の貯蔵庫', '気候は関係しない'],
      '熟成中に蒸発する量は気候にも左右され、暑い土地では減りが早い傾向があります。'
    ],
    [
      ['シングルモルト', 'still', '一つの蒸溜所', 'grain', 'モルトのみ'],
      ['ブレンデッドの例', 'grain', 'モルトとグレーン', 'mix', '香味を調整'],
      '一つの蒸溜所のモルト原酒を、複数の樽から合わせました。樽が複数だとシングルモルトと呼べない？',
      ['呼べる。蒸溜所が一つだから', '呼べない。必ず一樽に限る', 'グレーンも必ず必要'],
      'シングルモルトの「シングル」は蒸溜所を指します。樽の数を指す言葉ではありません。'
    ],
    [
      ['バーボンの熟成', 'grain', 'トウモロコシが中心', 'cask', '内側を焦がした新樽'],
      ['樽の次の旅', 'cask', 'バーボンの使用済み樽', 'still', '他の産地でも活用'],
      'バーボンの熟成を終えた樽の行方を追う展示です。次の行き先の例は？',
      ['スコットランドの熟成庫', '必ず廃棄される', '再び新樽として扱われる'],
      'バーボンを熟成した後の樽は、スコットランドや日本などで再利用されます。'
    ],
    [
      ['歴史', 'book', '1920年代', 'still', '山崎で本格化'],
      ['産地の個性', 'cask', 'ミズナラ樽', 'wind', '白檀を思わせる香り'],
      '日本の蒸溜所造りの歴史展で、竹鶴政孝が学んだ土地にピンを立てます。どこでしょう？',
      ['スコットランド', 'ケンタッキー', '台湾'],
      'スコットランドで学んだ竹鶴政孝は、日本で蒸溜所造りに携わりました。'
    ],
    [
      ['外観のメモ', 'drop', '目で見た印象', 'book', '色合い'],
      ['香りのメモ', 'wind', '身近なものにたとえる', 'book', '果物・花・煙など'],
      '展示の解説を「外観」と「香り」に分けます。香りの欄に書くのは？',
      ['洋梨や蜂蜜のような印象', '明るい琥珀色', '透き通った色合い'],
      '外観と香りは別の項目に分けます。果物や花、煙など身近な言葉で香りを表せます。'
    ]
  ];

  // The figures are schematic. Every step is also labelled in text.
  const icons = {
    drop: 'M28 4C22 15 12 24 12 34a16 16 0 0 0 32 0C44 24 34 15 28 4ZM19 33q0 8 9 10',
    bubbles: 'M5 42q10-5 23 0t23 0M5 49q10-5 23 0t23 0M10 27a7 7 0 1 0 14 0 7 7 0 1 0-14 0M29 15a9 9 0 1 0 18 0 9 9 0 1 0-18 0M32 32a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 10v2',
    grain: 'M28 50V13m0 4q-8-6 0-14 8 8 0 14ZM28 30q-14-2-14-15 14 4 14 15Zm0 0q14-2 14-15-14 4-14 15ZM28 45q-14-2-14-15 14 4 14 15Zm0 0q14-2 14-15-14 4-14 15Z',
    sprout: 'M5 47q23-12 46 0M28 41V26Q10 25 8 9q18 1 20 17Zm0-4Q27 5 49 6q-1 15-21 16',
    still: 'M9 48q-7-14 2-21 9-5 9-16V6h9v7q1 9 10 15 7 7 0 20ZM29 6l20 6v11M8 41h32M13 35l3-4',
    tower: 'M5 49h46M11 49V10a7 7 0 0 1 14 0v39m6 0V22a7 7 0 0 1 14 0v27M11 13h14m-14 8h14m-14 8h14m-14 8h14m6-11h14m-14 8h14m-14 8h14',
    cask: 'M14 6h28q10 21 0 44H14Q4 27 14 6ZM11 14h34M8 20h40M8 36h40M11 42h34M23 6l-1 8m0 6v16m0 6 1 8M33 6l1 8m0 6v16m0 6-1 8',
    wind: 'M6 19h18a7 7 0 1 0-7-7M6 27h38a6 6 0 1 0-6-6M6 35h23a8 8 0 1 1-8 8',
    book: 'M28 15Q18 7 5 10v33q13-3 23 5 10-8 23-5V10q-13-3-23 5v33M11 19l10 2m-10 5 10 2m14-7 10-2m-10 9 10-2',
    mix: 'M4 10h6q12 0 18 18t16 18h7l-6-6m6 6-6 6M4 46h6q8 0 13-10m10-16q5-10 11-10h7l-6-6m6 6-6 6'
  };
  const icon = key => '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="' + icons[key] + '"/></svg>';
  const number = i => String(i + 1).padStart(2, '0');
  const done = i => state.done.includes(i);
  const applied = i => Array.isArray(state.applied) && state.applied.includes(i);
  let selected = -1, side = 0, choice = -1;

  function diagram(pair) {
    const [, a, x, b, y] = pair[side];
    return '<div class="fg-tabs" role="group" aria-label="図解を切り替え">' +
      [0, 1].map(j => '<button data-field-side="' + j + '" aria-pressed="' + (side === j) + '">' + pair[j][0] + '</button>').join('') +
      '</div><div class="fg-figure" aria-live="polite"><span>' + icon(a) + x +
      '</span><b aria-hidden="true">→</b><span>' + icon(b) + y + '</span></div>';
  }

  function question(i) {
    if (!done(i)) return '<p>物語の確認問題に正解すると、応用問題に挑戦できます。</p>' +
      btn('data-lesson="' + i + '"', '第' + (i + 1) + '章を読む', 'primary');
    const [, , prompt, options, why] = pages[i];
    const order = [0, 1, 2].map(k => (k + i + 1) % 3);
    const other = pages.findIndex((_, j) => done(j) && !applied(j));
    const next = pages.findIndex((_, j) => !done(j));
    const proceed = other >= 0 ? btn('data-field-chapter="' + other + '"', '次の応用問題へ', 'primary')
      : next >= 0 ? btn('data-lesson="' + next + '"', '第' + (next + 1) + '章を読む', 'primary')
        : btn('data-go="quiz"', 'クイズでもっと学ぶ', 'primary');
    return '<div class="fg-quiz"><small>応用問題' + (applied(i) ? '　✓ 合格済み' : '') + '</small><h3>' + prompt + '</h3>' +
      order.map((k, pos) => '<button class="fg-answer" data-field-answer="' + k + '"' +
        (choice >= 0 ? ' disabled' : '') + '><b>' + 'ABC'[pos] + '</b>' + options[k] + '</button>').join('') +
      (choice < 0 ? '' : '<div class="fg-result" tabindex="-1" role="status"><strong>' + (choice === 0 ? '正解！' : 'もう一度考えてみよう') +
        '</strong><p>' + why + '</p>' + (choice === 0 ? proceed : btn('data-field-retry', 'もう一度挑戦', 'primary')) + '</div>') + '</div>';
  }

  window.fieldGuide = function () {
    const learned = pages.filter((_, i) => done(i)).length;
    const completed = pages.filter((_, i) => done(i) && applied(i)).length;
    if (selected < 0 || (learned ? !done(selected) : selected !== 0)) {
      selected = Math.max(0, pages.findIndex((_, i) => done(i) && !applied(i)));
      if (!done(selected) && learned) selected = pages.findIndex((_, i) => done(i));
      choice = -1;
      side = 0;
    }
    const i = selected;
    return '<section class="fg">' + btn('data-go="learn"', '‹ 物語の章一覧', 'secondary') +
      '<div class="fg-head"><h2>見学のしおり</h2><span>応用合格 ' + completed + ' / ' + pages.length + '</span></div>' +
      '<div class="fg-spread"><article class="fg-sheet">' + chapterScene(i) + '<small>CHAPTER ' + number(i) + '</small><h2>' + LESSONS[i][0] + '</h2>' +
      diagram(pages[i]) + question(i) + '</article>' +
      '<div class="fg-notes"><h3>修了した章のメモ　' + learned + ' / ' + pages.length + '</h3>' +
      (learned ? pages.map((row, j) => !done(j) ? '' :
        '<article><small>' + number(j) + '　' + (applied(j) ? '✓ 応用合格' : '確認済み') + '</small><h3>' + LESSONS[j][0] +
        '</h3><p>' + row[4] + '</p><div>' + btn('data-field-chapter="' + j + '"', '図解と応用') +
        btn('data-lesson="' + j + '"', '読み返す', 'secondary') + '</div></article>').join('')
        : '<p>物語を読み進めると、ここに各章の要点が残ります。まずは図を切り替えてみましょう。</p>') +
      '</div></div></section>';
  };

  document.addEventListener('click', event => {
    const target = event.target.closest('button[data-field-chapter],button[data-field-side],button[data-field-answer],button[data-field-retry]');
    if (!target || target.disabled) return;
    event.stopPropagation();
    const d = target.dataset;
    if (d.fieldChapter !== undefined) {
      if (!pages[+d.fieldChapter] || !done(+d.fieldChapter)) return;
      selected = +d.fieldChapter;
      choice = -1;
      side = 0;
      return go('guide');
    }
    if (page !== 'guide') return;
    let focus = '.fg-answer';
    if (d.fieldSide !== undefined) {
      side = +d.fieldSide;
      focus = '[data-field-side="' + side + '"]';
    } else if (d.fieldAnswer !== undefined) {
      if (choice !== -1 || !done(selected)) return;
      choice = +d.fieldAnswer;
      if (choice === 0 && !applied(selected)) {
        if (!Array.isArray(state.applied)) state.applied = [];
        state.applied.push(selected);
        save();
      }
      focus = '.fg-result';
    } else {
      choice = -1;
    }
    render();
    const el = document.querySelector(focus);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'nearest' });
    }
  }, true);
})();
