/* Shared travel desk for the two standalone Ateliers. All access to the game
   globals happens at render time, after the original save has been loaded. */
(() => {
  'use strict';
  const wine = !!window.WINE_GEO;
  const icons = {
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
  function desk() {
    const s = journeyStats();
    const summary = (to, value, total, name) => '<button data-go="' + to + '"><strong>' + value +
      '</strong> / ' + total + '<small>' + name + '</small></button>';
    return '<section class="tr-hero"><img src="assets/journey.webp" alt="" fetchpriority="high"><div>' +
      '<span>' + (wine ? 'WINE' : 'WHISKY') + '　/　WORLD ATLAS</span>' +
      '<h1>' + (wine ? '葡萄畑をめぐる旅' : '蒸溜所をめぐる旅') + '</h1>' +
      '<p>世界' + s.countryTotal + 'か国の風土を学び、スタンプを集めよう。</p>' +
      '<button data-journey-next>' + (s.next ? (s.learned ? '次は ' : '') + esc(s.next.replace(/（.*?）/g, '')) + 'へ' : 'スタンプ帳を見る') + icon('next') +
      '</button></div></section><section class="tr-stats" aria-label="旅の記録">' +
      summary('map',s.countries,s.countryTotal,'訪れた国') + summary('passport',s.learned,s.total,'学習スタンプ') +
      summary('passport',s.badges,s.badgeTotal,'旅の称号') + '</section>' +
      '<p class="tr-help">産地の小テストに正解するとスタンプを獲得。飲酒は不要です。</p>' +
      '<div class="tr-main"><button data-go="map">' + icon('map') + '世界地図を開く</button><button data-go="passport">' + icon('passport') + 'スタンプ帳</button></div>' +
      head(label + '造りを学ぶ', 'ATELIER') + progress() + studyActions() +
      head('旅の図鑑', 'LIBRARY') +
      '<div class="tr-links">' + [['regions','産地を比較'], ['varieties',wine ? '品種図鑑' : '種類と樽'], ['collection',wine ? '作品棚' : '熟成庫']].map(([to, t]) => btn('data-go="' + to + '"',t)).join('') + '</div>' +
      head('アトリエの仲間','GUIDES') + '<div class="tr-people">' +
      PEOPLE.map((p,i) => '<button data-person="' + i + '">' + art(i) + '<b>' + p[0] + '</b><small>' + p[1] + '</small></button>').join('') + '</div>' +
      head('銘柄と日記','20歳以上') + '<div class="tr-study">' +
      tile('db','銘柄を探す','国やタイプで検索') + tile('log','わたしの日記','味わいと場所を記録') + '</div>' +
      '<div class="tr-foot">' + btn('data-go="gallery"',label + '図鑑') + btn('data-go="settings"','設定・バックアップ') +
      '<a href="https://kagilegames.vercel.app/">Kagile Games に戻る</a></div>' +
      '<p class="note">20歳未満の飲酒は禁止されています。物語の登場人物は架空です。工房は学習用のシミュレーションです。</p>';
  }
  window.renderTravel = () => {
    document.body.classList.toggle('story-mode', page === 'story');
    const active = page === 'passport' ? page : ['db','record','gallery'].includes(page) ? 'log' :
      ['guide','quiz','person','varieties','regions','brew','collection','story'].includes(page) ? 'learn' : RALLY_TAB[page] || page;
    nav.innerHTML = tabs.map(([to, name]) => '<button data-go="' + to + '"' +
      (active === to ? ' class="active" aria-current="page"' : '') + '>' + icon(to) + name + '</button>').join('');
    const pages = { home: desk, learn: () => progress() + studyActions() + learn(), story, person, brew, collection, regions: atlas,
      gallery: () => state.adult === true ? gallery() : journeyAgeGate(), quiz, varieties, guide: fieldGuide, settings: atelierSettings, ...RALLY_PAGES };
    const diaryLinks = ['log', 'db', 'gallery'].includes(page) && state.adult === true ?
      '<div class="tr-links">' + [['log','日記'],['db','銘柄検索'],['gallery','図鑑']].map(([to,name]) => btn('data-go="' + to + '"',name,page === to ? 'primary' : '')).join('') + '</div>' : '';
    app.innerHTML = diaryLinks + (pages[page] || desk)();
  };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
})();
