// Optional, per-record details. Keep existing notes untouched until the user saves.
(function () {
  'use strict';
  const axes = [
    ['aroma', '香り', '控えめ', '華やか'],
    ['smoke', '煙の香り', '穏やか', '力強い'],
    ['oak', '樽の香り', 'ほのか', '濃厚'],
    ['body', 'コク', '軽やか', '重厚'],
    ['finish', '余韻', '短い', '長い']
  ];
  const rating = value => Number.isInteger(value) && value >= 1 && value <= 5 ? value : 0;
  const readPlace = r => typeof r.place === 'string' ? r.place.slice(0, 80) : '';

  function fields(f) {
    const choices = axes.map(([key, title, low, high]) => {
      const current = rating(f.taste?.[key]);
      return '<fieldset class="taste-scale"><legend>' + title + '<small>' + low + ' → ' + high + '</small></legend>' +
        '<div>' + [0, 1, 2, 3, 4, 5].map(n =>
          '<label><input type="radio" name="rf-' + key + '" value="' + n + '"' +
          (n === current ? ' checked' : '') + (n ? '' : ' aria-label="未評価"') + '><span>' + (n || '―') + '</span></label>'
        ).join('') + '</div></fieldset>';
    }).join('');
    return '<label>場所（任意）<input id="rf-place" maxlength="80" value="' + esc(readPlace(f)) + '" placeholder="自宅、お店の名前など"></label>' +
      '<section class="taste-picker"><h3>味わい</h3><p>印象に残った項目だけ、5段階で。未評価に戻すときは「―」を選びます。</p>' + choices + '</section>';
  }

  function sync(f) {
    const place = document.getElementById('rf-place');
    if (!place) return;
    f.place = place.value;
    // An edit starts as a shallow copy, so never write through to the saved taste.
    f.taste = Object.fromEntries(axes.map(([key]) => [
      key, Number(document.querySelector('input[name="rf-' + key + '"]:checked')?.value)
    ]));
  }

  function values(f) {
    const taste = {};
    for (const [key] of axes) {
      const n = rating(f.taste?.[key]);
      if (n) taste[key] = n;
    }
    return { place: readPlace(f).trim(), taste };
  }

  function summary(r) {
    const { place, taste } = values(r);
    const bars = axes.filter(([key]) => taste[key]).map(([key, title]) =>
      '<div><span>' + title + '</span><i aria-hidden="true"><i style="width:' + (20 * taste[key]) + '%"></i></i><span>' +
      taste[key] + '/5</span></div>'
    ).join('');
    return (place ? '<p class="taste-place">場所　' + esc(place) + '</p>' : '') +
      (bars ? '<div class="taste-bars">' + bars + '</div>' : '');
  }

  // A bundled row and its online counterpart have different IDs but share the unique key.
  function matches(record, brand) {
    if (!record.brandId) return false;
    return record.brandId === brand.id || (record.name === brand.name && record.producer === brand.producer);
  }

  window.Journal = { catalog: window.ATELIER_CATALOG, fields, sync, values, summary, matches };
})();
