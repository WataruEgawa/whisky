/* Local-only preferences, versioned backups and a public progress card.
   Load after geo.js. All game state is read on demand, after the game starts. */
(function () {
  'use strict';
  const wine = !!window.WINE_GEO;
  const slug = wine ? 'wine' : 'whisky';
  const title = wine ? 'ワインのアトリエ' : 'ウイスキーのアトリエ';
  const link = wine ? 'https://wine-tau-sage.vercel.app/' : 'https://whisky-nu.vercel.app/';
  const key = slug + '-atelier-v1', undoKey = key + '-before-import', themeKey = key + '-theme';
  const themes = { system: '端末に合わせる', light: 'ライト', dark: 'ダーク' };
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const storageError = '端末に保存できません。ブラウザの保存設定と空き容量をご確認ください。';
  const invalidFile = 'このファイルは読み込めません。' + title + 'で書き出したJSONを選んでください。';
  const ageInfo = '記録や「気になる」を含むデータの操作には、先に年齢確認が必要です。';
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  let theme = read(themeKey);
  if (!Object.keys(themes).includes(theme)) theme = 'system';
  function applyTheme() {
    document.documentElement.dataset.theme = theme === 'system' ? (dark.matches ? 'dark' : 'light') : theme;
  }
  applyTheme();
  dark.addEventListener?.('change', applyTheme);

  function notify(message) {
    document.querySelector('.at-card-toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'at-card-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // Only typed game data crosses devices. The age check and theme belong to this device.
  const rowTypes = wine ? ['red', 'white', 'rose', 'sparkling', 'sweet', 'fortified'] :
    ['single_malt', 'blended_malt', 'blended', 'grain', 'pot_still', 'bourbon', 'rye', 'tennessee', 'american'];
  const tastes = ['aroma', 'body', 'finish', ...(wine ? ['sweetness', 'acidity', 'tannin'] : ['smoke', 'oak', 'sweetness'])];
  const countries = (wine ? window.WINE_GEO : window.WHISKY_GEO).countries;
  const spots = new Set(countries.flatMap(c => c.areas.length ? c.areas.map(a => a.id) : [c.id]));
  const number = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;
  const text = (x, max) => typeof x === 'string' && x.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x);
  const shape = (x, fields) => x !== null && typeof x === 'object' && !Array.isArray(x) &&
    Object.keys(x).every(k => fields.includes(k));
  const sequence = (x, ok) => Array.isArray(x) && x.every(ok) && new Set(x).size === x.length;
  const indices = (x, n) => sequence(x, i => number(i, 0, n - 1));
  const scores = (x, n, valid) => x !== null && typeof x === 'object' && !Array.isArray(x) &&
    Object.entries(x).every(([k, v]) => String(+k) === k && number(+k, 0, n - 1) && valid(v));
  // A catalogue row may have different IDs on the server and in the offline bundle.
  function validBookmark(key) {
    if (typeof key !== 'string' || key.length > 3200) return false;
    const pair = JSON.parse(key);
    return Array.isArray(pair) && pair.length === 2 && text(pair[0], 256) && pair[0].trim() &&
      text(pair[1], 256) && JSON.stringify(pair) === key;
  }
  function validRecord(r) {
    const country = countries.find(c => c.id === r?.country);
    return shape(r, ['id','brandId','name','producer','country','area','type','date','rating','memo','taste','aromas',...Journal.detailKeys]) &&
      typeof r.id === 'string' && /^[a-z0-9_-]{1,80}$/i.test(r.id) &&
      (r.brandId === null || (Number.isSafeInteger(r.brandId) && r.brandId !== 0)) &&
      text(r.name, 256) && r.name.trim() && text(r.producer, 256) && text(r.memo, 400) &&
      (country || r.country === 'other' || (r.country === '' && r.brandId === null)) && (r.area === '' || country?.areas.some(a => a.id === r.area)) &&
      (rowTypes.includes(r.type) || (r.type === '' && r.brandId === null)) && number(r.rating, 0, 5) &&
      typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(Date.parse(r.date)) &&
      new Date(r.date).toISOString().slice(0, 10) === r.date &&
      Journal.detailKeys.every(key => r[key] === undefined || text(r[key], 80)) &&
      (r.aromas === undefined || sequence(r.aromas, tag => Journal.tags.includes(tag))) &&
      (r.taste === undefined || (shape(r.taste, tastes) && Object.values(r.taste).every(v => number(v, 1, 5))));
  }
  function parseBackup(raw) {
    const file = JSON.parse(raw), s = file?.data;
    const steps = wine ? stages : STAGES, jobs = wine ? missions : MISSIONS;
    const picks = p => Array.isArray(p) && p.length <= steps.length && p.every((v, i) => number(v, 0, steps[i][1].length - 1));
    const grape = x => number(x, 0, PEOPLE.length - 1);
    const mission = x => number(x, 0, jobs.length - 1);
    const d = s?.draft, r = s?.storyResume;
    const ok = shape(file, ['app', 'version', 'data']) && file.app === slug && file.version === 1 &&
      shape(s, ['done','applied','study','favorites','collection','draft','review','mastered','storyResume','best','records','aromaDone','aromaReview','watchlist','daily']) &&
      (s.daily === undefined || Daily.valid(s.daily)) &&
      (s.watchlist === undefined || sequence(s.watchlist, validBookmark)) &&
      (s.aromaDone === undefined || indices(s.aromaDone, 12)) && (s.aromaReview === undefined || indices(s.aromaReview, 12)) &&
      indices(s.done, LESSONS.length) && indices(s.applied, LESSONS.length) && sequence(s.study, id => spots.has(id)) &&
      indices(s.favorites, (wine ? WINES : BOTTLES).length) &&
      scores(s.review, QUESTIONS.length, x => number(x, 0, Number.MAX_SAFE_INTEGER)) &&
      scores(s.mastered, QUESTIONS.length, x => x === true) && scores(s.best, jobs.length, x => number(x, 0, 100)) &&
      (d === null || shape(d, ['mission','grape','picks']) && mission(d.mission) &&
        picks(d.picks) && (grape(d.grape) || (d.grape === null && !d.picks.length))) &&
      (r === null || shape(r, ['lesson','step']) && number(r.lesson, 0, LESSONS.length - 1) && number(r.step, 0, 4)) &&
      Array.isArray(s.collection) && s.collection.every(w =>
        shape(w, ['name','grape','mission','missionId','values','picks','rating']) &&
        text(w.name, 120) && grape(w.grape) && text(w.mission, 120) &&
        (w.missionId === undefined || mission(w.missionId)) && (w.picks === undefined || picks(w.picks)) &&
        (w.rating == null || number(w.rating, 0, 100)) && Array.isArray(w.values) &&
        w.values.length === 5 && w.values.every(v => number(v, 1, 5))) &&
      Array.isArray(s.records) && s.records.every(validRecord) && new Set(s.records.map(x => x.id)).size === s.records.length;
    if (!ok) throw Error('Invalid backup');
    return s;
  }
  function snapshot() {
    const { done, applied = [], study = [], favorites, collection, draft, review, mastered, storyResume, best, records = [], aromaDone = [], aromaReview = [], watchlist = [], daily } = state;
    return JSON.stringify({ app: slug, version: 1, data: {
      done, applied, study, favorites, collection, draft, review, mastered, storyResume, best, records, aromaDone, aromaReview, watchlist, daily
    }});
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function exportData() {
    if ((state.records?.length || state.watchlist?.length) && state.adult !== true) return notify(ageInfo);
    const raw = snapshot();
    try { parseBackup(raw); } catch { return notify('保存内容を確認できません。現在のデータは変更していません。'); }
    download(new Blob([raw], { type: 'application/json' }), slug + '-' + new Date().toISOString().slice(0, 10) + '.json');
    notify('バックアップの保存先をご確認ください。');
  }
  function restore(raw, undo) {
    let next;
    try { next = parseBackup(raw); } catch { return notify(invalidFile); }
    if (state.adult !== true && (next.records.length || state.records?.length || next.watchlist?.length || state.watchlist?.length)) return notify(ageInfo);
    const question = undo ? '読み込み前に戻します。読み込み後の変更は失われます。' :
      '現在のデータを置き換えます。直前の状態には一度だけ戻せます。';
    if (!confirm(question + '\n修了 ' + next.done.length + '章、スタンプ ' + next.study.length + '個、記録 ' + next.records.length + '件、気になる ' + (next.watchlist?.length || 0) + '件を復元しますか？')) return;
    const old = snapshot(), previous = read(undoKey);
    if (typeof state.adult === 'boolean') next.adult = state.adult;
    try {
      if (!undo) {
        parseBackup(old);
        localStorage.setItem(undoKey, old);
      }
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      if (!undo) {
        try { previous === null ? localStorage.removeItem(undoKey) : localStorage.setItem(undoKey, previous); } catch { /* original save intact */ }
      }
      return notify(storageError);
    }
    state = next;
    if (undo) { try { localStorage.removeItem(undoKey); } catch { /* original save restored */ } }
    render();
    notify(undo ? '読み込み前のデータに戻しました。' : 'データを読み込みました。');
  }

  // Draw only aggregate learning counts. Never read the journal or include the current URL/query.
  async function progressCard(totals) {
    const card = document.createElement('canvas');
    card.width = 1200;
    card.height = 630;
    const ctx = card.getContext('2d');
    const ink = wine ? '#5e233c' : '#293e38';
    ctx.fillStyle = '#fff6df';
    ctx.fillRect(0, 0, 1200, 630);
    const image = new Image();
    image.src = 'assets/journey.webp';
    try {
      await image.decode();
      ctx.drawImage(image, 0, -32, 1200, 630);
    } catch { /* The typographic card also works offline. */ }
    const shade = ctx.createLinearGradient(0, 0, 850, 0);
    shade.addColorStop(0, ink);
    shade.addColorStop(.6, ink + 'ed');
    shade.addColorStop(1, ink + '00');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1200, 540);
    ctx.fillStyle = '#fff6df';
    ctx.fillRect(0, 540, 1200, 90);
    const line = (str, x, y, size, color, family = 'sans-serif') => {
      ctx.fillStyle = color;
      ctx.font = 'bold ' + size + 'px ' + family;
      ctx.fillText(str, x, y);
    };
    line('KAGILE  /  TRAVEL NOTES', 60, 82, 24, '#ffe3a6');
    line(title, 56, 170, 54, '#fff6df', 'serif');
    line('学習スタンプ', 60, 260, 30, '#fff6df');
    line(totals.learned + ' / ' + totals.total, 52, 376, 112, '#fff6df', 'serif');
    line('物語  ' + state.done.length + ' / ' + LESSONS.length + ' 章修了', 60, 466, 34, '#ffe3a6');
    line(link.replace('https://', ''), 60, 597, 28, ink);
    line('Kagile Games', 935, 598, 30, ink, 'serif');
    return new Promise((resolve, reject) => card.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG')), 'image/png'));
  }
  async function shareJourney(saveOnly = false) {
    const totals = window.journeyStats();
    const name = slug + '-journey.png';
    const text = title + '　学習スタンプ ' + totals.learned + ' / ' + totals.total;
    let blob;
    try {
      blob = await progressCard(totals);
      if (saveOnly !== true && navigator.share && navigator.canShare) {
        const payload = { title, text, url: link, files: [new File([blob], name, { type: 'image/png' })] };
        if (navigator.canShare(payload)) { await navigator.share(payload); return; }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
    if (!blob) return notify('画像を作成できませんでした。もう一度お試しください。');
    download(blob, name);
    notify('学習カードの保存先をご確認ください。');
  }

  function settings() {
    const action = (id, label, primary = false) =>
      '<button type="button" class="btn' + (primary ? ' primary' : '') + '" data-pref="' + id + '">' + label + '</button>';
    let warning = '';
    try { localStorage.getItem(key); } catch { warning = '<p class="at-pref-warning">' + storageError + '</p>'; }
    return head('設定', 'SETTINGS') + '<div class="at-prefs">' + warning +
      '<section class="panel"><h3>表示テーマ</h3><div class="at-themes">' +
      Object.entries(themes).map(([id, label]) => '<button type="button" class="btn" data-theme-choice="' + id +
        '" aria-pressed="' + (theme === id) + '">' + label + '</button>').join('') + '</div></section>' +
      '<section class="panel"><h3>旅の記念カード</h3><p>学習スタンプの数と修了した章の数を画像にします。日記の内容は含まれません。</p>' +
      '<div class="at-pref-actions">' + action('png', '画像を保存', true) + (navigator.share ? action('share', 'シェアする') : '') +
      action('link', 'リンクをコピー') + '</div></section>' +
      '<section class="panel"><h3>バックアップ</h3><p>進み具合と日記、「気になる」はこのブラウザに保存されます。機種変更の前にJSONファイルを書き出してください。メモも含まれるため、ファイルの取り扱いにご注意ください。</p>' +
      '<div class="at-pref-actions">' + action('export', '書き出す', true) + action('import', '読み込む') +
      '<input type="file" accept=".json,application/json" id="at-upload" aria-label="バックアップファイル" hidden>' +
      (read(undoKey) ? action('undo', '読み込み前に戻す') : '') + '</div></section>' +
      '<section class="panel"><h3>年齢確認</h3><p>学習には飲酒は必要ありません。銘柄検索や日記の利用には20歳以上の確認が必要です。確認結果はバックアップに含まれません。</p>' +
      '<div class="at-pref-actions">' + (state.adult === true ? action('forget', '年齢確認を解除') : btn('data-go="log"', '年齢を確認する')) +
      '</div></section>' + btn('data-go="home"', 'ホームへ戻る') + '</div>';
  }
  document.addEventListener('click', async event => {
    const button = event.target.closest('.at-prefs [data-pref], .at-prefs [data-theme-choice]');
    if (!button) return;
    event.stopPropagation();
    if (button.dataset.themeChoice) {
      theme = button.dataset.themeChoice;
      applyTheme();
      document.querySelectorAll('[data-theme-choice]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === theme)));
      try { localStorage.setItem(themeKey, theme); } catch { notify(storageError); }
      return;
    }
    switch (button.dataset.pref) {
      case 'export': exportData(); break;
      case 'import': document.getElementById('at-upload').click(); break;
      case 'undo': restore(read(undoKey), true); break;
      case 'forget':
        delete state.adult;
        render();
        try { localStorage.setItem(key, JSON.stringify(state)); notify('年齢確認を解除しました。記録は残っています。'); }
        catch { notify(storageError); }
        break;
      case 'share': await shareJourney(); break;
      case 'png': await shareJourney(true); break;
      case 'link':
        try { await navigator.clipboard.writeText(link); notify('アプリのリンクをコピーしました。'); }
        catch { prompt('リンクをコピーしてください。', link); }
        break;
    }
  }, true);
  document.addEventListener('change', async event => {
    if (event.target.id !== 'at-upload') return;
    event.stopPropagation();
    const input = event.target, file = input.files[0];
    input.value = '';
    if (!file) return;
    if (file.size > 16 * 1024 * 1024) return notify(invalidFile);
    try {
      const raw = await file.text();
      if (input.isConnected) restore(raw, false);
    } catch { notify(invalidFile); }
  }, true);
  window.atelierSettings = settings;
  window.shareJourney = shareJourney;
})();
