/**
 * Time and input for the desktop story prototype. Times describe this prototype,
 * not the final film's duration. Snow uses world-space pointer coordinates;
 * tap tolerances for gathering use CSS pixels.
 * No timers: pausing or withholding tick() freezes every pending transition.
 */
import { lensStart, spotAt, DISCOVERY_TIME, FINAL_DETAIL_TIME, subjectCount } from './pasture-lens.js';
import { CLOUD_OPENS, echoAt, LANDING_HOLD, MAX_TAPS, phraseClosesAt } from './hoof-exchange.js';
import { toStoryTime } from './culture-timeline.js';
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = n => (1 - Math.cos(Math.PI * clamp(n))) / 2;
export const OPENING_DURATION = 80;
export const TIMELINE = Object.freeze(Object.fromEntries(Object.entries({
  NOURISH: 32, NOURISHED: 40, GATHER: 52, GATHERED: 64, STORY: OPENING_DURATION,
  PASTURE: 98, WIND: 110, SKY: 118, HOOF: 130, SNOW: 176, LAND: 186,
  WAKE: 240, AWAKE: 246, END: 298,
}).map(([key, time]) => [key, toStoryTime(time)])));
const { NOURISH, NOURISHED, GATHER, GATHERED, PASTURE, WIND, SKY, HOOF, SNOW, LAND, WAKE, AWAKE, END } = TIMELINE;
const GATES = [
  ['nourish', NOURISH], ['gather', GATHER], ['pasture', PASTURE],
  ['hoof', HOOF], ['snow', SNOW], ['wake', WAKE],
];
// These are the story intervals each action hands back to playback.
const MOTIONS = {
  nourish: { field: 'nourish', start: NOURISH, end: NOURISHED },
  gather: { field: 'gather', start: GATHER, end: GATHERED },
  wind: { field: 'lift', start: WIND, end: SKY },
  snow: { field: 'fall', start: SNOW, end: LAND },
  wake: { field: 'wake', start: WAKE, end: AWAKE },
};
const EPS = 1e-8;

