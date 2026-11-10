// Added passages share the story clock. The original choreography keeps its
// own coordinate in time so no input gate drifts away from its painted pose.
const additions = [
  { id: 'source', at: 12, duration: 14 },
  { id: 'life', at: 110, duration: 44 },
  { id: 'inheritance', at: 286, duration: 18 },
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
  successors: '../assets-wave2-20261102/assets/patrol-successors.png',
  craft: '../assets-wave2-20261102/assets/craft-inheritance.png',
});

// Shared edit points: picture, caption and viewing direction use one cut list.
// Rebalance the existing 44 seconds; all later interaction gates stay put.
export const LIFE_SHOTS = Object.freeze([
  { key: 'tentLife', start: 0, end: 8, x0: 1030, y0: 430, x1: 800, y1: 475, z0: 1.2, z1: 1.13, gaze: -.025 },
  { key: 'bagClose', start: 8, end: 15, x0: 760, y0: 480, x1: 705, y1: 490, z0: 1.04, z1: 1.13, gaze: -.06 },
  { key: 'feltUse', start: 15, end: 26, x0: 700, y0: 470, x1: 860, y1: 475, z0: 1.18, z1: 1.02, gaze: .035 },
  { key: 'raceGround', start: 26, end: 37, x0: 875, y0: 470, x1: 840, y1: 475, z0: 1.14, z1: 1.03, gaze: .07 },
  { key: 'hoofClose', start: 37, end: 44, x0: 780, y0: 450, x1: 820, y1: 500, z0: 1.01, z1: 1.1, gaze: .09 },
]);
export const LIFE_CUT_DURATION = 1.4;
// Run into the hoof close-up from the last moment of the rider's shot.
export const HOOF_CLOSE_START = PASSAGES.find(p => p.id === 'life').start
  + LIFE_SHOTS.find(s => s.key === 'hoofClose').start;
export const HOOF_PREVIEW_START = HOOF_CLOSE_START - 1.5;
export function lifeShotAt(u) {
  const index = LIFE_SHOTS.findIndex((shot, i) => u < shot.end + (i < LIFE_SHOTS.length - 1 ? LIFE_CUT_DURATION / 2 : 0));
  return LIFE_SHOTS[index < 0 ? LIFE_SHOTS.length - 1 : index];
}

export function cultureText(time) {
  const passage = passageAt(time), b = toBaseTime(time);
  if (passage?.id === 'source') return {
    chapter: '约古宗列 · 河源景观', place: '青海 · 曲麻莱 / 约古宗列',
    caption: passage.elapsed < 7 ? '在曲麻莱，细小的水流，汇成河的起点。' : '有人守着这片水草，等待每一个清晨。',
  };
  if (passage?.id === 'life') {
    const u = passage.elapsed, shot = lifeShotAt(u);
    const text = {
      tentLife: ['牛毛帐篷', '牛羊的毛，成为遮风的帐篷和日用的织物。'],
      bagClose: ['毛袋', '毛袋收起日用，陪人们走过牧野。'],
      feltUse: ['马毡', u < 21 ? '同样的毛，制成马背上的一块毡。' : '小玛曲：“愿这片草场，长久有水。”'],
      raceGround: ['曲麻莱 · 扎加滩', u < 31.5 ? '马毡贴着马背，人与马准备走向草滩。' : '扎加滩，留着格萨尔赛马的记忆。'],
      hoofClose: ['曲麻莱 · 扎加滩', '小玛曲：“听，马蹄走向风里。”'],
    }[shot.key];
    return { chapter: shot.start < 26 ? '牧区生活 · 水滋养的日常' : '扎加滩 · 从马背到云间', place: text[0], caption: text[1] };
  }
  if (passage?.id === 'inheritance') return {
    chapter: '相续 · 生活与守护', place: passage.elapsed < 8 ? '一双手，教会另一双手' : '约古宗列 · 守护的延续',
    caption: passage.elapsed < 8 ? '手中的经验，也传给了下一代。' : '水滋养这里的生活。人们，也一代代守着水的源头。',
  };
  if (b >= 90 && b < 110) return { chapter: '曲麻莱 · 牧区生活',
    caption: b < 98 ? '水沿草根流过，草场渐渐丰茂。' : b < 104 ? '草场养育牛羊。' : '小玛曲望向岸边，羊毛在牧人的手中相连。' };
  if (b >= 110 && b < 114) return { caption: '马蹄的回声，随风升起。' };
  if (b >= 149 && b < 159) return { place: '玉珠峰', chapter: '玉珠峰 · 云后见山' };
  if (b >= 286) return { place: '青海 · 曲麻莱', chapter: '曲麻莱 · 源流不息' };
  return null;
}
