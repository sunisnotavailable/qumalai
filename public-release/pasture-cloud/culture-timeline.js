import {INHERITANCE_DURATION,inheritanceText} from './patrol-sequence.js';
import {SNOW_FORMATION_DURATION,formationBeat} from './snow-formation.js';
// Added passages share the story clock. The original choreography keeps its
// own coordinate in time so no input gate drifts away from its painted pose.
const additions = [
  { id: 'source', at: 12, duration: 14 },
  { id: 'life', at: 110, duration: 44 },
  { id: 'snow-formation', at: 158, duration: SNOW_FORMATION_DURATION },
  { id: 'inheritance', at: 286, duration: INHERITANCE_DURATION },
];
let offset = 0;
export const PASSAGES = Object.freeze(additions.map(p => {
  const start = p.at + offset; offset += p.duration;
  return Object.freeze({ ...p, start, end: start + p.duration });
}));
export function toStoryTime(baseTime) {
  return baseTime + PASSAGES.reduce((sum, p) => sum + (baseTime >= p.at ? p.duration : 0), 0);
}
export function toBaseTime(storyTime) {
  let shift = 0;
  for (const p of PASSAGES) {
    if (storyTime < p.start) break;
    if (storyTime < p.end) return p.at;
    shift += p.duration;
  }
  return storyTime - shift;
}
export function passageAt(time) {
  const passage = PASSAGES.find(p => time >= p.start && time < p.end);
  return passage ? { ...passage, elapsed: time - passage.start } : null;
}
export const CULTURE_ASSETS = Object.freeze({
  river: '../assets-wave3-20261102/assets/yoguzonglie-basin.png',
  snowfield: '../assets-wave3-20261102/assets/yuzhu-landform.png',
  pastoralLife: '../assets-trial-20261102/assets/pasture-life.png',
  bagClose: '../assets-trial-20261102/assets/wool-bag-closeup.png',
  tentLife: '../assets-wave3-20261102/assets/tent-life.png',
  feltUse: '../assets-wave3-20261102/assets/felt-pad-use.png',
  raceGround: '../assets-wave2-20261102/assets/zagatang-clean.png',
  groundRider: '../assets-wave2-20261102/assets/ground-rider.png',
  hoofClose: '../assets-wave2-20261102/assets/hoof-closeup.png',
  patrol: '../assets-wave2-20261102/assets/patrol-observer.png',
  successors: './assets/patrol-colleagues.png',
  patrolObservation: './assets/patrol-observation.png',
  springView: './assets/patrol-bank-pov.png',
  patrolNotebook: './assets/patrol-notebook.jpg',
  patrolCheck: './assets/patrol-check.png',
  craft: '../assets-wave2-20261102/assets/craft-inheritance.png',
});

// Shared edit points: picture, caption and viewing direction use one cut list.
// Rebalance the existing 44 seconds; all later interaction gates stay put.
export const LIFE_SHOTS = Object.freeze([
  { key: 'tentLife', start: 0, end: 8, gaze: -.025 },
  { key: 'bagClose', start: 8, end: 15, gaze: -.06 },
  { key: 'feltUse', start: 15, end: 26, gaze: .035 },
  { key: 'raceGround', start: 26, end: 37, gaze: .07 },
  { key: 'hoofClose', start: 37, end: 44, gaze: .09 },
]);
// Each cut follows what we are looking at, instead of repeating a page wipe.
// Durations belong to the existing 44-second passage; later gates do not move.
export const LIFE_EDITS = Object.freeze([
  {at:8, duration:.48, kind:'cloth-match'},
  {at:15, duration:.64, kind:'wool-match'},
  {at:26, duration:1.2, kind:'open-air'},
  {at:37, duration:.4, kind:'look-down'},
]);
const LIFE_CAMERAS = {
  tentLife:[[0,1.13,800,475],[1.8,1.13,800,475],[8,1.38,670,540]],
  bagClose:[[8,1.28,740,560],[10.7,1.08,790,470],[12,1.08,790,470],[15,1.42,790,575]],
  feltUse:[[15,1,800,450],[26,1,800,450]],
  raceGround:[[26,1.2,900,470],[31,1.07,850,465],[34.5,1.07,850,465],[37,1.17,880,505]],
  hoofClose:[[37,1.04,810,480],[39,1.05,810,485],[44,1.1,820,500]],
};
export function lifeCameraAt(key,u) {
  const keys=LIFE_CAMERAS[key];
  if(u<=keys[0][0])return {zoom:keys[0][1],x:keys[0][2],y:keys[0][3]};
  for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){
    const a=keys[i-1],b=keys[i],t=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0])));
    const p=t*t*t*(t*(t*6-15)+10); // Rest smoothly at each observation beat.
    return {zoom:a[1]+(b[1]-a[1])*p,x:a[2]+(b[2]-a[2])*p,y:a[3]+(b[3]-a[3])*p};
  }
  const end=keys.at(-1);return {zoom:end[1],x:end[2],y:end[3]};
}
export function lifeEditAt(u){return LIFE_EDITS.find(e=>u>=e.at&&u<e.at+e.duration)||null;}
// Run into the hoof close-up from the last moment of the rider's shot.
export const HOOF_CLOSE_START = PASSAGES.find(p => p.id === 'life').start
  + LIFE_SHOTS.find(s => s.key === 'hoofClose').start;
