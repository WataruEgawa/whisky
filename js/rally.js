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
  const ui = { view: 'world', country: null, area: null, q: '', fc: '', ft: '', limit: 40, form: null, back: 'db' };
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
      s.onload = () => { mapsState = 'ok'; if (page === 'map' || page === 'country') render(); };
      s.onerror = () => { mapsState = 'error'; if (page === 'map' || page === 'country') render(); };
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
  function brandRow(b) {
    const n = recs().filter(r => Journal.matches(r, b)).length;
    const place = countryName(b.country) + (b.region ? ' ・ ' + b.region : '');
    return '<article class="brand-row"><div class="bmain"><span class="tag t-' + b.type + '">' + (TYPES[b.type] || '') + '</span>' + (n ? '<span class="tag drank">記録 ' + n + '</span>' : '') +
      '<h3>' + esc(b.name) + '</h3><small>' + esc(b.producer) + ' ・ ' + esc(place) + '</small>' +
      (b.styles && b.styles.length ? '<small class="grapes">' + esc(b.styles.join('・')) + '</small>' : '') +
      (b.description ? '<p>' + esc(b.description) + '</p>' : '') + '</div>' +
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
    const list = cat.filter(b => (!ui.fc || b.country === ui.fc) && (!ui.ft || b.type === ui.ft) && words.every(w => hay(b).includes(w)));
    return '<p class="note">' + list.length + ' 件' + (catStatus === 'error' ? '（端末内のデータを表示中）' + btn('data-rretry', '再接続') : '') + '</p>' +
      (list.length ? '<div class="brand-list">' + list.slice(0, ui.limit).map(brandRow).join('') + '</div>' : '<div class="panel">見つかりませんでした。リストにないウイスキーも記録できます。</div>') +
      (list.length > ui.limit ? '<div class="actions">' + btn('data-rmore', 'さらに表示（残り ' + (list.length - ui.limit) + ' 件）') + '</div>' : '');
  }
  function dbPage() {
    if (state.adult !== true) return ageGate();
    ensureCatalog();
    const opt = (v, t, sel) => '<option value="' + v + '"' + (sel === v ? ' selected' : '') + '>' + t + '</option>';
    return head('ウイスキー銘柄データベース', 'WHISKY CATALOG') +
      '<div class="search"><input id="wsearch" type="search" placeholder="銘柄・蒸溜所・産地・樽で検索" value="' + esc(ui.q) + '" aria-label="銘柄を検索">' +
      '<select id="wfc" aria-label="国で絞り込む">' + opt('', 'すべての国', ui.fc) + COUNTRIES.map(c => opt(c.id, c.ja, ui.fc)).join('') + '</select>' +
      '<select id="wft" aria-label="タイプで絞り込む">' + opt('', 'すべてのタイプ', ui.ft) + Object.entries(TYPES).map(([k, v]) => opt(k, v, ui.ft)).join('') + '</select></div>' +
      '<div id="wresults">' + dbResults() + '</div><div class="actions">' + btn('data-rnew=""', 'リストにないウイスキーを記録') + '</div>' +
      '<p class="note">銘柄情報は各生産者の公開情報などをもとにした学習用の要約です。生産者とは関係ありません。</p>';
  }

  // ---------- record form ----------
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function openForm(form, back) {
    // Keep the selected row stable even if the online catalogue is refreshed mid-edit.
    const brand = form.brandId ? catIndex().get(form.brandId) || Journal.catalog.find(b => Journal.matches(form, b)) : null;
    ui.form = { date: today(), rating: 0, memo: '', name: '', producer: '', country: '', area: '', type: 'single_malt', brandId: null, editId: null, ...form, brand };
    ui.back = back || page; go('record');
  }
  function syncForm() {
    const f = ui.form; if (!f) return;
    const v = id => { const el = document.querySelector('#' + id); return el ? el.value : null; };
    for (const [k, id] of [['name', 'rf-name'], ['producer', 'rf-prod'], ['country', 'rf-country'], ['area', 'rf-area'], ['type', 'rf-type'], ['date', 'rf-date'], ['memo', 'rf-memo']]) { const x = v(id); if (x !== null) f[k] = x; }
    Journal.sync(f);
    if (f.area && (!AREAS.has(f.area) || AREAS.get(f.area).country !== f.country)) f.area = '';
  }
  function recordPage() {
    const f = ui.form;
    if (!f) return dbPage();
    if (state.adult !== true) return ageGate();
    const b = f.brand;
    const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel === v ? ' selected' : '') + '>' + esc(t) + '</option>';
    const c = byCountry.get(f.country);
    const who = b ? '<div class="panel"><span class="tag t-' + b.type + '">' + TYPES[b.type] + '</span><h3>' + esc(b.name) + '</h3><small>' + esc(b.producer) + ' ・ ' + esc(countryName(b.country) + (b.region ? ' ・ ' + b.region : '')) + '</small></div>' :
      '<label>ウイスキー名<input id="rf-name" maxlength="120" value="' + esc(f.name) + '" placeholder="例：〇〇蒸溜所 12年"></label>' +
      '<label>蒸溜所・メーカー（わかれば）<input id="rf-prod" maxlength="120" value="' + esc(f.producer) + '"></label>' +
      '<label>国<select id="rf-country">' + opt('', '選んでください', f.country) + COUNTRIES.map(x => opt(x.id, x.ja, f.country)).join('') + opt('other', 'その他の国', f.country) + '</select></label>' +
      (c && c.areas.length ? '<label>産地<select id="rf-area">' + opt('', 'わからない・その他', f.area) + c.areas.map(a => opt(a.id, a.ja, f.area)).join('') + '</select></label>' : '') +
      '<label>タイプ<select id="rf-type">' + Object.entries(TYPES).map(([k, v]) => opt(k, v, f.type)).join('') + '</select></label>';
    return head(f.editId ? '記録を編集' : '飲んだウイスキーを記録', 'TASTING NOTE') + '<div class="rform">' + who +
      '<label>飲んだ日<input id="rf-date" type="date" max="' + today() + '" value="' + esc(f.date) + '"></label>' +
      '<div class="rate-row"><span>おいしさ</span>' + [1, 2, 3, 4, 5].map(i => '<button class="star' + (i <= f.rating ? ' on' : '') + '" data-rrate="' + i + '" aria-label="' + i + '点">★</button>').join('') + '</div>' +
      Journal.fields(f) + '<label>メモ<textarea id="rf-memo" maxlength="400" rows="3" placeholder="香り、味わい、飲み方（ストレート・ロック・ハイボール）など">' + esc(f.memo) + '</textarea></label>' +
      '<div class="actions">' + btn('data-rsave', f.editId ? '保存する' : '記録を保存', 'primary') + btn('data-rcancel', 'やめる') + '</div></div>' + drinkNote;
  }
  function saveForm() {
    syncForm();
    const f = ui.form, b = f.brand;
    const rec = b ? { brandId: b.id, name: b.name, producer: b.producer, country: b.country, area: b.area && AREAS.has(b.area) ? b.area : '', type: b.type }
      : { brandId: null, name: f.name.trim(), producer: f.producer.trim(), country: f.country, area: f.area, type: f.type };
    if (!rec.name) return toast('ウイスキー名を入れてください'), false;
    if (!rec.country) return toast('国を選んでください'), false;
    if (f.date && f.date > today()) return toast('今日以前の日付を選んでください'), false;
    Object.assign(rec, { date: f.date || today(), rating: f.rating, memo: f.memo.trim().slice(0, 400) });
    Object.assign(rec, Journal.values(f));
    if (f.editId) { const i = recs().findIndex(r => r.id === f.editId); if (i >= 0) recs()[i] = { ...recs()[i], ...rec }; }
    else recs().push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...rec });
    save();
    toast(f.editId ? '記録を更新しました' : '記録を保存しました');
    ui.form = null;
    go('log');
    return true;
  }

  // ---------- log ----------
  const byDate = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.id > a.id ? 1 : -1);
  function recordCard(r) {
    const place = countryName(r.country) + (r.area && AREAS.has(r.area) ? ' ・ ' + AREAS.get(r.area).ja : '');
    return '<article class="rec"><div><small>' + esc(r.date) + ' ・ ' + esc(place) + '</small><h3>' + esc(r.name) + '</h3>' + (r.producer ? '<small>' + esc(r.producer) + '</small>' : '') +
      (r.rating ? '<div class="stars">' + '★'.repeat(r.rating) + '<span>' + '★'.repeat(5 - r.rating) + '</span></div>' : '') + Journal.summary(r) + (r.memo ? '<p>' + esc(r.memo) + '</p>' : '') + '</div>' +
      '<div class="rec-actions">' + btn('data-redit="' + esc(r.id) + '"', '編集', 'secondary') + btn('data-rdel="' + esc(r.id) + '"', '削除', 'secondary') + '</div></article>';
  }
  function logPage() {
    if (state.adult !== true) return ageGate();
    const list = recs().slice().sort(byDate);
    return head('わたしのウイスキー帖', list.length + ' NOTES') +
      '<div class="actions">' + btn('data-go="db"', '銘柄から記録', 'primary') + btn('data-rnew=""', '手入力で記録') + '</div>' +
      (list.length ? list.map(recordCard).join('') : '<div class="panel">まだ記録がありません。記録はこの端末だけに保存されます。</div>') + drinkNote;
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
    if (page === 'record' && ui.form && d.rsave === undefined) syncForm();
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
    if (d.rretry !== undefined) { fetchCatalog(); render(); return true; }
    if (d.rmore !== undefined) { ui.limit += 40; document.querySelector('#wresults').innerHTML = dbResults(); return true; }
    if (d.rdrink !== undefined) { openForm({ brandId: +d.rdrink }); return true; }
    if (d.rnew !== undefined) { openForm({ country: d.rnew, area: d.rnewArea || '' }); return true; }
    if (d.rrate !== undefined) { ui.form.rating = ui.form.rating === +d.rrate ? 0 : +d.rrate; render(); return true; }
    if (d.rsave !== undefined) { saveForm(); return true; }
    if (d.rcancel !== undefined) { ui.form = null; go(ui.back && ui.back !== 'record' ? ui.back : 'db'); return true; }
    if (d.redit !== undefined) { const r = recs().find(x => x.id === d.redit); if (r) openForm({ ...r, editId: r.id }, 'log'); return true; }
    if (d.rdel !== undefined) {
      if (confirm('この記録を削除しますか？')) { state.records = recs().filter(x => x.id !== d.rdel); save(); toast('削除しました'); render(); }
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
    if (e.target.id === 'wsearch') { ui.q = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'wfc' || e.target.id === 'wft') { ui[e.target.id.slice(1)] = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
    if (e.target.id === 'rf-country') { syncForm(); render(); }
  });

  function rallyHome() {
    return '<section class="panel rally-home"><small class="eyebrow-dark">PASSPORT</small><h3>旅のスタンプ帳</h3>' +
      '<p class="small">産地の小テストに答えてスタンプを集めよう。飲酒は不要です。</p>' + summary() +
      '<div class="actions">' + advance(stamps()) + btn('data-go="passport"', 'スタンプ帳を見る') + '</div></section>';
  }

  window.journeyStats = journeyStats;
  window.journeyAgeGate = ageGate;
  window.RALLY_PAGES = { passport: passportPage, age: ageGate, map: mapPage, country: countryPage, area: areaPage, db: dbPage, record: recordPage, log: logPage };
  window.RALLY_TAB = { passport: 'map', country: 'map', area: 'map', record: 'db' };
  window.rallyClick = rallyClick;
  window.rallyHome = rallyHome;
})();
