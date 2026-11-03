import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { StoryAudio } from '../../dist/pasture-cloud/audio.js';
import { StoryAudio as PriorAudio } from '../../dist/pasture-cloud-v3-finale/audio.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`PASS ${name}`); };
const calls = audio => audio.played.filter(x => x.index >= 12);
const harness = () => {
  const audio = new StoryAudio();
  audio._ready = true; audio.context = { state: 'running' }; audio.played = [];
  audio._mix = () => {}; audio._stopVoices = () => {};
  audio._cue = (cue, index) => audio.played.push({ cue, index });
  return audio;
};
const state = (clock = 0, responses = 0, overrides = {}) => ({
  time: 130, waiting: 'hoof', hoofClock: clock, hoofResponses: responses,
  hoofSettling: false, paused: false, ...overrides,
});
const frames = (audio, from, to, responses = 0, overrides = {}) => {
  for (let at = from; at < to - 1e-8; at += 1 / 60) audio.update(state(Math.min(at, to), responses, overrides));
  audio.update(state(to, responses, overrides));
};

check('ground hooves follow the close-up while base time is frozen; seeks and pauses do not replay echoes', () => {
  const a = harness();
  const advance = (storyTime, paused = false) => a.update({ time: 110, storyTime, paused });
  advance(162.7); advance(162.8); advance(162.8);
  advance(163.5, true); advance(163.5);
  advance(169);                              // seek across the distant echo
  assert.equal(a.played.length, 1);
  advance(162.7); advance(162.8); advance(163.5);
  advance(168.2); advance(168.4);
  assert.equal(a.played.length, 4);
  assert.ok(a.played.at(-1).cue.level < a.played.at(-2).cue.level);
});

check('horse calls align to two visual offsets in each 4.6-second cycle', () => {
  const a = harness(); a.update(state()); a.update(state(.49)); assert.equal(calls(a).length, 0);
  a.update(state(.5)); assert.deepEqual(calls(a).map(x => x.index), [12]);
  a.update(state(.9)); a.update(state(1.34)); a.update(state(1.35));
  assert.deepEqual(calls(a).map(x => x.index), [12, 13]);
  frames(a, 1.36, 5.1); assert.deepEqual(calls(a).map(x => x.index), [12, 13, 12]);
  frames(a, 5.11, 5.95); assert.deepEqual(calls(a).map(x => x.index), [12, 13, 12, 13]);
});

check('three visitor responses each sound once; unchanged updates never repeat them', () => {
  const a = harness(); a.update(state(0));
  a.update(state(.1, 1)); a.update(state(.2, 1)); a.update(state(.4, 2));
  a.update(state(.7, 3, { hoofSettling: true }));
  for (let i = 0; i < 20; i++) a.update(state(.7, 3, { hoofSettling: true }));
  assert.deepEqual(calls(a).map(x => x.index), [14, 14, 14]);
});

check('continue acknowledgement sounds once without inventing a response count', () => {
  const a = harness(); a.update(state(0)); a.update(state(.1, 0, { hoofSettling: true }));
  frames(a, .1, .8, 0, { hoofSettling: true });
  assert.deepEqual(calls(a).map(x => x.index), [14]);
});

check('settling silences further calls, including a beat crossed on the last response', () => {
  const a = harness(); a.update(state(.3, 2)); a.update(state(.5, 3, { hoofSettling: true }));
  frames(a, .6, 1.8, 3, { hoofSettling: true });
  assert.deepEqual(calls(a).map(x => x.index), [14]);
});

check('mute consumes clock and responses; unmute never catches them up', () => {
  const a = harness(); a.update(state()); a.setMuted(true); frames(a, .01, 1.5, 1);
  assert.equal(calls(a).length, 0); a.setMuted(false); a.update(state(1.5, 1)); a.update(state(1.6, 1));
  assert.equal(calls(a).length, 0); a.update(state(1.7, 2));
  assert.deepEqual(calls(a).map(x => x.index), [14]);
});

check('pause and resume suppress previous calls while preserving next fresh response', () => {
  const a = harness(); a.update(state(.3)); a.setPaused(true); a.update(state(.5, 1, { paused: true }));
  a.setPaused(false); a.update(state(.5, 1)); a.update(state(.6, 2));
  assert.deepEqual(calls(a).map(x => x.index), [14]);
});

check('raw paused state also suppresses cues if UI pause notification is delayed', () => {
  const a = harness(); a.update(state(.3)); a.update(state(.5, 1, { paused: true }));
  a.update(state(.6, 1)); assert.equal(calls(a).length, 0);
});

check('first entry, clock jumps and skipped multiple responses do not catch up', () => {
  const a = harness(); a.update(state(12, 2)); assert.equal(calls(a).length, 0);
  a.update(state(30, 3)); assert.equal(calls(a).length, 0);
  a.update(state(30.1, 6)); assert.equal(calls(a).length, 0);
});

