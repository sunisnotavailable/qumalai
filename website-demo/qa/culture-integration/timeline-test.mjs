import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PASSAGES, toStoryTime, toBaseTime, passageAt, CULTURE_ASSETS } from '../../dist/pasture-cloud/culture-timeline.js';
import { Journey, TIMELINE } from '../../dist/pasture-cloud/journey.js';

for (let base = 0; base <= 298; base += .125) {
  assert.ok(Math.abs(toBaseTime(toStoryTime(base)) - base) < 1e-8, `clock round trip ${base}`);
}
for (const p of PASSAGES) {
  const j = new Journey(); j.start(); j.seek(p.start + 2);
  assert.equal(j.state.waiting, null);
  assert.equal(j.beginWake(), false); assert.equal(j.respondHoof(), false);
  assert.equal(j.beginWaterPath(680, 500), false);
  assert.equal(j.beginDrag(700, 400), false);
  j.togglePause(); const at = j.state.time; j.tick(100); assert.equal(j.state.time, at);
  j.togglePause(); j.tick(.25); assert.equal(j.state.time, at + .25);
  assert.equal(passageAt(j.state.time).id, p.id);
  assert.equal(toBaseTime(j.state.time), p.at);
}
let lastBase = -1;
for (let t = 0; t <= TIMELINE.END; t += .05) {
  const b = toBaseTime(t); assert.ok(b >= lastBase - 1e-8); lastBase = b;
}
for (const [key, path] of Object.entries(CULTURE_ASSETS)) {
  assert.ok(existsSync(new URL('../../dist/pasture-cloud/' + path, import.meta.url)), `asset ${key}`);
}
assert.equal(TIMELINE.END, 374);
assert.deepEqual([TIMELINE.NOURISH,TIMELINE.GATHER,TIMELINE.PASTURE,TIMELINE.HOOF,TIMELINE.SNOW,TIMELINE.WAKE],[46,66,112,188,234,298]);
console.log('PASS clock mapping, pause inside all passages, blocked wrong-scene inputs, monotonic sequence, 12 asset paths, six gates and complete duration');
