// Original procedural ambience for the complete desktop story.
// No media requests, microphone access, narration or licensed recordings.
import { HOOF_CLOSE_START } from './culture-timeline.js';

const FIELD_HOOF_ECHOES = [
  { seconds: 1.75, level: .78, pan: -.24 },
  { seconds: 2.48, level: .65, pan: -.10 },
  { seconds: 7.30, level: .38, pan: .18 },
];
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const finite = (v, fallback) => Number.isFinite(v) ? v : fallback;
const smoothstep = v => { const x = clamp(v); return x * x * (3 - 2 * x); };
const OPENING_SECONDS = 80;
// Keep the original material indices: shifting time must not reseed old voices.
const PASTURE_CUES = [
  { at: 0.75, kind: 'water', pan: -0.25 },
  { at: 2.4, kind: 'water', pan: -0.16 },
  { at: 4.6, kind: 'water', pan: -0.05 },
  { at: 6.9, kind: 'water', pan: 0.08 },
  { at: 26.25, kind: 'wood', pan: 0.45 },
  { at: 27.55, kind: 'wood', pan: 0.38 },
  { at: 29.05, kind: 'wood', pan: 0.3 },
  { at: 49.6, kind: 'air', pan: 0.12 },
  { at: 106, kind: 'snow', pan: -0.05 },
  { at: 160.65, kind: 'wake', pan: 0.02 },
];
const CUES = [
  ...PASTURE_CUES.map((cue, index) => ({ ...cue, at: cue.at + OPENING_SECONDS, material: index })),
  { at: 32.65, kind: 'flow', pan: -0.12, material: 10 },
  { at: 52.8, kind: 'flow', pan: 0.08, material: 11 },
];

