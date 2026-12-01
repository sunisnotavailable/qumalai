import {SPRING_LEAF,createSpringLeaf,sampleSpringLeaf,tickSpringLeaf,beginSpringLeaf,moveSpringLeaf,releaseSpringLeaf} from './spring-leaf.js';
import {createCloudPlay,beginCloud,moveCloud,cancelCloud,releaseCloud,nudgeCloud,departCloud,tickCloud} from './cloud-play.js';
import {createMeadowPlay,beginMeadow,moveMeadow,endMeadow,cancelMeadow,tickMeadow,meadowTarget} from './meadow-play.js';
import { createRootWatch,pickPore,tickRoot } from './root-soil.js';
import { createNourishPlay, aimWater, dragWater, stepWater } from './nourish-play.js';
/**
 * Time and input for the desktop story prototype. Times describe this prototype,
 * not the final film's duration. Snow uses world-space pointer coordinates;
 * tap tolerances for gathering use CSS pixels.
 * No timers: pausing or withholding tick() freezes every pending transition.
 */
import { lensStart, spotAt, DISCOVERY_TIME, FINAL_DETAIL_TIME, subjectCount } from './pasture-lens.js';
import { CLOUD_OPENS, echoAt, LANDING_HOLD, MAX_TAPS, phraseClosesAt } from './hoof-exchange.js';
import { toStoryTime, PASSAGES } from './culture-timeline.js';
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = n => (1 - Math.cos(Math.PI * clamp(n))) / 2;
export const OPENING_DURATION = 80;
const springStart=toStoryTime(SPRING_LEAF.start),springDeparture=toStoryTime(SPRING_LEAF.departure);
export const snowReady=s=>!!s.snowHand&&s.snowHand.y>=250&&Math.abs(s.snowHand.x-70)<=175;
export const TIMELINE = Object.freeze(Object.fromEntries(Object.entries({
  NOURISH: 32, NOURISHED: 40, GATHER: 52, GATHERED: 64, STORY: OPENING_DURATION,
  PASTURE: 98, MEADOW:108, WIND: 110, SKY: 118, HOOF: 130, CLOUD: 140, SNOW: 176, LAND: 186,
  SPRING: SPRING_LEAF.start, END: 298,
}).map(([key, time]) => [key, toStoryTime(time)])));
const { NOURISH, NOURISHED, GATHER, GATHERED, PASTURE, MEADOW, WIND, SKY, HOOF, CLOUD, SNOW, LAND, END } = TIMELINE;
export const SNOW_CLOUD_GATE=PASSAGES.find(p=>p.id==='snow-formation').start+17.4;
export const cloudSnowReady=s=>(s.snowCloudHand?.y||0)>=100;
const GATES = [
  ['nourish', NOURISH], ['gather', GATHER], ['pasture', PASTURE],
  ['meadow', MEADOW], ['hoof', HOOF], ['cloud', CLOUD], ['snow', SNOW_CLOUD_GATE],
];
// These are the story intervals each action hands back to playback.
const MOTIONS = {
  nourish: { field: 'nourish', start: NOURISH, end: NOURISHED },
  gather: { field: 'gather', start: GATHER, end: GATHERED },
  wind: { field: 'lift', start: WIND, end: SKY },
  snow: { field: 'fall', start: SNOW, end: LAND },
};
const EPS = 1e-8;
export const NOURISH_QUESTION_TIME=toStoryTime(31.4);

