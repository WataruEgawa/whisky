/* Illustrated aroma atlas. Card order is also the sprite order and the save ID.
   IDs 0–5 identify the picture questions, 6–11 the matching deeper questions. */
(() => {
  'use strict';
  const magazine = 'https://www.whiskymag.com/articles/';
  const sources = {
    esters: ['Whisky Magazine · エステル', magazine + 'in-praise-of-ester/'],
    newmake: ['Whisky Magazine · 熟成前の香り', magazine + 'spirit-of-the-times/'],
    malt: ['WSET · 麦芽と香り', 'https://www.wsetglobal.com/knowledge-centre/blog/2020/november/25/whisky-gifting-101-part-one/'],
    oak: ['WSET · 蒸溜酒の樽熟成', 'https://www.wsetglobal.com/news-insights/insight-opinion/the-alchemy-of-oak-barrel-ageing-in-spirits/'],
    peat: ['Scotch Whisky Association · ピート', 'https://www.scotch-whisky.org.uk/industry-insights/sustainability/responsible-peat-use/']
  };
  const cards = [
    {
      label: '果実', name: 'Orchard fruit', source: 'esters',
      clue: '青りんご、熟した洋梨、黄桃。',
      intro: '青りんごをかじったときの爽やかさと、熟した洋梨の甘い香り。ここでは柑橘と分けて扱います。',
      notes: [['青りんご', '青りんごを切ったようにみずみずしい。'], ['洋梨', 'よく熟れた洋梨の甘い香りが広がる。'], ['焼きりんご', '温かい焼きりんごのような濃い香り。']],
      title: '麦から洋梨の香りが生まれる理由',
      detail: 'りんごや洋梨のような香りには、エステルと呼ばれる成分が関わります。多くは酵母が働く発酵中に生まれ、蒸溜や樽熟成の間にも生じます。樽に入れる前から、すでに果実の香りが感じられることがあります。',
      question: '洋梨のような香りを生むエステルの多くができる工程は？',
      choices: ['発酵', '瓶詰め', '麦芽の粉砕']
    },
    {
      label: '柑橘', name: 'Citrus', source: 'newmake',
      clue: 'レモンの皮、オレンジ、みかん。',
      intro: 'みかんの皮をむいた瞬間の、指先に残る香り。オレンジのマーマレードにも似たところがあります。',
      notes: [['果汁', 'みかんの果汁のような明るい香り。'], ['皮', 'すりおろしたレモンの皮がふっと香る。'], ['煮詰めた皮', 'オレンジのマーマレードのように甘くほろ苦い印象。']],
      title: '熟成前の原酒にもある柑橘の香り',
      detail: '蒸溜したばかりで、まだ樽熟成をしていない原酒が「ニューメイク」です。この段階からレモンやオレンジのような香りが出ることもあります。蒸溜所の原酒の説明と、熟成後のメモを比べてみましょう。',
      question: 'すでに柑橘の香りを感じることもある「ニューメイク」とは？',
      choices: ['蒸溜直後の原酒', '新樽で長期熟成した原酒', '瓶詰め直後の製品']
    },
    {
      label: '麦芽', name: 'Malt', source: 'malt',
      clue: '大麦、穀物のおかゆ、焼きたてのパン。',
      intro: 'ビスケットを割ったときの香ばしさや、パンの内側から上がる湯気を思い出してみましょう。',
      notes: [['穀物', '炊いた麦のように素朴でやさしい。'], ['パン', '焼きたてのパンをちぎったときの香り。'], ['ビスケット', 'ビスケットの縁のような、こんがりした香り。']],
      title: '穀物の香りとモルトウイスキー',
      detail: 'スコッチのモルトウイスキーは、発芽させた大麦を乾かした大麦麦芽から造られます。麦芽に由来する穀物の香りは、おかゆのような柔らかい印象から、焼いたパンのような香ばしさまで幅があります。',
      question: 'スコッチのモルトウイスキーでいう「モルト」の原料は？',
      choices: ['大麦', 'とうもろこし', 'ライ麦']
    },
    {
      label: 'バニラ', name: 'Vanilla', source: 'oak',
      clue: 'カスタードに浮かぶ黒い粒。お菓子作りに使う甘く香るさや。',
      intro: 'カスタードやアイスクリームのふんわりした甘い香り。舌で感じる甘さと分けてみましょう。',
      notes: [['さや', 'バニラのさやを開いたときの濃い香り。'], ['クリーム', 'カスタードクリームのようにまろやか。'], ['焼き菓子', 'バニラが香る焼きたてのクッキーを思わせる。']],
      title: '樽の木から移るバニリン',
      detail: 'オーク樽で熟成すると、木からバニラを思わせるバニリンが溶け出します。同じくオークに含まれるラクトン類は、ココナッツのような香りに関わります。二つの印象を書き分けてみましょう。',
      question: 'オーク樽から溶け出す成分で、バニラを思わせるものは？',
      choices: ['バニリン', 'オークラクトン', 'タンニン']
    },
    {
      label: 'スパイス', name: 'Spice', source: 'oak',
      clue: 'シナモン、クローブ、しょうが。',
      intro: 'アップルパイのシナモンや、チャイの香辛料。口の中の刺激とは別に、鼻で感じる温かな香りがあります。',
      notes: [['シナモン', 'シナモンを振ったパイのように甘く温かい。'], ['クローブ', 'クローブをつぶしたような濃い香りが残る。'], ['しょうが', 'おろしたてのしょうがを思わせる爽快感。']],
      title: '同じオークでも、使用歴に注目',
      detail: '新しい樽は一般に、何度も使った樽より強いスパイスやバニラの香りを与えます。シェリーを入れていた樽からはドライフルーツやナッツの印象が加わることも。樽の履歴と一緒に香りを記してみましょう。',
      question: 'ほかの条件が同じとき、木の香りをより強く与えやすい樽は？',
      choices: ['新しいオーク樽', '繰り返し使ったオーク樽', '使用回数で差は出ない']
    },
    {
      label: 'スモーク', name: 'Smoke', source: 'peat',
      clue: '焚き火、燻製、消えかけの炭火。',
      intro: '焚き火のあとの上着の香り。燻製チーズを包みから出したときの、くすぶる木の香りも手がかりです。',
      notes: [['焚き火', '遠くの焚き火のように、かすかに煙が漂う。'], ['燻製', '燻製チーズのような香ばしい煙が広がる。'], ['炭火', '火が消えてからも残る、炭のような香り。']],
      title: 'ピートの煙に触れるのは、いつ？',
      detail: 'ピートは泥炭のこと。一部のスコッチでは、発芽した大麦を乾かすときにピートを燃やし、煙の香りを麦芽に移します。煙の強さに加えて、どのくらい長く残るかもメモしてみましょう。',
      question: 'ピートの煙で麦芽に香りを移すのはどの段階？',
      choices: ['発芽後の大麦を乾かすとき', '原酒を樽に詰めるとき', '酵母を加えるとき']
    }
  ];

  const labels = cards.map(c => c.label);
  const size = cards.length;
  const ids = cards.map((c, i) => i);
  const questions = ids.concat(ids.map(i => size + i));
  let selected = null, round = null;

  const art = i => ids.includes(i) ?
    '<span class="sense-art" aria-hidden="true" style="background-position:' + i % 3 * 50 + '% ' + Math.floor(i / 3) * 100 + '%"></span>' : '';
  const done = () => questions.filter(id => Array.isArray(state.aromaDone) && state.aromaDone.includes(id));
  const missed = () => questions.filter(id => Array.isArray(state.aromaReview) && state.aromaReview.includes(id));
  const progress = () => ({done: done().length, review: missed().length, total: questions.length});
  const heading = text => '<h1 tabindex="-1">' + text + '</h1>';
  const back = '<button class="sense-back" data-go="senses">‹　香り図鑑</button>';
  const action = (name, text, primary = false) => btn('data-aroma="' + name + '"', text, primary ? 'primary' : '');
  const review = () => missed().length ? action('review', '苦手を復習  ' + missed().length + '問') : '';

  function atlas() {
    const p = progress();
    const tiles = cards.map((card, i) => {
      const count = done().filter(q => q % size === i).length;
      return '<button class="sense-tile" data-aroma="' + i + '">' + art(i) +
        '<b>' + card.label + '</b><small lang="en">' + card.name + '</small>' +
        (count ? '<span class="sense-badge" aria-label="' + count + '問正解">' + (count === 2 ? '✓' : '1/2') + '</span>' : '') + '</button>';
    }).join('');
    return '<div class="sense-cap"><div><small>AROMA ATLAS</small>' + heading('香り図鑑') + '</div>' +
      '<span>クイズ正解  <b>' + p.done + '</b> / ' + p.total + '</span></div>' +
      '<p>絵をひとつ選んで、香りを自分の言葉で表してみましょう。お酒がなくても楽しめます。</p>' +
      '<div class="sense-grid">' + tiles + '</div>' +
      '<div class="sense-actions">' + action('basic', '絵で選ぶ  3問', true) + action('advanced', '応用  3問') + review() + '</div>' +
      '<button class="sense-back" data-go="learn">‹　学ぶ</button>';
  }

  function detail(i) {
    const c = cards[i], next = (i + 1) % size, [source, url] = sources[c.source];
    const count = state.adult === true && Array.isArray(state.records) ?
      state.records.filter(r => Array.isArray(r.aromas) && r.aromas.includes(c.label)).length : 0;
    return '<div class="sense-cap">' + back + '<span>0' + (i + 1) + ' / 0' + size + '</span></div>' +
      '<div class="sense-specimen">' + art(i) + '<div><small lang="en">' + c.name + '</small>' +
      heading(c.label) + '<p>' + c.intro + '</p></div></div>' +
      '<div class="sense-note"><h2>香りの書き分け</h2><div role="group" aria-label="言葉を選んで例文を表示">' +
      c.notes.map(([word], idx) => '<button data-aroma-word="' + idx + '" aria-pressed="' + (idx === 0) + '">' + word + '</button>').join('') +
      '</div><p aria-live="polite">' + c.notes[0][1] + '</p></div>' +
      '<details><summary>' + c.title + '</summary><p>' + c.detail + '</p>' +
      '<a href="' + url + '" target="_blank" rel="noopener noreferrer">参考　' + source + ' ↗</a></details>' +
      '<div class="sense-actions">' + action('pair', '確認クイズ  2問', true) +
      action(next, '次は「' + cards[next].label + '」  ›') + '</div>' +
      (count ? '<button class="sense-link" data-raroma="' + c.label + '">この香りの日記を見る  ' + count + '件  ›</button>' : '');
  }

  // Start with unseen items, then vary the rest. The general quiz starts with illustrations.
  function start(mode) {
    let deck;
    if (mode === 'review') deck = shuffle(missed());
    else if (mode === 'pair') deck = [selected, selected + size];
    else {
      const pool = questions.filter(id => mode === 'quiz' || (mode === 'basic' ? id < size : id >= size));
      const unseen = pool.filter(id => !done().includes(id) && !missed().includes(id));
      const prior = pool.filter(id => !unseen.includes(id));
      deck = [...shuffle(unseen.filter(id => id < size)), ...shuffle(unseen.filter(id => id >= size)), ...shuffle(prior)].slice(0, 3);
    }
    if (!deck.length) return;
    round = { mode, deck, index: 0, hits: 0, errors: [] };
    prepare();
  }

  function prepare() {
    const q = round.deck[round.index];
    round.picked = null;
    round.options = q < size ? shuffle([q, ...shuffle(ids.filter(i => i !== q)).slice(0, 2)]) : shuffle([0, 1, 2]);
  }

  function record(q, correct) {
    const known = new Set(done()), pending = new Set(missed());
    if (correct) { pending.delete(q); known.add(q); }
    else pending.add(q);
    state.aromaDone = [...known];
    state.aromaReview = [...pending];
  }

  function answer(pick) {
    if (!round || round.picked !== null || !round.options.includes(pick)) return;
    round.picked = pick;
    const q = round.deck[round.index];
    const correct = pick === (q < size ? q : 0);
    if (correct) round.hits++;
    else round.errors.push(q);
    record(q, correct);
    save();
    render();
    const feedback = document.querySelector('.sense-feedback');
    feedback.focus({preventScroll:true});
    feedback.scrollIntoView({block:'nearest'});
  }

  function quiz() {
    const {deck, index, picked, options} = round;
    const q = deck[index], family = q % size, c = cards[family], visual = q < size;
    const key = visual ? family : 0;
    const answered = picked !== null;
    const buttons = options.map(n => {
      const cls = !answered ? '' : n === key ? 'is-key' : n === picked ? 'is-miss' : '';
      return '<button data-aroma-pick="' + n + '" class="' + cls + '"' + (answered ? ' disabled' : '') + '>' +
        (visual ? art(n) : '') + '<b>' + (cls === 'is-key' ? '✓ ' : cls === 'is-miss' ? '× ' : '') +
        (visual ? labels[n] : c.choices[n]) + '</b></button>';
    }).join('');
    const feedback = answered ? '<div class="sense-feedback" tabindex="-1"><b>' +
        (picked === key ? '正解' : '答えは「' + (visual ? c.label : c.choices[key]) + '」') + '</b><p>' +
        (visual ? c.intro : c.detail) + '</p>' +
        action('next', index + 1 === deck.length ? '結果を見る' : '次の問題へ', true) + '</div>' : '';
    return '<div class="sense-cap">' + back + '<span>香りクイズ　' + (index + 1) + ' / ' + deck.length + '</span></div>' +
      '<div class="sense-game"><small>' + (visual ? 'どの絵を思い浮かべますか？' : c.label + '　·　もう一歩') +
      '</small>' + heading(visual ? c.clue : c.question) + '<div class="sense-options' + (visual ? ' visual' : '') + '">' +
      buttons + '</div>' + feedback + '</div>';
  }

  function results() {
    const {deck, errors, hits} = round;
    const list = [...new Set(deck.map(i => i % size))].map(i => {
      const missedHere = errors.some(q => q % size === i);
      return '<button data-aroma="' + i + '">' + art(i) + '<b>' + labels[i] + '</b><span>' +
        (missedHere ? '解説を読む' : '✓ 正解') + '  ›</span></button>';
    }).join('');
    return back + '<div class="sense-game"><small>香りクイズ</small>' + heading(deck.length + '問中 ' + hits + '問正解') +
      '<div class="sense-results">' + list + '</div><div class="sense-actions">' +
      (errors.length ? review() : '') + action(['basic','advanced'].includes(round.mode) ? round.mode : 'quiz', 'もう3問', true) + '</div></div>';
  }

  function renderPage() {
    const content = round ? (round.index === round.deck.length ? results() : quiz()) :
      selected === null ? atlas() : detail(selected);
    return '<section class="senses">' + content + '</section>';
  }

  // Handle our own buttons before app.js, which saves and redraws on unrecognized clicks.
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const {go: dest, aroma, aromaWord, aromaPick} = button.dataset;
    if (dest === 'senses') selected = round = null;
    if (aroma === undefined && aromaWord === undefined && aromaPick === undefined) return;
    event.stopPropagation();
    if (aromaWord !== undefined) {
      const box = button.closest('.sense-note');
      box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      box.querySelector('p').textContent = cards[selected].notes[+aromaWord][1];
      return;
    }
    if (aromaPick !== undefined) return answer(+aromaPick);
    if (aroma === 'next' && round && round.picked !== null) {
      if (++round.index < round.deck.length) prepare();
    } else if (['review','quiz','basic','advanced','pair'].includes(aroma)) start(aroma);
    else if (ids.includes(+aroma)) {
      selected = +aroma;
      round = null;
    } else return;
    go('senses');
    document.querySelector('.senses h1')?.focus({preventScroll:true});
  }, true);

  window.Senses = { page: renderPage, labels, art, progress, cards, record };
})();
