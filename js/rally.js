/* Whisky stamp rally: world map → country map → whisky area, the shared brand catalog (Supabase
   table whisky_brands) and the tasting log. Records stay in this browser (state.records, saved with
   the rest of the app in localStorage). Loaded before the main script, which calls RALLY_PAGES,
   RALLY_TAB, rallyClick and rallyHome; this file uses its state, page, go, render, save, head, btn and esc. */
(function () {
  'use strict';
  const GEO = window.WHISKY_GEO;
  const COUNTRIES = GEO.countries;
  const byCountry = new Map(COUNTRIES.map(c => [c.id, c]));
  const AREAS = new Map();
  for (const c of COUNTRIES) for (const a of c.areas) AREAS.set(a.id, { ...a, country: c.id });
  const AREA_TOTAL = AREAS.size;
  const TYPES = { single_malt: 'シングルモルト', blended_malt: 'ブレンデッドモルト', blended: 'ブレンデッド', grain: 'グレーン', pot_still: 'ポットスティル', bourbon: 'バーボン', rye: 'ライ', tennessee: 'テネシー', american: 'アメリカン' };
  const countryName = id => id === 'other' ? 'その他の国' : (byCountry.get(id) || { ja: id }).ja;
  const shortName = s => s.replace(/（.*?）/g, '');

  // ---------- UI state (not saved) ----------
  const ui = { view: 'world', country: null, area: null, q: '', fc: '', ft: '', saved: false, limit: 40, form: null, back: 'db' };
  const recs = () => (state.records = Array.isArray(state.records) ? state.records : []);

  // ---------- catalog (Supabase, cached in localStorage) ----------
  const CAT_KEY = 'whisky-catalog-v1';
  function validCatalog(rows) {
    return Array.isArray(rows) && rows.length > 0 && rows.every(b => b && Number.isSafeInteger(b.id) && b.id > 0 &&
      Object.hasOwn(TYPES, b.type) && byCountry.has(b.country) && typeof b.name === 'string' &&
      typeof b.producer === 'string' && (!b.styles || Array.isArray(b.styles)));
  }
  let cat = Journal.catalog, catStatus = 'idle';
  try { const c = JSON.parse(localStorage.getItem(CAT_KEY) || 'null'); if (c && validCatalog(c.rows)) cat = c.rows; } catch (_) { /* ignore a broken cache */ }
  const catIndex = () => new Map([...Journal.catalog, ...cat].map(b => [b.id, b]));
  function ensureCatalog() {
    if (state.adult === true && catStatus === 'idle') fetchCatalog();
  }
  async function fetchCatalog() {
    const cfg = window.WHISKY_SUPABASE;
    if (state.adult !== true || !cfg || catStatus === 'loading') return;
    catStatus = 'loading';
    try {
      let rows = [];
      for (let off = 0; ; off += 1000) {
        const res = await fetch(cfg.url + '/rest/v1/whisky_brands?select=id,name,name_en,producer,country,area,region,type,styles,description,url&order=id&limit=1000&offset=' + off,
          { headers: { apikey: cfg.key }, signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw Error('HTTP ' + res.status);
        const part = await res.json();
        if (!Array.isArray(part)) throw Error('Invalid catalog response');
        rows = rows.concat(part);
        if (part.length < 1000) break;
      }
      if (!validCatalog(rows) || state.adult !== true) throw Error('Catalog unavailable');
      cat = rows; catStatus = 'ok';
      try { localStorage.setItem(CAT_KEY, JSON.stringify({ at: Date.now(), rows })); } catch (_) { /* storage full: keep in memory */ }
    } catch (_) { catStatus = 'error'; }
    if (page === 'db') { const r = document.querySelector('#wresults'); if (r) r.innerHTML = dbResults(); }
    else if (page === 'country' || page === 'area') render();
  }

  // ---------- map shapes (data/maps.js, loaded on demand) ----------
  let mapsState = window.WHISKY_MAPS ? 'ok' : 'idle';
  function maps() {
    if (window.WHISKY_MAPS) return window.WHISKY_MAPS;
    if (mapsState === 'idle') {
      mapsState = 'loading';
      const s = document.createElement('script');
      s.src = 'data/maps.js';
      s.onload = () => { mapsState = 'ok'; if (page === 'map' || page === 'country' || page === 'daily') render(); };
      s.onerror = () => { mapsState = 'error'; if (page === 'map' || page === 'country' || page === 'daily') render(); };
      document.head.appendChild(s);
    }
    return null;
  }
  const mapWait = () => '<div class="map-wait">' + (mapsState === 'error' ? '地図を読み込めませんでした。下の一覧からも選べます。' + btn('data-map-retry', '再読み込み') : '地図を読み込んでいます…') + '</div>';

  // Every mapped area has a reading. Countries without an area map have one of their own.
  const stops = COUNTRIES.flatMap(c => c.areas.length ? c.areas : [c]);
  const stopsById = new Map(stops.map(a => [a.id, a]));
  const reading = id => JOURNEY[id][4] || stopsById.get(id).desc;
  const nextStop = st => stops.find(a => !st.done.has(a.id));
  function stamps() {
    const done = new Set((Array.isArray(state.study) ? state.study : []).filter(id => stopsById.has(id)));
    const areas = new Set(), countries = new Set();
    for (const id of done) {
      if (AREAS.has(id)) areas.add(id);
      countries.add(AREAS.get(id)?.country || id);
    }
    return { areas, countries, done };
  }
  function badges(st) {
    const all = id => byCountry.get(id).areas.every(a => st.areas.has(a.id));
    return [
      ['旅立ち', '初めての学習スタンプ', st.done.size > 0],
      ['旅の案内人', '5地点を学習', st.done.size >= 5],
      ['風土の研究家', '20地点を学習', st.done.size >= 20],
      ['国境を越えて', '3か国を巡る', st.countries.size >= 3],
      ['スコッチ探訪', 'スコットランドの全産地', all('scotland')],
      ['大西洋を渡って', 'アイルランドとアメリカの全産地', all('ireland') && all('usa')],
      ['日本巡り', '日本の全産地', all('japan')],
      ['世界一周', '全' + COUNTRIES.length + 'か国を巡る', st.countries.size === COUNTRIES.length],
      ['学びの旅人', '全地点のスタンプ', st.done.size === stops.length]
    ];
  }
  function journeyStats() {
    const st = stamps(), bs = badges(st);
    return { countries: st.countries.size, countryTotal: COUNTRIES.length,
      areas: st.areas.size, areaTotal: AREA_TOTAL, learned: st.done.size, total: stops.length,
      next: nextStop(st)?.ja || '', badges: bs.filter(x => x[2]).length, badgeTotal: bs.length };
  }
  function summary() {
    const x = journeyStats();
    return '<div class="rally-sum"><div><b>' + x.learned + '</b><small>/ ' + x.total + ' 地点</small></div><div><b>' +
      x.countries + '</b><small>/ ' + x.countryTotal + ' か国</small></div><div><b>' + x.badges + '</b><small>/ ' + x.badgeTotal + ' 称号</small></div></div>' +
      '<div class="meter"><i style="width:' + (x.learned / x.total * 100) + '%"></i></div>';
  }
  function advance(st) {
    const next = nextStop(st);
    return next ? btn('data-journey-next', (st.done.size ? '次は ' : '旅を始める　') + shortName(next.ja) + ' ›', 'primary') :
      '<strong class="journey-complete">全地点のスタンプが揃いました。</strong>';
  }
  function passportPage() {
    const st = stamps(), bs = badges(st);
    return head('旅のスタンプ帳', 'PASSPORT') + summary() +
      '<div class="actions">' + advance(st) + btn('data-go="map"', '地図を見る') +
        (st.done.size && window.shareJourney ? btn('data-rshare', navigator.share ? '記念カードをシェア' : '記念カードを保存') : '') + '</div>' +
      head('旅の称号', bs.filter(x => x[2]).length + ' / ' + bs.length) +
      '<div class="badges">' + bs.map(([name, rule, got]) => '<div class="badge' + (got ? ' on' : '') +
        '"><b>' + (got ? '✓ ' : '') + name + '</b><small>' + rule + '</small></div>').join('') + '</div>' +
      head('スタンプ一覧', st.done.size + ' / ' + stops.length) +
      '<p class="note">行き先を選び、産地の小テストに正解するとスタンプを押せます。飲酒は不要です。</p>' +
      COUNTRIES.map(c => {
        const places = c.areas.length ? c.areas : [c];
        return '<section class="journey-sheet"><h3>' + c.ja + '<small>' + places.filter(a => st.done.has(a.id)).length +
          ' / ' + places.length + '</small></h3><div>' + places.map(a =>
            '<button data-stop="' + a.id + '" class="journey-seal' + (st.done.has(a.id) ? ' earned' : '') +
            '"><small>' + (st.done.has(a.id) ? '✓ 習得' : '未習得') + '</small>' + shortName(a.ja) + '</button>'
          ).join('') + '</div></section>';
      }).join('');
  }
  function openStop(id) {
    ui.wrong = null;
    if (AREAS.has(id)) { ui.country = AREAS.get(id).country; ui.area = id; go('area'); }
    else if (byCountry.has(id)) { ui.country = id; ui.area = null; go('country'); }
  }
  function lesson(a, c) {
    const st = stamps(), got = st.done.has(a.id), q = JOURNEY[a.id];
    const order = [0, 1, 2].map(i => (i + stops.indexOf(stopsById.get(a.id)) + 1) % 3);
    return '<section class="journey-reading"><div class="journey-heading"><div><small>' +
      (c.id === a.id ? '' : c.ja + ' ・ ') + a.en + '</small><h2>' + a.ja + '</h2></div>' +
      '<b class="journey-mark' + (got ? ' earned' : '') + '">' + (got ? '習得済' : '未習得') + '</b></div>' +
      '<p>' + reading(a.id) + '</p><div class="journey-test"><h3>' + q[0] + '</h3>' +
      (got ? '<p class="journey-correct">✓ 正解　' + q[1] + '</p><div class="actions">' + advance(st) +
        btn('data-go="passport"', 'スタンプ帳を見る') + '</div>' :
        '<div class="journey-options">' + order.map(i => '<button data-journey-answer="' + i +
        '" data-stop-id="' + a.id + '"' + (ui.wrong === i ? ' class="miss"' : '') + '>' + q[1 + i] + '</button>').join('') +
        '</div><small role="status">' + (ui.wrong == null ? '正解すると旅のスタンプを獲得！' : 'もう一度、上の説明から探してみましょう。') + '</small>') +
      '</div></section>';
  }
  const drinkNote = '<p class="note">20歳未満の飲酒は法律で禁止されています。飲酒運転は絶対にやめましょう。妊娠中・授乳期の飲酒は、胎児・乳児の発育に悪影響を与えるおそれがあります。</p>';

  // ---------- pages ----------
  function mapPage() {
    const st = stamps(), M = maps();
    let svg = mapWait();
    if (M) {
      const m = M[ui.view];
      svg = '<svg class="wmap" viewBox="0 0 ' + m.w + ' ' + m.h + '" role="img" aria-label="' + (ui.view === 'world' ? '世界' : 'ヨーロッパ') + 'のウイスキー産地の地図">' +
        '<rect class="sea" width="' + m.w + '" height="' + m.h + '"/><path class="land" d="' + m.base + '"/>' +
        m.shapes.map(s => '<path class="wc' + (st.countries.has(s.id) ? ' got' : '') + '" data-country="' + s.id + '" d="' + s.d + '"><title>' + countryName(s.id) + '</title></path>').join('') + '</svg>';
    }
    return head('蒸溜所めぐりスタンプ帖', 'STAMP RALLY') + summary() +
      '<p class="note">産地の物語を読んで小テストに正解すると、飲酒なしでスタンプが集まります。</p>' +
      '<div class="actions">' + advance(st) + btn('data-go="passport"', 'スタンプ帳を見る') + '</div>' +
      '<div class="seg">' + [['world', '世界'], ['europe', 'ヨーロッパ']].map(v => '<button class="' + (ui.view === v[0] ? 'on' : '') + '" data-rview="' + v[0] + '">' + v[1] + '</button>').join('') + '</div>' +
      '<div class="map-frame">' + svg + '</div><p class="legend"><i class="lg got"></i>スタンプ済み <i class="lg"></i>ウイスキーの国（地図をタップ） </p>' +
      head('国別の進み具合', 'COUNTRIES') + '<div class="grid country-grid">' + COUNTRIES.map(c => {
        const n = c.areas.filter(a => st.areas.has(a.id)).length, got = st.countries.has(c.id);
        return '<button class="card country-card' + (got ? ' got' : '') + '" data-rcountry="' + c.id + '"><span class="mini-stamp">' + (got ? '済' : '') + '</span><b>' + c.ja + '</b><small>' +
          (c.areas.length ? '産地 ' + n + ' / ' + c.areas.length : (got ? 'スタンプ済み' : 'この国を学ぶ')) + '</small></button>';
      }).join('') + '</div>' + drinkNote;
  }

  function countryMap(c) {
    const M = maps(); if (!M) return mapWait();
    const m = M.countries[c.id], st = stamps();
    const fs = Math.round(26 * Math.max(1, m.h / 1100)), r = Math.round(fs * .5);
    const units = m.units.map(u => '<path class="u' + (u.a ? ' ar' + (st.areas.has(u.a) ? ' got' : '') : '') + '"' + (u.a ? ' data-area="' + u.a + '"' : '') + ' d="' + u.d + '"/>').join('');
    const pins = c.areas.map(a => {
      const [x, y] = m.pins[a.id], got = st.areas.has(a.id), left = a.dx < 0;
      const lx = Math.round(x + (left ? a.dx - r * 1.5 : a.dx + r * 1.5)), ly = Math.round(y + fs * .35 + a.dy);
      return '<g class="pin' + (got ? ' got' : '') + '" data-area="' + a.id + '"><circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>' +
        (got ? '<circle class="ring" cx="' + x + '" cy="' + y + '" r="' + Math.round(r * 1.7) + '"/>' : '') +
        '<text x="' + lx + '" y="' + ly + '" font-size="' + fs + '" text-anchor="' + (left ? 'end' : 'start') + '">' + shortName(a.ja) + '</text></g>';
    }).join('');
    return '<div class="map-frame"><svg class="cmap" viewBox="0 0 ' + m.w + ' ' + m.h + '" role="img" aria-label="' + c.ja + 'のウイスキー産地の地図"><rect class="sea" width="' + m.w + '" height="' + m.h + '"/>' +
      '<path class="nb" d="' + m.others + '"/>' + units + pins + '</svg></div>';
  }

  function countryPage() {
    const c = byCountry.get(ui.country); if (!c) return mapPage();
    const st = stamps();
    let html = btn('data-go="map"', '‹ 世界地図', 'secondary back');
    if (c.areas.length) {
      const n = c.areas.filter(a => st.areas.has(a.id)).length;
      html += head(c.ja, c.en.toUpperCase()) +
        '<div class="panel">学習スタンプ ' + n + ' / ' + c.areas.length + '<div class="meter"><i style="width:' + (n / c.areas.length * 100) + '%"></i></div></div>' + countryMap(c) +
        '<p class="legend"><i class="lg got"></i>スタンプ済み <i class="lg"></i>産地を選んで学ぶ</p>' + head('産地', 'REGIONS') +
        '<div class="grid area-grid">' + c.areas.map(a => {
          const got = st.areas.has(a.id);
          return '<button class="card area-card' + (got ? ' got' : '') + '" data-rarea="' + a.id + '"><span class="mini-stamp">' +
            (got ? '済' : '') + '</span><b>' + a.ja + '</b><small>' + a.en + '</small></button>';
        }).join('') + '</div>';
    } else html += lesson(c, c);
    return html + localCatalog(c);
  }

  function areaPage() {
    const a = AREAS.get(ui.area); if (!a) return mapPage();
    const c = byCountry.get(a.country);
    return btn('data-rcountry="' + c.id + '"', '‹ ' + c.ja, 'secondary back') + lesson(a, c) + localCatalog(c, a);
  }

  // Use the bundled order and a Monday 00:00 JST boundary, irrespective of network and diary.
  function weekly(rows) {
    if (!rows.length) return { html: '', pick: null };
    const week = Math.floor((Date.now() - Date.UTC(1970, 0, 5, -9)) / 604800000);
    const pick = rows[week % rows.length];
    const hints = ['地域の特徴に注目', '造り手の名前に注目', 'ウイスキーの種類に注目'];
    const hint = hints[rows.length === 1 ? week % hints.length : 0];
    return { pick, html: '<section class="journey-weekly"><small>今週のおすすめ銘柄　・　' + hint + '</small>' + brandRow(pick) + '</section>' };
  }
  function localCatalog(c, a) {
    if (state.adult !== true) return state.adult === false ? '' :
      '<div class="actions">' + btn('data-rcheck', '銘柄・記録を見る（20歳以上）') + '</div>';
    ensureCatalog();
    const here = b => a ? b.area === a.id : b.country === c.id;
    const weeklyPick = weekly(Journal.catalog.filter(here));
    const rows = cat.filter(here).filter(b => (a || !AREAS.has(b.area)) &&
      (b.name !== weeklyPick.pick?.name || b.producer !== weeklyPick.pick?.producer));
    const mine = recs().filter(here);
    return weeklyPick.html +
      (rows.length ? head(a ? 'この産地の銘柄' : c.areas.length ? 'その他の産地の銘柄' : 'この国の銘柄', rows.length + ' BRANDS') + brandList(rows) : '') +
      '<div class="actions">' + btn('data-rnew="' + c.id + '" data-rnew-area="' + (a?.id || '') + '"', 'リストにない銘柄を記録') + '</div>' +
      (mine.length ? head(a ? 'この産地の記録' : 'この国の記録', 'MY NOTES') + mine.slice().sort(byDate).map(recordCard).join('') : '');
  }
  function ageGate() {
    return head('年齢確認', 'AGE CHECK') + '<div class="panel age">' +
      (state.adult === false ? '<p>20歳未満の方も、産地の学習やスタンプ集めを楽しめます。</p><div class="actions">' +
        btn('data-go="map"', '産地を学ぶ', 'primary') + btn('data-rreset', '年齢の回答を変更') :
        '<p>銘柄と飲酒記録は20歳以上の方が利用できます。あなたは20歳以上ですか？</p><div class="actions">' +
        btn('data-radult="1"', 'はい、20歳以上です', 'primary') + btn('data-radult="0"', 'いいえ')) +
      '</div></div>' + drinkNote;
  }
  function brandList(list) {
    return '<div class="brand-list">' + list.map(brandRow).join('') + '</div>';
  }
  // A Supabase ID and the same row's bundled ID are different. Store the pair instead.
  const bookmarkKey = b => JSON.stringify([b.name, b.producer]);
  const watchlist = () => Array.isArray(state.watchlist) ? state.watchlist : [];
  const markIcon = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"/></svg>';
  function bookmarkButton(b) {
    const key = bookmarkKey(b), saved = watchlist().includes(key);
    return '<button type="button" class="brand-mark" data-rbookmark="' + esc(key) +
      '" aria-pressed="' + saved + '" aria-label="' + esc(b.name) + 'を気になるに保存">' + markIcon + '</button>';
  }
  function toggleBookmark(button) {
    const key = button.dataset.rbookmark, saved = watchlist().includes(key);
    const next = saved ? watchlist().filter(k => k !== key) : [key, ...watchlist()];
    try {
      localStorage.setItem((window.WINE_GEO ? 'wine' : 'whisky') + '-atelier-v1', JSON.stringify({ ...state, watchlist: next }));
    } catch {
      return toast('保存できません。端末の空き容量とブラウザの保存設定をご確認ください。');
    }
    state.watchlist = next;
    if (page === 'db' && ui.saved) {
      const buttons = [...document.querySelectorAll('#wresults [data-rbookmark]')];
      const index = buttons.indexOf(button);
      document.getElementById('wresults').innerHTML = dbResults();
      const after = document.querySelectorAll('#wresults [data-rbookmark]');
      (after[index] || after[index - 1] || document.querySelector('[data-rsaved]')).focus({ preventScroll: true });
    } else button.setAttribute('aria-pressed', String(!saved));
    const counter = document.getElementById('watch-count');
    if (counter) counter.textContent = next.length;
    toast(saved ? '「気になる」から外しました' : '「気になる」に保存しました');
  }
  function savedBrands() {
    const index = new Map([...Journal.catalog, ...cat].map(b => [bookmarkKey(b), b]));
    return watchlist().flatMap(key => {
      if (index.has(key)) return [index.get(key)];
      // Keep a removed or temporarily unavailable bookmark visible and removable.
      try {
        const [name, producer] = JSON.parse(key);
        return [{ name, producer, missing: true }];
      } catch { return []; }
    });
  }
  function catalogTools() {
    return '<div class="brand-tools">' +
      '<button data-rall aria-pressed="' + !ui.saved + '">すべて</button>' +
      '<button data-rsaved aria-pressed="' + ui.saved + '">' + markIcon +
      '気になる <span id="watch-count">' + watchlist().length + '</span></button>' +
      '<button data-rclearsearch>条件をクリア</button></div>';
  }
  function brandRow(b) {
    if (b.missing) return '<article class="panel brand-missing">' + bookmarkButton(b) + '<b>' + esc(b.name) + '</b> ・ ' + esc(b.producer) +
      '<p>この銘柄の詳細は現在取得できません。</p></article>';
    const region = AREAS.has(b.area) ? b.area : b.country;
    const learn = page === 'db' && stopsById.has(region) ?
      '<button class="brand-region" data-stop="' + esc(region) + '">' + esc(shortName(stopsById.get(region).ja)) + 'の産地を学ぶ ›</button>' : '';
    const n = recs().filter(r => Journal.matches(r, b)).length;
    const place = countryName(b.country) + (b.region ? ' ・ ' + b.region : '');
    return '<article class="brand-row">' + Bottle.art(b.type, b.country) + '<div class="bmain">' + bookmarkButton(b) + '<span class="tag t-' + b.type + '">' + (TYPES[b.type] || '') + '</span>' + (n ? '<span class="tag drank">記録 ' + n + '</span>' : '') +
      '<h3>' + esc(b.name) + '</h3>' + (b.name_en ? '<small class="jr-original">' + esc(b.name_en) + '</small>' : '') + '<small>' + esc(b.producer) + ' ・ ' + esc(place) + '</small>' +
      (b.styles && b.styles.length ? '<small class="grapes">' + esc(b.styles.join('・')) + '</small>' : '') +
      (b.description ? '<p>' + esc(b.description) + '</p>' : '') + learn + '</div>' +
      btn('data-rdrink="' + b.id + '"', n ? 'もう一度記録' : '記録する', n ? '' : 'primary') + '</article>';
  }

  // ---------- catalog search ----------
  const norm = s => String(s || '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60)).replace(/[\s・･·'’.\-]/g, '');
  function hay(b) {
    if (!b._h) b._h = norm([b.name, b.name_en, b.producer, b.region, countryName(b.country), b.area && AREAS.has(b.area) ? AREAS.get(b.area).ja : '', (b.styles || []).join(' ')].join(' '));
    return b._h;
  }
  function dbResults() {
    const words = ui.q.split(/[\s　]+/).map(norm).filter(Boolean);
    const list = (ui.saved ? savedBrands() : cat).filter(b => (!ui.fc || b.country === ui.fc) && (!ui.ft || b.type === ui.ft) && words.every(w => hay(b).includes(w)));
    if (ui.saved && !watchlist().length) return '<div class="panel">気になる銘柄のしおりを押すと、ここに保存されます。<div class="actions">' + btn('data-rall', '銘柄を探す') + '</div></div>';
    return '<p class="note">' + list.length + ' 件 ・ ボトルは種類ごとのイメージです' + (catStatus === 'error' ? '（端末内のデータを表示中）' + btn('data-rretry', '再接続') : '') + '</p>' +
      (list.length ? '<div class="brand-list">' + list.slice(0, ui.limit).map(brandRow).join('') + '</div>' : '<div class="panel">見つかりませんでした。リストにないウイスキーも記録できます。</div>') +
      (list.length > ui.limit ? '<div class="actions">' + btn('data-rmore', 'さらに表示（残り ' + (list.length - ui.limit) + ' 件）') + '</div>' : '');
  }
  function dbPage() {
    if (state.adult !== true) return ageGate();
    ensureCatalog();
    const opt = (v, t, sel) => '<option value="' + v + '"' + (sel === v ? ' selected' : '') + '>' + t + '</option>';
    return head('ウイスキーを探す', 'WHISKY CATALOG') +
      catalogTools() + '<div class="search catalogue-search"><input id="wsearch" type="search" placeholder="銘柄・蒸溜所・産地・樽で検索" value="' + esc(ui.q) + '" aria-label="銘柄を検索">' +
      '<select id="wfc" aria-label="国で絞り込む">' + opt('', 'すべての国', ui.fc) + COUNTRIES.map(c => opt(c.id, c.ja, ui.fc)).join('') + '</select>' +
      '<select id="wft" aria-label="タイプで絞り込む">' + opt('', 'すべてのタイプ', ui.ft) + Object.entries(TYPES).map(([k, v]) => opt(k, v, ui.ft)).join('') + '</select></div>' +
      '<div class="actions">' + btn('data-rnew=""', 'リストにないウイスキーを記録') + '</div><div id="wresults">' + dbResults() + '</div>' +
      '<p class="note">銘柄情報は各生産者の公開情報などをもとにした学習用の要約です。生産者とは関係ありません。</p>';
  }

  // ---------- record form ----------
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const option = (v, label, selected) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(label)}</option>`;
  const describe = r => [countryName(r.country), AREAS.get(r.area)?.ja, TYPES[r.type]].filter(Boolean).join(' ・ ');
  const brandHint = b => window.WINE_GEO ? { grapes: (b.grapes || []).join('、').slice(0, 80) } :
    { cask: (b.styles || []).filter(s => s.includes('樽')).join('、').slice(0, 80) };

  function openForm(form, back) {
    // Keep the selected row stable even if the online catalogue refreshes mid-edit.
    const brand = form.brandId ? catIndex().get(form.brandId) || Journal.catalog.find(b => Journal.matches(form, b)) : null;
    ui.form = { date: today(), rating: 0, memo: '', name: '', producer: '', country: '', area: '', type: '',
      brandId: null, editId: null, ...(brand && !form.editId ? brandHint(brand) : {}), ...form, brand };
    ui.back = back || page;
    ui.original = draftValue(ui.form);
    go('record');
  }

  function syncForm() {
    const f = ui.form; if (!f) return;
    const ids = { name: 'name', producer: 'prod', country: 'country', area: 'area', type: 'type', date: 'date', memo: 'memo' };
    for (const [key, suffix] of Object.entries(ids)) {
      const el = document.getElementById('rf-' + suffix);
      if (el) f[key] = el.value;
    }
    Journal.sync(f);
    if (AREAS.get(f.area)?.country !== f.country) f.area = '';
  }

  // Opening a disclosure or toggling an unchanged rating isn't a pending edit.
  function draftValue(f) {
    const { brandId, name, producer, country, area, type, rating, date, memo } = f;
    return JSON.stringify({ brandId, name, producer, country, area, type, rating, date, memo, ...Journal.values(f) });
  }

  function pendingEdit() {
    if (page !== 'record' || !ui.form || !document.getElementById('rf-date')) return false;
    syncForm();
    return ui.original !== draftValue(ui.form);
  }
  window.addEventListener('beforeunload', event => {
    if (!pendingEdit()) return;
    event.preventDefault();
    event.returnValue = true;
  });

  function areaField(f) {
    const areas = byCountry.get(f.country)?.areas;
    return areas?.length ? `<label>産地<select id="rf-area">${option('', '未選択・その他', f.area)}
      ${areas.map(a => option(a.id, a.ja, f.area)).join('')}</select></label>` : '';
  }

  function suggest(value) {
    const query = value.split(/[\s　]+/).map(norm).filter(Boolean);
    const matches = query.length ? cat.filter(b => query.every(q => hay(b).includes(q))).slice(0, 4) : [];
    document.getElementById('jr-suggestions').innerHTML = matches.length ?
      `<small>候補を選ぶと銘柄情報を入力できます</small>` + matches.map(b => `<button data-rfill="${b.id}">
        <b>${esc(b.name)}</b><small>${esc(describe(b))}</small></button>`).join('') : '';
  }

  function bottleField(f) {
    const b = f.brand;
    if (b) return `<div class="jr-brand">${Bottle.art(b.type, b.country)}<small>${esc(describe(b))}</small><h3>${esc(b.name)}</h3>
      ${b.producer !== b.name ? `<small>${esc(b.producer)}</small>` : ''}<button data-runlink>銘柄を変更</button></div>`;
    const producer = window.WINE_GEO ? '造り手' : '蒸溜所・メーカー';
    return `<div><label>${Journal.label}名<input id="rf-name" maxlength="256" value="${esc(f.name)}"
        placeholder="銘柄名だけで保存できます" autocomplete="off" required></label>
      <div id="jr-suggestions"></div></div>
      <details class="jr-fold" id="jr-origin"${f.originOpen || f.country ? ' open' : ''}>
        <summary>${producer}・産地・種類</summary>
        <div class="jr-inside">
          <label>${producer}<input id="rf-prod" maxlength="256" value="${esc(f.producer)}"></label>
          <label>国<select id="rf-country">${option('', '未選択', f.country)}
            ${COUNTRIES.map(x => option(x.id, x.ja, f.country)).join('')}${option('other', 'その他の国', f.country)}</select></label>
          <div id="jr-area">${areaField(f)}</div>
          <label>種類<select id="rf-type">${option('', '未選択', f.type)}
            ${Object.entries(TYPES).map(([k, v]) => option(k, v, f.type)).join('')}</select></label>
        </div>
      </details>`;
  }

  function recordPage() {
    if (state.adult !== true) return ageGate();
    const f = ui.form;
    if (!f) return dbPage();
    return `<div class="jr-editor">${head(f.editId ? '記録を編集' : '一杯を記録', 'TASTING NOTE')}
      <div class="rform">${bottleField(f)}${Journal.fields(f, today())}
        <div class="jr-tools">${btn('data-rcancel', 'キャンセル')}${btn('data-rsave', f.editId ? '変更を保存' : '記録を保存', 'primary')}</div>
      </div>${drinkNote}</div>`;
  }

  // Publish in-memory changes only after the entire save succeeds.
  function commitRecords(records) {
    try {
      localStorage.setItem((window.WINE_GEO ? 'wine' : 'whisky') + '-atelier-v1', JSON.stringify({ ...state, records }));
    } catch {
      toast('保存できません。端末の空き容量とブラウザの保存設定をご確認ください。', true);
      return false;
    }
    state.records = records;
    ui.pair = null;
    return true;
  }

  function saveForm() {
    syncForm();
    const f = ui.form, b = f.brand;
    const rec = b ? { brandId: b.id, name: b.name, producer: b.producer, country: b.country, area: AREAS.has(b.area) ? b.area : '', type: b.type }
      : { brandId: null, name: f.name.trim(), producer: f.producer.trim(), country: f.country, area: f.area, type: f.type };
    if (!rec.name) {
      document.getElementById('rf-name').focus();
      return toast(Journal.label + '名を入れてください');
    }
    if (f.date && (f.date > today() || !/^\d{4}-\d{2}-\d{2}$/.test(f.date))) return toast('今日以前の日付を選んでください');
    Object.assign(rec, { date: f.date || today(), rating: f.rating, memo: f.memo.trim().slice(0, 400) }, Journal.values(f));
    const rows = recs().slice();
    if (f.editId) {
      const i = rows.findIndex(r => r.id === f.editId);
      if (i < 0) return toast('編集する記録が見つかりませんでした。');
      rows[i] = { ...rows[i], ...rec };
    } else rows.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...rec });
    if (!commitRecords(rows)) return;
    toast(f.editId ? '記録を更新しました' : '記録を保存しました');
    ui.form = null;
    resetFilters();
    go('log');
  }

  // ---------- log ----------
  const byDate = (a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id);
  const byRating = (a, b) => b.rating - a.rating || byDate(a, b);
  const pageSize = 30;
  function resetFilters() { ui.filter = { query: '', tag: '', sort: 'new', limit: pageSize }; }
  resetFilters();

  function recordCard(r) {
    const id = esc(r.id);
    const origin = describe(r);
    const stars = r.rating ? `<div class="stars" aria-label="好み ${r.rating}点">${'★'.repeat(r.rating)}<span>${'★'.repeat(5 - r.rating)}</span></div>` : '';
    const caption = `<small>${esc(r.date)}${origin ? '　' + esc(origin) : ''}</small>`;
    const vintage = r[Journal.vintageKey];
    const region = r.area || r.country;
    return `<article class="rec jr-record"><div>
      <div class="jr-bottle">${r.type ? Bottle.art(r.type, r.country) : ''}${caption}
      <h3>${esc(r.name)}${vintage && !r.name.includes(vintage) ? ` <em>${esc(vintage)}</em>` : ''}</h3>
      ${r.producer && r.producer !== r.name ? `<small>${esc(r.producer)}</small>` : ''}${stars}</div>
      ${Journal.summary(r)}
      </div><div class="rec-actions">
      ${page === 'log' ? btn(`data-rrepeat="${id}"`, '同じ銘柄で記録') : ''}
      ${page === 'log' && recs().length > 1 ? btn(`data-rcompare="${id}"`, '比較する') : ''}
      ${page === 'log' && stopsById.has(region) ? btn(`data-stop="${esc(region)}"`, '産地を学ぶ') : ''}
      ${btn(`data-redit="${id}"`, '編集') + btn(`data-rdel="${id}"`, '削除')}
      </div></article>`;
  }

  function logResults() {
    const { query, tag, sort, limit } = ui.filter;
    const words = query.split(/[\s　]+/).map(norm).filter(Boolean);
    const brands = words.length ? catIndex() : null;
    const rows = recs().filter(r => {
      if (tag && !r.aromas?.includes(tag)) return false;
      if (sort === 'liked' && r.rating < 4) return false;
      if (!words.length) return true;
      const index = norm([r.name, brands.get(r.brandId)?.name_en, r.producer, r.memo, describe(r), r.date, ...(r.aromas || []), ...Journal.detailKeys.map(key => r[key])].join(' '));
      return words.every(word => index.includes(word));
    }).sort(sort === 'rating' ? byRating : byDate);
    const clear = query || tag || sort !== 'new' ? btn('data-rclear', '条件をクリア') : '';
    return `<div class="jr-count"><span role="status">${rows.length} 件の記録</span>${clear}</div>` +
      (rows.length ? `<div class="jr-records">${rows.slice(0, limit).map(recordCard).join('')}</div>` : '<p class="panel">条件に合う記録がありません。</p>') +
      (rows.length > limit ? btn('data-rnotes', 'さらに表示（残り ' + (rows.length - limit) + ' 件）') : '');
  }

  function logSearch() {
    const { query, tag, sort } = ui.filter;
    const options = [['new','新しい順'], ['rating','評価の高い順'], ['liked','★4以上']];
    return `<div class="jr-search">
      <input type="search" id="jr-query" aria-label="日記を検索" value="${esc(query)}" placeholder="銘柄・産地・メモなどで検索">
      <select id="jr-tag" aria-label="香りで絞り込む">${option('', 'すべての香り', tag)}${Journal.tags.map(t => option(t, t, tag)).join('')}</select>
      <select id="jr-sort" aria-label="並び順・評価で絞り込む">${options.map(([v, label]) => option(v, label, sort)).join('')}</select>
    </div><div id="jr-results">${logResults()}</div>`;
  }

  function comparison() {
    if (!ui.pair) return '';
    const list = recs().slice().sort(byDate);
    const pair = ui.pair.map(id => list.find(r => r.id === id));
    return pair.every(Boolean) ? Journal.compare(list, pair, describe) : '';
  }

  function logPage() {
    if (state.adult !== true) return ageGate();
    const list = recs();
    const empty = `<div class="jr-empty"><div>${[0, 2, 5].map(i => window.Senses?.art(i) || '').join('')}</div>
      <h3>一杯の印象を、自分の言葉で。</h3>
      <p>銘柄名だけで保存できます。香りの絵を選ぶと、その香りの解説も読めます。</p></div>`;
    return head('わたしの' + Journal.label + '帖', list.length + (list.length === 1 ? ' NOTE' : ' NOTES')) +
      `<div class="jr-actions">${btn('data-rnew=""', '＋ 記録する', 'primary')}${btn('data-go="db"', '銘柄から探す')}</div>` +
      (list.length ? `<div id="jr-pair">${comparison()}</div>${Journal.insights(list)}${logSearch()}` : empty) +
      '<p class="note">日記はこのブラウザだけに保存されます。機種変更前に設定からバックアップしてください。</p>' + drinkNote;
  }

  // ---------- toast ----------
  let toastTimer = 0;
  function toast(msg, big) {
    let el = document.querySelector('#rtoast');
    if (!el) { el = document.createElement('div'); el.id = 'rtoast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.className = 'show' + (big ? ' big' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = ''; }, big ? 3200 : 2200);
  }

  // ---------- events ----------
  function rallyClick(b, d) {
    if (page === 'record' && (d.go || d.rcancel !== undefined)) {
      if (pendingEdit() && !confirm('保存していない変更を破棄して移動しますか？')) return true;
      ui.form = null;
    }
    if (d.rfill !== undefined || d.runlink !== undefined) syncForm();
    // Direct entry from home still uses the same age check as the catalog.
    if (d.rquick !== undefined) { openForm({}); return true; }
    if (d.rshare !== undefined) { window.shareJourney(); return true; }
    if (d.journeyNext !== undefined) {
      const next = nextStop(stamps());
      if (next) openStop(next.id); else go('passport');
      return true;
    }
    if (d.journeyAnswer !== undefined) {
      const id = d.stopId, st = stamps();
      if (st.done.has(id) || !stopsById.has(id) || id !== (page === 'area' ? ui.area : ui.country)) return true;
      ui.wrong = +d.journeyAnswer;
      if (ui.wrong === 0) {
        state.study = [...st.done, id];
        save();
        const previous = badges(st);
        const award = badges(stamps()).find((x, i) => x[2] && !previous[i][2]);
        toast(award ? '称号「' + award[0] + '」を獲得！' : shortName(stopsById.get(id).ja) + 'のスタンプを獲得！', true);
      }
      render();
      document.querySelector('.journey-test')?.scrollIntoView({ block: 'nearest' });
      return true;
    }
    if (d.rcountry || d.rarea || d.stop) { openStop(d.rcountry || d.rarea || d.stop); return true; }
    if (d.mapRetry !== undefined) { mapsState = 'idle'; render(); return true; }
    if (d.rcheck !== undefined) { ui.returnAge = page; go('age'); return true; }
    if (d.rreset !== undefined) { delete state.adult; save(); render(); return true; }
    if (d.radult !== undefined) {
      state.adult = d.radult === '1';
      save();
      if (page === 'age') go(ui.returnAge || 'map');
      else if (state.adult) render();
      else { ui.form = null; go('map'); }
      return true;
    }
    if (d.rview !== undefined) { ui.view = d.rview; render(); return true; }
    if (state.adult !== true) return false;
    if (d.rbookmark !== undefined) { toggleBookmark(b); return true; }
    if (d.rall !== undefined || d.rsaved !== undefined || d.rclearsearch !== undefined) {
      if (d.rclearsearch === undefined) ui.saved = d.rsaved !== undefined;
      Object.assign(ui, { q: '', fc: '', ft: '', limit: 40 });
      if (page !== 'db') go('db');
      else {
        render();
        document.querySelector(d.rclearsearch !== undefined ? '#wsearch' : ui.saved ? '[data-rsaved]' : '[data-rall]')?.focus({ preventScroll: true });
      }
      return true;
    }
    if (d.rretry !== undefined) { fetchCatalog(); render(); return true; }
    if (d.rmore !== undefined) { ui.limit += 40; document.querySelector('#wresults').innerHTML = dbResults(); return true; }
    if (d.rrepeat !== undefined) {
      const previous = recs().find(r => r.id === d.rrepeat);
      if (previous) {
        // A new tasting can be a different vintage, bottling or cask.
        const { name, producer, country, area, type, brandId } = previous;
        openForm({ name, producer, country, area, type, brandId }, 'log');
      }
      return true;
    }
    if (d.rdrink !== undefined) { openForm({ brandId: +d.rdrink }); return true; }
    if (d.rnew !== undefined) {
      openForm({ country: d.rnew, area: d.rnewArea || '', name: page === 'db' ? ui.q.slice(0, 256) : '' });
      return true;
    }
    if (d.rfill !== undefined) {
      const brand = catIndex().get(+d.rfill);
      if (!brand) return true;
      const f = ui.form;
      const changes = brandHint(brand);
      for (const [k, v] of Object.entries(changes)) if (!f[k]) f[k] = v;
      f.brandId = brand.id;
      f.brand = brand;
      render();
      return true;
    }
    if (d.runlink !== undefined) {
      const f = ui.form, b = f.brand;
      // Drop only the inferred fields before changing to another bottle.
      for (const [k, hint] of Object.entries(brandHint(b))) if (f[k] === hint) f[k] = '';
      Object.assign(f, { brandId: null, brand: null, name: b.name, producer: b.producer, country: b.country,
        area: b.area || '', type: b.type, originOpen: true });
      render();
      document.getElementById('rf-name').select();
      return true;
    }
    if (d.rrate !== undefined) {
      const n = ui.form.rating === +d.rrate ? 0 : +d.rrate;
      ui.form.rating = n;
      for (const star of document.querySelectorAll('[data-rrate]')) {
        star.classList.toggle('on', +star.dataset.rrate <= n);
        star.setAttribute('aria-pressed', String(+star.dataset.rrate === n));
      }
      return true;
    }
    if (d.rsave !== undefined) { saveForm(); return true; }
    if (d.rcancel !== undefined) { ui.form = null; go(ui.back && ui.back !== 'record' ? ui.back : 'log'); return true; }
    if (d.redit !== undefined) { const r = recs().find(x => x.id === d.redit); if (r) openForm({ ...r, editId: r.id }, 'log'); return true; }
    if (d.rdel !== undefined) {
      if (confirm('この記録を削除しますか？') && commitRecords(recs().filter(x => x.id !== d.rdel))) {
        toast('削除しました');
        render();
      }
      return true;
    }
    if (d.rnotes !== undefined) {
      ui.filter.limit += pageSize;
      document.getElementById('jr-results').innerHTML = logResults();
      return true;
    }
    if (d.rclear !== undefined || d.raroma !== undefined) {
      resetFilters();
      ui.filter.tag = Journal.tags.includes(d.raroma) ? d.raroma : '';
      ui.pair = null;
      if (page !== 'log') go('log'); else render();
      document.querySelector('.jr-search')?.scrollIntoView({ block: 'start' });
      return true;
    }
    if (d.rcompare !== undefined || d.rclose !== undefined) {
      const list = recs().slice().sort(byDate);
      const first = list.find(r => r.id === d.rcompare);
      const others = list.filter(r => r !== first);
      const other = first && (others.find(r => first.name === r.name && first.producer === r.producer) || others[0]);
      ui.pair = other ? [first.id, other.id] : null;
      document.getElementById('jr-pair').innerHTML = comparison();
      const panel = document.querySelector('.jr-comparison');
      panel?.focus({ preventScroll: true });
      (panel || document.querySelector('.jr-search'))?.scrollIntoView({ block: 'start' });
      return true;
    }
    return false;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('svg [data-country], svg [data-area]');
    if (!t) return;
    openStop(t.dataset.country || t.dataset.area);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'rf-name') suggest(e.target.value);
    if (e.target.id === 'jr-query') {
      ui.filter.limit = pageSize;
      ui.filter.query = e.target.value;
      document.getElementById('jr-results').innerHTML = logResults();
    }
    if (e.target.id === 'wsearch') { ui.q = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'wfc' || e.target.id === 'wft') { ui[e.target.id.slice(1)] = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
    if (e.target.id === 'rf-country') {
      syncForm();
      document.getElementById('jr-area').innerHTML = areaField(ui.form);
    }
    if (e.target.id === 'jr-tag' || e.target.id === 'jr-sort') {
      ui.filter.limit = pageSize;
      ui.filter[e.target.id.slice(3)] = e.target.value;
      document.getElementById('jr-results').innerHTML = logResults();
    }
    if (e.target.id === 'jr-compare-0' || e.target.id === 'jr-compare-1') {
      const id = e.target.id;
      ui.pair[+id.slice(-1)] = e.target.value;
      document.getElementById('jr-pair').innerHTML = comparison();
      document.getElementById(id).focus({ preventScroll: true });
    }
  });

  function rallyHome() {
    return '<section class="panel rally-home"><small class="eyebrow-dark">PASSPORT</small><h3>旅のスタンプ帳</h3>' +
      '<p class="small">産地の小テストに答えてスタンプを集めよう。飲酒は不要です。</p>' + summary() +
      '<div class="actions">' + advance(stamps()) + btn('data-go="passport"', 'スタンプ帳を見る') + '</div></section>';
  }

  window.journeyMap = maps;
  window.journeyStats = journeyStats;
  window.journeyAgeGate = ageGate;
  window.RALLY_PAGES = { passport: passportPage, age: ageGate, map: mapPage, country: countryPage, area: areaPage, db: dbPage, record: recordPage, log: logPage };
  window.RALLY_TAB = { passport: 'map', country: 'map', area: 'map', record: 'db' };
  window.rallyClick = rallyClick;
  window.rallyHome = rallyHome;
})();