export class Journey {
  constructor({ onEvent = () => {} } = {}) {
    this.onEvent = onEvent;
    this.state = {
      time: 0, started: false, paused: false, mode: 'interactive',
      readingUnlocked:{roots:false,life:false,cloud:false,snowfall:false},
      explore: 0.35, nourish: 0, gather: 0, lift: 0, fall: 0,
      dragging: false, waiting: null, ended: false, pastureIdle: 0, lens: lensStart(), meadowPlay:createMeadowPlay(), cloudPlay:createCloudPlay(),
      waterPath: [], pathDraft: [], nourishPlay: createNourishPlay(), waterGuided: false,
      hoofTaps: [], hoofTapPositions: [], hoofResponses: 0, hoofClock: 0, hoofSettling: false,
      springLeaf:createSpringLeaf(), snowHand: null, snowCloudHand:null,
      gatherChoice: 1, gatherMistake: false, gatherPress: 0, gatherFeedback: 0,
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
    const { time, waiting, mode, explore, nourish, gather, lift, fall } = this.state;
    this.onEvent(type, { time, waiting, mode, explore, nourish, gather, lift, fall, ...detail });
  }

  reset() {
    const mode = this.state.mode;
    this._clear();
    Object.assign(this.state, {
      time: 0, started: false, paused: false, mode,
      readingUnlocked:{roots:false,life:false,cloud:false,snowfall:false},
      explore: 0.35, nourish: 0, gather: 0, lift: 0, fall: 0,
      dragging: false, waiting: null, ended: false, pastureIdle: 0, lens: lensStart(), meadowPlay:createMeadowPlay(), cloudPlay:createCloudPlay(),
      waterPath: [], pathDraft: [], nourishPlay: createNourishPlay(), waterGuided: false,
      hoofTaps: [], hoofTapPositions: [], hoofResponses: 0, hoofClock: 0, hoofSettling: false,
      springLeaf:createSpringLeaf(), snowHand: null, snowCloudHand:null,
      gatherChoice: 1, gatherMistake: false, gatherPress: 0, gatherFeedback: 0,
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
    if (!this.state.paused && (this.state.springLeaf.held || this.state.dragging || this.state.nourishPlay.holding)) this.cancelDrag();
    this.state.paused = !this.state.paused;
    this._emit(this.state.paused ? 'pause' : 'resume');
    return this.state.paused;
  }

  setMode(mode) {
    const next = mode === 'auto' ? 'auto' : 'interactive';
    const s = this.state;
    if (next === s.mode) return;
    s.mode = next;
    if (next !== 'auto') return;

    const gate = s.waiting;
    const drewWaterPath = this._pathDrawing && this._commitPath();
    this.cancelDrag();
    s.lens.keepView = s.time >= toStoryTime(93.4) && s.time <= MEADOW;
    s.cloudPlay.keepView = s.time >= HOOF && s.time <= toStoryTime(148);
    if (gate === 'nourish') {
      if (drewWaterPath) this._carry('nourish');
      else if (s.nourishPlay.rootWatch) s.nourishPlay.rootWatch.auto = true;
      else if (!s.nourishPlay.assisted) this._assistWater();
    } else if (gate === 'meadow') {
      const p = s.meadowPlay;
      // Object phases have an input wait. Timed shots keep their elapsed time.
      if (!p.assisted && meadowTarget(p)) p.clock = 0;
      p.assisted = true;
      p.hint = '';
    } else if (gate === 'cloud') {
      if (s.cloudPlay.phase === 'explore' && !s.cloudPlay.released) s.cloudPlay.assisted = true;
    } else if (gate === 'snow') {
      this._releaseSnow();
    } else if (gate === 'gather') {
      s.gatherMistake = false;
      this._carry('gather');
    } else if (gate === 'hoof' && !s.hoofTaps.length) {
      this._advance(gate, 'auto');
    } else if (gate === 'pasture' && !s.lens.target) {
      this._advance(gate, 'auto');
    }
    // An observed spot or a played hoof phrase finishes in its original shot.
  }

  // Reading is always optional; story actions never depend on opening a card.
  get readingGate(){ return null; }

  confirmReading(topic){
    if(this.readingGate!==topic)return false;
    this.state.readingUnlocked[topic]=true;
    // Open the existing gesture in the same held composition, without replaying
    // the approach or advancing its camera to another frame.
    if(topic==='roots')this.state.waiting='nourish';
    if(topic==='life')this.state.meadowPlay.assisted=false;
    this._emit('reading-unlocked',{topic});
    return true;
  }

  tick(dt) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || this.readingGate || !Number.isFinite(dt) || dt <= 0) return s;
    let remaining = dt;
    s.gatherPress += ((s.waiting==='gather' && s.dragging ? 1 : 0)-s.gatherPress)*Math.min(1,dt*18);
    s.gatherFeedback = Math.max(0,s.gatherFeedback-dt);
    if(s.waiting==='cloud'){
      tickCloud(s.cloudPlay,dt);
      if(s.cloudPlay.finished){s.dragging=false;this._advance('cloud','complete');}
      return s;
    }
    if(s.waiting==='meadow'){
      tickMeadow(s.meadowPlay,dt);
      if(this.readingGate==='life'){s.meadowPlay.assisted=false;return s;}
      if(!s.meadowPlay.finished)return s;
      s.dragging=false;this._advance('meadow','complete');s.time=MEADOW+2;this._syncProgress();return s;
    }
    if(s.waiting==='nourish' && s.nourishPlay.rootWatch){
      const root=s.nourishPlay.rootWatch;
      tickRoot(root,dt);
      if(root.finished){this._emit('root-absorbed');this._carry('nourish',3);}
      return s;
    }
    if(s.waiting==='nourish'&&(s.nourishPlay.holding||s.nourishPlay.assisted)){
      const water=s.nourishPlay;
      if(!s.dragging&&!(water.assisted&&water.ready))stepWater(water,dt);
      if(s.nourishPlay.ready&&s.nourishPlay.assisted)this.endNourish();
    }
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
        if ((lens.found.length===subjectCount || s.mode==='auto') && lens.dwell>=FINAL_DETAIL_TIME) {
          remaining -= Math.max(0,FINAL_DETAIL_TIME-previousDwell);
          lens.dwell = FINAL_DETAIL_TIME;
          this._advance('pasture',s.mode==='auto'?'auto':'all-found');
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
      const p = tr.gate === 'snow' || tr.gate === 'gather' ? u : ease(u);
      this._setProgress(tr.gate, tr.from + (tr.to - tr.from) * p);
      if (tr.elapsed < tr.duration - EPS) return s;
      this._setProgress(tr.gate, tr.to);
      this._transition = null;
      this._advance(tr.gate, 'gesture');
    }

    if (s.waiting || s.dragging || remaining <= EPS) return s;

    const proposedTime = s.time + remaining;
    let nextTime = proposedTime >= END - EPS ? END : proposedTime;
    if(s.mode==='interactive'&&!s.readingUnlocked.roots&&s.time<NOURISH_QUESTION_TIME&&nextTime>=NOURISH_QUESTION_TIME){
      s.time=NOURISH_QUESTION_TIME;this._syncProgress();return s;
    }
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
    if(nextTime>springStart && s.time<=springDeparture){
      const elapsed=Math.max(0,nextTime-Math.max(s.time,springStart));
      tickSpringLeaf(s.springLeaf,elapsed);
      if(!s.springLeaf.done && nextTime>springDeparture)nextTime=springDeparture;
    }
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
    return s.started && !s.paused && !s.ended && !this.readingGate && s.mode === 'interactive'
      && s.waiting === gate && this._transition?.kind !== 'carry';
  }

  beginCloud(y,wind,x){if(!this._canInput('cloud'))return false;const ok=beginCloud(this.state.cloudPlay,y,wind,x);if(ok)this.state.dragging=true;return ok;}
  moveCloud(y,x){return this._canInput('cloud')&&moveCloud(this.state.cloudPlay,y,x);}
  endCloud(){if(!this._canInput('cloud'))return false;this.state.dragging=false;return releaseCloud(this.state.cloudPlay);}
  nudgeCloud(dy){return this._canInput('cloud')&&nudgeCloud(this.state.cloudPlay,dy);}
  helpCloud(){if(!this._canInput('cloud')||this.state.cloudPlay.phase!=='explore'||this.state.cloudPlay.released)return false;const p=this.state.cloudPlay;cancelCloud(p);p.assisted=true;p.assistTime=0;this.state.dragging=false;return true;}
  retryCloud(){if(!this._canInput('cloud')||this.state.cloudPlay.phase!=='explore')return false;const age=this.state.cloudPlay.age;Object.assign(this.state.cloudPlay,createCloudPlay(),{age});this.state.dragging=false;return true;}

  beginMeadow(x,y){
    if(!this._canInput('meadow'))return false;
    const ok=beginMeadow(this.state.meadowPlay,x,y);if(ok)this.state.dragging=true;return ok;
  }
  moveMeadow(x,y){if(!this._canInput('meadow'))return false;return moveMeadow(this.state.meadowPlay,x,y);}
  endMeadow(){if(!this._canInput('meadow'))return false;this.state.dragging=false;return endMeadow(this.state.meadowPlay);}
  helpMeadow(){
    if(!this._canInput('meadow'))return false;
    const p=this.state.meadowPlay;cancelMeadow(p);p.assisted=true;p.clock=0;this.state.dragging=false;return true;
  }
  nudgeMeadow(dx,dy){
    if(!this._canInput('meadow')||this.state.meadowPlay.assisted)return false;
    const p=this.state.meadowPlay,t=meadowTarget(p);if(!t)return false;
    if(!p.holding)this.beginMeadow(t.x,t.y);
    return this.moveMeadow(p.drag.lastX+dx,p.drag.lastY+dy);
  }

  beginNourish(x,y) {
    if(!this._canInput('nourish')||this.state.dragging||!Number.isFinite(x)||!Number.isFinite(y))return false;
    const p=this.state.nourishPlay;
    if(p.rootWatch||p.assisted)return false;
    p.holding=true;p.blocked=false;p.target={...p.tip};
    this._waterOffset={x:p.tip.x-x,y:p.tip.y-y};
    this.state.dragging=true;this.state.waterGuided=true;
    this._emit('water-guide-start');return true;
  }
  moveNourish(x,y) {
    const p=this.state.nourishPlay;
    if(!this._canInput('nourish')||!p.holding)return false;
    return dragWater(p,x+this._waterOffset.x,y+this._waterOffset.y);
  }
  nudgeNourish(dx,dy) {
    if(!this._canInput('nourish')||this.state.nourishPlay.assisted)return false;
    const p=this.state.nourishPlay;
    if(p.rootWatch)return dx!==0 && this.choosePore(dx<0?0:1);
    p.holding=true;this.state.waterGuided=true;
    return aimWater(p,p.target.x+dx,p.target.y+dy);
  }
  endNourish() {
    if(!this._canInput('nourish')&&!(this.state.mode==='auto'&&this.state.waiting==='nourish'&&this.state.nourishPlay.assisted))return false;
    const s=this.state,p=s.nourishPlay;p.holding=false;s.dragging=false;
    if(!p.ready||p.done)return false;
    p.rootWatch=createRootWatch(p.assisted||s.mode==='auto');
    p.done=true;p.assisted=false;s.waterGuided=true;
    s.waterPath=[...p.path.map(point=>({...point})),{...p.tip}];
    this._emit('water-reached-root');return true;
  }
  choosePore(index){
    if(!this._canInput('nourish'))return false;
    return pickPore(this.state.nourishPlay.rootWatch,index);
  }
  helpNourish() {
    if(!this._canInput('nourish'))return false;
    const s=this.state;
    // Resume from the visitor's location, taking a safe side around the stone.
    const p=s.nourishPlay;
    if(p.rootWatch){p.rootWatch.auto=true;return true;}
    if(p.ready)return this.endNourish();
    return this._assistWater();
  }
  _assistWater() {
    const s=this.state,p=s.nourishPlay;
    p.assisted=true;p.holding=false;p.blocked=false;s.dragging=false;s.waterGuided=true;
    p.assistIndex=0;
    const side=p.tip.x>=795?880:710;
    p.assistRoute=[{x:side,y:p.tip.y},{x:side,y:720},{x:903,y:752}];
    return true;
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

  beginLeaf(y) {
    const s=this.state;
    return s.started&&!s.paused&&s.mode==='interactive'&&s.time>=springStart&&s.time<=springDeparture&&beginSpringLeaf(s.springLeaf,y);
  }
  moveLeaf(y){return !this.state.paused && moveSpringLeaf(this.state.springLeaf,y);}
  releaseLeaf(){return releaseSpringLeaf(this.state.springLeaf);}

  beginDrag(x, y, snowOrigin = null) {
    const s = this.state;
    if (!s.started || s.paused || s.ended || this.readingGate || s.dragging || !s.waiting || s.mode !== 'interactive'
      || !Number.isFinite(x) || !Number.isFinite(y)
      || !['snow', 'gather'].includes(s.waiting)) return false;
    // A completed action is already continuing, not a new input gate.
    if (this._transition?.kind === 'carry') return false;
    this._transition = null;
    this._drag = {x, y, kind:s.waiting, distance:0, invalid:false};
    s.dragging = true;
    if(s.waiting==='gather'){
      s.gatherChoice=Number.isInteger(snowOrigin?.index)?clamp(snowOrigin.index,0,2):s.gatherChoice;
      s.gatherMistake=false;s.gatherPress=.35;
    }
    if (s.waiting === 'snow') {
      // Snow input is in world units. Preserve the original grip even when
      // the visitor touches an arm of the crystal rather than its centre.
      const cloud=s.time<SNOW;
      this._drag.cloud=cloud;
      const hand = (cloud?s.snowCloudHand:s.snowHand) || snowOrigin || {x:0, y:0};
      this._drag.hand = {x:hand.x, y:hand.y+(cloud?0:3)};
      s[cloud?'snowCloudHand':'snowHand'] = {...this._drag.hand};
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
      this.state[d.cloud?'snowCloudHand':'snowHand'] = {
        x:clamp(d.hand.x + x - d.x, -140, 140),
        y:clamp(d.hand.y + y - d.y, -30, d.cloud?150:300),
      };
    } else {
      d.distance = Math.max(d.distance, Math.hypot(x - d.x, y - d.y));
      if(d.distance>24)this.state.gatherMistake=true;
    }
  }

  endDrag() {
    const d = this._drag;
    if (!d || this.state.paused) return false;
    this._drag = null;
    this.state.dragging = false;
    if (d.kind === 'snow') {
      const ready=d.cloud?cloudSnowReady(this.state):snowReady(this.state);
      this._emit('release', {from:'snow', accepted:ready});
      // Releasing halfway is a rest, not an automatic completed delivery.
      if(ready)this._releaseSnow();
      return ready;
    }
    if (!d.invalid && d.distance <= 24) {
      this.state.gatherMistake=false;
      this._emit('release', { from: d.kind, accepted: true });
      this._carry(d.kind);
      return true;
    }
    this.state.gatherMistake=true;this.state.gatherFeedback=.7;
    this._emit('release', { from: d.kind, accepted: false });
    return false;
  }

  cancelDrag() {
    if(this.state.cloudPlay.holding){cancelCloud(this.state.cloudPlay);this.state.dragging=false;return true;}
    if(this.state.meadowPlay.holding){cancelMeadow(this.state.meadowPlay);this.state.dragging=false;return true;}
    if(this.state.nourishPlay.holding){this.state.nourishPlay.holding=false;this.state.dragging=false;return true;}
    if (this._pathDrawing) {
      this._pathDrawing = false;
      this.state.pathDraft = [];
      this.state.dragging = false;
      this._emit('cancel', { from: 'nourish' });
      return true;
    }
    if (this.state.springLeaf.held) return this.releaseLeaf();
    const d = this._drag;
    if (!d) return false;
    this._drag = null;
    this.state.dragging = false;
    // Cancelling contact preserves a partial delivery, just like releasing
    // halfway. Pausing must not send the companion back up into the sky.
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
    if (!s.started || s.paused || s.ended || this.readingGate || !s.waiting) return false;
    if (s.waiting==='pasture' && s.lens.found.length===subjectCount) return false;
    if (s.waiting === 'hoof') {
      if (s.hoofTaps.length) return false;
      return this.respondHoof();
    }
    if (s.waiting === 'gather') {
      s.gatherMistake=false;s.gatherPress=.35;s.dragging=false;this._drag=null;
      this._carry('gather');return true;
    }
    if (s.waiting === 'snow') {
      this._releaseSnow();
      return true;
    }
    if(s.waiting==='cloud'){this.state.dragging=false;return departCloud(s.cloudPlay);}
    if(s.waiting==='meadow'){cancelMeadow(s.meadowPlay);s.dragging=false;this._advance('meadow','skip');return true;}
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
    if(s.time<SNOW){
      s.snowCloudHand??={x:0,y:0};
      this._advance('snow','leave-cloud');return;
    }
    s.snowHand ??= {x:0, y:0};
    // A lower release has less air to cross. The landing occupies the same
    // story beat for audio, captions, automatic viewing and later chapters.
    this._carry('snow', 1.4 + 1.6 * (1 - clamp(s.snowHand.y / 300)));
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
    s.meadowPlay=createMeadowPlay();s.cloudPlay=createCloudPlay();
    s.started = true;
    s.ended = s.time === END;
    s.dragging = false;
    s.waiting = null;
    s.pathDraft = [];
    s.nourishPlay=createNourishPlay();s.waterGuided=false;
    s.hoofResponses = 0;
    s.hoofTaps = [];
    s.hoofTapPositions = [];
    s.hoofClock = 0;
    s.hoofSettling = false;
    s.snowHand = null;s.snowCloudHand=null;
    s.gatherChoice=1;s.gatherMistake=false;s.gatherPress=0;s.gatherFeedback=0;
    s.springLeaf=sampleSpringLeaf(s.time-springStart);
    for (const [name, at] of GATES) if (s.time > at) this._passed.add(name);
    if (s.mode === 'interactive' && !s.ended) {
      for (const [name, at] of GATES) if (s.time === at) s.waiting = name;
    }
    this._syncProgress();
    return s;
  }
}
