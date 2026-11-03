import assert from 'node:assert/strict';
import { Journey, TIMELINE } from '../../dist/pasture-cloud/journey.js';
import { toStoryTime as T } from '../../dist/pasture-cloud/culture-timeline.js';

let passed = 0;
const check = (name, fn) => { fn(); console.log(`PASS ${name}`); passed++; };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
const gates = [['nourish', T(32)], ['gather', T(52)], ['pasture', T(98)], ['hoof', T(130)], ['snow', T(176)], ['wake', T(240)]];
const seek = (time, events = []) => {
  const j = new Journey({ onEvent: (type, data) => events.push({ type, ...data }) });
  j.start(); j.seek(time); return j;
};
const step = (j, seconds) => {
  for (let remaining = seconds; remaining > 1e-9; remaining -= 1 / 60) j.tick(Math.min(1 / 60, remaining));
};
const draw = (j, points = [[683, 510], [730, 620], [810, 650], [850, 752]]) => {
  assert.equal(j.beginWaterPath(...points[0]), true);
  points.slice(1).forEach(p => j.appendWaterPath(...p));
  return j.endWaterPath();
};

check('all six gates stop large frame jumps; wind ascent no longer waits', () => {
  const j = new Journey(); j.start();
  for (const [name, at] of gates) {
    j.tick(1000); assert.equal(j.state.waiting, name); near(j.state.time, at);
    j.continue();
    // Complete local carries only, never consume enough time for the next gate.
    step(j, name === 'nourish' ? 8 : name === 'gather' ? 12 : name === 'snow' ? 10 : name === 'wake' ? 7.5 : name === 'hoof' ? .9 : 0);
    assert.equal(j.state.waiting, null);
  }
  j.tick(1000); assert.equal(j.state.ended, true); near(j.state.time, TIMELINE.END);
});

check('drawing follows pointer samples while story and nourishment stay still', () => {
  const j = seek(T(32)); j.beginWaterPath(683, 510); j.appendWaterPath(700, 580); step(j, 3);
  near(j.state.time, T(32)); near(j.state.nourish, 0); assert.equal(j.state.dragging, true);
  assert.deepEqual(j.state.pathDraft, [{ x: 683, y: 510 }, { x: 700, y: 580 }]);
  assert.deepEqual(j.state.waterPath, []);
});

check('release commits the exact visitor path before continuous eight-second carry', () => {
  const events = [], j = seek(T(32), events); assert.equal(draw(j), true);
  near(j.state.time, T(32)); assert.equal(j.state.waiting, null); assert.equal(j.state.waterPath.length, 4);
  assert.deepEqual(j.state.pathDraft, []); const mark = structuredClone(j.state.waterPath);
  let last = T(32);
  for (let i = 0; i < 480; i++) { j.tick(1 / 60); assert.ok(j.state.time >= last); last = j.state.time; }
  near(j.state.time, T(40)); near(j.state.nourish, 1); assert.deepEqual(j.state.waterPath, mark);
  assert.equal(events.filter(e => e.type === 'advance' && e.from === 'nourish').length, 1);
});

check('small clicks remain drawable and do not erase an earlier committed mark', () => {
  const j = seek(T(32)); draw(j); const mark = structuredClone(j.state.waterPath); j.seek(T(32));
  j.beginWaterPath(683, 510); j.appendWaterPath(684, 511); assert.equal(j.endWaterPath(), false);
  assert.equal(j.state.waiting, 'nourish'); assert.deepEqual(j.state.waterPath, mark);
  assert.equal(j.beginWaterPath(680, 520), true);
});

check('cancelling a path and pausing remove only its draft; a committed mark survives', () => {
  const j = seek(T(32)); draw(j); const mark = structuredClone(j.state.waterPath); j.seek(T(32));
  j.beginWaterPath(680, 520); j.appendWaterPath(900, 700); assert.equal(j.cancelDrag(), true);
  assert.deepEqual(j.state.pathDraft, []); assert.deepEqual(j.state.waterPath, mark);
  j.beginWaterPath(680, 520); j.appendWaterPath(900, 700); j.togglePause(); j.tick(20);
  near(j.state.time, T(32)); assert.equal(j.state.dragging, false); assert.deepEqual(j.state.pathDraft, []);
  assert.deepEqual(j.state.waterPath, mark); j.togglePause(); assert.equal(draw(j), true);
});

