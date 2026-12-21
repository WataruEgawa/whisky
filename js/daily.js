/* A short illustrated round. Choices are stored by source index, never by screen position. */
(() => {
  'use strict';
  const wine = Boolean(window.WINE_GEO);
  const { countries } = wine ? window.WINE_GEO : window.WHISKY_GEO;
  const stops = new Map();
  for (const country of countries) {
    for (const place of country.areas.length ? country.areas : [country]) {
      if (JOURNEY[place.id]) stops.set(place.id, { country, place });
    }
  }
  const calendarDay = () => {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  };
  const inRange = (x, size) => Number.isInteger(x) && x >= 0 && x < size;
  function valid(round) {
    return !!round && Object.keys(round).every(k => ['day','aroma','lesson','place','answers'].includes(k)) &&
      inRange(round.day, 100000000) && inRange(round.aroma, Senses.labels.length * 2) &&
      inRange(round.lesson, LESSONS.length) && stops.has(round.place) &&
      Array.isArray(round.answers) && round.answers.length <= 3 && round.answers.every(x => inRange(x, 3));
  }
  // Prefer missed topics, then unseen material. Freeze the selection on first open.
  function select(ids, offset, missed, done) {
    const review = ids.filter(missed);
    const unseen = ids.filter(id => !done(id));
    const pool = review.length ? review : unseen.length ? unseen : ids;
    return pool[offset % pool.length];
  }
  function today() {
    const day = calendarDay();
    if (valid(state.daily) && state.daily.day === day) return state.daily;
    const ids = Senses.labels.map((_, i) => i);
    const aromas = ids.flatMap(i => [i, i + ids.length]);
    const basics = ids.some(i => !state.aromaDone?.includes(i)) && !state.aromaReview?.length;
    return {
      day, answers: [],
      aroma: select(basics ? ids : aromas, day, i => state.aromaReview?.includes(i), i => state.aromaDone?.includes(i)),
      lesson: select(LESSONS.map((_, i) => i), day, i => state.review[i] > 0, i => state.mastered[i] || state.done.includes(i)),
      place: select([...stops.keys()], day, () => false, id => state.study?.includes(id))
    };
  }

  function questions(r) {
    const n = Senses.labels.length, family = r.aroma % n, card = Senses.cards[family];
    const visual = r.aroma < n;
    const variants = [family, (family + 1) % n, (family + 3) % n];
    const lesson = LESSONS[r.lesson], data = JOURNEY[r.place];
    const { place, country } = stops.get(r.place);
    return [
      { title: '香り', name: card.label, action: 'data-aroma="' + family + '"',
        prompt: visual ? '「' + card.clue.replace(/。$/, '') + '」に近い香りは？' : card.question,
        options: visual ? variants.map(i => Senses.labels[i]) : card.choices,
        images: visual ? variants.map(i => Senses.art(i)) : null,
        art: Senses.art(family), key: 0, detail: visual ? card.intro : card.detail },
      { title: wine ? '醸造' : '製法', name: lesson[0], action: 'data-lesson="' + r.lesson + '"',
        prompt: lesson[3], options: lesson[4], key: lesson[5], art: chapterScene(r.lesson), detail: lesson[6] },
      { title: '産地', name: place.ja, action: 'data-stop="' + r.place + '"',
        prompt: data[0], options: data.slice(1, 4), key: 0, art: '<img src="assets/journey.webp" alt="">',
        country, place, detail: data[4] || place.desc }
    ];
  }

  function card() {
    const r = today(), count = r.answers.length;
    const status = ['はじめる','続きから','続きから','結果を見る'][count];
    return `<button class="day-link" data-daily="open">
      ${chapterScene(r.lesson)}
      <span><strong>今日の3問</strong><small>${count === 3 ? '回答済み' : '香り ・ ' + (wine ? '醸造' : '製法') + ' ・ 産地'}</small></span>
      <span class="day-cta">${status} <span aria-hidden="true">›</span></span>
    </button>`;
  }

  let index = 0, retry = false;
  // Country-only stops have no coordinates. Their anchors use the world SVG's 1000-unit grid.
  const anchors = {
    england:[496,49], wales:[491,51], france:[506,69], sweden:[536,26],
    taiwan:[822,145], india:[721,155], south_africa:[565,335], new_zealand:[923,378]
  };
  // Match the Equal Earth projection and northern limit in scripts/build-map.mjs.
  function pin(place, world) {
    if (anchors[place.id]) return anchors[place.id];
    const project = (lon, lat) => {
      const l = lon * Math.PI / 180, t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * Math.PI / 180));
      const a = 1.340264, b = -0.081106 * t**2, c = 0.000893 * t**6, d = 0.003796 * t**8;
      return [2 * Math.sqrt(3) * l * Math.cos(t) / (3 * (a + 3*b + 7*c + 9*d)), t * (a + b + c + d)];
    };
    const [x,y] = project(place.lon, place.lat);
    const scale = world.w / (2 * project(180, 0)[0]);
    return [world.w / 2 + x * scale, (project(0, 75)[1] - y) * scale];
  }
  function map(country, place) {
    const world = journeyMap()?.world;
    if (!world) return '';
    const shapes = world.shapes.map(s =>
      `<path class="${s.id === country.id ? 'day-land' : ''}" d="${s.d}"/>`).join('');
    const [x,y] = pin(place, world);
    return `<svg class="day-map" viewBox="0 0 ${world.w} ${world.h}" role="img" aria-label="${place.ja}の位置">
      <path d="${world.base}"/>${shapes}
      <g transform="translate(${x} ${y})" class="day-pin">
        <circle r="23" fill="none" stroke="currentColor" stroke-width="4"/>
        <circle r="11" fill="currentColor" stroke="white" stroke-width="5"/>
      </g></svg>`;
  }
  function results(r, deck) {
    const hits = deck.map((q,i) => r.answers[i] === q.key);
    const good = hits.filter(Boolean).length;
    return `<div class="day-result">
      <small>今日の3問</small><h1 tabindex="-1">${good === 3 ? '全問正解！' : '3問中 ' + good + '問正解'}</h1>
      <p>${good === 3 ? '気になるテーマを選んで、もう少し深く学んでみましょう。' : '間違えた問題だけ、もう一度試せます。'}</p>
      ${deck.map((q,i) => `<article>
        ${q.art}<div><small>${hits[i] ? '✓ 正解' : 'もう一度'}　/　${q.title}</small><h2>${q.name}</h2>
        <button ${q.action}>${['香り図鑑へ','物語を読む','産地を訪ねる'][i]} ›</button></div>
        ${!hits[i] ? `<button class="day-retry" data-daily="retry" data-index="${i}">再挑戦</button>` : ''}
        <details><summary>答えと解説</summary><p>${q.prompt}</p>
          <strong>正解　${q.options[q.key]}</strong><p>${q.detail}</p></details>
      </article>`).join('')}
      <button class="btn primary" data-go="learn">学ぶに戻る</button>
    </div>`;
  }
  function exercise(r, q) {
    const picked = retry ? undefined : r.answers[index];
    const answered = picked !== undefined;
    const order = [0, 1, 2].map(i => (r.day + i + index + (retry ? 1 : 0)) % 3);
    const heading = q.country ? q.name : q.title;
    const buttons = order.map(i => {
      const mark = !answered ? '' : i === q.key ? '✓ ' : i === picked ? '× ' : '';
      return `<button data-daily="pick" data-choice="${i}" ${answered ? 'disabled' : ''}
        class="${!answered ? '' : i === q.key ? 'right' : i === picked ? 'wrong' : ''}">
        ${q.images ? q.images[i] : ''}<span>${mark}${q.options[i]}</span></button>`;
    }).join('');
    return `<div class="day-question">
      <div class="day-top"><button data-go="learn">‹ 学ぶ</button><b>今日の3問　${index + 1} / 3</b></div>
      <div class="day-track">${[0,1,2].map(i=>`<i class="${i <= index ? 'on' : ''}"></i>`).join('')}</div>
      <div class="day-prompt">${!q.images && !q.country ? q.art : ''}
        <div><small>${q.country && q.country.id !== r.place ? q.country.ja + ' ・ ' : ''}${heading}</small>
        <h1 tabindex="-1">${q.prompt}</h1></div></div>
      ${q.country ? map(q.country, q.place) : ''}
      <div class="day-options${q.images ? ' day-pictures' : ''}">${buttons}</div>
      ${answered ? `<div class="day-answer" tabindex="-1"><b>${picked === q.key ? '正解！' : '正解は「' + q.options[q.key] + '」'}</b>
        <p>${q.detail}</p>
        ${q.country && picked === q.key ? '<small>✓ ' + q.name + 'の学習スタンプを取得済み</small>' : ''}
        <button class="btn primary" data-daily="next">${r.answers.length === 3 ? '結果を見る' : '次の問題へ'} ›</button></div>` : ''}
    </div>`;
  }
  function pageContent() {
    const r = state.daily, deck = questions(r);
    return `<section class="daily">${index >= 3 ? results(r, deck) : exercise(r, deck[index])}</section>`;
  }
  function record(r, pick) {
    const q = questions(r)[index], correct = q.key === pick;
    r.answers[index] = pick;
    retry = false;
    if (index === 0) {
      Senses.record(r.aroma, correct);
    } else if (index === 1) {
      if (correct) { state.mastered[r.lesson] = true; delete state.review[r.lesson]; }
      else state.review[r.lesson] = (state.review[r.lesson] || 0) + 1;
    } else if (correct && !state.study?.includes(r.place)) {
      state.study = [...(state.study || []), r.place];
    }
    save();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-daily]');
    if (!button || button.disabled) return;
    event.stopPropagation();
    const { daily, choice, index: target } = button.dataset;
    if (daily === 'open') {
      state.daily = today();
      index = state.daily.answers.length;
      retry = false;
      save();
    } else if (page !== 'daily') return;
    else if (daily === 'pick') {
      if (!inRange(+choice, 3) || (!retry && index < state.daily.answers.length)) return;
      record(state.daily, +choice);
      render();
      const feedback = document.querySelector('.day-answer');
      feedback.focus({preventScroll:true});
      feedback.scrollIntoView({block:'nearest'});
      return;
    } else if (daily === 'retry') {
      index = +target;
      retry = true;
    } else if (daily === 'next') index = state.daily.answers.length;
    go('daily');
    document.querySelector('.daily h1')?.focus({preventScroll:true});
  }, true);
  window.Daily = { card, page: pageContent, valid };
})();
