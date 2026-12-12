// Builds data/maps.js (SVG paths for the world map, the Europe close-up and each country map)
// from Natural Earth boundaries. Natural Earth is public domain: https://www.naturalearthdata.com/about/terms-of-use/
//
// The world map uses the map-units file, which splits the UK into England, Scotland, Wales and Northern Ireland.
//
// Usage:
//   B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
//   curl -L -o ne50u.geojson  $B/ne_50m_admin_0_map_units.geojson
//   curl -L -o ne10a1.geojson $B/ne_10m_admin_1_states_provinces.geojson
//   node scripts/build-map.mjs ne50u.geojson ne10a1.geojson
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const geo = require('../data/geo.js');

const [countriesSrc, admin1Src] = process.argv.slice(2);
if (!countriesSrc || !admin1Src) { console.error('Usage: node scripts/build-map.mjs <ne_50m_admin_0_map_units.geojson> <ne_10m_admin_1_states_provinces.geojson>'); process.exit(1); }
const world = JSON.parse(await readFile(countriesSrc, 'utf8'));
const admin1 = JSON.parse(await readFile(admin1Src, 'utf8'));
const W = 1000;
const fmt = n => Math.round(n * 10) / 10;

// ---------- geometry helpers ----------
const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
function area(ring) { let a = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]); return Math.abs(a / 2); }
function simplify(points, tol) {
  if (points.length < 4) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let max = 0, idx = -1;
    const [x1, y1] = points[a], [x2, y2] = points[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * points[i][0] - dx * points[i][1] + x2 * y1 - y2 * x1) / len; if (d > max) { max = d; idx = i; } }
    if (max > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
// Closed rings start and end on the same point, so split them at the point farthest from the start.
function simplifyRing(points, tol) {
  let far = 0, best = -1;
  points.forEach(([x, y], i) => { const d = Math.hypot(x - points[0][0], y - points[0][1]); if (d > best) { best = d; far = i; } });
  if (far === 0) return points;
  return [...simplify(points.slice(0, far + 1), tol).slice(0, -1), ...simplify(points.slice(far), tol)];
}
// Absolute first point, then relative moves: much shorter than absolute coordinates.
function toPath(ring) {
  const pts = ring.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]);
  let s = 'M' + pts[0][0] / 10 + ' ' + pts[0][1] / 10, [px, py] = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - px, dy = pts[i][1] - py; if (!dx && !dy) continue;
    s += 'l' + dx / 10 + (dy < 0 ? '' : ' ') + dy / 10; px = pts[i][0]; py = pts[i][1];
  }
  return s.replace(/ -/g, '-').replace(/l(-?)0\./g, 'l$1.').replace(/([ -])0\./g, '$1.') + 'z';
}
// Projects every ring of a geometry, keeps rings that touch the window, simplifies and drops specks.
function shape(geom, project, box, tol, minArea) {
  const out = [];
  for (const poly of polysOf(geom)) {
    const ring = poly[0].map(project);
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    if (Math.max(...xs) < box[0] || Math.min(...xs) > box[2] || Math.max(...ys) < box[1] || Math.min(...ys) > box[3]) continue;
    const s = simplifyRing(ring, tol);
    if (s.length >= 4 && area(s) >= minArea) out.push(toPath(s));
  }
  return out.join('');
}

// ---------- world map (Equal Earth projection) ----------
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
function equalEarth([lon, lat]) {
  const l = lon * Math.PI / 180, t = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = t * t, t6 = t2 * t2 * t2;
  return [2 * Math.sqrt(3) * l * Math.cos(t) / (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1)), t * (A4 * t6 * t2 + A3 * t6 + A2 * t2 + A1)];
}
const LAT_N = 75, LAT_S = -56;
const [ex0] = equalEarth([-180, 0]), [ex1] = equalEarth([180, 0]);
const ey0 = equalEarth([0, LAT_N])[1], ey1 = equalEarth([0, LAT_S])[1];
const wScale = W / (ex1 - ex0), WH = Math.round((ey0 - ey1) * wScale);
const projWorld = p => { const [x, y] = equalEarth(p); return [(x - ex0) * wScale, (ey0 - y) * wScale]; };

const whiskyByUnit = new Map(geo.countries.flatMap(c => c.units.map(u => [u, c.id])));
const unitOf = f => f.properties.GU_A3 === 'SDS' ? 'SSD' : f.properties.GU_A3;
const found = new Set(world.features.map(unitOf));
for (const u of whiskyByUnit.keys()) if (!found.has(u)) throw Error('No map unit ' + u);
const worldShapes = [], worldBase = [];
for (const f of world.features) {
  if (unitOf(f) === 'ATA') continue;
  const d = shape(f.geometry, projWorld, [0, 0, W, WH], .5, .4);
  if (!d) continue;
  const id = whiskyByUnit.get(unitOf(f));
  if (id) worldShapes.push({ id, d }); else worldBase.push(d);
}