check('path sanitization bounds memory and geometry without accepting non-finite input', () => {
  const j = seek(T(32)); assert.equal(j.beginWaterPath(NaN, 700), false);
  j.beginWaterPath(-1000, 10000); assert.deepEqual(j.state.pathDraft[0], { x: 250, y: 850 });
  for (let i = 0; i < 2000; i++) j.appendWaterPath(i % 2 ? 1300 : 250, 350 + i % 500);
  assert.ok(j.state.pathDraft.length <= 160); const before = structuredClone(j.state.pathDraft);
  j.appendWaterPath(Infinity, 650); j.appendWaterPath(600, NaN); assert.deepEqual(j.state.pathDraft, before);
  assert.equal(j.endWaterPath(), true); assert.ok(j.state.waterPath.every(p => Number.isFinite(p.x) && p.x >= 250 && p.x <= 1300 && p.y >= 350 && p.y <= 850));
});

check('drawing, hoof and wake inputs cannot fire at the wrong scene', () => {
  const j = seek(T(98));
  assert.equal(j.beginWaterPath(700, 600), false); assert.equal(j.respondHoof(), false); assert.equal(j.beginWake(), false);
  for (const at of [T(32), T(130), T(240)]) { j.seek(at); assert.equal(j.beginDrag(700, 600), false); }
});

check('hoof response immediately pulses but rejects rapid duplicate input', () => {
  const j = seek(T(130)); assert.equal(j.respondHoof(), true); near(j.state.hoofPulse, 1);
  for (let i = 0; i < 100; i++) assert.equal(j.respondHoof(), false);
  assert.equal(j.state.hoofResponses, 1); near(j.state.time, T(130));
  j.tick(.299); assert.equal(j.respondHoof(), false); j.tick(.001); assert.equal(j.respondHoof(), true);
  assert.equal(j.state.hoofResponses, 2);
});

check('unhurried hoof replies have no expiry or accuracy penalty; final reply settles before departure', () => {
  const events = [], j = seek(T(130), events);
  j.respondHoof(); j.tick(24); j.respondHoof(); j.tick(3); j.respondHoof();
  assert.equal(j.state.hoofSettling, true); near(j.state.time, T(130)); assert.equal(j.respondHoof(), false);
  j.tick(.89); near(j.state.time, T(130)); assert.equal(j.state.waiting, 'hoof');
  j.tick(.01); assert.equal(j.state.waiting, null); near(j.state.time, T(130));
  j.tick(.5); near(j.state.time, T(130.5));
  assert.equal(events.filter(e => e.type === 'advance' && e.from === 'hoof').length, 1);
});

check('hoof clock, pulse and final reply freeze during pause', () => {
  const j = seek(T(130)); j.respondHoof(); j.tick(.4); j.respondHoof(); j.tick(.4); j.respondHoof(); j.tick(.2);
  j.togglePause(); const s = structuredClone(j.state); j.tick(1000); assert.deepEqual(j.state, s);
  assert.equal(j.respondHoof(), false); j.togglePause(); j.tick(.7); assert.equal(j.state.waiting, null);
});

check('hoof continue is a short audible/visible acknowledgement, not an instant jump', () => {
  const events = [], j = seek(T(130), events); assert.equal(j.continue(), true); assert.equal(j.continue(), false);
  near(j.state.hoofPulse, 1); assert.equal(j.state.hoofSettling, true); near(j.state.time, T(130));
  step(j, .9); assert.equal(j.state.waiting, null); near(j.state.time, T(130));
  assert.equal(events.filter(e => e.type === 'hoof-response').length, 1);
});

