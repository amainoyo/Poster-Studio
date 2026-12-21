import { readFileSync } from 'node:fs';
import { applyPatch, defaultDesign } from '../index.js';

const base = {
  size: '1080x1350',
  layers: [
    { id: 'title', kind: 'text', text: 'A', size: 100, weight: 400, align: 'center', x: 0.5, y: 0.1, color: '#ffffff', lineHeight: 1.4, letterSpacing: 0, maxWidth: 0.8, outline: 0, shadow: 0, opacity: 1, italic: false, underline: false, locked: false },
    { id: 'footer', kind: 'text', text: 'B', size: 30, weight: 400, align: 'center', x: 0.5, y: 0.9, color: '#ffffff', lineHeight: 1.4, letterSpacing: 0, maxWidth: 0.8, outline: 0, shadow: 0, opacity: 1, italic: false, underline: false, locked: false },
    { id: 'img1', kind: 'image', src: 'data:image/png;base64,xx', width: 0.3, opacity: 1 },
  ],
  colors: { c1: '#111111', c2: '#222222', c3: '#333333', c4: '#444444', c5: '#555555' },
  shader: { scale: 1, offsetX: 0, offsetY: 0, grain: 0, bloom: 0, vignette: 0, lightCore: 0, lightHalo: 0, speed: 1, paused: false },
  background: { image: 'data:image/png;base64,yy', opacity: 0.8 },
  sizeOverrides: { '1200x628': { title: { x: 0.3, y: 0.5, size: 80 } } },
};

let pass = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (ok) pass += 1; };

const r1 = applyPatch(base, { remove: ['footer', 'nope'] });
check('remove deletes by id and tolerates unknown ids', r1.layers.map((l) => l.id).join(',') === 'title,img1');

const r2 = applyPatch(base, { layers: [{ id: 'year', text: 2027, size: 300 }] });
const year = r2.layers.find((l) => l.id === 'year');
check('layers patch is incremental (keeps unlisted layers)', r2.layers.length === 4);
check('numeric layer text survives as string', year && year.text === '2027');
check('incremental patch updates matching layer in place', (() => {
  const r = applyPatch(base, { layers: [{ id: 'title', size: 120 }] });
  const t = r.layers.find((l) => l.id === 'title');
  return r.layers.length === 3 && t.size === 120 && t.text === 'A';
})());

const r3 = applyPatch(base, { layers: [{ id: 'only', kind: 'text', text: 'X' }], replace: true });
check('replace:true swaps the whole layer set', r3.layers.length === 1 && r3.layers[0].id === 'only');

const r4 = applyPatch(base, { background: { image: '' } });
check('empty backdrop image removes the backdrop', r4.background.image === '');

check('base is never mutated', base.layers.length === 3 && base.layers[0].size === 100);

const r5 = applyPatch(base, { size: '1200x628', title: 'Hello' });
check('applyPatch preserves per-size overrides', r5.sizeOverrides && r5.sizeOverrides['1200x628'] && r5.sizeOverrides['1200x628'].title.x === 0.3);

// Tool-call payloads can arrive with every scalar serialised as text
// ("36" instead of 36) because some model bridges stringify arguments.
const r6 = applyPatch(base, { shader: { speed: '0.6', bloom: '0.9', paused: 'true' } });
check('stringified shader numbers are coerced', r6.shader.speed === 0.6 && r6.shader.bloom === 0.9);
check('stringified booleans are coerced', r6.shader.paused === true);

const r7 = applyPatch(base, { layers: [{ id: 'title', size: '120', weight: '700', x: '0.3', y: '0.5' }] });
const t7 = r7.layers.find((l) => l.id === 'title');
check('stringified layer numbers are coerced', t7.size === 120 && t7.weight === 700 && t7.x === 0.3 && t7.y === 0.5);

const r8 = applyPatch(base, { background: { opacity: '0.42' } });
check('stringified backdrop opacity is coerced', r8.background.opacity === 0.42);

const r9 = applyPatch(base, { layers: [{ id: 'only' }], replace: 'true' });
check('stringified replace flag is honoured', r9.layers.length === 1 && r9.layers[0].id === 'only');

const r10 = applyPatch(base, { sizeOverrides: { '1200x628': { title: { x: '0.4', size: '90' } } } });
check('stringified per-size overrides are coerced', r10.sizeOverrides['1200x628'].title.x === 0.4 && r10.sizeOverrides['1200x628'].title.size === 90);

const r11 = applyPatch(base, { layers: [{ id: 'title', italic: 'true', flipH: 'false' }] });
const t11 = r11.layers.find((l) => l.id === 'title');
check('stringified layer booleans are coerced', t11.italic === true && t11.flipH === false);

// A design saved by an older studio can lack a layer field (the 2027 poster
// had no lineHeight on its subtitle and footer). The patch must not carry
// that gap forward as an `undefined` property: the Harness rejects any tool
// result that is not losslessly serialisable, and one undefined field fails
// the whole call.
const sparse = {
  ...base,
  layers: [
    { id: 'title', kind: 'text', text: 'A', size: 100, weight: 400, align: 'center', x: 0.5, y: 0.1, color: '#ffffff' },
    { id: 'subtitle', kind: 'text', text: 'B', size: 30, weight: 400, align: 'center', x: 0.5, y: 0.9, color: '#ffffff' },
  ],
};
const r12 = applyPatch(sparse, { layers: [{ id: 'subtitle', size: 34 }] });
const t12 = r12.layers.find((l) => l.id === 'subtitle');
check('a sparse layer gains a defined line height', typeof t12.lineHeight === 'number');
check('no layer keeps an undefined field', r12.layers.every((layer) => Object.values(layer).every((v) => v !== undefined)));

// The Host's `reset` and the panel's reset button must land on the same
// design, so the Host default follows the bundled welcome preset.
const welcome = JSON.parse(readFileSync(new URL('../presets/welcome.json', import.meta.url), 'utf8'));
const design = defaultDesign();
check('the default design matches the welcome preset',
  design.size === welcome.size
  && design.layers.length === welcome.layers.length
  && design.layers.every((layer, index) => layer.text === welcome.layers[index].text)
  && JSON.stringify(design.colors) === JSON.stringify(welcome.colors));

const TOTAL = 18;
console.log(pass === TOTAL ? 'ALL PASS' : 'FAILED ' + (TOTAL - pass));
process.exit(pass === TOTAL ? 0 : 1);