// ---------- Europe close-up (equirectangular) ----------
function equirect([lon0, lon1, lat0, lat1]) {
  const k = Math.cos((lat0 + lat1) / 2 * Math.PI / 180), s = W / ((lon1 - lon0) * k), h = Math.round((lat1 - lat0) * s);
  return { h, project: ([lon, lat]) => [(lon - lon0) * k * s, (lat1 - lat) * s] };
}
const EU = [-11.5, 26.0, 42.0, 64.0];
const eu = equirect(EU);
const euShapes = [], euBase = [];
for (const f of world.features) {
  const d = shape(f.geometry, eu.project, [0, 0, W, eu.h], .6, 1);
  if (!d) continue;
  const id = whiskyByUnit.get(unitOf(f));
  if (id) euShapes.push({ id, d }); else euBase.push(d);
}

// ---------- country maps ----------
// A tint is a whole admin-1 unit ("JP-01"), every unit of a region ("r:Dublin"), or only the islands of a unit whose
// centre lies in a box ("GB-AGB@lonW,lonE,latS,latN"). Box tints win over whole-unit tints.
const centre = ring => { let x = 0, y = 0; for (const [lon, lat] of ring) { x += lon; y += lat; } return [x / ring.length, y / ring.length]; };
function areaOfPolygon(country, props, poly) {
  const [lon, lat] = centre(poly[0]);
  for (const a of country.areas) for (const t of a.tint) {
    const at = t.indexOf('@'); if (at < 0 || props.iso_3166_2 !== t.slice(0, at)) continue;
    const [w, e, s, n] = t.slice(at + 1).split(',').map(Number);
    if (lon >= w && lon <= e && lat >= s && lat <= n) return a.id;
  }
  for (const a of country.areas) for (const t of a.tint) {
    if (t.includes('@')) continue;
    if (t.startsWith('r:') ? props.region === t.slice(2) : props.iso_3166_2 === t) return a.id;
  }
  return null;
}
const inCountry = (c, p) => c.adm1.some(s => { const [a3, unit] = s.split(':'); return p.adm0_a3 === a3 && (!unit || p.geonunit === unit); });
const maps = {};
for (const c of geo.countries) {
  if (!c.areas.length) continue;
  const feats = admin1.features.filter(f => inCountry(c, f.properties));
  const { h, project } = equirect(c.map);
  const box = [0, 0, W, h];
  const units = [];
  for (const f of feats) {
    const groups = new Map();
    for (const poly of polysOf(f.geometry)) {
      const a = areaOfPolygon(c, f.properties, poly);
      if (!groups.has(a)) groups.set(a, []);
      groups.get(a).push(poly);
    }
    for (const [a, polys] of groups) {
      const d = shape({ type: 'MultiPolygon', coordinates: polys }, project, box, .7, 2);
      if (d) units.push(a ? { a, d } : { d });
    }
  }
  const used = new Set(units.map(u => u.a).filter(Boolean));
  for (const a of c.areas) if (a.tint.length && !used.has(a.id)) throw Error('No shapes tinted for ' + c.id + '/' + a.id);
  // Everything outside the country in grey, so coasts and borders read as on a real map.
  const others = world.features.filter(f => !c.units.includes(unitOf(f))).map(f => shape(f.geometry, project, box, 1, 4)).filter(Boolean).join('');
  const pins = {};
  for (const a of c.areas) {
    const [x, y] = project([a.lon, a.lat]);
    if (x < 0 || x > W || y < 0 || y > h) throw Error('Pin outside the map: ' + c.id + '/' + a.id);
    pins[a.id] = [fmt(x), fmt(y)];
  }
  maps[c.id] = { w: W, h, units, others, pins };
}

const out = {
  world: { w: W, h: WH, base: worldBase.join(''), shapes: worldShapes },
  europe: { w: W, h: eu.h, base: euBase.join(''), shapes: euShapes },
  countries: maps
};
const js = '/* Generated by scripts/build-map.mjs from Natural Earth boundaries (public domain). Do not edit. */\n' +
  '(function (root) {\n  \'use strict\';\n  const maps = ' + JSON.stringify(out) + ';\n' +
  '  if (typeof module === \'object\' && module.exports) module.exports = maps;\n  else root.WHISKY_MAPS = maps;\n' +
  '})(typeof window !== \'undefined\' ? window : globalThis);\n';
await writeFile(new URL('../data/maps.js', import.meta.url), js);
const kb = s => (s.length / 1024).toFixed(0) + 'KB';
console.log('data/maps.js', kb(js), '| world', kb(JSON.stringify(out.world)), '| europe', kb(JSON.stringify(out.europe)));
for (const [id, m] of Object.entries(maps)) console.log('  ' + id, m.w + 'x' + m.h, kb(JSON.stringify(m)));