check('wake warmth accumulates on hold and is retained on release', () => {
  const j = seek(T(240)); assert.equal(j.beginWake(), true); j.tick(.6); near(j.state.wakeWarmth, .4);
  near(j.state.time, T(240)); assert.equal(j.endWake(), true); j.tick(10); near(j.state.wakeWarmth, .4); near(j.state.time, T(240));
  assert.equal(j.beginWake(), true); j.tick(.9); near(j.state.wakeWarmth, 1); assert.equal(j.state.waiting, null);
  near(j.state.time, T(240)); assert.equal(j.state.wakeHolding, false); assert.equal(j.state.dragging, false);
  step(j, 6); near(j.state.time, T(246)); near(j.state.wake, 1);
});

check('wake cancellation and pause never erase warmth or advance the story', () => {
  const j = seek(T(240)); j.beginWake(); j.tick(.3); j.cancelDrag(); near(j.state.wakeWarmth, .2);
  j.tick(2); near(j.state.time, T(240)); j.beginWake(); j.tick(.3); j.togglePause();
  near(j.state.wakeWarmth, .4); assert.equal(j.state.wakeHolding, false); j.tick(1000); near(j.state.time, T(240));
  assert.equal(j.beginWake(), false); j.togglePause(); j.beginWake(); j.tick(.9); assert.equal(j.state.waiting, null);
});

check('wake button fills smoothly from retained warmth and emits advance once', () => {
  const events = [], j = seek(T(240), events); j.beginWake(); j.tick(.6); j.endWake();
  assert.equal(j.continue(), true); near(j.state.wakeWarmth, .4); j.tick(.45); near(j.state.wakeWarmth, .7);
  j.tick(.45); near(j.state.time, T(240)); step(j, 6); assert.equal(j.continue(), false);
  assert.equal(events.filter(e => e.type === 'advance' && e.from === 'wake').length, 1);
});

check('legacy pasture observation, companion tap and snowfall retain their handoff', () => {
  let j = seek(T(98)); j.beginDrag(700, 600); j.moveDrag(600, 600); const x = j.state.explore; j.endDrag();
  j.tick(1.49); assert.equal(j.state.waiting, 'pasture'); j.tick(.01); assert.equal(j.state.waiting, null); near(j.state.explore, x);
  j = seek(T(52)); j.beginDrag(700, 600); j.moveDrag(705, 603); assert.equal(j.endDrag(), true); step(j, 12); near(j.state.time, T(64));
  j = seek(T(176)); j.beginDrag(700, 400); j.moveDrag(700, 478); near(j.state.fall, .3); const at = j.state.time;
  j.endDrag(); near(j.state.time, at); step(j, 7); near(j.state.time, T(186));
});

check('rejected companion long drag stays at its gate; cancelled snow returns continuously', () => {
  const j = seek(T(52)); j.beginDrag(700, 400); j.moveDrag(760, 400); j.moveDrag(700, 400);
  assert.equal(j.endDrag(), false); j.tick(10); assert.equal(j.state.waiting, 'gather');
  j.seek(T(176)); j.beginDrag(700, 400); j.moveDrag(700, 530); near(j.state.fall, .5);
  j.cancelDrag(); near(j.state.fall, .5); step(j, .7); near(j.state.fall, 0); near(j.state.time, T(176));
});

check('seek preserves committed mark while clearing any pending interaction and response', () => {
  const j = seek(T(32)); draw(j); const mark = structuredClone(j.state.waterPath);
  j.seek(T(130)); j.respondHoof(); j.seek(T(240)); assert.deepEqual(j.state.waterPath, mark);
  near(j.state.hoofPulse, 0); near(j.state.hoofResponses, 0); j.beginWake(); j.tick(.7);
  j.seek(T(130)); near(j.state.wakeWarmth, 0); assert.equal(j.state.wakeHolding, false);
  j.seek(T(242)); near(j.state.wakeWarmth, 1); j.seek(T(32)); assert.deepEqual(j.state.waterPath, mark);
});