export const HOOF_PREVIEW_START = HOOF_CLOSE_START - 1.5;
export function lifeShotAt(u) {
  const index = LIFE_SHOTS.findIndex((shot, i) => u < shot.end + (LIFE_EDITS[i]?.duration || 0) / 2);
  return LIFE_SHOTS[index < 0 ? LIFE_SHOTS.length - 1 : index];
}

export function cultureText(time) {
  const passage = passageAt(time), b = toBaseTime(time);
  if(passage?.id==='snow-formation')return {chapter:'云中 · 雪的形成',caption:formationBeat(passage.elapsed).caption};
  if (passage?.id === 'source') return {
    chapter: '约古宗列 · 河源景观', place: '青海 · 曲麻莱 / 约古宗列',
    caption: passage.elapsed < 1.4 ? '' : passage.elapsed < 6.2 ? '看，草地里有一道弯弯的水光。' : '这就是黄河源头的细流。往下游去，还有更多的水汇进来。',
  };
  if (passage?.id === 'life') {
    const u = passage.elapsed, shot = lifeShotAt(u);
    if(u>=11 && u<15.55)return {
      chapter:'牧区生活 · 水滋养的日常', place:u<15?'毛袋':'马毡',
      caption:'收好毛袋，牧人又为马儿搭上毡。'
    };
    const text = {
      tentLife: ['牛毛帐篷', '牛毛织成帐篷，毛纤维也被做成日用的织物。'],
      bagClose: ['毛袋', '毛袋收起日用，陪人们走过牧野。'],
      feltUse: ['马毡', u < 23 ? '' : '小玛曲：“愿这片草场，长久有水。”'],
      raceGround: ['曲麻莱 · 扎加滩', u < 31.5 ? '马毡贴着马背，人与马准备走向草滩。' : '扎加滩，留着格萨尔赛马的记忆。'],
      hoofClose: ['曲麻莱 · 扎加滩', '小玛曲：“听，马蹄走向风里。”'],
    }[shot.key];
    return { chapter: shot.start < 26 ? '牧区生活 · 水滋养的日常' : '扎加滩 · 从马背到云间', place: text[0], caption: text[1] };
  }
  if (passage?.id === 'inheritance') return inheritanceText(passage.elapsed);
  if (b >= 90 && b < 110) return { chapter: '曲麻莱 · 牧区生活',
    caption: b < 98 ? '水边的草场上，羊群正在吃草。' : b < 104 ? '草场养育牛羊。' : '帐门边，牧人正把羊毛捻成线。' };
  if (b >= 110 && b < 114) return { caption: '马蹄的回声，随风升起。' };
  if (b >= 149 && b < 159) return { place: '玉珠峰', chapter: '玉珠峰 · 云后见山' };
  if (b >= 286) return { place: '青海 · 曲麻莱', chapter: '曲麻莱 · 源流不息' };
  return null;
}
