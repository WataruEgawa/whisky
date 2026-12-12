/* Whisky atelier: home, story chapters, distillery workshop, libraries and quiz.
   The stamp rally (map, catalog, tasting log) lives in js/rally.js and uses state, page, go, render, save, head, btn and esc from here. */
const { PEOPLE, LESSONS, DIALOGUE, REGIONS, BOTTLES, STYLES, ADVANCED, AXES, BASES, STAGES, MISSIONS } = window.WHISKY_CONTENT;
const app = document.querySelector('#app'), nav = document.querySelector('#nav');
const STORE = 'whisky-atelier-v1';
const initial = { done: [], favorites: [], collection: [], draft: null, review: {}, mastered: {}, storyResume: null, best: {} };
let state;
try { state = { ...initial, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch { state = { ...initial }; }
let quizMode = 'all', quizLimit = 10, quizSession = [], quizResults = [], optionOrder = [];
let page = 'home', lessonIndex = 0, step = 0, answer = -1, profile = 0, topic = 'すべて', search = '', quizIndex = 0, quizAnswer = -1, score = 0, favOnly = false;

function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage full or private mode */ } }
function esc(x) { return String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function head(a, b) { return '<div class="section"><h2>' + a + '</h2><small>' + b + '</small></div>'; }
function btn(a, t, c = '') { return '<button class="btn ' + c + '" ' + a + '>' + t + '</button>'; }

// ---------- character art (drawn here as SVG; no image files needed) ----------
const artCache = {};
function charSvg(i) {
  if (artCache[i]) return artCache[i];
  const p = PEOPLE[i], c = p[8];
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + c + '" stop-opacity=".85"/><stop offset=".45" stop-color="' + c + '"/><stop offset="1" stop-color="#2a1a10" stop-opacity=".9"/></linearGradient></defs>' +
    '<ellipse cx="120" cy="306" rx="78" ry="9" fill="#2a1a10" opacity=".18"/>' +
    '<rect x="104" y="14" width="32" height="26" rx="5" fill="#6b4a32"/>' +
    '<path d="M108 40h24v38c0 14 44 24 44 58v150c0 9-7 16-16 16H80c-9 0-16-7-16-16V136c0-34 44-44 44-58z" fill="url(#g)" stroke="#2a1a10" stroke-opacity=".35" stroke-width="2"/>' +
    '<path d="M78 140c0-14 10-24 22-30" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<rect x="76" y="160" width="88" height="112" rx="6" fill="#f8efdc" stroke="#b8945a" stroke-width="2"/>' +
    '<rect x="82" y="166" width="76" height="100" rx="3" fill="none" stroke="#c9a96e" stroke-width="1"/>' +
    '<circle cx="104" cy="196" r="5" fill="#3a2618"/><circle cx="136" cy="196" r="5" fill="#3a2618"/>' +
    '<circle cx="106" cy="194" r="1.6" fill="#fff"/><circle cx="138" cy="194" r="1.6" fill="#fff"/>' +
    '<ellipse cx="96" cy="208" rx="7" ry="4" fill="#e79a86" opacity=".55"/><ellipse cx="144" cy="208" rx="7" ry="4" fill="#e79a86" opacity=".55"/>' +
    '<path d="M110 208q10 9 20 0" stroke="#3a2618" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<text x="120" y="238" text-anchor="middle" font-family="serif" font-size="19" font-weight="bold" fill="#3a2618">' + p[0] + '</text>' +
    '<text x="120" y="256" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="1" fill="#8a6a45">' + p[1] + '</text>' +
    '</svg>';
  return (artCache[i] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
function portrait(i, cl = '') { return '<img class="loaded ' + cl + '" src="' + charSvg(i) + '" alt="' + PEOPLE[i][0] + '（' + PEOPLE[i][1] + '）">'; }
function art(i) { return '<div class="art-frame">' + portrait(i) + '</div>'; }

function go(p) {
  page = p; search = ''; topic = 'すべて'; favOnly = false;
  if (p === 'quiz') { quizMode = 'all'; quizLimit = 10; quizSession = []; quizResults = []; quizIndex = 0; quizAnswer = -1; score = 0; }
  render(); window.scrollTo(0, 0);
}

// ---------- home ----------
const HERO = '<svg class="hero-art" viewBox="0 0 980 560" role="img" aria-label="熟成庫の樽と蒸溜器"><defs>' +
  '<linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d14"/><stop offset="1" stop-color="#5a3a22"/></linearGradient>' +
  '<radialGradient id="hl" cx=".72" cy=".25" r=".6"><stop offset="0" stop-color="#f3c77a" stop-opacity=".55"/><stop offset="1" stop-color="#f3c77a" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="cu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a4a22"/><stop offset=".5" stop-color="#d98b4a"/><stop offset="1" stop-color="#7a3e1a"/></linearGradient></defs>' +
  '<rect width="980" height="560" fill="url(#hs)"/><rect width="980" height="560" fill="url(#hl)"/>' +
  '<path d="M640 70h120l-20 40h-80z" fill="#f6dca0" opacity=".25"/>' +
  [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6].map(k => { const x = 40 + k * 128 + (r % 2) * 64, y = 470 - r * 92; return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="0" cy="0" rx="58" ry="44" fill="#6b4126" stroke="#2a1a10" stroke-width="3"/><ellipse cx="0" cy="0" rx="40" ry="30" fill="#7d4e2e"/><path d="M-58 -10h116M-58 10h116" stroke="#3a2618" stroke-width="5" opacity=".6"/><circle cx="0" cy="0" r="5" fill="#2a1a10"/></g>'; }).join('')).join('') +
  '<g transform="translate(760 70)"><path d="M70 0h20v40c0 20 60 30 60 90v80c0 30-30 50-80 50s-80-20-80-50v-80c0-60 60-70 60-90z" fill="url(#cu)" stroke="#3a1e0a" stroke-width="3"/><path d="M90 6c60 0 90 10 110 40" stroke="url(#cu)" stroke-width="12" fill="none"/></g>' +
  '</svg>';
function home() {
  const next = LESSONS.findIndex((_, i) => !state.done.includes(i));
  return '<section class="hero">' + HERO + '<div class="hero-title"><small>WHISKY NO ATELIER</small><h1>ウイスキーの<br>アトリエ</h1><p>麦と火と樽の物語</p></div><div class="hero-copy">' +
    btn('data-go="brew"', 'ウイスキーを造る', 'primary') +
    btn(state.storyResume ? 'data-resume' : 'data-lesson="' + Math.max(0, next) + '"', state.storyResume ? '前回の会話から再開' : next < 0 ? '物語を読み返す' : state.done.length ? '物語を続ける' : '物語をはじめる') + '</div></section>' +
    rallyHome() +
    '<div class="quick-menu">' + [['brew', '蒸溜工房'], ['regions', '世界の産地'], ['gallery', 'ウイスキー図鑑'], ['varieties', '種類と樽'], ['collection', '熟成庫']].map(x => btn('data-go="' + x[0] + '"', x[1])).join('') + '</div>' +
    head('アトリエの仲間', 'SIX STYLES') + '<div class="grid people">' + PEOPLE.map((p, i) => '<button class="card person" data-person="' + i + '">' + art(i) + '<div class="pad"><span class="tag">' + p[2] + '</span><h3>' + p[0] + '</h3><p>' + p[1] + '</p></div></button>').join('') + '</div>' +
    head('アトリエの楽しみ方', 'CONTENTS') + '<div class="grid">' + [['varieties', '種類と樽', STYLES.length + '項目を比較'], ['brew', '蒸溜工房', '自分だけの一本'], ['learn', LESSONS.length + '章の物語', '製造とテイスティング'], ['regions', '世界の産地', '蒸溜所の土地を巡る'], ['gallery', 'ウイスキー図鑑', '定番の銘柄'], ['quiz', '学習クイズ', '製法・産地・テイスティング'], ['collection', '熟成庫', '完成したウイスキー']].map(x => '<button class="card feature" data-go="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + ' ›</span></button>').join('') + '</div>' +
    '<div class="panel">修了 ' + state.done.length + ' / ' + LESSONS.length + ' 章<div class="meter"><i style="width:' + state.done.length / LESSONS.length * 100 + '%"></i></div>作品 ' + state.collection.length + ' 本</div>' +
    '<p class="note">創作キャラクターによる学習ゲームです。蒸溜工房の数値はゲーム上の抽象表現で、実際の製造手順ではありません。</p>';
}

// ---------- story ----------
function learn() {
  return head('ウイスキー造りの物語', 'LEARNING PATH') + LESSONS.map((l, i) => '<button class="card chapter" data-lesson="' + i + '"><div class="thumb">' + art(l[1]) + '</div><div class="copy"><span class="num">CHAPTER ' + (i + 1) + '</span><h3>' + l[0] + '</h3></div><div class="mark">' + (state.done.includes(i) ? '済' : '›') + '</div></button>').join('');
}
// Options are stored with the answer first; show them in a fixed, chapter-dependent order.
const storyOrder = n => [0, 1, 2].map(k => (k + n) % 3);
function story() {
  const l = LESSONS[lessonIndex], d = DIALOGUE[lessonIndex], i = d[0], j = d[1];
  const lines = [[i, d[2]], [j, d[3]], [i, l[2]], [j, d[4]]];
  const q = step >= lines.length, s = q ? i : lines[step][0];
  return '<section class="story-stage"><div class="stage-shade"></div><div class="story-toolbar">' + btn('data-go="learn"', '‹ 章一覧') +
    '<div class="story-title"><small>CHAPTER ' + (lessonIndex + 1) + '</small><b>' + l[0] + '</b></div>' + btn('data-go="home"', '入口') + '</div>' +
    portrait(i, 'sprite left ' + (s === i ? 'speaking' : '')) + portrait(j, 'sprite right ' + (s === j ? 'speaking' : '')) +
    '<div class="story-box"><span class="speaker">' + (q ? '確認問題' : PEOPLE[s][0]) + '</span>' +
    (q ? '<h3>' + l[3] + '</h3><div class="answers">' + storyOrder(lessonIndex).map(k => '<button class="answer ' + (answer >= 0 ? (k === l[5] ? 'correct' : k === answer ? 'wrong' : '') : '') + '" data-answer="' + k + '" ' + (answer >= 0 ? 'disabled' : '') + '>' + l[4][k] + '</button>').join('') + '</div>' +
      (answer >= 0 ? '<p class="feedback">' + (answer === l[5] ? '正解！ ' : 'もう一度！ ') + l[6] + '</p>' : '') +
      '<div class="story-controls">' + btn('data-prev', '‹ 復習', 'secondary') + (answer < 0 ? '' : answer !== l[5] ? btn('data-retry', '再挑戦', 'primary') : lessonIndex + 1 < LESSONS.length ? btn('data-lesson="' + (lessonIndex + 1) + '"', '次の章 ›', 'primary') : btn('data-go="quiz"', '学習クイズへ', 'primary')) + '</div>'
      : '<p class="story-text">' + lines[step][1] + '</p><div class="story-controls">' + btn('data-prev ' + (!step ? 'disabled' : ''), '‹ 戻る', 'secondary') + '<span>' + (step + 1) + ' / ' + lines.length + '</span>' + btn('data-next', step === lines.length - 1 ? '確認問題へ ›' : '次の会話 ›', 'primary') + '</div>') +
    '</div></section>';
}
function person() {
  const p = PEOPLE[profile];
  return btn('data-go="home"', '‹ 戻る') + head(p[1], 'STYLE PROFILE') + '<div class="work"><div class="guide">' + portrait(profile) + '<h2>' + p[0] + '</h2></div><div class="panel"><span class="tag">' + p[2] + '</span>' +
    '<h3>香り</h3><p>' + p[3] + '</p><h3>味わい</h3><p>' + p[4] + '</p><h3>代表的な蒸溜所</h3><p>' + p[5] + '</p><p class="speech">' + p[6] + '</p>' +
    btn('data-brew-grape="' + profile + '"', 'このスタイルで造る', 'primary') + '</div></div>';
}

// ---------- distillery workshop ----------
function vals(d) {
  const v = [...BASES[d.grape]];
  d.picks.forEach((p, i) => {
    if (i === 0) v[2] += [-2, 0, 2][p];
    if (i === 1) { v[0] += [1, 0, -1][p]; v[4] += [-1, 0, 1][p]; }
    if (i === 2) { if (p === 0) { v[1] += 1; v[0] += 1; } if (p === 1) { v[1] += 2; v[4] += 1; } if (p === 2) { v[0] += 1; v[3] += 1; } }
    if (i === 3) { if (p === 0) v[3] -= 1; if (p === 2) { v[3] += 2; v[1] += 1; v[2] -= 1; } }
  });
  return v.map(x => Math.max(1, Math.min(5, x)));
}
function bars(v, target = null) {
  return v.map((x, i) => '<div class="bar"><span>' + AXES[i] + '</span><div class="meter"><i style="width:' + x * 20 + '%"></i>' + (target ? '<em class="target-mark" style="left:' + target[i] * 20 + '%" title="依頼目標"></em>' : '') + '</div><b>' + x + (target ? ' / ' + target[i] : '') + '</b></div>').join('');
}
function missionScore(d) { const t = MISSIONS[d.mission][2]; if (!t) return null; const v = vals(d); return Math.max(0, 100 - v.reduce((s, x, i) => s + Math.abs(x - t[i]), 0) * 5); }
function changeHint(d, i) {
  const before = vals(d), after = vals({ ...d, picks: [...d.picks, i] });
  return after.map((x, k) => x === before[k] ? '' : AXES[k] + (x > before[k] ? '↑' : '↓')).filter(Boolean).join(' ・ ') || '今の香味を維持';
}
function brew() {
  const d = state.draft;
  if (!d) return head('蒸溜工房', 'WHISKY DESIGN') + '<div class="panel"><h3>どんな一本を造ろう？</h3><p>自由蒸溜でも、依頼に挑戦しても楽しめます。</p><div class="choices">' + MISSIONS.map((m, i) => btn('data-mission="' + i + '"', m[0] + '　—　' + m[1] + (state.best[i] !== undefined ? '（最高 ' + state.best[i] + '点）' : ''))).join('') + '</div></div>';
  if (d.grape === null) return head('スタイルを選ぶ', 'STYLE') + '<p class="note">産地ごとの個性を比べて選ぼう。</p><div class="grid people">' + PEOPLE.map((p, i) => '<button class="card person" data-grape="' + i + '">' + art(i) + '<div class="pad"><span class="tag">' + p[2] + '</span><h3>' + p[1] + '</h3><p>' + p[3] + '</p><p>' + p[4] + '</p></div></button>').join('') + '</div>' + btn('data-abandon', '‹ 依頼選択');
  const n = d.picks.length, v = vals(d), p = PEOPLE[d.grape], target = MISSIONS[d.mission][2];
  if (n === STAGES.length) {
    const rating = missionScore(d);
    return head('あなただけのウイスキー', 'YOUR WHISKY') + '<div class="work"><div class="guide">' + portrait(d.grape) + '<p>' + p[6] + '</p></div><div class="panel"><h3>香味プロフィール</h3>' + bars(v, target) +
      (rating === null ? '' : '<p class="result-score">依頼一致度 ' + rating + ' / 100 — ' + (rating >= 80 ? '達成！' : '再挑戦で近づけよう') + '</p>') +
      '<p class="note">' + d.picks.map((x, k) => STAGES[k][1][x]).join(' ・ ') + '</p>' +
      '<label>ウイスキーの名前<input id="wineName" maxlength="40" placeholder="' + p[0] + 'のアトリエ"></label>' + btn('data-finish', '熟成庫に保存', 'primary') + btn('data-brew-back', '‹ 前の工程') + '</div></div>';
  }
  const s = STAGES[n];
  return head(s[0], 'DESIGN ' + (n + 1) + ' / ' + STAGES.length) + '<div class="work"><div class="guide">' + portrait(d.grape) + '<p>' + p[0] + '：' + s[2] + '</p></div><div class="panel"><h3>' + MISSIONS[d.mission][0] + '</h3>' + bars(v, target) +
    '<p class="note">' + (target ? '金色の線は依頼の目標。数値は現在値 / 目標値。' : '自由に好きな方向を選ぼう。') + '</p><div class="choices">' + s[1].map((x, i) => btn('data-pick="' + i + '"', x + '<small class="option-hint">' + changeHint(d, i) + '</small>')).join('') + '</div>' +
    '<p class="note">数値はゲーム用のモデルです。</p>' + btn('data-brew-back', '‹ 前へ') + btn('data-reset-brew', '最初から造り直す') + '</div></div>';
}
function collection() {
  return head('熟成庫', 'WAREHOUSE') + (state.collection.length ? '<div class="book">' + state.collection.map((w, i) => '<article class="card"><div class="badgeart">🥃</div><div class="pad"><h3>' + esc(w.name) + '</h3><p>' + PEOPLE[w.grape][1] + '</p>' + bars(w.values) + '<p>' + esc(w.mission) + (w.rating != null ? ' ・ ' + w.rating + '点' : '') + '</p>' + btn('data-recreate="' + i + '"', 'この作品を参考に造る') + '</div></article>').join('') + '</div>' : '<div class="panel">まだ作品がありません。' + btn('data-go="brew"', '蒸溜工房へ', 'primary') + '</div>');
}

// ---------- libraries ----------
function varieties() { return head('種類と樽', 'STYLE LIBRARY') + '<div class="search"><input id="search" placeholder="種類・樽・製法を検索" value="' + esc(search) + '"></div><div id="results">' + styleCards() + '</div>'; }
function styleCards() {
  const rows = STYLES.filter(s => s.join(' ').includes(search));
  return rows.length ? '<div class="book">' + rows.map(s => '<article class="card"><div class="pad"><span class="tag">' + s[1] + '</span><h3>' + s[0] + '</h3><p>' + s[2] + '</p><p>例：' + s[3] + '</p></div></article>').join('') + '</div>' : '<div class="panel">該当する項目がありません。</div>';
}
function atlas() { return head('世界のウイスキー産地', 'WHISKY ATLAS') + '<div class="search"><input id="search" placeholder="国・産地・スタイル" value="' + esc(search) + '"></div><div id="results">' + regionCards() + '</div>' + btn('data-go="map"', '地図でスタンプを集める', 'primary'); }
function regionCards() { return '<div class="book">' + REGIONS.filter(r => r.join(' ').includes(search)).map(r => '<article class="card"><div class="pad"><span class="tag">' + r[0] + '</span><h3>' + r[1] + '</h3><p>' + r[2] + '</p><p>' + r[3] + '</p></div></article>').join('') + '</div>'; }
function gallery() { return head('ウイスキー図鑑', 'WHISKY LIBRARY') + '<div class="search"><input id="search" placeholder="銘柄・産地" value="' + esc(search) + '">' + btn('data-favtoggle', favOnly ? '♥ 保存のみ' : '♡ 保存のみ') + '</div><div id="results">' + bottleCards() + '</div><p class="note">定番銘柄の学習用図鑑です。商品写真ではありません。すべての銘柄は「銘柄」タブのデータベースで探せます。</p>'; }
function bottleCards() {
  return '<div class="book">' + BOTTLES.map((w, i) => [w, i]).filter(([w, i]) => w.join(' ').includes(search) && (!favOnly || state.favorites.includes(i))).map(([w, i]) => '<article class="card"><div class="badgeart">🥃</div><div class="pad"><button class="favorite" data-fav="' + i + '">' + (state.favorites.includes(i) ? '♥' : '♡') + '</button><span class="tag">' + w[2] + '</span><h3>' + w[0] + '</h3><p>' + w[1] + '</p><p>' + w[3] + '</p></div></article>').join('') + '</div>';
}

// ---------- quiz ----------
const COUNTRY_NAMES = [...new Set(REGIONS.map(r => r[0]))];
const QUESTIONS = LESSONS.map(l => ['製法・基礎', l[3], l[4], l[5], l[6]])
  .concat(PEOPLE.map((p, i) => ['スタイル', p[3] + 'の香りが特徴的なのは？', [p[1], PEOPLE[(i + 2) % 6][1], PEOPLE[(i + 4) % 6][1]], 0, p[1] + '：' + p[3] + '。代表的な蒸溜所は' + p[5] + '。']))
  .concat(REGIONS.map((r, i) => { const others = COUNTRY_NAMES.filter(c => c !== r[0]); return ['産地', r[1] + 'がある国は？', [r[0], others[i % others.length], others[(i + 3) % others.length]], 0, r[1] + 'は' + r[0] + 'の産地。' + r[3]]; }))
  .concat(ADVANCED);
const BASIC_COUNT = LESSONS.length + PEOPLE.length + REGIONS.length;
function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function pool() {
  return QUESTIONS.map((q, i) => i).filter(i => quizMode === 'review' ? (state.review[i] || 0) > 0 : quizMode === 'advanced' ? i >= BASIC_COUNT : topic === 'すべて' || QUESTIONS[i][0].startsWith(topic));
}
function startQuiz() { quizSession = shuffle(pool()).slice(0, quizLimit === 0 ? undefined : quizLimit); quizResults = []; quizIndex = 0; quizAnswer = -1; score = 0; optionOrder = quizSession.length ? shuffle(QUESTIONS[quizSession[0]][2].map((_, i) => i)) : []; }
function quiz() {
  if (!quizSession.length) {
    const p = pool();
    return head('学習クイズ', 'WHISKY ACADEMY') + '<div class="panel"><h3>自分のペースで学ぶ</h3><p>問題 ' + QUESTIONS.length + '問・制限時間なし・間違いは自動記録</p><div class="choices">' +
      [['all', '分野別・基礎と応用'], ['advanced', '応用問題'], ['review', '苦手問題を復習']].map(x => btn('data-mode="' + x[0] + '"', x[1], quizMode === x[0] ? 'primary' : '')).join('') + '</div>' +
      (quizMode === 'all' ? '<div class="search">' + ['すべて', '製法', 'スタイル', '産地', 'テイスティング'].map(x => btn('data-topic="' + x + '"', x, topic === x ? 'primary' : '')).join('') + '</div>' : '') +
      '<h3>出題数</h3><div class="search">' + [5, 10, 20, 0].map(n => btn('data-limit="' + n + '"', n ? n + '問' : '全問', quizLimit === n ? 'primary' : '')).join('') + '</div><p>対象 ' + p.length + '問</p>' +
      btn('data-startquiz ' + (!p.length ? 'disabled' : ''), '学習をはじめる', 'primary') + (!p.length ? '<p>復習対象はまだありません。</p>' : '') + '</div>' +
      '<div class="panel"><h3>学習記録</h3><p>正解経験 ' + Object.keys(state.mastered).length + ' / ' + QUESTIONS.length + '問 ・ 苦手 ' + Object.values(state.review).filter(n => n > 0).length + '問</p></div>' +
      '<p class="note">独自の学習問題です。資格試験の公式問題ではありません。各国の定義は要約で、細かな例外があります。</p>' +
      '<p class="note">参考：<a href="https://www.legislation.gov.uk/uksi/2009/2890/contents" target="_blank" rel="noopener">Scotch Whisky Regulations 2009</a> ・ <a href="https://www.ecfr.gov/current/title-27/chapter-I/subchapter-A/part-5" target="_blank" rel="noopener">米国 27 CFR Part 5</a> ・ <a href="https://www.yoshu.or.jp/" target="_blank" rel="noopener">日本洋酒酒造組合</a></p>';
  }
  if (quizIndex >= quizSession.length) return head('学習結果', 'RESULT') + '<div class="panel"><h2>' + score + ' / ' + quizSession.length + '</h2><p>正答率 ' + Math.round(score / quizSession.length * 100) + '%</p>' + btn('data-quizsetup', '出題設定へ', 'primary') + btn('data-reviewquiz', '苦手問題を復習') + '</div>' +
    head('解答と解説', 'REVIEW') + quizResults.map(x => { const q = QUESTIONS[x[0]]; return '<article class="panel"><b>' + (x[1] === q[3] ? '○ 正解' : '× 不正解') + ' ・ ' + q[1] + '</b><p>あなたの回答：' + q[2][x[1]] + '</p><p>正解：' + q[2][q[3]] + '</p><p>' + q[4] + '</p></article>'; }).join('');
  const q = QUESTIONS[quizSession[quizIndex]];
  return head('学習クイズ', 'QUIZ') + '<div class="meter"><i style="width:' + quizIndex / quizSession.length * 100 + '%"></i></div><div class="panel"><p>' + (quizIndex + 1) + ' / ' + quizSession.length + ' ・ ' + q[0] + '</p><h3>' + q[1] + '</h3><div class="answers">' +
    optionOrder.map(i => '<button class="answer ' + (quizAnswer >= 0 ? (i === q[3] ? 'correct' : i === quizAnswer ? 'wrong' : '') : '') + '" data-q="' + i + '" ' + (quizAnswer >= 0 ? 'disabled' : '') + '>' + q[2][i] + '</button>').join('') + '</div>' +
    (quizAnswer >= 0 ? '<p class="feedback">' + (quizAnswer === q[3] ? '正解！ ' : '不正解。 ') + q[4] + '</p>' + btn('data-qnext', '次の問題 ›', 'primary') : '') + '</div>' + btn('data-quizsetup', '学習を終了する');
}

// ---------- shell ----------
const tabs = [['home', '⌂', '入口'], ['map', '◎', '地図'], ['db', '▤', '銘柄'], ['log', '✎', '記録'], ['learn', '✦', '物語'], ['quiz', '✓', '学習']];
function render() {
  document.body.classList.toggle('story-mode', page === 'story');
  document.querySelector('#topProgress').textContent = '修了 ' + state.done.length + '/' + LESSONS.length;
  nav.innerHTML = tabs.map(t => '<button data-go="' + t[0] + '" class="' + (page === t[0] || page === 'story' && t[0] === 'learn' || RALLY_TAB[page] === t[0] ? 'active' : '') + '"><span>' + t[1] + '</span>' + t[2] + '</button>').join('');
  app.innerHTML = ({ home, learn, story, person, brew, collection, regions: atlas, gallery, quiz, varieties, ...RALLY_PAGES }[page] || home)();
}
document.addEventListener('input', e => {
  if (e.target.id === 'search') { search = e.target.value; document.querySelector('#results').innerHTML = page === 'regions' ? regionCards() : page === 'varieties' ? styleCards() : bottleCards(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (rallyClick(b, d)) return;
  if (d.go) return go(d.go);
  if (d.resume !== undefined && state.storyResume) { lessonIndex = state.storyResume.lesson; step = state.storyResume.step; answer = -1; return go('story'); }
  if (d.lesson !== undefined) { lessonIndex = +d.lesson; step = 0; answer = -1; state.storyResume = { lesson: lessonIndex, step: 0 }; save(); return go('story'); }
  if (d.person !== undefined) { profile = +d.person; return go('person'); }
  if (d.next !== undefined) step = Math.min(step + 1, 4);
  if (d.prev !== undefined) { step = Math.max(0, step - 1); answer = -1; }
  if (d.retry !== undefined) answer = -1;
  if (d.answer !== undefined) { answer = +d.answer; if (answer === LESSONS[lessonIndex][5] && !state.done.includes(lessonIndex)) state.done.push(lessonIndex); }
  if (d.mission !== undefined) state.draft = { mission: +d.mission, grape: null, picks: [] };
  if (d.grape !== undefined) state.draft.grape = +d.grape;
  if (d.brewGrape !== undefined) { if (state.draft && !confirm('現在の蒸溜を変更しますか？')) return; state.draft = { mission: 0, grape: +d.brewGrape, picks: [] }; save(); return go('brew'); }
  if (d.resetBrew !== undefined) { if (!confirm('今の蒸溜を最初からやり直しますか？')) return; state.draft = null; }
  if (d.recreate !== undefined) { if (state.draft && !confirm('現在の蒸溜を変更しますか？')) return; const w = state.collection[+d.recreate]; state.draft = { mission: w.missionId || 0, grape: w.grape, picks: Array.isArray(w.picks) ? w.picks.slice(0, STAGES.length) : [] }; save(); return go('brew'); }
  if (d.abandon !== undefined) state.draft = null;
  if (d.pick !== undefined) state.draft.picks.push(+d.pick);
  if (d.brewBack !== undefined) { if (state.draft.picks.length) state.draft.picks.pop(); else state.draft.grape = null; }
  if (d.finish !== undefined) {
    const w = state.draft, points = missionScore(w);
    if (points !== null) state.best[w.mission] = Math.max(state.best[w.mission] || 0, points);
    state.collection.push({ rating: points, picks: [...w.picks], missionId: w.mission, name: document.querySelector('#wineName').value.trim() || PEOPLE[w.grape][0] + 'のアトリエ', grape: w.grape, values: vals(w), mission: MISSIONS[w.mission][0] });
    state.draft = null; save(); return go('collection');
  }
  if (d.fav !== undefined) { const i = +d.fav; state.favorites = state.favorites.includes(i) ? state.favorites.filter(x => x !== i) : [...state.favorites, i]; }
  if (d.favtoggle !== undefined) favOnly = !favOnly;
  if (d.mode !== undefined) { quizMode = d.mode; quizSession = []; }
  if (d.limit !== undefined) quizLimit = +d.limit;
  if (d.topic !== undefined) topic = d.topic;
  if (d.startquiz !== undefined) startQuiz();
  if (d.quizsetup !== undefined) { if (quizSession.length && quizIndex < quizSession.length && !confirm('現在の学習を終了しますか？')) return; quizSession = []; quizResults = []; quizAnswer = -1; }
  if (d.reviewquiz !== undefined) { quizMode = 'review'; quizSession = []; quizResults = []; quizAnswer = -1; }
  if (d.q !== undefined && quizAnswer < 0) { quizAnswer = +d.q; const i = quizSession[quizIndex], q = QUESTIONS[i]; quizResults.push([i, quizAnswer]); if (quizAnswer === q[3]) { score++; state.mastered[i] = true; delete state.review[i]; } else state.review[i] = (state.review[i] || 0) + 1; }
  if (d.qnext !== undefined) { quizIndex++; quizAnswer = -1; optionOrder = quizIndex < quizSession.length ? shuffle(QUESTIONS[quizSession[quizIndex]][2].map((_, i) => i)) : []; }
  if (page === 'story') { state.storyResume = { lesson: lessonIndex, step }; if (answer === LESSONS[lessonIndex][5] && step >= 4) state.storyResume = lessonIndex + 1 < LESSONS.length ? { lesson: lessonIndex + 1, step: 0 } : null; }
  save(); render();
});
render();
