/* Shared travel desk for the two standalone Ateliers. All access to the game
   globals happens at render time, after the original save has been loaded. */
(() => {
  'use strict';
  const wine = !!window.WINE_GEO;
  const icons = {
    find: 'M17 17l5 5M19 10.5A8.5 8.5 0 112 10.5a8.5 8.5 0 0117 0',
    mark: 'M6 3h12v18l-6-4-6 4z',
    book: 'M6 2h14v20H6a3 3 0 01-3-3V5a3 3 0 013-3zM3 19c0-2 1-3 3-3h14M8 6h7M8 10h5',
    home: 'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
    map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6 3V5',
    passport: 'M5 10h14l2 5v3H3v-3zM5 21h14M10 10c1-3-2-3-2-5a4 4 0 018 0c0 2-3 2-2 5',
    learn: 'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
    log: 'M18 3H4v18h15V11M8 15l1-4 9-9 3 3-9 9z',
    settings: 'M3 6h4m4 0h10M3 12h12m4 0h2M3 18h4m4 0h10M7 6a2 2 0 104 0 2 2 0 10-4 0M15 12a2 2 0 104 0 2 2 0 10-4 0M7 18a2 2 0 104 0 2 2 0 10-4 0',
    brew: 'M8 2h8M10 2v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2M7 14h10',
    quiz: 'M4 4h16v16H4zM8 12l3 3 6-7',
    share: 'M12 15V2M7 7l5-5 5 5M5 10H3v11h18V10h-2',
    guide: 'M5 2h14v20l-7-4-7 4zM9 7h6m-6 4h4',
    next: 'M5 12h14m-6-6 6 6-6 6',
    db: 'M6 3h12l4 5v13H2V8zM2 8h20m-13 5h6'
  };
  const icon = name => '<svg aria-hidden="true" class="tr-icon" viewBox="0 0 24 24"><path d="' + icons[name] + '"/></svg>';
  const tabs = [['home','ホーム'],['map','地図'],['passport','スタンプ'],['learn','学ぶ'],['log','日記']];
  const label = wine ? 'ワイン' : 'ウイスキー';
  const title = label + 'のアトリエ';
  const workshop = wine ? '醸造工房' : '蒸溜工房';
  const top = document.querySelector('body > header');
  top.innerHTML = '<div class="top-in"><button data-go="home" class="tr-logo"><img src="assets/icon.png" alt="" width="36" height="36"><b>' +
    title + '</b></button><div><button data-share-trip aria-label="旅の進み具合をシェア">' + icon('share') +
    '</button><button data-go="settings" aria-label="設定">' + icon('settings') + '</button></div></div>';
  document.addEventListener('click', e => {
    if (e.target.closest('[data-share-trip]')) {
      e.stopPropagation();
      window.shareJourney();
    }
  }, true);
  const tile = (dest, name, detail) => '<button class="tr-tile" data-go="' + dest + '">' + icon(dest) +
    '<span><b>' + name + '</b><small>' + detail + '</small></span>' + icon('next') + '</button>';
  function progress() {
    const done = state.done.length;
    return '<div class="tr-progress"><div><b>物語の進み具合</b><span>' + done + ' / ' + LESSONS.length + ' 章</span></div>' +
      '<div class="meter"><i style="width:' + done / LESSONS.length * 100 + '%"></i></div></div>';
  }
  function studyActions() {
    const n = LESSONS.findIndex((_, i) => !state.done.includes(i));
    const resume = state.storyResume;
    const next = resume ? resume.lesson : Math.max(0, n);
    const text = resume && resume.step ? '会話を再開' : n < 0 ? 'もう一度読む' : '第' + (next + 1) + '章を読む';
    return '<div class="tr-study"><button class="tr-chapter" ' + (resume ? 'data-resume' : 'data-lesson="' + next + '"') +
      '><small>' + text + '</small><strong>' + LESSONS[next][0] + '</strong>' + icon('next') + '</button>' +
      tile('guide', '見学のしおり', '図解と応用問題　' + (state.applied?.length || 0) + ' / ' + LESSONS.length) +
      tile('quiz', '学習クイズ', '全' + QUESTIONS.length + '問・苦手を復習') +
      tile('brew', workshop, state.draft ? '続きから造る' : '自分だけの作品を造る') + '</div>';
  }
  // The same art is used in the chapter list and the field notebook.
  window.chapterScene = i => '<span class="chapter-scene" aria-hidden="true" style="background-position:' +
    ((i % 4) * 100 / 3) + '% ' + (Math.floor(i / 4) * 50) + '%"></span>';

  function aromaIndex() {
    const progress = Senses.progress();
    return `<section class="at-aroma" aria-label="香り図鑑">
      <div class="desk-title"><h2>絵でひらく香り図鑑</h2>
        <button data-go="senses">一覧${icon('next')}</button>
      </div>
      <div class="desk-specimens">${Senses.labels.map((name,i) =>
        `<button data-aroma="${i}">${Senses.art(i)}<b>${name}</b></button>`).join('')}
      </div>
      <div class="desk-small"><span>${progress.done ? '正解した問題　' + progress.done + ' / ' + progress.total : '気になる香りを選んでみよう'}</span>
        <button data-aroma="${progress.review ? 'review' : 'quiz'}">${icon('quiz')}${progress.review ? '苦手を復習' : '香りクイズ 3問'}</button>
      </div>
    </section>`;
  }
  function readingRoom() {
    return `<div class="desk-reads">
      <button class="desk-label" data-go="label">
        <span class="desk-bottles">${(wine ? ['red','white','sparkling'] : ['single_malt','pot_still','bourbon']).map(t => Bottle.art(t)).join('')}</span>
        <span><small>READ THE LABEL</small><b>ラベルの読み方</b><span>${wine ? '産地・収穫年・品種' : '熟成年数・樽・度数'}を読み解く</span></span>${icon('next')}
      </button>
      <button class="desk-guide" data-go="varieties">${chapterScene(wine ? 0 : 6)}
        <span><small>${wine ? 'GRAPE VARIETIES' : 'STYLES & CASKS'}</small><b>${wine ? 'ブドウ品種図鑑' : '種類と樽の図鑑'}</b>
        <span>${wine ? '房と葉の絵から品種の特徴を知る' : '製法や熟成による香味の違いを知る'}</span></span>${icon('next')}
      </button>
    </div>`;
  }

  function cover() {
    const count = state.adult === true && Array.isArray(state.records) ? state.records.length : 0;
    const learner = state.adult === false;
    const saved = state.adult === true ? state.watchlist?.length || 0 : 0;
    return `<section class="desk-cover">
      <img src="assets/desk.webp" fetchpriority="high" alt="">
      <div><small>${wine ? 'WINE' : 'WHISKY'}　/　${learner ? 'FIELD GUIDE' : 'TASTING NOTES'}</small>
      <h1>${learner ? '香りと産地を、<br>絵でたどる。' : '一杯の記憶を、<br>自分の言葉で。'}</h1>
      ${learner ? `<button data-go="senses">${icon('guide')}香り図鑑を開く</button>`
        : `<button data-rquick>${icon('log')}一杯を記録</button><span>20歳以上</span>`}
      </div>
    </section>
    <div class="desk-shortcuts">${learner ?
      `<button data-go="learn">${icon('learn')}物語を読む</button><button data-go="map">${icon('map')}産地を巡る</button>` :
      `<button ${state.adult === true ? 'data-rall' : 'data-go="db"'}>${icon('find')}銘柄を探す</button>
      ${saved ? `<button data-rsaved>${icon('mark')}気になる ${saved}</button>` : ''}
      <button data-go="log">${icon('book')}${saved ? '日記' : '日記を開く'}${count ? '〈' + count + '〉' : ''}</button>`}
    </div>`;
  }

  function voyage() {
    const s = journeyStats();
    const dest = s.next ? esc(s.next.replace(/（.*?）/g, '')) + 'へ' : 'スタンプ帳を見る';
    return `<section class="desk-voyage">
      <div class="desk-title"><h2>世界の産地を巡る</h2><button data-go="map">世界地図${icon('next')}</button></div>
      <div class="desk-postcard">
        <img src="assets/journey.webp" loading="lazy" alt="">
        <div><small>WORLD ATLAS</small>
        <h3>${wine ? '葡萄畑' : '蒸溜所'}をめぐる旅</h3>
        <p>世界${s.countryTotal}か国、${s.total}地点。<br>クイズに答えてスタンプを集めよう。</p>
        <button data-journey-next>${dest}${icon('next')}</button></div>
      </div>
      <div class="desk-shortcuts">
        <button data-go="passport">${icon('passport')}スタンプ帳　${s.learned} / ${s.total}</button>
        <button data-go="regions">${icon('map')}産地を比べる</button>
      </div>
    </section>`;
  }

  function desk() {
    return cover() + Daily.card() + aromaIndex() + readingRoom() + voyage() +
      '<div class="desk-title"><h2>' + label + '造りを学ぶ</h2><button data-go="learn">全12章' + icon('next') + '</button></div>' +
      progress() + studyActions() +
      '<div class="desk-title"><h2>アトリエの仲間</h2><button data-go="collection">' + (wine ? '作品棚' : '熟成庫') + icon('next') + '</button></div>' +
      '<div class="tr-people">' +
      PEOPLE.map((p,i) => '<button data-person="' + i + '">' + art(i) + '<b>' + p[0] + '</b><small>' + p[1] + '</small></button>').join('') + '</div>' +
      '<div class="tr-foot">' + btn('data-go="gallery"',label + '図鑑') + btn('data-go="settings"','設定・バックアップ') +
      '<a href="https://kagilegames.vercel.app/">Kagile Games に戻る</a></div>' +
      '<p class="note">飲酒せずにすべての学習を楽しめます。20歳未満の飲酒は禁止されています。物語の登場人物は架空です。工房は学習用のシミュレーションです。</p>';
  }
  let playCounted = false;
  window.renderTravel = () => {
    document.body.classList.toggle('story-mode', page === 'story');
    const active = page === 'passport' ? page : ['db','record','gallery'].includes(page) ? 'log' :
      ['daily','senses','label','guide','quiz','person','varieties','regions','brew','collection','story'].includes(page) ? 'learn' : RALLY_TAB[page] || page;
    nav.innerHTML = tabs.map(([to, name]) => '<button data-go="' + to + '"' +
      (active === to ? ' class="active" aria-current="page"' : '') + '>' + icon(to) + name + '</button>').join('');
    const pages = { home: desk, daily: Daily.page, senses: Senses.page, label: LabelGuide.page,
      learn: () => Daily.card() + progress() + studyActions() + readingRoom() + aromaIndex() + learn(), story, person, brew, collection, regions: atlas,
      gallery: () => state.adult === true ? gallery() : journeyAgeGate(), quiz, varieties, guide: fieldGuide, settings: atelierSettings, ...RALLY_PAGES };
    const diaryLinks = ['log', 'db', 'gallery'].includes(page) && state.adult === true ?
      '<div class="tr-links diary-tabs">' + [['log','日記'],['db','銘柄検索'],['gallery','図鑑']].map(([to,name]) => btn('data-go="' + to + '"',name,page === to ? 'primary' : '')).join('') + '</div>' : '';
    app.innerHTML = diaryLinks + (pages[page] || desk)();
    // Count only the first play in this page, without cookies, paths or save data.
    if (!playCounted && ['map', 'learn', 'passport', 'log'].includes(active) && window.location?.origin === 'https://whisky-nu.vercel.app') {
      playCounted = true;
      window.fetch?.('https://kagilegames.vercel.app/api/plays', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'origin', keepalive: true
      }).catch(() => {});
    }
  };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
})();
