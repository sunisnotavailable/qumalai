import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { echoAt } from '../../dist/pasture-cloud/hoof-exchange.js';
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
const state = (clock = 0, taps = [], overrides = {}) => ({
  time: 130, mode:'interactive', waiting:'hoof', hoofClock:clock, hoofTaps:taps, paused:false,...overrides,
});
const frames = (a, from, to, taps=[], overrides={}) => {
  for(let i=from;i<to;i+=.05) a.update(state(i,taps,overrides));
  a.update(state(to,taps,overrides));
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

check('one greeting at the end of the approach, then silence until the child taps', () => {
  const a=harness();
  for(let time=127;time<130;time+=.05) a.update(state(0,[],{time,waiting:null}));
  frames(a,0,9);assert.deepEqual(calls(a).map(x=>x.index),[12,13]);
});

check('each water tap and each echoed hoof sounds once on its own frame, with the original spacing', () => {
  for(const gaps of [[],[.21],[1.13],[.24,.83]]){
    const a=harness(),taps=[.1]; a.update(state());
    for(const gap of gaps)taps.push(taps.at(-1)+gap);
    const heard=[];
    for(let frame=0;frame<=600;frame++){
      const t=frame/100, before=calls(a).length;
      a.update(state(t,taps.filter(v=>v<=t)));
      for(const hit of calls(a).slice(before))heard.push({t,index:hit.index});
      a.update(state(t,taps.filter(v=>v<=t)));assert.equal(calls(a).length,heard.length);
    }
    assert.deepEqual(heard.map(b=>b.index),[...taps.map(()=>14),...taps.map((_,i)=>12+i%2)]);
    taps.forEach((at,i)=>assert.ok(Math.abs(heard[taps.length+i].t-echoAt(taps,i))<.011));
  }
});

check('mute, pause and a suspended context never replay consumed taps or hoofbeats', () => {
  for(const setting of ['muted','paused','suspended']){
    const a=harness();a.update(state());
    if(setting==='muted')a.setMuted(true);if(setting==='paused')a.setPaused(true);if(setting==='suspended')a.context.state='suspended';
    frames(a,.1,1.8,[.1]);assert.equal(calls(a).length,0);
    a.setMuted(false);a.setPaused(false);a.context.state='running';frames(a,1.8,2.1,[.1]);
    assert.equal(calls(a).length,0);
  }
});
check('replay, seek and automatic viewing do not duplicate a past phrase', () => {
  const a=harness();
  for(let t=127;t<=136;t+=.04)a.update(state(0,[],{time:t,mode:'auto',waiting:null}));
  assert.deepEqual(calls(a).map(x=>x.index),[12,13,14,14,12,13]);
  a.update(state(0,[],{time:124}));a.update(state(0,[],{time:134,mode:'auto'}));
  assert.equal(calls(a).length,6);
});

check('failed cue or interrupted mixer cannot throw through animation update', () => {
  const a = harness(); a._cue = () => { throw new Error('interrupted source'); };
  a._mix = () => { throw new Error('interrupted AudioParam'); };
  assert.doesNotThrow(() => { a.update(state()); a.update(state(.5, [.5])); a.setMuted(true); a.setPaused(true); });
});

check('unrelated scenes, ended and disposed audio do not emit interaction cues', () => {
  const a = harness(); a.update(state()); a.update(state(.5, [.5], { waiting: 'wake' }));
  a.update(state(.6, [.5])); a.update(state(.7, [.5,.7], { ended: true }));
  a._disposed = true; a.update(state(.8, [.5,.7,.8])); assert.equal(calls(a).length, 0);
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