function random(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

/**
 * Call unlock() directly from the user's Start/Resume gesture.
 * update({ time: globalSeconds, nourish: 0..1, gather: 0..1, explore: 0..1,
 *          lift: 0..1, fall: 0..1, wake: 0..1, dragging, waiting, ended }).
 * Opening is 0..80 s; previous 0..218 s pasture/finale now occupies 80..298 s.
 * Methods remain safe when Web Audio is unavailable or the context is interrupted.
 */
export class StoryAudio {
  constructor() {
    this.muted = false;
    this.paused = false;
    this.available = null;
    this.context = null;
    this._disposed = false;
    this._ready = false;
    this._unlocking = null;
    this._lastTime = null;
    this._lastStoryTime = null;
    this._seen = new Set();
    this._voices = new Set();
    this._loops = [];
    this._nodes = [];
    this._targets = new WeakMap();
    this._masterTarget = -1;
    this._skipNextCues = false;
    this._hoofTracker = null;
    this._cueBuffers = new Map();
    this._state = { time: 0, nourish: 0, gather: 0, explore: 0.5, lift: 0, fall: 0, wake: 0, dragging: false, waiting: false, ended: false };
  }

  async unlock() {
    if (this._disposed || this.available === false) return false;
    if (this._unlocking) return this._unlocking;
    this._unlocking = this._unlock();
    try { return await this._unlocking; }
    finally { this._unlocking = null; }
  }

  async _unlock() {
    try {
      if (!this.context) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) { this.available = false; return false; }
        this.context = new Audio({ latencyHint: 'interactive' });
        this._build();
      }
      if (this.context.state !== 'running') await this.context.resume();
      if (this._disposed) return false;
      this.available = true;
      this._safeMix();
      return this.context.state === 'running';
    } catch {
      // The story remains playable without sound. A blocked resume may be retried.
      if (this.context && !this._ready) {
        try { await this.context.close(); } catch { /* already unavailable */ }
        this.context = null;
        this.available = false;
      }
      return false;
    }
  }

  setMuted(value) {
    const muted = Boolean(value);
    if (muted === this.muted) return;
    this.muted = muted;
    this._skipNextCues = true;
    if (muted) this._stopVoices();
    this._safeMix();
  }

  setPaused(value) {
    const paused = Boolean(value);
    if (paused === this.paused) return;
    this.paused = paused;
    this._skipNextCues = true;
    if (paused) this._stopVoices();
    this._safeMix();
  }

  update(state = {}) {
    if (this._disposed) return;
    const time = Math.max(0, finite(state.time, this._state.time));
    const previous = this._lastTime;
    const rewind = previous !== null && time < previous - 0.12;
    const jump = previous !== null && time - previous > 0.8;
    this._state = {
      time,
      nourish: clamp(finite(state.nourish, this._state.nourish)),
      gather: clamp(finite(state.gather, this._state.gather)),
      explore: clamp(finite(state.explore, this._state.explore)),
      lift: clamp(finite(state.lift, this._state.lift)),
      fall: clamp(finite(state.fall, this._state.fall)),
      wake: clamp(finite(state.wake, this._state.wake)),
      dragging: Boolean(state.dragging),
      waiting: Boolean(state.waiting),
      ended: Boolean(state.ended),
    };
    if (rewind) { this._seen.clear(); this._stopVoices(); }
    // Consume crossed cues even while silent: resume/unmute never catches up old hits.
    for (let i = 0; i < CUES.length; i++) {
      const cue = CUES[i];
      if (cue.at > time || this._seen.has(i)) continue;
      this._seen.add(i);
      const crossed = previous !== null && previous < cue.at;
      if (crossed && !rewind && !jump && !this._skipNextCues && this._canPlay()) {
        try { this._cue(cue, cue.material); } catch { /* an unavailable cue cannot stop the story */ }
      }
    }
    // The base clock holds still inside the inserted pastoral close-ups.
    // Use the running story clock to lead the grass and leave one distant echo.
    const now = state.storyTime;
    const last = this._lastStoryTime;
    if (Number.isFinite(now) && Number.isFinite(last) && now > last && now - last < .8
      && !this._skipNextCues && !state.paused && this._canPlay()) {
      for (const echo of FIELD_HOOF_ECHOES) {
        const beat = HOOF_CLOSE_START + echo.seconds;
        if (last < beat && beat <= now) {
          try { this._cue({kind:'wood', level:echo.level, pan:echo.pan}, 12); }
          catch { /* The visual gust also cues this beat. */ }
        }
      }
    }
    this._lastStoryTime = now;
    this._updateHoof(state, { rewind, jump, previous });
    this._lastTime = time;
    this._skipNextCues = false;
    this._safeMix();
  }

  _updateHoof(state, { rewind, jump, previous }) {
    const active = state.waiting === 'hoof';
    const clock = Math.max(0, finite(state.hoofClock, 0));
    const responses = Math.max(0, Math.floor(finite(state.hoofResponses, 0)));
    const settling = Boolean(state.hoofSettling);
    const prior = this._hoofTracker;
    // Always consume the visual clock, including silent frames. Re-entering a
    // chapter, resuming or unlocking audio cannot replay an accumulated pattern.
    this._hoofTracker = { active, clock, responses, settling };
    if (!active || !prior?.active || previous === null || rewind || jump
      || clock < prior.clock || clock - prior.clock > 0.8 || responses < prior.responses
      || this._skipNextCues || Boolean(state.paused) || !this._canPlay()) return;

    const answer = responses === prior.responses + 1
      || (settling && !prior.settling && responses === prior.responses);
    if (answer) {
      try { this._cue({ kind: 'water', pan: -0.13, level: 0.58 }, 14); }
      catch { /* a sound cannot interrupt the scene's response */ }
    }
    if (settling) return;
    // These offsets match the two hoof pulses in the painted horse. The pauses
    // between pairs leave space for an answer; there is no timing score.
    const cycle = 4.6;
    for (const [index, offset] of [[0, 0.5], [1, 1.35]]) {
      const beat = Math.floor((clock - offset) / cycle) * cycle + offset;
      if (beat >= 0 && beat > prior.clock && beat <= clock) {
        try { this._cue({ kind: 'wood', pan: 0.25, level: 0.58 }, 12 + index); }
        catch { /* keep the visual call available without sound */ }
      }
    }
  }

  _canPlay() {
    return this._ready && !this._disposed && !this.muted && !this.paused && !this._state.ended && this.context?.state === 'running';
  }

  _build() {
    const c = this.context;
    const make = (kind, settings = {}) => {
      const node = c[kind]();
      for (const [key, value] of Object.entries(settings)) {
        if (node[key] && typeof node[key].value === 'number') node[key].value = value;
        else node[key] = value;
      }
      this._nodes.push(node);
      return node;
    };
    this._sum = make('createGain');
    this._dry = make('createGain', { gain: 0.88 });
    this._room = make('createConvolver');
    const roomReturn = make('createGain', { gain: 0.25 });
    this._room.buffer = this._impulse();
    this._dry.connect(this._sum);
    this._room.connect(roomReturn).connect(this._sum);
    const lowpass = make('createBiquadFilter', { type: 'lowpass', frequency: 2700, Q: 0.5 });
    const dc = make('createBiquadFilter', { type: 'highpass', frequency: 45, Q: 0.5 });
    const ceiling = make('createWaveShaper');
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) curve[i] = 0.96 * Math.tanh(1.25 * (i / 1024 - 1));
    ceiling.curve = curve;
    this._master = make('createGain', { gain: 0 });
    this._sum.connect(dc).connect(lowpass).connect(ceiling).connect(this._master).connect(c.destination);
    this._water = this._ambient(0x57415445, 190, 1800, -0.15, 0.14);
    this._wind = this._ambient(0x57494e44, 75, 760, 0.08, 0.3);
    this._ready = true;
  }

  _impulse() {
    const c = this.context, buffer = c.createBuffer(2, Math.ceil(c.sampleRate * 0.85), c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const rng = random(0x726f6f6d + channel * 12345), samples = buffer.getChannelData(channel);
      let low = 0;
      for (let i = 0; i < samples.length; i++) {
        const t = i / c.sampleRate;
        low += 0.18 * ((rng() * 2 - 1) - low);
        samples[i] = t < 0.014 ? 0 : low * Math.exp(-t * 8.5);
      }
    }
    return buffer;
  }

  _noise(seed) {
    const c = this.context, buffer = c.createBuffer(2, Math.ceil(c.sampleRate * 9.5), c.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const rng = random(seed + channel * 15731), samples = buffer.getChannelData(channel);
      let slow = 0, medium = 0;
      for (let i = 0; i < samples.length; i++) {
        const white = rng() * 2 - 1;
        slow = 0.988 * slow + 0.012 * white;
        medium = 0.82 * medium + 0.18 * white;
        samples[i] = clamp(slow * 3.4 + medium * 0.85 + white * 0.07, -0.85, 0.85);
      }
      // Match loop endpoints smoothly without a recurring silent gap.
      const edge = Math.floor(c.sampleRate * 0.1), end = samples.length - edge;
      for (let i = 0; i < edge; i++) {
        const mix = smoothstep(i / edge);
        samples[end + i] = samples[end + i] * (1 - mix) + samples[i] * mix;
      }
    }
    return buffer;
  }

  _route(input, pan, send, nodes) {
    const c = this.context;
    const panner = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    if (panner.pan) panner.pan.value = pan;
    const roomSend = c.createGain(); roomSend.gain.value = send;
    input.connect(panner); panner.connect(this._dry);
    panner.connect(roomSend).connect(this._room);
    nodes.push(panner, roomSend);
    return panner;
  }

  _ambient(seed, high, low, pan, send) {
    const c = this.context, source = c.createBufferSource();
    source.buffer = this._noise(seed); source.loop = true;
    source.loopStart = 0.1; source.loopEnd = source.buffer.duration;
    const highpass = c.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = high; highpass.Q.value = 0.45;
    const lowpass = c.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = low; lowpass.Q.value = 0.45;
    const gain = c.createGain(); gain.gain.value = 0;
    const nodes = [source, highpass, lowpass, gain];
    source.connect(highpass).connect(lowpass).connect(gain);
    const panner = this._route(gain, pan, send, nodes);
    this._nodes.push(...nodes); this._loops.push(source);
    source.start(0, 0.1);
    return { gain: gain.gain, pan: panner.pan, cutoff: lowpass.frequency };
  }

  _smooth(param, target, tau = 0.2) {
    if (!param || !this.context) return;
    if (Math.abs((this._targets.get(param) ?? Infinity) - target) < 0.001) return;
    const now = this.context.currentTime;
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else { const value = param.value; param.cancelScheduledValues(now); param.setValueAtTime(value, now); }
    param.setTargetAtTime(target, now, tau);
    this._targets.set(param, target);
  }

  _safeMix() {
    try { this._mix(); }
    catch { /* an interrupted audio graph must never stop animation frames */ }
  }

  _mix() {
    if (!this._ready || !this._master || this._disposed || this.context.state === 'closed') return;
    // Legacy mix stays in its original local clock, entirely inside this module.
    const s = { ...this._state, time: this._state.time - OPENING_SECONDS }, now = this.context.currentTime;
    const lift = Math.max(smoothstep((s.time - 28) / 14), s.lift * 0.7);
    const breath = 0.96 + 0.04 * Math.sin(now * 0.43);
    const gesture = s.dragging ? 1 + s.lift * 0.12 : 1;
    let water = (0.44 * (1 - lift) + 0.012 * lift) * breath;
    let wind = (0.1 + 0.36 * lift) * breath * gesture;
    let cutoff = 760 + lift * 400 + (s.dragging ? 100 : 0);
    let waterPan = (s.explore - 0.5) * 0.6;
    let windPan = (s.explore - 0.5) * 0.16;
    // Preserve the existing 0..68 s mix exactly. The same wind thins into snow.
    if (s.time > 68) {
      const mountain = smoothstep((s.time - 68) / 10);
      const greeting = smoothstep((s.time - 78) / 10);
      const crystal = smoothstep((s.time - 88) / 8);
      const fusion = smoothstep((s.time - 106) / 14);
      const rest = smoothstep((s.time - 120) / 8);
      const fall = s.fall * smoothstep((s.time - 94) / 2) * (1 - smoothstep((s.time - 104) / 2));
      const body = 0.46 - 0.12 * mountain - 0.10 * greeting - 0.04 * crystal;
      water *= 1 - mountain;
      wind = (body + 0.025 * fall) * (1 - 0.86 * fusion) * (1 - rest) * breath;
      cutoff = 1160 - 260 * mountain - 140 * greeting - 120 * crystal + 80 * fall - 180 * fusion;
      windPan *= 1 - 0.7 * mountain;
    }
    // Continue from the silent mountain into a later spring, without changing 0..128 s.
    if (s.time > 128) {
      const years = smoothstep((s.time - 128) / 10);
      const spring = smoothstep((s.time - 144) / 10);
      const wake = s.time >= 160 ? Math.max(clamp((s.time - 160) / 6), s.wake) : 0;
      const waking = smoothstep(wake);
      const contact = s.time >= 160 && s.time <= 166 ? Math.sin(Math.PI * wake) ** 2 : 0;
      const onward = smoothstep((s.time - 166) / 10);
      const turning = smoothstep((s.time - 176) / 4) * (1 - smoothstep((s.time - 180) / 4));
      const nextSpring = smoothstep((s.time - 184) / 8);
      const clouds = smoothstep((s.time - 192) / 3) * (1 - smoothstep((s.time - 198) / 4));
      const rain = smoothstep((s.time - 197) / 3) * (1 - smoothstep((s.time - 202) / 4));
      const finish = 1 - smoothstep((s.time - 210) / 8);
      const waterBody = 0.22 * spring + 0.08 * waking + 0.045 * contact + 0.04 * onward + 0.03 * nextSpring;
      water = waterBody * (1 - 0.5 * turning) * (1 - 0.5 * clouds) * finish * breath;
      wind = (0.045 * years * (1 - 0.45 * spring) + 0.04 * turning + 0.09 * clouds + 0.04 * rain) * finish * breath;
      cutoff = 460 + 320 * spring + 200 * clouds + 250 * rain;
      windPan = (s.explore - 0.5) * 0.08 * spring;
    }
    if (s.time < 0) {
      const t = this._state.time;
      const cloudToDew = smoothstep(t / 12);
      const dawn = smoothstep((t - 12) / 20);
      // Gesture feedback stays in its own moment; stale values cannot leak on replay.
      const nourish = t < 32 ? 0 : t >= 40 ? 1 : Math.max(clamp((t - 32) / 8), s.nourish);
      const growth = smoothstep((t - 40) / 12);
      const gather = t < 52 ? 0 : t >= 64 ? 1 : Math.max(clamp((t - 52) / 12), s.gather);
      const joining = smoothstep((t - 64) / 16);
      const nourishBody = smoothstep(nourish), gatherBody = smoothstep(gather);
      const touch = t >= 32 && t < 40 ? Math.sin(Math.PI * nourish) ** 2 : 0;
      const meeting = t >= 52 && t < 64 ? Math.sin(Math.PI * gather) ** 2 : 0;
      water = (0.035 + 0.055 * cloudToDew + 0.055 * dawn + 0.05 * nourishBody
        + 0.025 * growth + 0.10 * gatherBody + 0.12 * joining + 0.035 * touch + 0.025 * meeting) * breath;
      wind = (0.13 - 0.065 * cloudToDew - 0.018 * dawn + 0.003 * growth + 0.05 * joining) * breath;
      cutoff = 640 + 120 * cloudToDew - 50 * dawn + 50 * joining;
      waterPan = -0.12 * (1 - joining) + (s.explore - 0.5) * 0.6 * joining;
      windPan = (s.explore - 0.5) * 0.16 * joining;
      // At 80 s these targets meet the untouched pasture water/wind mix.
    }
    this._smooth(this._water.gain, water);
    this._smooth(this._wind.gain, wind);
    this._smooth(this._water.pan, waterPan);
    this._smooth(this._wind.pan, windPan);
    this._smooth(this._wind.cutoff, cutoff, 0.3);
    const target = this._canPlay() ? 0.24 : 0;
    if (target !== this._masterTarget) {
      const p = this._master.gain;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
      else { const value = p.value; p.cancelScheduledValues(now); p.setValueAtTime(value, now); }
      // Pause/mute cuts in 45 ms; story ending gets a longer quiet release.
      p.linearRampToValueAtTime(target, now + (target ? 0.18 : s.ended ? 0.55 : 0.045));
      this._masterTarget = target;
    }
  }

  _cueBuffer(kind, index) {
    const key = `${kind}:${index}`;
    if (this._cueBuffers.has(key)) return this._cueBuffers.get(key);
    const c = this.context;
    const duration = kind === 'flow' ? 2.1 : kind === 'wake' ? 2.4 : kind === 'snow' ? 1.8 : kind === 'air' ? 3.6 : kind === 'water' ? 0.58 : 0.3;
    const buffer = c.createBuffer(1, Math.ceil(duration * c.sampleRate), c.sampleRate);
    const samples = buffer.getChannelData(0), rng = random(0x637565 + index * 9137);
    let filtered = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / c.sampleRate, x = t / duration;
      filtered += (kind === 'wood' ? 0.15 : 0.08) * ((rng() * 2 - 1) - filtered);
      if (kind === 'water') {
        const envelope = Math.sin(Math.PI * x) ** 1.1 * Math.exp(-2.4 * x);
        const phase = 2 * Math.PI * (325 * t + 80 * t * t);
        samples[i] = envelope * (filtered * 1.5 + Math.sin(phase) * 0.17 + Math.sin(phase * 1.63) * 0.06);
      } else if (kind === 'wood') {
        const envelope = Math.min(1, t / 0.008) * Math.exp(-t * 20) * (1 - smoothstep((x - 0.7) / 0.3));
        samples[i] = envelope * (0.38 * Math.sin(2 * Math.PI * (142 * t - 38 * t * t)) + 0.14 * Math.sin(2 * Math.PI * 231 * t) + 0.9 * filtered);
      } else if (kind === 'snow') {
        // A matte, soft contact within the wind, with no bell-like upper partials.
        const envelope = smoothstep(t / 0.26) * (1 - smoothstep((t - 0.35) / (duration - 0.35)));
        const body = Math.sin(2 * Math.PI * (168 * t - 4 * t * t)) * Math.exp(-t * 2.5);
        samples[i] = envelope * (filtered * 1.25 + body * 0.13);
      } else if (kind === 'flow') {
        // A low, breath-like water response; no pitched strike or success chime.
        const envelope = smoothstep(t / 0.32) * (1 - smoothstep((t - 0.5) / (duration - 0.5)));
        const body = Math.sin(2 * Math.PI * (184 * t + 3 * t * t)) * Math.exp(-t * 2.4);
        samples[i] = envelope * (filtered * 1.45 + body * 0.055);
      } else if (kind === 'wake') {
        // Soft water opening around the new life, never a success chime or reward chord.
        const envelope = smoothstep(t / 0.38) * (1 - smoothstep((t - 0.55) / (duration - 0.55)));
        const body = Math.sin(2 * Math.PI * (232 * t + 9 * t * t)) * Math.exp(-t * 1.8);
        samples[i] = envelope * (filtered * 1.55 + body * 0.09);
      } else {
        const envelope = Math.sin(Math.PI * x) ** 1.8;
        const harmony = [196, 246.94, 293.66].reduce((sum, f, j) => sum + Math.sin(2 * Math.PI * f * t + Math.sin(t * (0.7 + j * 0.12)) * 0.12) / 3, 0);
        samples[i] = envelope * (filtered * 1.1 + harmony * 0.32);
      }
    }
    this._cueBuffers.set(key, buffer);
    return buffer;
  }

  _cue(cue, index) {
    const c = this.context, kind = cue.kind;
    const buffer = this._cueBuffer(kind, index);
    const source = c.createBufferSource(); source.buffer = buffer;
    const gain = c.createGain();
    gain.gain.value = (kind === 'flow' ? 0.11 : kind === 'wake' ? 0.13 : kind === 'snow' ? 0.14 : kind === 'wood' ? 0.2 : kind === 'air' ? 0.12 : 0.2)
      * clamp(finite(cue.level, 1));
    const nodes = [source, gain]; source.connect(gain);
    this._route(gain, cue.pan, kind === 'snow' ? 0.18 : kind === 'wood' ? 0.55 : kind === 'air' ? 0.42 : 0.2, nodes);
    const voice = { source, gain, nodes };
    this._voices.add(voice);
    source.onended = () => {
      for (const node of nodes) { try { node.disconnect(); } catch { /* disconnected */ } }
      this._voices.delete(voice);
    };
    source.start();
  }

  _stopVoices() {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const voice of this._voices) {
      try {
        const p = voice.gain.gain;
        if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
        else { const value = p.value; p.cancelScheduledValues(now); p.setValueAtTime(value, now); }
        p.linearRampToValueAtTime(0, now + 0.04);
        voice.source.stop(now + 0.05);
      } catch { /* already stopped */ }
    }
  }

  dispose() {
    if (this._disposed) return;
    this._stopVoices();
    this._disposed = true;
    this._cueBuffers.clear();
    this._hoofTracker = null;
    if (!this.context) return;
    const c = this.context, now = c.currentTime;
    try {
      this._master?.gain.cancelScheduledValues(now);
      this._master?.gain.setTargetAtTime(0, now, 0.012);
      for (const source of this._loops) { try { source.stop(now + 0.05); } catch { /* stopped */ } }
    } catch { /* context already closed */ }
    globalThis.setTimeout(() => {
      for (const node of this._nodes) { try { node.disconnect(); } catch { /* disconnected */ } }
      for (const voice of this._voices) for (const node of voice.nodes) { try { node.disconnect(); } catch { /* disconnected */ } }
      this._voices.clear(); this._nodes.length = 0; this._loops.length = 0;
      try { const closing = c.close(); closing?.catch?.(() => {}); } catch { /* unsupported */ }
    }, 70);
  }
}
