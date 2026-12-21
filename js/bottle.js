/* Generic illustrated silhouettes, never presented as product photography.
   Each range is the horizontal extent of one drawing on the same sheet. */
(() => {
  'use strict';
  const wine = !!window.WINE_GEO;
  const bounds = wine ? [20, 318, 596, 873, 1205, 1426, 1774] : [0, 305, 590, 846, 1167, 1463, 1774];
  const wines = ['red','white','rose','sparkling','sweet','fortified'];
  const spirits = { single_malt:0, blended_malt:1, blended:2, pot_still:1, grain:3, rye:4, tennessee:4, bourbon:5, american:5 };
  function art(type, country) {
    let i = wine ? wines.indexOf(type) : country === 'japan' ? 3 : country === 'ireland' ? 1 : spirits[type];
    if (!Number.isInteger(i) || i < 0) i = 0;
    const start = bounds[i], width = bounds[i + 1] - start;
    const style = 'background-size:' + (177400 / width) + '% 100%;background-position:' + (100 * start / (1774 - width)) + '% center;aspect-ratio:' + width + '/887';
    return '<span class="bottle-art" aria-hidden="true" style="' + style + '"></span>';
  }
  function gallery(row) {
    const types = { 赤:'red', 発泡:'sparkling', 白:'white', 甘口:'sweet', シングルモルト:'single_malt', ブレンデッド:'blended', バーボン:'bourbon', テネシー:'tennessee' };
    const country = { 日本:'japan', アイルランド:'ireland' };
    return art(types[row[2]], country[row[1]]);
  }
  window.Bottle = { art, gallery };
})();