check('rewinding the waiting clock starts a fresh exchange without replaying the old one', () => {
  const a = harness(); a.update(state(5, 2)); a.update(state(0, 0));
  a.update(state(.5)); a.update(state(.6, 1));
  assert.deepEqual(calls(a).map(x => x.index), [12, 14]);
});

check('seeking to another chapter or replaying resets the waiting-scene cursor', () => {
  const a = harness(); a.update(state(.3)); a.update(state(.5));
  a.update({ time: 240, waiting: 'wake' }); a.update({ time: 0, waiting: null });
  a.update(state(0)); a.update(state(.5));
  assert.deepEqual(calls(a).map(x => x.index), [12, 12]);
});

check('unavailable or suspended sound consumes calls without later playback', () => {
  const a = harness(); a.context.state = 'suspended'; a.update(state()); a.update(state(.5, 1));
  a.context.state = 'running'; a.update(state(.6, 1)); assert.equal(calls(a).length, 0);
  a.update(state(.7, 2)); assert.deepEqual(calls(a).map(x => x.index), [14]);
});

check('failed cue or interrupted mixer cannot throw through animation update', () => {
  const a = harness(); a._cue = () => { throw new Error('interrupted source'); };
  a._mix = () => { throw new Error('interrupted AudioParam'); };
  assert.doesNotThrow(() => { a.update(state()); a.update(state(.5, 1)); a.setMuted(true); a.setPaused(true); });
});

check('unrelated scenes, ended and disposed audio do not emit interaction cues', () => {
  const a = harness(); a.update(state()); a.update(state(.5, 1, { waiting: 'wake' }));
  a.update(state(.6, 1)); a.update(state(.7, 2, { ended: true }));
  a._disposed = true; a.update(state(.8, 3)); assert.equal(calls(a).length, 0);
});

const param = () => ({ value: 0, cancelAndHoldAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
const node = () => ({ gain: param(), connect(other) { return other; }, disconnect() {}, start() {}, stop() {} });
const context = () => ({
  state: 'running', sampleRate: 8000, currentTime: 0, buffers: [], sources: [], gains: [],
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    const buffer = { duration: length / rate, getChannelData: channel => data[channel] };
    this.buffers.push(buffer); return buffer;
  },
  createBufferSource() { const n = node(); this.sources.push(n); return n; },
  createGain() { const n = node(); this.gains.push(n); return n; },
});
const materialHarness = (Class = StoryAudio) => {
  const a = new Class(); a.context = context(); a._route = () => {}; return a;
};
const digest = buffer => createHash('sha256').update(Buffer.from(buffer.getChannelData(0).buffer)).digest('hex');

check('repeated hoof/answer cues reuse buffers while each playback owns a fresh source', () => {
  const a = materialHarness();
  for (let n = 0; n < 8; n++) for (const [kind, index] of [['wood', 12], ['wood', 13], ['water', 14]]) {
    a._cue({ kind, pan: 0, level: .58 }, index);
  }
  assert.equal(a.context.buffers.length, 3); assert.equal(a.context.sources.length, 24);
  assert.equal(a.context.sources[0].buffer, a.context.sources[3].buffer);
  assert.equal(a.context.gains[0].gain.value, .2 * .58);
});

check('original ten cue waveforms and gains remain identical to prior scene materials', () => {
  const a = materialHarness(), prior = materialHarness(PriorAudio);
  const kinds = ['water', 'water', 'water', 'water', 'wood', 'wood', 'wood', 'air', 'snow', 'wake'];
  kinds.forEach((kind, index) => {
    a._cue({ kind, pan: 0 }, index); prior._cue({ kind, pan: 0 }, index);
    assert.equal(digest(a.context.sources.at(-1).buffer), digest(prior.context.sources.at(-1).buffer));
    assert.equal(a.context.gains.at(-1).gain.value, prior.context.gains.at(-1).gain.value);
  });
});

check('all new procedural material samples are finite and retain conservative gain', () => {
  const a = materialHarness();
  for (const [kind, index] of [['wood', 12], ['wood', 13], ['water', 14]]) {
    a._cue({ kind, pan: 0, level: .58 }, index);
    assert.ok(a.context.sources.at(-1).buffer.getChannelData(0).every(Number.isFinite));
    assert.ok(a.context.gains.at(-1).gain.value <= .116);
  }
});

check('existing full-story timeline cues still fire once at their original global times', () => {
  const a = harness();
  for (let t = 0; t < 298; t += .05) a.update({ time: t, waiting: null });
  a.update({ time: 298, ended: true });
  assert.deepEqual(a.played.map(x => x.index).sort((x, y) => x - y), Array.from({ length: 12 }, (_, i) => i));
});

console.log(`\n${passed} audio checks passed. Mock and sample validation only; no manual listening or loudness measurement.`);