export class Journey {
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.state = {
      time: 0, started: false, paused: false, mode: 'interactive',
      explore: 0.35, nourish: 0, gather: 0, lift: 0, fall: 0, wake: 0,
      dragging: false, waiting: null, ended: false, pastureIdle: 0, lens: lensStart(),
      waterPath: [], pathDraft: [],
      hoofTaps: [], hoofTapPositions: [], hoofResponses: 0, hoofClock: 0, hoofSettling: false,
      wakeWarmth: 0, wakeHolding: false, snowHand: null,
    };
    this._clear();
  }

  _clear() {
    this._passed = new Set();
    this._drag = null;
    this._transition = null;
    this._pathDrawing = false;
  }

  _emit(type, detail = {}) {
    const { time, waiting, mode, explore, nourish, gather, lift, fall, wake } = this.state;
    this.onEvent(type, { time, waiting, mode, explore, nourish, gather, lift, fall, wake, ...detail });
  }

  reset() {
    const mode = this.state.mode;
    this._clear();
    Object.assign(this.state, {
      time: 0, started: false, paused: false, mode,
      explore: 0.35, nourish: 0, gather: 0, lift: 0, fall: 0, wake: 0,
      dragging: false, waiting: null, ended: false, pastureIdle: 0, lens: lensStart(),
      waterPath: [], pathDraft: [],
      hoofTaps: [], hoofTapPositions: [], hoofResponses: 0, hoofClock: 0, hoofSettling: false,
      wakeWarmth: 0, wakeHolding: false, snowHand: null,
    });
    return this.state;
  }

  start(mode = this.state.mode) {
    this.reset();
    this.state.mode = mode === 'auto' ? 'auto' : 'interactive';
    this.state.started = true;
    this._emit('start');
    return this.state;
  }

  togglePause() {
    if (!this.state.started || this.state.ended) return this.state.paused;
    if (!this.state.paused && this.state.dragging) this.cancelDrag();
    this.state.paused = !this.state.paused;
    this._emit(this.state.paused ? 'pause' : 'resume');
    return this.state.paused;
  }

  setMode(mode) {
    const next = mode === 'auto' ? 'auto' : 'interactive';
    if (next === this.state.mode) return;
    this.state.mode = next;
    if (next === 'auto' && this.state.waiting) {
      // Preserve the current pose when automatic viewing takes over a gesture.
      const from = this.state.waiting;
      if (from === 'snow' && this.state.snowHand) {
        this._releaseSnow();
        return;
      }
      if (this._pathDrawing) this._commitPath();
      this._pathDrawing = false;
      this.state.pathDraft = [];
      this.state.wakeHolding = false;
      this.state.hoofSettling = false;
      this._drag = null;
      this.state.dragging = false;
      this._transition = null;
      this._passed.add(from);
      this.state.waiting = null;
      this._emit('advance', { from, reason: 'auto' });
    }
  }

  tick(dt) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || !Number.isFinite(dt) || dt <= 0) return s;
    let remaining = dt;
    if (s.waiting === 'pasture') {
      s.pastureIdle += dt;
      const lens=s.lens;
      if (lens.target) {
        const previousDwell=lens.dwell;
        lens.dwell = Math.min(4,lens.dwell+dt);
        if (lens.dwell >= DISCOVERY_TIME && !lens.found.some(spot=>spot.id===lens.target.id)) {
          lens.found.push(lens.target);
          this._emit('pasture-discovery',{subject:lens.target.id,count:lens.found.length});
        }
        if (lens.found.length===subjectCount && lens.dwell>=FINAL_DETAIL_TIME) {
          remaining -= Math.max(0,FINAL_DETAIL_TIME-previousDwell);
          lens.dwell = FINAL_DETAIL_TIME;
          this._advance('pasture','all-found');
        }
      }
    }

    // Interaction time is distinct from story time: a held spring or a calling
    // horse keeps breathing without moving the playhead past its scene.
    if (s.waiting === 'hoof') {
      const taps = s.hoofTaps;
      const finish = taps.length ? echoAt(taps, taps.length - 1) + LANDING_HOLD : Infinity;
      const used = Math.min(remaining, finish - s.hoofClock);
      s.hoofClock += used;
      if (s.hoofClock >= phraseClosesAt(taps)) s.hoofSettling = true;
      if (s.hoofClock < finish - EPS) return s;
      remaining -= used;
      s.hoofSettling = false;
      this._advance('hoof', 'response');
    }
    if (s.waiting === 'wake' && s.wakeHolding) {
      const used = Math.min(remaining, (1 - s.wakeWarmth) * 1.5);
      s.wakeWarmth = clamp(s.wakeWarmth + used / 1.5);
      remaining -= used;
      if (s.wakeWarmth < 1 - EPS) return s;
      s.wakeWarmth = 1;
      s.wakeHolding = false;
      s.dragging = false;
      this._carry('wake');
    }

    if (this._transition) {
      const tr = this._transition;
      const used = Math.min(remaining, tr.duration - tr.elapsed);
      tr.elapsed += used;
      remaining -= used;
      const u = clamp(tr.elapsed / tr.duration);
      if (tr.kind === 'return-snow') {
        const remainingOffset = 1 - ease(u);
        s.snowHand = {x:tr.hand.x * remainingOffset, y:tr.hand.y * remainingOffset};
        if (u >= 1 - EPS) {
          s.snowHand = null;
          this._transition = null;
        }
        return s;
      }
      // The flake supplies its own curve through space. Keep its clock linear.
      const p = tr.gate === 'snow' ? u : ease(u);
      this._setProgress(tr.gate, tr.from + (tr.to - tr.from) * p);
      if (tr.elapsed < tr.duration - EPS) return s;
      this._setProgress(tr.gate, tr.to);
      this._transition = null;
      this._advance(tr.gate, 'gesture');
    }

    if (s.waiting || s.dragging || remaining <= EPS) return s;

    const proposedTime = s.time + remaining;
    const nextTime = proposedTime >= END - EPS ? END : proposedTime;
    if (s.mode === 'interactive') {
      for (const [name, at] of GATES) {
        if (!this._passed.has(name) && s.time <= at + EPS && nextTime >= at - EPS) {
          s.time = at;
          s.waiting = name;
          this._syncProgress();
          return s;
        }
      }
    }
    // An automatic pass does not create a gate behind the playhead if switched
    // back to interactive viewing later.
    for (const [name, at] of GATES) if (nextTime >= at) this._passed.add(name);
    s.time = nextTime;
    this._syncProgress();
    if (s.time >= END) {
      s.ended = true;
      s.waiting = null;
      s.dragging = false;
      this._emit('end');
    }
    return s;
  }

  _canInput(gate) {
    const s = this.state;
    return s.started && !s.paused && !s.ended && s.mode === 'interactive'
      && s.waiting === gate && this._transition?.kind !== 'carry';
  }

  beginWaterPath(x, y) {
    if (!this._canInput('nourish') || this.state.dragging
      || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    this._transition = null;
    this._pathDrawing = true;
    this.state.pathDraft = [];
    this.state.dragging = true;
    this.appendWaterPath(x, y);
    this._emit('water-path-start');
    return true;
  }

  appendWaterPath(x, y) {
    if (!this._pathDrawing || !this._canInput('nourish')
      || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const point = { x: clamp(x, 250, 1300), y: clamp(y, 350, 850) };
    let points = this.state.pathDraft;
    const last = points.at(-1);
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 2) return false;
    // Keep both ends while progressively thinning dense samples. Long pointer
    // gestures remain bounded without losing their final position.
    if (points.length >= 160) {
      points = points.filter((_, i) => i % 2 === 0 || i === points.length - 1);
      this.state.pathDraft = points;
    }
    points.push(point);
    return true;
  }

  _commitPath() {
    const points = this.state.pathDraft;
    const length = points.reduce((sum, point, i) => i
      ? sum + Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y) : sum, 0);
    if (points.length < 2 || length < 35) return false;
    this.state.waterPath = points.map(point => ({ ...point }));
    this._emit('water-path-commit', { points: points.length });
    return true;
  }

  endWaterPath() {
    if (!this._pathDrawing || !this._canInput('nourish')) return false;
    const accepted = this._commitPath();
    this._pathDrawing = false;
    this.state.pathDraft = [];
    this.state.dragging = false;
    this._emit('release', { from: 'nourish', accepted });
    if (accepted) this._carry('nourish');
    return accepted;
  }

  canTapHoof() {
    const s = this.state;
    if (!s.started || s.paused || s.ended || s.mode !== 'interactive'
      || s.hoofSettling || s.hoofResponses >= MAX_TAPS) return false;
    return s.waiting === 'hoof' || (!s.waiting && s.time >= HOOF+CLOUD_OPENS && s.time < HOOF);
  }

  respondHoof(position = 0) {
    if (!this.canTapHoof() || !Number.isFinite(position)) return false;
    const s = this.state;
    const taps = s.hoofTaps;
    // A water beat played before the story clock holds at 03:08 has a negative
    // offset. It remains in the same phrase when the second tap comes after it.
    const at = s.time - HOOF + s.hoofClock;
    if (taps.length && at - taps.at(-1) < .12) return false;
    taps.push(at);
    s.hoofTapPositions.push(clamp(position));
    s.hoofResponses = taps.length;
    this._emit('hoof-response', { response: taps.length, at });
    return true;
  }

  beginWake() {
    if (!this._canInput('wake') || this.state.wakeHolding) return false;
    this.state.wakeHolding = true;
    this.state.dragging = true;
    this._emit('wake-touch');
    return true;
  }

  endWake() {
    if (!this.state.wakeHolding) return false;
    this.state.wakeHolding = false;
    this.state.dragging = false;
    this._emit('wake-release');
    return true;
  }

  beginDrag(x, y, snowOrigin = null) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || s.dragging || !s.waiting || s.mode !== 'interactive'
      || !Number.isFinite(x) || !Number.isFinite(y)
      || !['snow', 'gather'].includes(s.waiting)) return false;
    // A completed action is already continuing, not a new input gate.
    if (this._transition?.kind === 'carry') return false;
    this._transition = null;
    this._drag = {x, y, kind:s.waiting, distance:0, invalid:false};
    s.dragging = true;
    if (s.waiting === 'snow') {
      // Snow input is in world units. Preserve the original grip even when
      // the visitor touches an arm of the crystal rather than its centre.
      const hand = s.snowHand || snowOrigin || {x:0, y:0};
      this._drag.hand = {x:hand.x, y:hand.y + 3};
      s.snowHand = {...this._drag.hand};
    }
    this._emit(s.waiting === 'snow' ? 'snow-drag' : 'gather-touch');
    return true;
  }

  moveDrag(x, y) {
    if (!this._drag || this.state.paused) return;
    const d = this._drag;
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      // A malformed touch cannot be treated as a successful stationary tap.
      if (d.kind === 'gather') d.invalid = true;
      return;
    }
    if (d.kind === 'snow') {
      this.state.snowHand = {
        x:clamp(d.hand.x + x - d.x, -140, 140),
        y:clamp(d.hand.y + y - d.y, -30, 300),
      };
    } else {
      d.distance = Math.max(d.distance, Math.hypot(x - d.x, y - d.y));
    }
  }

  endDrag() {
    const d = this._drag;
    if (!d || this.state.paused) return false;
    this._drag = null;
    this.state.dragging = false;
    if (d.kind === 'snow') {
      this._emit('release', {from:'snow', accepted:true});
      this._releaseSnow();
      return true;
    }
    if (!d.invalid && d.distance <= 24) {
      this._emit('release', { from: d.kind, accepted: true });
      this._carry(d.kind);
      return true;
    }
    this._emit('release', { from: d.kind, accepted: false });
    return false;
  }

  cancelDrag() {
    if (this._pathDrawing) {
      this._pathDrawing = false;
      this.state.pathDraft = [];
      this.state.dragging = false;
      this._emit('cancel', { from: 'nourish' });
      return true;
    }
    if (this.state.wakeHolding) return this.endWake();
    const d = this._drag;
    if (!d) return false;
    this._drag = null;
    this.state.dragging = false;
    if (d.kind === 'snow') {
      this._transition = {kind:'return-snow', hand:this.state.snowHand, elapsed:0, duration:.45};
    }
    this._emit('cancel', { from: d.kind });
    return true;
  }

  aimLens(x, y) {
    if (!this._canInput('pasture') || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const s = this.state, lens = s.lens;
    if (lens.found.length===subjectCount) return;
    lens.x = clamp(x, 32, 1568);
    lens.y = clamp(y, 32, 868);
    const target=spotAt(lens.x,lens.y,lens.target);
    if (target!==lens.target) lens.dwell=0;
    lens.target=target;
    s.pastureIdle = 0;
  }

  leaveLens() {
    if (!this._canInput('pasture') || this.state.lens.found.length===subjectCount) return;
    this.state.lens.target = null;
    this.state.lens.dwell = 0;
  }

  continue() {
    const s = this.state;
    if (!s.started || s.paused || s.ended || !s.waiting) return false;
    if (s.waiting==='pasture' && s.lens.found.length===subjectCount) return false;
    if (s.waiting === 'hoof') {
      if (s.hoofTaps.length) return false;
      return this.respondHoof();
    }
    if (s.waiting === 'wake') return this.beginWake();
    if (s.waiting === 'snow') {
      this._releaseSnow();
      return true;
    }
    if (this._pathDrawing) this._commitPath();
    this._pathDrawing = false;
    s.pathDraft = [];
    this._drag = null;
    s.dragging = false;
    this._transition = null;
    if (MOTIONS[s.waiting]) this._carry(s.waiting);
    else this._advance('pasture', 'continue');
    return true;
  }

  _carry(gate, duration) {
    // The visitor has handed motion back to the story: hide the waiting prompt
    // immediately, while the same time/progress pose continues along the carry.
    const motion = MOTIONS[gate];
    const from = this.state[motion.field];
    this.state.waiting = null;
    this._passed.add(gate);
    this._transition = {
      kind: 'carry', gate, from, to: 1,
      elapsed: 0, duration: duration ?? Math.max(0.45, (1 - from) * (motion.end - motion.start)),
    };
  }

  _releaseSnow() {
    const s = this.state;
    this._drag = null;
    s.dragging = false;
    s.snowHand ??= {x:0, y:0};
    // A lower release has less air to cross. The landing occupies the same
    // story beat for audio, captions, automatic viewing and later chapters.
    this._carry('snow', .70 + 1.55 * (1 - clamp(s.snowHand.y / 300)));
  }

  _advance(from, reason) {
    this._passed.add(from);
    this.state.waiting = null;
    this._emit('advance', { from, reason });
  }

  _setProgress(gate, value) {
    const motion = MOTIONS[gate];
    const progress = clamp(value);
    this.state.time = motion.start + (motion.end - motion.start) * progress;
    this._syncProgress();
    // Preserve the held value exactly instead of rounding it through time.
    this.state[motion.field] = progress;
  }

  _syncProgress() {
    if (this.state.time >= toStoryTime(88) && this.state.time <= PASTURE) this.state.explore = 0;
    if (this.state.time > WAKE) this.state.wakeWarmth = 1;
    for (const { field, start, end } of Object.values(MOTIONS)) {
      this.state[field] = clamp((this.state.time - start) / (end - start));
    }
  }

  /** Preview/debug seek: no event spam and no past interaction gates re-open. */
  seek(time) {
    if (!Number.isFinite(time)) return this.state;
    this._clear();
    const s = this.state;
    s.time = clamp(time, 0, END);
    s.explore = s.time < toStoryTime(88) ? .35 : 0;
    s.pastureIdle = 0;
    s.lens = lensStart();
    s.started = true;
    s.ended = s.time === END;
    s.dragging = false;
    s.waiting = null;
    s.pathDraft = [];
    s.hoofResponses = 0;
    s.hoofTaps = [];
    s.hoofTapPositions = [];
    s.hoofClock = 0;
    s.hoofSettling = false;
    s.wakeHolding = false;
    s.snowHand = null;
    s.wakeWarmth = s.time > WAKE ? 1 : 0;
    for (const [name, at] of GATES) if (s.time > at) this._passed.add(name);
    if (s.mode === 'interactive' && !s.ended) {
      for (const [name, at] of GATES) if (s.time === at) s.waiting = name;
    }
    this._syncProgress();
    return s;
  }
}
