import assert from 'node:assert/strict';
import { hoofScore, CLOUD_OPENS, phraseClosesAt, echoAt, LANDING_HOLD } from '../../dist/pasture-cloud/hoof-exchange.js';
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
    step(j, name === 'nourish' ? 8 : name === 'gather' ? 12 : name === 'snow' ? 10 : name === 'wake' ? 7.5 : name === 'hoof' ? echoAt([0],0) + LANDING_HOLD : 0);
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

check('single, quick and spaced phrases return the same number of hoofbeats with the same gaps', () => {
  for (const gaps of [[], [.22], [1.15], [.38,.84,.22]]) {
    const events=[], j=seek(T(130),events);
    j.tick(20); j.respondHoof(); assert.equal(j.respondHoof(),false);
    for(const gap of gaps){j.tick(gap);assert.equal(j.respondHoof(),true);}
    const score=hoofScore(j.state,130);
    assert.ok(score.echoes[0]-phraseClosesAt(score.taps)>=.27);
    gaps.forEach((gap,i)=>near(score.echoes[i+1]-score.echoes[i],gap));
    j.tick(phraseClosesAt(score.taps)-j.state.hoofClock+.01);assert.equal(j.respondHoof(),false);
    step(j,score.lastEcho+LANDING_HOLD-j.state.hoofClock+.15);
    assert.equal(j.state.waiting,null);near(j.state.time,T(130)+.15);
    assert.equal(events.filter(e=>e.type==='advance' && e.from==='hoof').length,1);
  }
});
check('the second greeting already admits the first touch and a slow second can cross the gate', () => {
  const j=seek(T(130)+CLOUD_OPENS-.10);
  assert.equal(j.respondHoof(),false);
  j.tick(.15);assert.equal(j.respondHoof(.73),true);
  j.tick(-CLOUD_OPENS-.05);assert.equal(j.state.waiting,'hoof');
  j.tick(.43);assert.equal(j.respondHoof(.17),true);
  const score=hoofScore(j.state,130);
  near(score.taps[0],CLOUD_OPENS+.05);near(score.taps[1],.43);
  near(score.echoes[1]-score.echoes[0],score.taps[1]-score.taps[0]);
  assert.deepEqual(score.tapPositions,[.73,.17]);
  j.seek(T(130));assert.deepEqual(j.state.hoofTapPositions,[]);
});
check('silence before a first tap never auto-answers; pause and seek preserve or clear the phrase', () => {
  const j=seek(T(130)); j.tick(200);assert.equal(j.state.waiting,'hoof');
  j.respondHoof();j.tick(.25);j.togglePause();j.tick(10);assert.equal(j.respondHoof(),false);
  j.togglePause();j.tick(.2);j.respondHoof();near(j.state.hoofTaps[1]-j.state.hoofTaps[0],.45);
  j.tick(1.48);j.togglePause();const hold=structuredClone(j.state);j.tick(5);assert.deepEqual(j.state,hold);
  j.togglePause();j.tick(2);assert.equal(j.state.waiting,null);
  j.seek(T(130));assert.deepEqual(j.state.hoofTaps,[]);near(j.state.hoofClock,0);
});
check('alternative button performs one audible phrase and cannot cut the horse off', () => {
  const j=seek(T(130));assert.equal(j.continue(),true);assert.equal(j.continue(),false);
  step(j,echoAt([0],0)+LANDING_HOLD-.1);assert.equal(j.state.waiting,'hoof');j.tick(.11);
  assert.equal(j.state.waiting,null);near(j.state.time,T(130)+.01);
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

check('partial lens discovery needs a dwell, can be repeated, and allows early departure', () => {
  const j = seek(T(98));
  j.aimLens(321,472); j.tick(.24); near(j.state.lens.dwell,.24);
  j.aimLens(799,764); j.tick(10); near(j.state.lens.dwell,0); assert.equal(j.state.waiting,'pasture');
  j.aimLens(321,472); j.tick(1.2); j.togglePause(); j.tick(3); near(j.state.lens.dwell,1.2);
  j.aimLens(902,100); assert.equal(j.state.lens.x,321); j.togglePause();
  j.tick(2); assert.equal(j.state.waiting,'pasture'); j.leaveLens(); near(j.state.lens.dwell,0);
  j.tick(2); near(j.state.lens.dwell,0);
  j.aimLens(321,472); j.tick(.51); near(j.state.lens.dwell,.51);
  j.continue(); j.tick(1); near(j.state.time,T(98)+1);
});
check('lens can be skipped and a revisit starts with a fresh glass', () => {
  const j = seek(T(98)); j.continue(); assert.equal(j.state.waiting,null);
  j.seek(T(98)); j.aimLens(79,478); j.tick(2.3); j.seek(T(98));
  assert.equal(j.state.lens.target,null); assert.deepEqual(j.state.lens.found,[]); near(j.state.lens.dwell,0);
  assert.equal(j.beginDrag(100,200),false);
});

check('all six discovery orders finish the last movement before returning to the same story clock', () => {
  const points=[[410,645,'dew'],[86,475,'sheep'],[936,489,'spinning']];
  for(const first of points) for(const second of points.filter(p=>p!==first)) {
    const events=[], j=seek(T(98),events), order=[first,second,points.find(p=>p!==first && p!==second)];
    for (const [x,y] of order) { j.aimLens(x,y); j.tick(.96); }
    assert.deepEqual(j.state.lens.found.map(s=>s.id),order.map(p=>p[2]));
    j.leaveLens();j.aimLens(322,473);
    assert.equal(j.state.lens.target.id,order[2][2]); assert.equal(j.continue(),false);
    j.togglePause();j.tick(5);near(j.state.lens.dwell,.96);j.togglePause();
    j.tick(1.7);assert.equal(j.state.waiting,'pasture');near(j.state.time,T(98));
    j.tick(.3);assert.equal(j.state.waiting,null);near(j.state.time,T(98)+.16);
    j.tick(12); assert.equal(j.continue(),false);
    assert.equal(events.filter(e=>e.type==='advance' && e.from==='pasture' && e.reason==='all-found').length,1);
    assert.equal(j.state.lens.found.find(s=>s.id==='sheep').x,86);
  }
});
check('another sheep keeps the first pin and two discoveries allow a voluntary exit', () => {
  const events=[], j=seek(T(98),events);
  for (const [x,y] of [[86,475],[322,473],[410,645]]) {j.aimLens(x,y);j.tick(1.1);}
  assert.equal(j.state.lens.found.length,2); assert.equal(j.state.lens.found[0].x,86);
  assert.equal(j.continue(),true); j.tick(13);
  assert.deepEqual(events.filter(e=>e.type==='advance').map(e=>e.reason),['continue']);
  j.seek(T(98)); assert.equal(j.state.waiting,'pasture');assert.deepEqual(j.state.lens.found,[]);
});
check('brief passes cannot combine across subjects and found lenses survive pause', () => {
  const j=seek(T(98));j.aimLens(410,645);j.tick(.49);j.aimLens(936,489);j.tick(.49);
  assert.equal(j.state.lens.found.length,0);j.tick(.5);j.togglePause();j.tick(2);
  assert.deepEqual(j.state.lens.found.map(s=>s.id),['spinning']);j.togglePause();j.leaveLens();j.continue();
  assert.equal(j.state.waiting,null);j.start();assert.deepEqual(j.state.lens.found,[]);
});

check('companion tap advances and a long drag stays at the same gathering', () => {
  const j = seek(T(52));
  j.beginDrag(700, 400); j.moveDrag(760, 400); j.moveDrag(700, 400);
  assert.equal(j.endDrag(), false); j.tick(10); assert.equal(j.state.waiting, 'gather');
  j.beginDrag(700, 600); j.moveDrag(705, 603);
  assert.equal(j.endDrag(), true); step(j, 12); near(j.state.time, T(64));
});

check('holding and repositioning the crystal never scrubs the story or starts the snowfall', () => {
  const j = seek(TIMELINE.SNOW);
  assert.equal(j.beginDrag(700, 400), true);
  const initial = { ...j.state.snowHand };
  j.moveDrag(750, 600);
  const lower = { ...j.state.snowHand };
  assert.ok(lower.x > initial.x && lower.y > initial.y);
  step(j, 4);
  assert.deepEqual(j.state.snowHand, lower);
  j.moveDrag(720, 480);
  assert.ok(j.state.snowHand.x < lower.x && j.state.snowHand.y < lower.y);
  assert.equal(j.state.waiting, 'snow'); near(j.state.time, TIMELINE.SNOW); near(j.state.fall, 0);
});

check('release keeps the last hand position and a lower release reaches the mountain first', () => {
  const landingTimes = [];
  for (const dy of [0, 270]) {
    const events = [], j = seek(TIMELINE.SNOW, events);
    j.beginDrag(700, 400); j.moveDrag(700, 400 + dy);
    const release = { ...j.state.snowHand };
    assert.equal(j.endDrag(), true); assert.equal(j.endDrag(), false);
    assert.deepEqual(j.state.snowHand, release);
    assert.equal(j.state.waiting, null); near(j.state.time, TIMELINE.SNOW);
    let frames = 0;
    while (j.state.time < TIMELINE.LAND && frames < 180) {
      const previous = j.state.fall;
      j.tick(1 / 60); frames++;
      assert.ok(j.state.fall >= previous);
    }
    assert.ok(j.state.time >= TIMELINE.LAND);
    assert.equal(events.filter(e => e.type === 'advance' && e.from === 'snow').length, 1);
    landingTimes.push(frames);
  }
  assert.ok(landingTimes[0] - landingTimes[1] > 20, 'release height makes a perceptible difference');
});

check('cancelled contact stays at the snow gate and the alternative release can pause in the air', () => {
  const j = seek(TIMELINE.SNOW);
  j.beginDrag(700, 400); j.moveDrag(740, 570);
  assert.equal(j.cancelDrag(), true); assert.equal(j.endDrag(), false);
  step(j, 2); near(j.state.time, TIMELINE.SNOW); near(j.state.fall, 0);
  assert.equal(j.state.waiting, 'snow');
  assert.equal(j.continue(), true); assert.equal(j.continue(), false);
  step(j, .2); const before = j.state.fall;
  assert.ok(before > 0 && before < 1);
  j.togglePause(); j.tick(8); near(j.state.fall, before);
  j.togglePause(); step(j, 3); assert.ok(j.state.time >= TIMELINE.LAND);
});

check('switching to watch mode while holding releases the current pose exactly once', () => {
  const events = [], j = seek(TIMELINE.SNOW, events);
  j.beginDrag(700, 400); j.moveDrag(760, 575);
  const pose = { ...j.state.snowHand };
  j.setMode('auto'); assert.equal(j.state.dragging, false); assert.equal(j.state.waiting, null);
  assert.deepEqual(j.state.snowHand, pose); near(j.state.time, TIMELINE.SNOW);
  j.setMode('interactive'); j.moveDrag(300, 900); assert.equal(j.endDrag(), false);
  j.tick(.3); assert.ok(j.state.fall > 0 && j.state.fall < 1);
  j.tick(3); assert.ok(j.state.time >= TIMELINE.LAND);
  assert.equal(events.filter(e => e.type === 'advance' && e.from === 'snow').length, 1);
});

check('reentering or restarting after a release clears the hand and auto matches a fresh viewing', () => {
  const j = seek(TIMELINE.SNOW);
  j.beginDrag(700, 400); j.moveDrag(750, 580); j.endDrag(); j.tick(.1);
  j.seek(TIMELINE.SNOW);
  assert.equal(j.state.snowHand, null); assert.equal(j.state.waiting, 'snow'); near(j.state.fall, 0);
  j.beginDrag(700, 400); j.moveDrag(740, 630);
  j.start('auto'); assert.equal(j.state.snowHand, null); j.seek(TIMELINE.SNOW);
  const fresh = new Journey(); fresh.start('auto'); fresh.seek(TIMELINE.SNOW);
  for (const delta of [.1, 1, 3, 4, 5]) {
    j.tick(delta); fresh.tick(delta);
    near(j.state.time, fresh.state.time); near(j.state.fall, fresh.state.fall);
    assert.equal(j.state.waiting, null); assert.deepEqual(j.state.snowHand, fresh.state.snowHand);
  }
});

check('seek preserves committed mark while clearing any pending interaction and response', () => {
  const j = seek(T(32)); draw(j); const mark = structuredClone(j.state.waterPath);
  j.seek(T(130)); j.respondHoof(); j.seek(T(240)); assert.deepEqual(j.state.waterPath, mark);
  assert.deepEqual(j.state.hoofTaps, []); near(j.state.hoofResponses, 0); j.beginWake(); j.tick(.7);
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
  near(j.state.hoofResponses, 0); assert.deepEqual(j.state.hoofTaps, []); near(j.state.wakeWarmth, 0);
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
  j.tick(1000); assert.equal(j.state.waiting, 'pasture'); j.aimLens(322,473); j.tick(2.8); j.continue();
  j.tick(1000); assert.equal(j.state.waiting, 'hoof'); j.respondHoof(); j.tick(.4); j.respondHoof(); j.tick(.5); j.respondHoof();
  j.tick(1000); assert.equal(j.state.waiting, 'snow'); j.beginDrag(700, 400); j.moveDrag(700, 478); j.endDrag();
  j.tick(1000); assert.equal(j.state.waiting, 'wake'); j.beginWake(); j.tick(.6); j.endWake(); j.tick(3); j.beginWake();
  j.tick(1000); assert.equal(j.state.ended, true); near(j.state.time, T(298)); assert.deepEqual(j.state.waterPath, mark);
  for (const [from] of gates) assert.equal(events.filter(e => e.type === 'advance' && e.from === from).length, 1, from);
  assert.equal(events.filter(e => e.type === 'end').length, 1);
});

console.log(`\n${passed} checks passed.`);