check('mode change releases every gate and preserves a valid in-progress water path', () => {
  for (const [name, at] of gates) {
    const j = seek(at);
    if (name === 'nourish') { j.beginWaterPath(680, 500); j.appendWaterPath(850, 750); }
    if (name === 'wake') { j.beginWake(); j.tick(.3); }
    if (name === 'hoof') { j.respondHoof(); }
    j.setMode('auto'); assert.equal(j.state.waiting, null); assert.equal(j.state.dragging, false);
    assert.equal(j.state.wakeHolding, false); assert.deepEqual(j.state.pathDraft, []);
    if (name === 'nourish') assert.equal(j.state.waterPath.length, 2);
    j.tick(1000); assert.equal(j.state.ended, true);
  }
});

check('automatic viewing uses original fallback mark and reaches the same ending', () => {
  const events = [], j = new Journey({ onEvent: (type, data) => events.push({ type, ...data }) });
  j.start('auto'); step(j, T(298)); assert.equal(j.state.waiting, null); assert.equal(j.state.ended, true);
  assert.deepEqual(j.state.waterPath, []); near(j.state.lift, 1); near(j.state.wake, 1);
  j.tick(1000); assert.equal(events.filter(e => e.type === 'end').length, 1);
});

check('replay clears visitor mark, drafts, responses, warmth and any pending carries', () => {
  const j = seek(T(32)); draw(j); j.seek(T(130)); j.respondHoof(); j.seek(T(240)); j.beginWake(); j.tick(.6);
  j.start(); assert.deepEqual(j.state.waterPath, []); assert.deepEqual(j.state.pathDraft, []);
  near(j.state.hoofResponses, 0); near(j.state.hoofPulse, 0); near(j.state.wakeWarmth, 0);
  assert.equal(j.state.dragging, false); assert.equal(j.state.wakeHolding, false);
  j.tick(1000); assert.equal(j.state.waiting, 'nourish');
});

check('non-finite ticks, wrong-state inputs and duplicate releases cannot corrupt story', () => {
  const j = seek(T(32)); const before = structuredClone(j.state);
  for (const dt of [NaN, Infinity, -1, 0]) j.tick(dt);
  assert.deepEqual(j.state, before); assert.equal(j.endWaterPath(), false); assert.equal(j.endWake(), false);
  assert.equal(j.respondHoof(), false); draw(j); assert.equal(j.endWaterPath(), false);
  assert.equal(j.beginWaterPath(800, 700), false); step(j, 8); near(j.state.time, T(40));
});

check('full manual journey retains one visitor mark and advances each scene exactly once', () => {
  const events = [], j = new Journey({ onEvent: (type, data) => events.push({ type, ...data }) }); j.start();
  j.tick(1000); draw(j); const mark = structuredClone(j.state.waterPath);
  j.tick(1000); assert.equal(j.state.waiting, 'gather'); j.beginDrag(700, 600); j.endDrag();
  j.tick(1000); assert.equal(j.state.waiting, 'pasture'); j.beginDrag(700, 600); j.moveDrag(600, 600); j.endDrag();
  j.tick(1000); assert.equal(j.state.waiting, 'hoof'); j.respondHoof(); j.tick(.4); j.respondHoof(); j.tick(.5); j.respondHoof();
  j.tick(1000); assert.equal(j.state.waiting, 'snow'); j.beginDrag(700, 400); j.moveDrag(700, 478); j.endDrag();
  j.tick(1000); assert.equal(j.state.waiting, 'wake'); j.beginWake(); j.tick(.6); j.endWake(); j.tick(3); j.beginWake();
  j.tick(1000); assert.equal(j.state.ended, true); near(j.state.time, T(298)); assert.deepEqual(j.state.waterPath, mark);
  for (const [from] of gates) assert.equal(events.filter(e => e.type === 'advance' && e.from === from).length, 1, from);
  assert.equal(events.filter(e => e.type === 'end').length, 1);
});

console.log(`\n${passed} checks passed.`);
