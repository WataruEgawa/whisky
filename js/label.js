/* Fictional label excerpts, with short readings and optional technical notes. */
(() => {
  'use strict';
  const categories = ['スコッチウイスキー協会・分類', 'https://www.scotch-whisky.org.uk/discover-scotch/enjoying-scotch/scotch-whisky-categories/'];
  const samples = [
    {
      name: 'モルト', stop: 'speyside', type: 'single_malt', country: 'scotland', caption: 'SCOTLAND',
      lines: [
        ['Speyside', 'スペイサイド', 'スペイサイドは蒸溜した地域', 'スコットランドの産地の一つです。どこで造られたかを知る手がかりになります。',
          'スコッチの種類に添えて Speyside と名乗るには、使われた原酒がすべてこの地域で蒸溜されている必要があります。',
          '産地に「スペイサイド」。蒸溜所の名前もわかれば一緒に残します。'],
        ['Single Malt Scotch Whisky', 'シングルモルト・スコッチウイスキー', '一つの蒸溜所のモルト', 'シングルモルトの「シングル」は、蒸溜所が一つという意味。複数の樽の原酒を合わせることもできます。',
          'スコッチのシングルモルトは、穀物に大麦麦芽だけを使い、同じ蒸溜所で仕込み・発酵を行い、銅製の単式蒸溜器で蒸溜します。',
          '種類は「シングルモルト」。特定の樽番号が書かれていれば、樽の欄にも残せます。'],
        ['12 Years Old', 'トゥエルブ・イヤーズ・オールド', '最も若い原酒が12年', 'スコッチの年数は、使った原酒のうち熟成期間が最も短いものを基準に表示します。',
          'たとえば12年と18年の原酒を合わせた場合、表示できるのは12年です。配合の割合が変わっても同じです。',
          '熟成年数に「12年」。同じ銘柄で年数が違うときの目印になります。']
      ],
      refs: [categories, ['産地と年数の表示（PDF）', 'https://www.scotch-whisky.org.uk/media/2387/guidance-for-bottlers-and-producers_2025.pdf#page=7']]
    },
    {
      name: 'ブレンド', stop: 'scotland', type: 'blended', country: 'scotland', caption: 'SCOTLAND',
      lines: [
        ['Blended Scotch Whisky', 'ブレンデッド・スコッチウイスキー', 'モルトとグレーンを合わせる', '大麦麦芽から造るモルトと、ほかの穀物も使えるグレーン。両方の原酒を合わせたスコッチです。',
          'Blended Malt Scotch Whisky と書かれていたら、複数の蒸溜所のシングルモルトを合わせたもの。Malt の一語で中身が変わります。',
          '種類は「ブレンデッド」。似た名前の「ブレンデッドモルト」と区別できます。'],
        ['Sherry Cask Finish', 'シェリーカスク・フィニッシュ', '最後の熟成にシェリー樽を使用', 'フィニッシュとは、熟成の終盤で別の樽に移してさらに寝かせること。この例では以前シェリーを入れていた樽です。',
          '仕上げの樽は前の中身を抜いてから使います。この表記だけでは、最初に使った樽の種類や、仕上げの期間まではわかりません。',
          '樽の欄に「シェリー樽仕上げ」。最初からその樽で熟成したものと区別できます。'],
        ['40% vol', 'アルコール度数', 'アルコール度数は40%', 'vol は体積を表します。スコッチウイスキーは瓶詰め時のアルコール度数が40%以上と定められています。',
          'この例には熟成年数の表示がありません。年数の記載がないスコッチにも、オーク樽で少なくとも3年の熟成が必要です。',
          '度数に「40%」、熟成年数には「年数表記なし」と残せば、後で見分けられます。']
      ],
      refs: [categories, ['樽仕上げと度数', 'https://www.scotch-whisky.org.uk/discover-scotch/faqs/']]
    },
    {
      name: 'バーボン', stop: 'kentucky', type: 'bourbon', country: 'usa', caption: 'UNITED STATES',
      lines: [
        ['Distilled in Kentucky', 'ディスティルド・イン・ケンタッキー', 'ケンタッキー州で蒸溜', 'Distilled in の後に続くのは蒸溜した場所です。この例では、米国のケンタッキー州を指します。',
          'Bottled in は瓶詰めした場所を示します。地名の前の動詞を見ると、どの工程がその土地で行われたのかがわかります。',
          '国は「アメリカ」、産地は「ケンタッキー」。瓶詰めした場所は必要ならメモに。'],
        ['Straight Bourbon Whiskey', 'ストレート・バーボンウイスキー', 'ストレートは熟成の手がかり', 'ストレート・バーボンは、内側を焦がした新品のオーク樽で少なくとも2年熟成しています。',
          'バーボンは穀物の配合のうちトウモロコシが51%以上。Straight が付くと、熟成期間の下限も読み取れます。',
          '種類は「バーボン」。実際の年数がなければ「2年」と断定せず、メモに「Straight」と残します。'],
        ['90 Proof', 'ナインティ・プルーフ', '米国の90プルーフは45%', '米国のプルーフは、アルコール度数を2倍した値です。数字を半分にすると、見慣れたパーセント表示に直せます。',
          'たとえば80 Proof は40%、100 Proof は50%。米国の表記を読むときに使える換算です。',
          '度数は「45%」にそろえると、ほかの記録と比べやすくなります。']
      ],
      refs: [
        ['米国TTB・バーボンの分類（PDF）', 'https://www.ttb.gov/system/files/2024-11/Distilled_Spirits-_Chart_of_Products_and_Label_Options--_FINAL.pdf#page=2'],
        ['プルーフ', 'https://www.ttb.gov/spirits/faq.shtml'],
        ['蒸溜地の表示', 'https://www.law.cornell.edu/cfr/text/27/5.66']
      ]
    }
  ];

  // The page leaves the current example in place on a trip to the journal.
  let sampleIndex = 0, lineIndex = 0;

  function reading(sample) {
    const [, pronunciation, heading, body, detail, tip] = sample.lines[lineIndex];
    return `<small>0${lineIndex + 1} / 03　<span>${pronunciation}</span></small>
      <h2>${heading}</h2><p>${body}</p>
      <details><summary>もう少し詳しく</summary><p>${detail}</p></details>
      <div class="lg-tip"><strong>記録のヒント</strong>${tip}</div>`;
  }

  function example() {
    const sample = samples[sampleIndex];
    return `<div class="lg-spread">
      <div class="lg-print">
        ${Bottle.art(sample.type, sample.country)}
        <div class="lg-label" role="group" aria-label="ラベルの文字">
          <small>ATELIER &nbsp; · &nbsp; N° 0${sampleIndex + 1}</small>
          ${sample.lines.map(([word], i) => `<button data-lg-line="${i}" aria-pressed="${lineIndex === i}" aria-controls="lg-reading">
            <span aria-hidden="true">${i + 1}</span>${word}</button>`).join('')}
          <small>${sample.caption}</small>
        </div>
      </div>
      <div id="lg-reading" aria-live="polite" aria-atomic="true">${reading(sample)}</div>
    </div>
    <div class="lg-actions">
      ${btn(`data-stop="${sample.stop}"`, 'この産地を学ぶ')}
      ${btn('data-rquick', '記録する（20歳以上）', 'primary')}
    </div>
    <p class="lg-refs">参考資料　${sample.refs.map(([title, href]) =>
      `<a href="${href}" target="_blank" rel="noopener noreferrer">${title}</a>`).join('　')}</p>`;
  }

  function page() {
    return `<section class="label-guide">
      ${head('ラベルの読み方', 'LABEL GUIDE')}
      <div class="lg-switch" role="group" aria-label="ラベルの見本">
        ${samples.map((sample, i) => `<button data-lg-sample="${i}" aria-pressed="${i === sampleIndex}" aria-controls="lg-example">${sample.name}</button>`).join('')}
      </div>
      <p class="lg-instruction">見本のラベルから、気になる行を選んでください。</p>
      <div id="lg-example">${example()}</div>
      ${btn('data-go="learn"', '‹ 学ぶに戻る')}
    </section>`;
  }

  // Handle local controls before app.js can redraw the page and save progress.
  document.addEventListener('click', event => {
    const target = event.target.closest('.label-guide button[data-lg-sample], .label-guide button[data-lg-line]');
    if (!target) return;
    event.stopPropagation();
    if (target.getAttribute('aria-pressed') === 'true') return;
    for (const button of target.parentElement.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === target));
    }
    if (target.dataset.lgSample !== undefined) {
      sampleIndex = Number(target.dataset.lgSample);
      lineIndex = 0;
      document.getElementById('lg-example').innerHTML = example();
    } else {
      lineIndex = Number(target.dataset.lgLine);
      const note = document.getElementById('lg-reading');
      note.innerHTML = reading(samples[sampleIndex]);
      // In shorter viewports keep the explanation clear of the fixed bottom bar.
      note.querySelector('p').scrollIntoView({ block: 'nearest' });
    }
  }, true);

  window.LabelGuide = { page };
})();
