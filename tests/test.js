// Run with: node tests/test.js
const assert = require('assert');
const AM = require('../js/core.js');
let plans = 0, rejected = 0;

for (const width of [8, 10, 12, 15, 20]) for (const depth of [8, 10, 12, 16])
for (let bedrooms = 1; bedrooms <= 5; bedrooms++) for (const bathrooms of [1, 2, 3])
for (const study of [false, true]) for (let variant = 0; variant < 8; variant++) {
  let plan;
  try { plan = AM.generate({ width, depth, bedrooms, bathrooms, study, variant }); }
  catch (e) { assert(/at least/.test(e.message), e.message); rejected++; continue; }
  plans++;
  const a = AM.analyze(plan);
  assert.strictEqual(a.issues.filter(i => i.level === 'bad').length, 0, JSON.stringify(a.issues));
  assert(Math.abs(a.built - width * depth) < 0.1, 'rooms fill the plot');
  assert.strictEqual(a.flagged.size, 0, 'auto-placed furniture never collides');
}

assert.deepStrictEqual(AM.parsePrompt('3 BHK, two bathrooms, study, no dining, 14x11'),
  { bedrooms: 3, bathrooms: 2, width: 14, depth: 11, study: true, dining: false });
assert.strictEqual(AM.parsePrompt('2 bed on 40 by 30 ft').width, 12.19);
assert.throws(() => AM.generate({ width: 3, depth: 10 }));
console.log('All tests passed: ' + plans + ' plans checked, ' + rejected + ' too-narrow requests rejected.');
