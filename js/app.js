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

function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); }
  catch {
    const warn = document.getElementById('storage-warning');
    warn.hidden = false;
    warn.textContent = 'この端末に保存できません。設定からバックアップを保存してください。';
  }
}
function esc(x) { return String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function head(a, b) { return '<div class="section"><h2>' + a + '</h2><small>' + b + '</small></div>'; }
function btn(a, t, c = '') { return '<button class="btn ' + c + '" ' + a + '>' + t + '</button>'; }

function portrait(i, cl = '') {
  return '<img class="loaded ' + cl + '" src="assets/people/' + PEOPLE[i][7] + '.webp" alt="' + PEOPLE[i][0] + '">';
}
function art(i) { return '<div class="art-frame">' + portrait(i) + '</div>'; }

function go(p) {
  page = p; search = ''; topic = 'すべて'; favOnly = false;
  if (p === 'quiz') { quizMode = 'all'; quizLimit = 10; quizSession = []; quizResults = []; quizIndex = 0; quizAnswer = -1; score = 0; }
  render(); window.scrollTo(0, 0);
}

function learn() {
  return head('ウイスキー造りの物語', 'LEARNING PATH') + LESSONS.map((l, i) => '<button class="card chapter" data-lesson="' + i + '"><div class="thumb">' + chapterScene(i) + '</div><div class="copy"><span class="num">CHAPTER ' + (i + 1) + '</span><h3>' + l[0] + '</h3></div><div class="mark">' + (state.done.includes(i) ? '済' : '›') + '</div></button>').join('');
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
      '<div class="story-controls">' + btn('data-prev', '‹ 復習', 'secondary') + (answer === l[5] ? btn('data-field-chapter="' + lessonIndex + '"', '応用問題へ') : '') + (answer < 0 ? '' : answer !== l[5] ? btn('data-retry', '再挑戦', 'primary') : lessonIndex + 1 < LESSONS.length ? btn('data-lesson="' + (lessonIndex + 1) + '"', '次の章 ›', 'primary') : btn('data-go="quiz"', '学習クイズへ', 'primary')) + '</div>'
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
  return head('熟成庫', 'WAREHOUSE') + (state.collection.length ? '<div class="book">' + state.collection.map((w, i) => '<article class="card"><div class="badgeart">' + Bottle.art('single_malt', w.grape === 5 ? 'japan' : '') + '</div><div class="pad"><h3>' + esc(w.name) + '</h3><p>' + PEOPLE[w.grape][1] + '</p>' + bars(w.values) + '<p>' + esc(w.mission) + (w.rating != null ? ' ・ ' + w.rating + '点' : '') + '</p>' + btn('data-recreate="' + i + '"', 'この作品を参考に造る') + '</div></article>').join('') + '</div>' : '<div class="panel">まだ作品がありません。' + btn('data-go="brew"', '蒸溜工房へ', 'primary') + '</div>');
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
  return '<div class="book">' + BOTTLES.map((w, i) => [w, i]).filter(([w, i]) => w.join(' ').includes(search) && (!favOnly || state.favorites.includes(i))).map(([w, i]) => '<article class="card"><div class="badgeart">' + Bottle.gallery(w) + '</div><div class="pad"><button class="favorite" data-fav="' + i + '">' + (state.favorites.includes(i) ? '♥' : '♡') + '</button><span class="tag">' + w[2] + '</span><h3>' + w[0] + '</h3><p>' + w[1] + '</p><p>' + w[3] + '</p></div></article>').join('') + '</div>';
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
function render() { window.renderTravel(); }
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
