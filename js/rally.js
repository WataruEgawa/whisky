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
  let cat = null, catStatus = 'idle';
  try { const c = JSON.parse(localStorage.getItem(CAT_KEY) || 'null'); if (c && Array.isArray(c.rows)) cat = c.rows; } catch (_) { /* ignore a broken cache */ }
  const catIndex = () => new Map((cat || []).map(b => [b.id, b]));
  async function fetchCatalog() {
    const cfg = window.WHISKY_SUPABASE;
    if (!cfg || catStatus === 'loading') return;
    catStatus = 'loading';
    try {
      let rows = [];
      for (let off = 0; ; off += 1000) {
        const res = await fetch(cfg.url + '/rest/v1/whisky_brands?select=id,name,name_en,producer,country,area,region,type,styles,description,url&order=id&limit=1000&offset=' + off,
          { headers: { apikey: cfg.key }, signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw Error('HTTP ' + res.status);
        const part = await res.json();
        rows = rows.concat(part);
        if (part.length < 1000) break;
      }
      cat = rows; catStatus = 'ok';
      try { localStorage.setItem(CAT_KEY, JSON.stringify({ at: Date.now(), rows })); } catch (_) { /* storage full: keep in memory */ }
    } catch (_) { catStatus = 'error'; }
    if (page === 'db') { const r = document.querySelector('#wresults'); if (r) r.innerHTML = dbResults(); }
    else if (['map', 'country', 'area', 'log', 'record'].includes(page)) render();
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
  const mapWait = () => '<div class="map-wait">' + (mapsState === 'error' ? '地図を読み込めませんでした。通信環境を確かめて、もう一度開いてください。' : '地図を読み込んでいます…') + '</div>';

  // ---------- stamps ----------
  function stamps() {
    const areas = new Set(), countries = new Set();
    for (const r of recs()) { if (byCountry.has(r.country)) countries.add(r.country); if (r.area && AREAS.has(r.area)) areas.add(r.area); }
    return { areas, countries };
  }
  function badges() {
    const r = recs(), st = stamps(), types = new Set(r.map(x => x.type));
    const all = id => byCountry.get(id).areas.every(a => st.areas.has(a.id));
    return [
      ['はじめの一杯', '最初の1本を記録', r.length >= 1],
      ['十本の旅', '10本を記録', r.length >= 10],
      ['三十本の旅', '30本を記録', r.length >= 30],
      ['旅立ち', '3か国のスタンプ', st.countries.size >= 3],
      ['五大ウイスキー', 'スコットランド・アイルランド・アメリカ・カナダ・日本', ['scotland', 'ireland', 'usa', 'canada', 'japan'].every(id => st.countries.has(id))],
      ['世界一周', '全' + COUNTRIES.length + 'か国のスタンプ', st.countries.size >= COUNTRIES.length],
      ['スコッチ制覇', 'スコットランドの全産地', all('scotland')],
      ['日本縦断', '日本の全産地', all('japan')],
      ['バーボン街道', 'ケンタッキーとテネシー', st.areas.has('kentucky') && st.areas.has('tennessee')],
      ['ピートの洗礼', 'アイラのスタンプ', st.areas.has('islay')],
      ['モルトの道', 'シングルモルトを5本記録', r.filter(x => x.type === 'single_malt').length >= 5],
      ['ブレンダーの目', 'ブレンデッドを記録', types.has('blended') || types.has('blended_malt')],
      ['新大陸の樽', 'バーボン・ライ・テネシーを記録', types.has('bourbon') || types.has('rye') || types.has('tennessee')]
    ];
  }
  function summary() {
    const st = stamps();
    return '<div class="rally-sum"><div><b>' + st.countries.size + '</b><small>/ ' + COUNTRIES.length + ' か国</small></div><div><b>' + st.areas.size + '</b><small>/ ' + AREA_TOTAL + ' 産地</small></div><div><b>' + recs().length + '</b><small>本の記録</small></div></div>' +
      '<div class="meter"><i style="width:' + (st.areas.size / AREA_TOTAL * 100) + '%"></i></div>';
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
      '<div class="seg">' + [['world', '世界'], ['europe', 'ヨーロッパ']].map(v => '<button class="' + (ui.view === v[0] ? 'on' : '') + '" data-rview="' + v[0] + '">' + v[1] + '</button>').join('') + '</div>' +
      '<div class="map-frame">' + svg + '</div><p class="legend"><i class="lg got"></i>スタンプ済み <i class="lg"></i>ウイスキーの国（地図をタップ） </p>' +
      head('国別の進み具合', 'COUNTRIES') + '<div class="grid country-grid">' + COUNTRIES.map(c => {
        const n = c.areas.filter(a => st.areas.has(a.id)).length, got = st.countries.has(c.id);
        return '<button class="card country-card' + (got ? ' got' : '') + '" data-rcountry="' + c.id + '"><span class="mini-stamp">' + (got ? '済' : '') + '</span><b>' + c.ja + '</b><small>' +
          (c.areas.length ? '産地 ' + n + ' / ' + c.areas.length : (got ? 'スタンプ済み' : '産地地図なし')) + '</small></button>';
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
    const st = stamps(), mine = recs().filter(r => r.country === c.id);
    const loose = (cat || []).filter(b => b.country === c.id && !(b.area && AREAS.has(b.area)));
    let html = '<button class="btn secondary back" data-go="map">‹ 世界地図</button>' + head(c.ja, c.en.toUpperCase());
    if (c.areas.length) {
      const n = c.areas.filter(a => st.areas.has(a.id)).length;
      html += '<div class="panel">産地スタンプ ' + n + ' / ' + c.areas.length + '<div class="meter"><i style="width:' + (n / c.areas.length * 100) + '%"></i></div></div>' + countryMap(c) +
        '<p class="legend"><i class="lg got"></i>スタンプ済み <i class="lg"></i>産地（タップで銘柄へ）</p>' + head('産地', 'WHISKY REGIONS') +
        '<div class="grid area-grid">' + c.areas.map(a => {
          const got = st.areas.has(a.id), count = (cat || []).filter(b => b.area === a.id).length;
          return '<button class="card area-card' + (got ? ' got' : '') + '" data-rarea="' + a.id + '"><span class="mini-stamp">' + (got ? '済' : '') + '</span><b>' + a.ja + '</b><small>' + (cat ? '銘柄 ' + count : '') + '</small></button>';
        }).join('') + '</div>';
    } else {
      html += '<div class="panel">この国はまだ産地別の地図がありません。1本記録すると国のスタンプが押されます。' + (st.countries.has(c.id) ? '<b class="got-text">スタンプ済み</b>' : '') + '</div>';
    }
    if (loose.length || !c.areas.length) html += head(c.areas.length ? 'その他の産地の銘柄' : c.ja + 'の銘柄', 'BRANDS') + brandList(loose);
    html += '<div class="actions">' + btn('data-rnew="' + c.id + '"', 'リストにない' + c.ja + 'のウイスキーを記録') + '</div>';
    if (mine.length) html += head('この国の記録', 'MY NOTES') + mine.slice().sort(byDate).map(recordCard).join('');
    return html;
  }

  function areaPage() {
    const a = AREAS.get(ui.area); if (!a) return mapPage();
    const c = byCountry.get(a.country), got = stamps().areas.has(a.id);
    const brands = (cat || []).filter(b => b.area === a.id), mine = recs().filter(r => r.area === a.id);
    return '<button class="btn secondary back" data-rcountry="' + c.id + '">‹ ' + c.ja + '</button>' +
      '<section class="area-hero"><div class="stamp' + (got ? ' got' : '') + '"><b>' + shortName(a.ja) + '</b><small>' + (got ? c.en.toUpperCase() : '未訪問') + '</small></div>' +
      '<div><small class="eyebrow-dark">' + c.ja + ' ・ ' + a.en + '</small><h2>' + a.ja + '</h2><p>' + a.desc + '</p></div></section>' +
      head('この産地の銘柄', brands.length ? brands.length + ' BRANDS' : 'BRANDS') + brandList(brands) +
      '<div class="actions">' + btn('data-rnew="' + c.id + '" data-rnew-area="' + a.id + '"', 'リストにないウイスキーを記録') + '</div>' +
      (mine.length ? head('この産地の記録', 'MY NOTES') + mine.slice().sort(byDate).map(recordCard).join('') : '');
  }

  function brandList(list) {
    if (!cat) return '<div class="panel">' + catMessage() + '</div>';
    if (!list.length) return '<p class="note">データベースにはまだ銘柄がありません。</p>';
    return '<div class="brand-list">' + list.map(brandRow).join('') + '</div>';
  }
  function catMessage() {
    return catStatus === 'error' ? '銘柄データベースに接続できませんでした。通信環境を確かめてください。' + btn('data-rretry', 'もう一度読み込む') : '銘柄データベースを読み込んでいます…';
  }
  function brandRow(b) {
    const n = recs().filter(r => r.brandId === b.id).length;
    const place = countryName(b.country) + (b.region ? ' ・ ' + b.region : '');
    return '<article class="brand-row"><div class="bmain"><span class="tag t-' + b.type + '">' + (TYPES[b.type] || '') + '</span>' + (n ? '<span class="tag drank">記録 ' + n + '</span>' : '') +
      '<h3>' + esc(b.name) + '</h3><small>' + esc(b.producer) + ' ・ ' + esc(place) + '</small>' +
      (b.styles && b.styles.length ? '<small class="grapes">' + esc(b.styles.join('・')) + '</small>' : '') +
      (b.description ? '<p>' + esc(b.description) + '</p>' : '') + '</div>' +
      btn('data-rdrink="' + b.id + '"', n ? 'もう一度記録' : '飲んだ！', n ? '' : 'primary') + '</article>';
  }

  // ---------- catalog search ----------
  const norm = s => String(s || '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60)).replace(/[\s・･·'’.\-]/g, '');
  function hay(b) {
    if (!b._h) b._h = norm([b.name, b.name_en, b.producer, b.region, countryName(b.country), b.area && AREAS.has(b.area) ? AREAS.get(b.area).ja : '', (b.styles || []).join(' ')].join(' '));
    return b._h;
  }
  function dbResults() {
    if (!cat) return '<div class="panel">' + catMessage() + '</div>';
    const words = ui.q.split(/[\s　]+/).map(norm).filter(Boolean);
    const list = cat.filter(b => (!ui.fc || b.country === ui.fc) && (!ui.ft || b.type === ui.ft) && words.every(w => hay(b).includes(w)));
    return '<p class="note">' + list.length + ' 件' + (catStatus === 'error' ? '（前回読み込んだデータを表示しています）' : '') + '</p>' +
      (list.length ? '<div class="brand-list">' + list.slice(0, ui.limit).map(brandRow).join('') + '</div>' : '<div class="panel">見つかりませんでした。リストにないウイスキーも記録できます。</div>') +
      (list.length > ui.limit ? '<div class="actions">' + btn('data-rmore', 'さらに表示（残り ' + (list.length - ui.limit) + ' 件）') + '</div>' : '');
  }
  function dbPage() {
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
  function openForm(form, back) { ui.form = { date: today(), rating: 0, memo: '', name: '', producer: '', country: '', area: '', type: 'single_malt', brandId: null, editId: null, ...form }; ui.back = back || page; go('record'); }
  function syncForm() {
    const f = ui.form; if (!f) return;
    const v = id => { const el = document.querySelector('#' + id); return el ? el.value : null; };
    for (const [k, id] of [['name', 'rf-name'], ['producer', 'rf-prod'], ['country', 'rf-country'], ['area', 'rf-area'], ['type', 'rf-type'], ['date', 'rf-date'], ['memo', 'rf-memo']]) { const x = v(id); if (x !== null) f[k] = x; }
    if (f.area && (!AREAS.has(f.area) || AREAS.get(f.area).country !== f.country)) f.area = '';
  }
  function recordPage() {
    const f = ui.form;
    if (!f) return dbPage();
    if (!state.adult) return head('記録の前に', 'AGE CHECK') + '<div class="panel age"><p>このスタンプ帖は、飲んだお酒を記録する機能があります。あなたは20歳以上ですか？</p>' +
      '<div class="actions">' + btn('data-radult="1"', 'はい、20歳以上です', 'primary') + btn('data-radult="0"', 'いいえ') + '</div></div>' + drinkNote;
    const b = f.brandId ? catIndex().get(f.brandId) : null;
    const opt = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel === v ? ' selected' : '') + '>' + esc(t) + '</option>';
    const c = byCountry.get(f.country);
    const who = b ? '<div class="panel"><span class="tag t-' + b.type + '">' + TYPES[b.type] + '</span><h3>' + esc(b.name) + '</h3><small>' + esc(b.producer) + ' ・ ' + esc(countryName(b.country) + (b.region ? ' ・ ' + b.region : '')) + '</small></div>' :
      '<label>ウイスキー名<input id="rf-name" maxlength="120" value="' + esc(f.name) + '" placeholder="例：〇〇蒸溜所 12年"></label>' +
      '<label>蒸溜所・メーカー（わかれば）<input id="rf-prod" maxlength="120" value="' + esc(f.producer) + '"></label>' +
      '<label>国<select id="rf-country">' + opt('', '選んでください', f.country) + COUNTRIES.map(x => opt(x.id, x.ja, f.country)).join('') + opt('other', 'その他の国', f.country) + '</select></label>' +
      (c && c.areas.length ? '<label>産地<select id="rf-area">' + opt('', 'わからない・その他', f.area) + c.areas.map(a => opt(a.id, a.ja, f.area)).join('') + '</select></label>' : '') +
      '<label>タイプ<select id="rf-type">' + Object.entries(TYPES).map(([k, v]) => opt(k, v, f.type)).join('') + '</select></label>';
    return head(f.editId ? '記録を編集' : '飲んだウイスキーを記録', 'TASTING NOTE') + '<div class="rform">' + who +
      '<label>飲んだ日<input id="rf-date" type="date" value="' + esc(f.date) + '"></label>' +
      '<div class="rate-row"><span>おいしさ</span>' + [1, 2, 3, 4, 5].map(i => '<button class="star' + (i <= f.rating ? ' on' : '') + '" data-rrate="' + i + '" aria-label="' + i + '点">★</button>').join('') + '</div>' +
      '<label>メモ<textarea id="rf-memo" maxlength="400" rows="3" placeholder="香り、味わい、飲み方（ストレート・ロック・ハイボール）など">' + esc(f.memo) + '</textarea></label>' +
      '<div class="actions">' + btn('data-rsave', f.editId ? '保存する' : 'スタンプを押す', 'primary') + btn('data-rcancel', 'やめる') + '</div></div>' + drinkNote;
  }
  function saveForm() {
    syncForm();
    const f = ui.form, b = f.brandId ? catIndex().get(f.brandId) : null;
    const rec = b ? { brandId: b.id, name: b.name, producer: b.producer, country: b.country, area: b.area && AREAS.has(b.area) ? b.area : '', type: b.type }
      : { brandId: null, name: f.name.trim(), producer: f.producer.trim(), country: f.country, area: f.area, type: f.type };
    if (!rec.name) return toast('ウイスキー名を入れてください'), false;
    if (!rec.country) return toast('国を選んでください'), false;
    Object.assign(rec, { date: f.date || today(), rating: f.rating, memo: f.memo.trim().slice(0, 400) });
    const before = stamps();
    if (f.editId) { const i = recs().findIndex(r => r.id === f.editId); if (i >= 0) recs()[i] = { ...recs()[i], ...rec }; }
    else recs().push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...rec });
    save();
    const newArea = rec.area && !before.areas.has(rec.area), newCountry = byCountry.has(rec.country) && !before.countries.has(rec.country);
    if (newArea) toast('🥃 ' + shortName(AREAS.get(rec.area).ja) + 'のスタンプを押しました！', true);
    else if (newCountry) toast('🥃 ' + countryName(rec.country) + 'のスタンプを押しました！', true);
    else toast(f.editId ? '記録を更新しました' : '記録しました');
    ui.form = null;
    if (f.editId) go('log');
    else if (rec.area) { ui.area = rec.area; go('area'); }
    else if (byCountry.has(rec.country)) { ui.country = rec.country; go('country'); }
    else go('log');
    return true;
  }

  // ---------- log ----------
  const byDate = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.id > a.id ? 1 : -1);
  function recordCard(r) {
    const place = countryName(r.country) + (r.area && AREAS.has(r.area) ? ' ・ ' + AREAS.get(r.area).ja : '');
    return '<article class="rec"><div><small>' + esc(r.date) + ' ・ ' + esc(place) + '</small><h3>' + esc(r.name) + '</h3>' + (r.producer ? '<small>' + esc(r.producer) + '</small>' : '') +
      (r.rating ? '<div class="stars">' + '★'.repeat(r.rating) + '<span>' + '★'.repeat(5 - r.rating) + '</span></div>' : '') + (r.memo ? '<p>' + esc(r.memo) + '</p>' : '') + '</div>' +
      '<div class="rec-actions">' + btn('data-redit="' + r.id + '"', '編集', 'secondary') + btn('data-rdel="' + r.id + '"', '削除', 'secondary') + '</div></article>';
  }
  function logPage() {
    const list = recs().slice().sort(byDate), bs = badges();
    return head('わたしのウイスキー帖', 'MY TASTING NOTES') + summary() +
      head('称号', bs.filter(x => x[2]).length + ' / ' + bs.length) + '<div class="badges">' + bs.map(x => '<div class="badge' + (x[2] ? ' on' : '') + '"><b>' + x[0] + '</b><small>' + x[1] + '</small></div>').join('') + '</div>' +
      head('記録', list.length + ' NOTES') + (list.length ? list.map(recordCard).join('') : '<div class="panel">まだ記録がありません。' + btn('data-go="db"', '銘柄を探す', 'primary') + '</div>') + drinkNote;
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
    if (d.rcountry !== undefined) { ui.country = d.rcountry; go('country'); return true; }
    if (d.rarea !== undefined) { ui.area = d.rarea; go('area'); return true; }
    if (d.rview !== undefined) { ui.view = d.rview; render(); return true; }
    if (d.rretry !== undefined) { fetchCatalog(); render(); return true; }
    if (d.rmore !== undefined) { ui.limit += 40; document.querySelector('#wresults').innerHTML = dbResults(); return true; }
    if (d.rdrink !== undefined) { openForm({ brandId: +d.rdrink }); return true; }
    if (d.rnew !== undefined) { openForm({ country: d.rnew, area: d.rnewArea || '' }); return true; }
    if (d.rrate !== undefined) { ui.form.rating = ui.form.rating === +d.rrate ? 0 : +d.rrate; render(); return true; }
    if (d.rsave !== undefined) { saveForm(); return true; }
    if (d.rcancel !== undefined) { ui.form = null; go(ui.back && ui.back !== 'record' ? ui.back : 'db'); return true; }
    if (d.radult !== undefined) {
      if (d.radult === '1') { state.adult = true; save(); render(); }
      else { ui.form = null; toast('記録は20歳になってから。学習コンテンツはそのまま楽しめます。'); go('home'); }
      return true;
    }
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
    if (t.dataset.country) { ui.country = t.dataset.country; go('country'); }
    else { ui.area = t.dataset.area; go('area'); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'wsearch') { ui.q = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'wfc' || e.target.id === 'wft') { ui[e.target.id.slice(1)] = e.target.value; ui.limit = 40; document.querySelector('#wresults').innerHTML = dbResults(); }
    if (e.target.id === 'rf-country') { syncForm(); render(); }
  });

  function rallyHome() {
    return '<section class="panel rally-home"><div><span class="eyebrow-dark">STAMP RALLY</span><h3>蒸溜所めぐりスタンプ帖</h3><p class="small">飲んだウイスキーを記録すると、世界地図にスタンプが押されます。</p></div>' + summary() +
      '<div class="actions">' + btn('data-go="map"', '地図をひらく', 'primary') + btn('data-go="db"', '銘柄から記録') + '</div></section>';
  }

  fetchCatalog();
  window.RALLY_PAGES = { map: mapPage, country: countryPage, area: areaPage, db: dbPage, record: recordPage, log: logPage };
  window.RALLY_TAB = { country: 'map', area: 'map', record: 'db' };
  window.rallyClick = rallyClick;
  window.rallyHome = rallyHome;
})();
