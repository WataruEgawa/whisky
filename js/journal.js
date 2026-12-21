/* Shared tasting notebook. Existing notes stay unchanged until saved.
   Keep imported attributes and aroma names aligned with js/settings.js. */
(function () {
  'use strict';
  const wine = !!window.WINE_GEO;
  const label = wine ? 'ワイン' : 'ウイスキー';
  const axes = [
    ['aroma', '香り', '控えめ', '華やか'],
    wine ? ['sweetness', '甘み', '辛口', '甘口'] : ['smoke', '煙の香り', '穏やか', '力強い'],
    wine ? ['acidity', '酸味', '穏やか', '鋭い'] : ['oak', '樽の香り', 'ほのか', '濃厚'],
    wine ? ['tannin', '渋み', '穏やか', '強い'] : ['sweetness', '甘み', '控えめ', '豊か'],
    ['body', 'コク', '軽やか', '重厚'],
    ['finish', '余韻', '短い', '長い']
  ];
  const tags = wine ? ['赤い果実', '黒い果実', '柑橘', '花', 'ハーブ', '樽'] :
    ['果実', '柑橘', '麦芽', 'バニラ', 'スパイス', 'スモーク'];
  // Free text accommodates e.g. multi-vintage cuvées and non-age statements.
  const vintage = wine ? ['vintage', '収穫年', '2018、NV'] : ['age', '熟成年数', '12年、年数表記なし'];
  const profile = [
    vintage,
    wine ? ['grapes', 'ブドウ品種', 'ピノ・ノワール'] : ['cask', '樽の種類・樽番号', 'シェリー樽、No. 417'],
    wine ? ['vineyard', '地区・畑名', '村名、畑名など'] : ['bottler', '瓶詰め業者', 'ボトラー名、シリーズ名など'],
    ['abv', 'アルコール度数', wine ? '13.5%' : '46%'],
    wine ? ['serve', '温度・抜栓からの時間', '15℃、抜栓から1時間'] : ['serve', '飲み方', 'ストレート、加水、ロック'],
    ['pairing', '合わせた料理', wine ? '鴨のロースト' : 'スモークチーズ'],
    ['price', '価格', 'ボトル 8,000円、グラス 1,200円'],
    ['place', '場所', 'お店の名前、自宅など']
  ];
  const textValue = (r, key) => typeof r[key] === 'string' ? r[key].slice(0, 80) : '';
  const rating = value => Number.isInteger(value) && value >= 1 && value <= 5 ? value : 0;
  const aromas = r => tags.filter(tag => Array.isArray(r.aromas) && r.aromas.includes(tag));
  const art = tag => window.Senses?.art(tags.indexOf(tag)) || '';
  const input = (f, [key, name, hint]) => `<label>${name}<input id="rf-${key}" maxlength="80" value="${esc(textValue(f, key))}" placeholder="${hint}"></label>`;

  function scales(f) {
    return axes.map(([key, title, low, high]) => {
      const current = rating(f.taste?.[key]);
      const options = [0, 1, 2, 3, 4, 5].map(n => `<label>
        <input type="radio" name="rf-${key}" value="${n}"${n === current ? ' checked' : ''}${n ? '' : ' aria-label="未評価"'}>
        <span>${n || '―'}</span></label>`).join('');
      return `<fieldset class="taste-scale"><legend>${title}<small>${low} → ${high}</small></legend><div>${options}</div></fieldset>`;
    }).join('');
  }

  function fields(f, today) {
    const picked = aromas(f);
    const choices = tags.map(tag => `<label><input type="checkbox" name="rf-aroma-tag" value="${tag}"${picked.includes(tag) ? ' checked' : ''}>
      <span>${art(tag)}<b>${tag}</b></span></label>`).join('');
    const stars = [1, 2, 3, 4, 5].map(i => `<button class="star${i <= f.rating ? ' on' : ''}" data-rrate="${i}"
      aria-label="${i}点" aria-pressed="${i === f.rating}">★</button>`).join('');
    return `<div class="jr-pair">
        <label>日付<input id="rf-date" type="date" max="${today}" value="${esc(f.date)}"></label>${input(f, vintage)}
      </div>
      <div class="rate-row" role="group" aria-label="好みの評価"><span>好み</span>${stars}</div>
      <fieldset class="jr-aromas"><legend>印象に残った香り <small>複数選択可</small></legend>
        <div>${choices}</div>
      </fieldset>
      <label>ひとこと<textarea id="rf-memo" maxlength="400" rows="2" placeholder="思い浮かんだ言葉や、次に覚えておきたいこと">${esc(f.memo)}</textarea></label>
      <details class="jr-fold" id="jr-profile"${f.profileOpen ? ' open' : ''}>
        <summary>${wine ? '品種・畑・度数・価格など' : '樽・度数・飲み方・価格など'}</summary>
        <div class="jr-inside">${profile.slice(1).map(field => input(f, field)).join('')}</div>
      </details>
      <details class="jr-fold" id="jr-tastes"${f.tastesOpen ? ' open' : ''}>
        <summary>味わいを5段階で記録</summary>
        <p>気になった項目だけで大丈夫です。「―」で未評価に戻せます。</p>${scales(f)}
      </details>`;
  }

  function sync(f) {
    if (!document.querySelector('#rf-date')) return;
    for (const [key] of profile) f[key] = document.getElementById('rf-' + key).value;
    f.aromas = Array.from(document.querySelectorAll('input[name="rf-aroma-tag"]:checked'), el => el.value);
    f.profileOpen = document.getElementById('jr-profile').open;
    f.tastesOpen = document.getElementById('jr-tastes').open;
    f.originOpen = document.getElementById('jr-origin')?.open;
    // An edit starts as a shallow copy, so never write through to the saved taste.
    f.taste = Object.fromEntries(axes.map(([key]) => [
      key, Number(document.querySelector('input[name="rf-' + key + '"]:checked')?.value)
    ]));
  }

  function values(f) {
    const result = { aromas: aromas(f), taste: {} };
    for (const [key] of profile) result[key] = textValue(f, key).trim();
    for (const [key] of axes) {
      const n = rating(f.taste?.[key]);
      if (n) result.taste[key] = n;
    }
    return result;
  }

  function summary(r) {
    const picked = aromas(r);
    const chips = picked.map(tag => `<button data-aroma="${tags.indexOf(tag)}" aria-label="香り図鑑で${tag}を見る">${art(tag)}${tag} ›</button>`).join('');
    const more = profile.slice(1).filter(([key]) => r[key]).map(([key, name]) =>
      `<div><dt>${name}</dt><dd>${esc(r[key])}</dd></div>`).join('');
    const bars = axes.filter(([key]) => rating(r.taste?.[key])).map(([key, title]) =>
      `<div><span>${title}</span><i aria-hidden="true"><i style="width:${20 * r.taste[key]}%"></i></i>
       <span>${r.taste[key]}/5</span></div>`).join('');
    return (chips ? `<div class="jr-chips">${chips}</div>` : '') +
      (bars ? `<div class="taste-bars">${bars}</div>` : '') +
      (r.memo ? `<p class="jr-memo">${esc(r.memo)}</p>` : '') +
      (more ? `<details class="jr-details"><summary>詳しい記録</summary><dl>${more}</dl></details>` : '');
  }

  // Never infer preference from a single rating. Counts refer to tagged notes.
  function insights(list) {
    const tagged = list.filter(r => aromas(r).length);
    if (!tagged.length) return '';
    const liked = tagged.filter(r => r.rating >= 4);
    const useLiked = liked.length >= 2;
    const sample = useLiked ? liked : tagged;
    const top = tags.map(tag => ({ tag, count: sample.filter(r => r.aromas.includes(tag)).length }))
      .filter(x => x.count).sort((a, b) => b.count - a.count).slice(0, 3);
    return `<section class="jr-insights"><div>
        <small>AROMA NOTES</small>
        <h3>${useLiked ? '★4以上でよく選んだ香り' : '記録した香り'}</h3>
        <p>${sample.length}件の集計。絵で絞り込み。</p></div>
        <div class="jr-top">${top.map(({ tag, count }) => `<button data-raroma="${tag}">${art(tag)}<span>${tag}</span><small>${count}件</small></button>`).join('')}</div>
      </section>`;
  }

  function compare(list, pair, describe) {
    const [left, right] = pair;
    const picker = (record, index) => {
      const options = list.map(r => `<option value="${esc(r.id)}"${r.id === record.id ? ' selected' : ''}
        ${r.id === pair[1-index].id ? ' disabled' : ''}>${esc([r.name, r[vintage[0]], r.date, r.place].filter(Boolean).join(' · '))}</option>`).join('');
      return `<label>${index ? 'B' : 'A'} の記録<select id="jr-compare-${index}">${options}</select></label>`;
    };
    const bar = (record, key) => {
      const score = rating(record.taste?.[key]);
      return `<div><span>${score || '―'}</span><i aria-hidden="true"><i style="width:${20 * score}%"></i></i></div>`;
    };
    const bars = axes.filter(([key]) => left.taste?.[key] || right.taste?.[key]).map(([key, name]) =>
      `<div class="jr-bar">${bar(left, key)}<b>${name}</b>${bar(right, key)}</div>`).join('');
    const rows = [['日付', r => r.date], ['銘柄', r => r.name], ['好み', r => r.rating ? '★' + r.rating : ''],
      ['造り手', r => r.producer], ['産地・種類', describe], ['香り', r => aromas(r).join('、')],
      ...profile.map(([key, title]) => [title, r => r[key]]), ['メモ', r => r.memo]];
    const table = rows.filter(([, read]) => read(left) || read(right)).map(([title, read]) =>
      `<div><span>${esc(read(left) || '―')}</span><b>${title}</b><span>${esc(read(right) || '―')}</span></div>`).join('');
    return `<section class="jr-comparison" tabindex="-1"><div><h3>ふたつの記録を比べる</h3>${btn('data-rclose', '閉じる')}</div>
      <div class="jr-pair">${picker(left, 0)}${picker(right, 1)}</div>
      ${bars ? `<div class="jr-graph">${bars}<small>5段階での味わい。「―」は未評価です。</small></div>` : ''}
      <div class="jr-table">${table}</div>
      </section>`;
  }

  // Bundled and online counterparts have different IDs but share the unique key.
  function matches(record, brand) {
    if (!record.brandId) return false;
    return record.brandId === brand.id || (record.name === brand.name && record.producer === brand.producer);
  }

  window.Journal = { catalog: window.ATELIER_CATALOG, fields, sync, values, summary, matches, insights, compare,
    tags, label, vintageKey: vintage[0], detailKeys: profile.map(([key]) => key) };
})();
