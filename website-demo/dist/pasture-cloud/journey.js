/**
 * Time and input for the desktop story prototype. Times describe this prototype,
 * not the final film's duration. Coordinates use CSS pixels.
 * No timers: pausing or withholding tick() freezes every pending transition.
 */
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
// Each motion owns one continuous portion of the same story clock. A pointer
// release hands that exact pose to the carry; it never starts a separate clip.
const MOTIONS = {
  nourish: { field: 'nourish', start: NOURISH, end: NOURISHED, direction: 1 },
  gather: { field: 'gather', start: GATHER, end: GATHERED, tap: true },
  wind: { field: 'lift', start: WIND, end: SKY, direction: -1 },
  snow: { field: 'fall', start: SNOW, end: LAND, direction: 1 },
  wake: { field: 'wake', start: WAKE, end: AWAKE, tap: true },
};
const EPS = 1e-8;

export class Journey {
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.state = {
      time: 0, started: false, paused: false, mode: 'interactive',
      explore: 0.35, nourish: 0, gather: 0, lift: 0, fall: 0, wake: 0,
      dragging: false, waiting: null, ended: false,
      waterPath: [], pathDraft: [],
      hoofResponses: 0, hoofPulse: 0, hoofClock: 0, hoofSettling: false,
      wakeWarmth: 0, wakeHolding: false,
    };
    this._clear();
  }

  _clear() {
    this._passed = new Set();
    this._drag = null;
    this._transition = null;
    this._dwell = null;
    this._pathDrawing = false;
    this._hoofCooldown = 0;
    this._hoofRelease = null;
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
      dragging: false, waiting: null, ended: false,
      waterPath: [], pathDraft: [],
      hoofResponses: 0, hoofPulse: 0, hoofClock: 0, hoofSettling: false,
      wakeWarmth: 0, wakeHolding: false,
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
      if (this._pathDrawing) this._commitPath();
      this._pathDrawing = false;
      this.state.pathDraft = [];
      this.state.wakeHolding = false;
      this._hoofRelease = null;
      this.state.hoofSettling = false;
      this._drag = null;
      this.state.dragging = false;
      this._transition = null;
      this._dwell = null;
      this._passed.add(from);
      this.state.waiting = null;
      this._emit('advance', { from, reason: 'auto' });
    }
  }

  tick(dt) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || !Number.isFinite(dt) || dt <= 0) return s;
    let remaining = dt;
    s.hoofPulse = Math.max(0, s.hoofPulse - dt / 1.15);
    this._hoofCooldown = Math.max(0, this._hoofCooldown - dt);
    if (s.waiting === 'hoof') s.hoofClock += dt;

    // Interaction time is distinct from story time: a held spring or a calling
    // horse keeps breathing without moving the playhead past its scene.
    if (this._hoofRelease !== null) {
      const used = Math.min(remaining, this._hoofRelease);
      this._hoofRelease -= used;
      remaining -= used;
      if (this._hoofRelease > EPS) return s;
      this._hoofRelease = null;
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
      const p = ease(tr.elapsed / tr.duration);
      if (tr.gate === 'pasture') {
        s.explore = tr.from + (tr.to - tr.from) * p;
      } else {
        this._setProgress(tr.gate, tr.from + (tr.to - tr.from) * p);
      }
      if (tr.elapsed < tr.duration - EPS) return s;
      if (tr.gate === 'pasture') s.explore = tr.to;
      else this._setProgress(tr.gate, tr.to);
      this._transition = null;
      if (tr.kind === 'carry') this._advance(tr.gate, 'gesture');
      // Cancellation returns to the same waiting scene without continuing it.
      if (s.waiting && this._dwell === null) return s;
    }

    if (this._dwell !== null) {
      const used = Math.min(remaining, this._dwell);
      this._dwell -= used;
      remaining -= used;
      if (this._dwell > EPS) return s;
      this._dwell = null;
      this._advance('pasture', 'gesture');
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

  respondHoof() {
    const s = this.state;
    if (!this._canInput('hoof') || s.hoofSettling || this._hoofCooldown > EPS) return false;
    s.hoofResponses += 1;
    s.hoofPulse = 1;
    this._hoofCooldown = 0.3;
    this._emit('hoof-response', { response: s.hoofResponses });
    // No accuracy score or missed beat. Three unhurried replies simply give
    // the exchange a beginning, an answer and a final acknowledgement.
    if (s.hoofResponses >= 3) {
      s.hoofSettling = true;
      this._hoofRelease = 0.9;
    }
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

  beginDrag(x, y) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || s.dragging || !s.waiting || s.mode !== 'interactive'
      || !Number.isFinite(x) || !Number.isFinite(y)
      || !['pasture', 'snow', 'gather'].includes(s.waiting)) return false;
    // A completed action is already continuing, not a new input gate.
    if (this._transition?.kind === 'carry') return false;
    this._transition = null;
    this._dwell = null;
    this._drag = {
      x, y, kind: s.waiting, explore: s.explore, nourish: s.nourish,
      gather: s.gather, lift: s.lift, fall: s.fall, wake: s.wake,
      distance: 0, invalid: false,
    };
    s.dragging = true;
    this._emit(`${s.waiting}-${MOTIONS[s.waiting]?.tap ? 'touch' : 'drag'}`);
    return true;
  }

  moveDrag(x, y) {
    if (!this._drag || this.state.paused) return;
    const d = this._drag;
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      // A malformed touch cannot be treated as a successful stationary tap.
      if (MOTIONS[d.kind]?.tap) d.invalid = true;
      return;
    }
    if (MOTIONS[d.kind]?.tap) {
      d.distance = Math.max(d.distance, Math.hypot(x - d.x, y - d.y));
    } else if (d.kind === 'pasture') {
      const dx = x - d.x;
      this.state.explore = clamp(d.explore - dx / 460);
      d.distance = Math.max(d.distance, Math.abs(dx));
    } else {
      const motion = MOTIONS[d.kind];
      const dy = (y - d.y) * motion.direction;
      this._setProgress(d.kind, clamp(d[motion.field] + dy / 260));
      d.distance = dy;
    }
  }

  endDrag() {
    const d = this._drag;
    if (!d || this.state.paused) return false;
    this._drag = null;
    this.state.dragging = false;
    const motion = MOTIONS[d.kind];
    if (motion?.tap && !d.invalid && d.distance <= 24) {
      this._emit('release', { from: d.kind, accepted: true });
      this._carry(d.kind);
      return true;
    }
    if (d.kind === 'pasture' && d.distance >= 36) {
      this._dwell = 1.5;
      this._emit('release', { from: d.kind, accepted: true });
      return true;
    }
    // Keep the original wind threshold; downward gestures tolerate ordinary
    // floating-point error at their six-percent boundary.
    const tolerance = d.kind === 'wind' ? 0 : EPS;
    if (motion && !motion.tap && this.state[motion.field] + tolerance >= d[motion.field] + 0.06) {
      this._emit('release', { from: d.kind, accepted: true });
      this._carry(d.kind);
      return true;
    }
    this._emit('release', { from: d.kind, accepted: false });
    this._returnDrag(d);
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
    this._returnDrag(d);
    this._emit('cancel', { from: d.kind });
    return true;
  }

  _returnDrag(d) {
    // Contact only changes a visual response in the renderer, never the clock.
    // Releasing a long drag or cancelling therefore stays at the same tap gate.
    if (MOTIONS[d.kind]?.tap) {
      this._transition = null;
      return;
    }
    const field = d.kind === 'pasture' ? 'explore' : MOTIONS[d.kind].field;
    this._transition = {
      kind: 'return', gate: d.kind,
      from: this.state[field],
      to: d[field],
      elapsed: 0, duration: 0.7,
    };
  }

  continue() {
    const s = this.state;
    if (!s.started || s.paused || s.ended || !s.waiting) return false;
    if (s.waiting === 'hoof') {
      if (s.hoofSettling) return false;
      s.hoofPulse = 1;
      s.hoofSettling = true;
      this._hoofRelease = 0.9;
      this._emit('hoof-response', { response: s.hoofResponses, reason: 'continue' });
      return true;
    }
    if (s.waiting === 'wake') return this.beginWake();
    if (this._pathDrawing) this._commitPath();
    this._pathDrawing = false;
    s.pathDraft = [];
    this._drag = null;
    s.dragging = false;
    this._transition = null;
    this._dwell = null;
    if (MOTIONS[s.waiting]) this._carry(s.waiting);
    else this._advance('pasture', 'continue');
    return true;
  }

  _carry(gate) {
    // The visitor has handed motion back to the story: hide the waiting prompt
    // immediately, while the same time/progress pose continues along the carry.
    const motion = MOTIONS[gate];
    const from = this.state[motion.field];
    this.state.waiting = null;
    this._passed.add(gate);
    this._transition = {
      kind: 'carry', gate, from, to: 1,
      elapsed: 0, duration: Math.max(0.45, (1 - from) * (motion.end - motion.start)),
    };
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
    s.started = true;
    s.ended = s.time === END;
    s.dragging = false;
    s.waiting = null;
    s.pathDraft = [];
    s.hoofResponses = 0;
    s.hoofPulse = 0;
    s.hoofClock = 0;
    s.hoofSettling = false;
    s.wakeHolding = false;
    s.wakeWarmth = s.time > WAKE ? 1 : 0;
    for (const [name, at] of GATES) if (s.time > at) this._passed.add(name);
    if (s.mode === 'interactive' && !s.ended) {
      for (const [name, at] of GATES) if (s.time === at) s.waiting = name;
    }
    this._syncProgress();
    return s;
  }
}
